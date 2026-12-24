var ManMotion = (function () {
  'use strict';

  var WAIT_MIN = 2.5;
  var WAIT_MAX = 5.0;
  var IN_DUR = 0.7;
  var HOLD_MIN = 0.6;
  var HOLD_MAX = 1.4;
  var OUT_DUR = 0.9;
  var MAX_DT = 0.1;
  var FOOT_CUTOFF = 0.7;
  var DEG_TO_RAD = Math.PI / 180;

  var POSES = {
    man: {
      c1: { kind: 'head', hx: 0.50, hy: 0.185, y0: 0.150, y1: 0.205, deg: 4.5, drop: 0.003 },
      c2: { kind: 'hand', px: 0.72, py: 0.22, xa: 0.64, xb: 0.72, ya: 0.25, yb: 0.45, yc: 0.60, yd: 0.66, deg: -2.2 }
    },
    near: {
      c1: { kind: 'head', hx: 0.50, hy: 0.180, y0: 0.145, y1: 0.200, deg: -4.5, drop: 0.003 },
      c2: { kind: 'hand', px: 0.75, py: 0.50, xa: 0.68, xb: 0.71, ya: 0.50, yb: 0.55, yc: 0.62, yd: 0.68, deg: 7 }
    },
    side: {
      c1: { kind: 'head', hx: 0.52, hy: 0.150, y0: 0.115, y1: 0.165, deg: -4.5, drop: 0.004 },
      c2: { kind: 'head', hx: 0.52, hy: 0.150, y0: 0.115, y1: 0.165, deg: 3.5, drop: 0 }
    },
    turn: {
      c1: { kind: 'head', hx: 0.52, hy: 0.150, y0: 0.115, y1: 0.165, deg: 4.5, drop: 0.003 },
      c2: { kind: 'head', hx: 0.52, hy: 0.150, y0: 0.115, y1: 0.165, deg: -3.5, drop: 0 }
    },
    front: {
      c1: { kind: 'head', hx: 0.50, hy: 0.150, y0: 0.115, y1: 0.165, deg: 4.5, drop: 0.003 },
      c2: { kind: 'hand', px: 0.77, py: 0.22, xa: 0.66, xb: 0.74, ya: 0.25, yb: 0.45, yc: 0.59, yd: 0.64, deg: -2.2 }
    }
  };

  function sm(a, b, x) {
    if (b === a) {
      return x < a ? 0 : 1;
    }
    var t = (x - a) / (b - a);
    if (t <= 0) {
      return 0;
    }
    if (t >= 1) {
      return 1;
    }
    return t * t * (3 - 2 * t);
  }

  function ease(t) {
    if (t <= 0) {
      return 0;
    }
    if (t >= 1) {
      return 1;
    }
    return t * t * (3 - 2 * t);
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function noop() {}

  function create(geometry) {
    var posAttr = geometry && geometry.attributes ? geometry.attributes.position : null;
    var posArr = posAttr ? posAttr.array : null;
    if (!posAttr || !posArr) {
      return {
        setPose: noop,
        update: noop,
        setCut: noop
      };
    }

    var count = typeof posAttr.count === 'number' ? posAttr.count : Math.floor(posArr.length / 3);
    var basePos = new Float64Array(count * 3);
    var minX = Infinity;
    var maxX = -Infinity;
    var minY = Infinity;
    var maxY = -Infinity;
    var i;
    var idx;
    var x;
    var y;

    for (i = 0; i < count; i++) {
      idx = i * 3;
      x = posArr[idx];
      y = posArr[idx + 1];
      basePos[idx] = x;
      basePos[idx + 1] = y;
      basePos[idx + 2] = posArr[idx + 2];
      if (x < minX) {
        minX = x;
      }
      if (x > maxX) {
        maxX = x;
      }
      if (y < minY) {
        minY = y;
      }
      if (y > maxY) {
        maxY = y;
      }
    }

    if (count === 0) {
      minX = 0;
      maxX = 0;
      minY = 0;
      maxY = 0;
    }

    var planeW = maxX - minX;
    var planeH = maxY - minY;
    var us = new Float32Array(count);
    var vs = new Float32Array(count);
    var uvAttr = geometry.attributes.uv;
    var uvArr = uvAttr ? uvAttr.array : null;
    var hasUv = !!(uvArr && uvArr.length >= count * 2);

    for (i = 0; i < count; i++) {
      if (hasUv) {
        us[i] = uvArr[i * 2];
        vs[i] = 1 - uvArr[i * 2 + 1];
      } else {
        idx = i * 3;
        us[i] = planeW > 0 ? (basePos[idx] - minX) / planeW : 0.5;
        vs[i] = planeH > 0 ? (maxY - basePos[idx + 1]) / planeH : 0.5;
      }
    }

    var w1 = new Float32Array(count);
    var w2 = new Float32Array(count);
    var poseName = null;
    var poseCfg = null;
    var forcedCut = null;
    var phase = 'wait';
    var phaseTime = 0;
    var phaseDur = randRange(WAIT_MIN, WAIT_MAX);
    var activeCut = 1;
    var appliedPose = null;
    var appliedCut = 0;
    var appliedAmt = 0;

    function fillWeights(cfg, out) {
      var v;
      for (var k = 0; k < count; k++) {
        v = vs[k];
        if (v > FOOT_CUTOFF) {
          out[k] = 0;
        } else if (cfg.kind === 'head') {
          out[k] = 1 - sm(cfg.y0, cfg.y1, v);
        } else {
          out[k] = sm(cfg.xa, cfg.xb, us[k]) * sm(cfg.ya, cfg.yb, v) * (1 - sm(cfg.yc, cfg.yd, v));
        }
      }
    }

    function restoreBase() {
      for (var k = 0; k < count * 3; k++) {
        posArr[k] = basePos[k];
      }
      posAttr.needsUpdate = true;
    }

    function applyCut(cutNum, amt) {
      var cfg = cutNum === 1 ? poseCfg.c1 : poseCfg.c2;
      var weights = cutNum === 1 ? w1 : w2;
      var pivotX = minX + (cfg.kind === 'head' ? cfg.hx : cfg.px) * planeW;
      var pivotY = maxY - (cfg.kind === 'head' ? cfg.hy : cfg.py) * planeH;
      var rad = cfg.deg * DEG_TO_RAD;
      var dropDist = (cfg.kind === 'head' ? cfg.drop : 0) * planeH;
      var k;
      var p;
      var w;
      var theta;
      var c;
      var s;
      var rx;
      var ry;

      for (k = 0; k < count; k++) {
        p = k * 3;
        w = weights[k];
        if (w === 0) {
          posArr[p] = basePos[p];
          posArr[p + 1] = basePos[p + 1];
          posArr[p + 2] = basePos[p + 2];
        } else {
          theta = rad * w * amt;
          c = Math.cos(theta);
          s = Math.sin(theta);
          rx = basePos[p] - pivotX;
          ry = basePos[p + 1] - pivotY;
          posArr[p] = pivotX + rx * c + ry * s;
          posArr[p + 1] = pivotY - rx * s + ry * c - dropDist * w * amt;
          posArr[p + 2] = basePos[p + 2];
        }
      }
      posAttr.needsUpdate = true;
    }

    function renderState(cut, amt) {
      if (!poseCfg || cut === 0 || amt <= 0) {
        if (appliedCut === 0 && appliedAmt === 0) {
          return;
        }
        restoreBase();
        appliedCut = 0;
        appliedAmt = 0;
        appliedPose = null;
        return;
      }
      if (appliedPose === poseName && appliedCut === cut && appliedAmt === amt) {
        return;
      }
      applyCut(cut, amt);
      appliedPose = poseName;
      appliedCut = cut;
      appliedAmt = amt;
    }

    function setPose(name) {
      var nextName = typeof name === 'string' ? name : '';
      if (nextName === poseName) {
        return;
      }
      poseName = nextName;
      poseCfg = Object.prototype.hasOwnProperty.call(POSES, poseName) ? POSES[poseName] : null;
      if (poseCfg) {
        fillWeights(poseCfg.c1, w1);
        fillWeights(poseCfg.c2, w2);
      }
      phase = 'wait';
      phaseTime = 0;
      phaseDur = randRange(WAIT_MIN, WAIT_MAX);
      renderState(0, 0);
    }

    function setCut(cut) {
      if (cut === null || cut === undefined) {
        forcedCut = null;
        phase = 'wait';
        phaseTime = 0;
        phaseDur = randRange(WAIT_MIN, WAIT_MAX);
        renderState(0, 0);
        return;
      }
      if (cut === 0 || cut === 1 || cut === 2) {
        forcedCut = cut;
        renderState(cut, cut === 0 ? 0 : 1);
      }
    }

    function update(dt, enabled) {
      if (!enabled) {
        if (phase !== 'wait' || phaseTime !== 0) {
          phase = 'wait';
          phaseTime = 0;
          phaseDur = randRange(WAIT_MIN, WAIT_MAX);
        }
        renderState(0, 0);
        return;
      }
      if (!poseCfg) {
        renderState(0, 0);
        return;
      }
      if (forcedCut !== null) {
        renderState(forcedCut, forcedCut === 0 ? 0 : 1);
        return;
      }

      var step = Number(dt);
      if (!isFinite(step) || step <= 0) {
        step = 0;
      } else if (step > MAX_DT) {
        step = MAX_DT;
      }

      phaseTime += step;
      while (phaseTime >= phaseDur) {
        phaseTime -= phaseDur;
        if (phase === 'wait') {
          phase = 'in';
          phaseDur = IN_DUR;
        } else if (phase === 'in') {
          phase = 'hold';
          phaseDur = randRange(HOLD_MIN, HOLD_MAX);
        } else if (phase === 'hold') {
          phase = 'out';
          phaseDur = OUT_DUR;
        } else {
          activeCut = activeCut === 1 ? 2 : 1;
          phase = 'wait';
          phaseDur = randRange(WAIT_MIN, WAIT_MAX);
        }
      }

      if (phase === 'wait') {
        renderState(0, 0);
      } else if (phase === 'in') {
        renderState(activeCut, ease(phaseDur > 0 ? phaseTime / phaseDur : 1));
      } else if (phase === 'hold') {
        renderState(activeCut, 1);
      } else {
        renderState(activeCut, 1 - ease(phaseDur > 0 ? phaseTime / phaseDur : 1));
      }
    }

    return {
      setPose: setPose,
      update: update,
      setCut: setCut
    };
  }

  return {
    create: create
  };
})();

var Room = (function () {
  'use strict';

  var ROOM_W = 2.10;
  var ROOM_D = 4.20;
  var HALF_W = ROOM_W / 2;
  var HALF_D = ROOM_D / 2;
  var CEIL_H = 2.35;

  var STEP_Z = -1.15;
  var ENTRY_FLOOR_Y = -0.070;
  var DOOR_CENTER_X = -0.34;
  var DOOR_W = 0.92;
  var DOOR_H = 2.04;
  var DOOR_GAP_H = 0.030;
  var DOOR_HINGE_X = DOOR_CENTER_X - DOOR_W / 2;
  var DOOR_Z = -HALF_D + 0.04;

  var BASE_POS = { x: 0.0, y: 1.38, z: 0.16 };
  var BASE_YAW = 0.0;
  var BASE_PITCH = -0.20;
  var MIN_PITCH = (-50 * Math.PI) / 180;
  var MAX_PITCH = (45 * Math.PI) / 180;
  var FOCUS_MIN_PITCH = (-84 * Math.PI) / 180;
  var BASE_EXPOSURE = 1.24;

  var INTERCOM_W = 512;
  var INTERCOM_H = 288;
  var INTERCOM_LIGHT_ON = 0.50;
  var INTERCOM_LIGHT_DIM = 0.06;

  var HALL_LIGHT_MAX = 0.85;
  var HALL_DURATION = 0.25;
  var SHADOW_FEET_DURATION = 1.6;
  var SHADOW_FLEE_DURATION = 0.25;
  var SHADOW_OFF_LEFT = -0.68;
  var SHADOW_OFF_RIGHT = 0.74;
  var FOOT_OFFSET_M = 0.105;
  var RATTLE_DURATION = 0.42;
  var HIDDEN_TIME_CAP_MS = 250;

  var SNEAKER_CANVAS_W = 460;
  var SNEAKER_CANVAS_H = 512;

  var canvas = null;
  var renderer = null;
  var scene = null;
  var camera = null;
  var running = false;
  var hiddenPaused = false;
  var hiddenAt = 0;
  var hiddenSkippedMs = 0;
  var resumeClamp = false;
  var rafId = 0;
  var lastTime = 0;
  var elapsed = 0;
  var onFrameHook = null;

  var reducedMotion = false;
  var motionQuery = null;

  var idleSway = false;
  var swayTime = 0;

  var curYaw = BASE_YAW;
  var curPitch = BASE_PITCH;
  var targetYaw = BASE_YAW;
  var targetPitch = BASE_PITCH;
  var velYaw = 0;
  var velPitch = 0;

  var curPos = null;
  var isFocused = false;
  var focusedId = null;
  var preFocusState = null;
  var camAnim = null;

  var blackoutValue = 0;

  var artImageCache = {};
  var blobTex = null;
  var creaseTex = null;
  var bedroomPlane = null;

  var frontDoorLeafGroup = null;
  var rattleAnim = null;

  var clockSecondHand = null;
  var lastClockSec = -1;

  // 인터폰 상태
  var intercomCanvas = null;
  var intercomCtx = null;
  var intercomScreenTex = null;
  var intercomLight = null;
  var screenKeyCur = null;
  var screenIndexCur = 0;

  // 문 아래 틈 복도 불빛과 신발 그림자 상태
  var gapStripCanvas = null;
  var gapStripCtx = null;
  var gapStripTex = null;
  var gapStripMat = null;

  var gapFanCanvas = null;
  var gapFanCtx = null;
  var gapFanTex = null;
  var gapFanMat = null;

  var gapShadowCanvas = null;
  var gapShadowCtx = null;
  var gapShadowTex = null;
  var gapShadowMat = null;

  var hallFloorLight = null;
  var hallCur = 1;
  var hallTarget = 1;
  var hallAnim = null;
  var shadowPos = SHADOW_OFF_LEFT;
  var shadowVis = 0;
  var shadowAnim = null;

  var anchors = {};
  var pickables = [];
  var sharedGeos = [];
  var sharedMats = [];
  var sharedTex = [];

  var raycaster = null;
  var pointerNdc = null;
  var projVec = null;
  var lookTargetVec = null;
  var lookMatrix = null;
  var lookEuler = null;
  var targetQuat = null;
  var upVec = null;

  var FOCUS_POSES = {
    intercom: {
      pos: { x: 0.61, y: 1.40, z: -1.38 },
      look: { x: 0.63, y: 1.28, z: -2.06 }
    },
    phone: {
      pos: { x: 0.705, y: 1.148, z: -0.44 },
      look: { x: 0.742, y: 0.940, z: -0.44 }
    },
    bill: {
      pos: { x: 0.72, y: 1.21, z: 0.08 },
      look: { x: 0.77, y: 0.93, z: 0.08 }
    },
    notice: {
      pos: { x: -0.52, y: 1.48, z: -1.46 },
      look: { x: -0.54, y: 1.38, z: -2.01 }
    },
    clock: {
      pos: { x: -0.35, y: 1.64, z: -0.35 },
      look: { x: -1.03, y: 1.52, z: -0.35 }
    },
    chain: {
      pos: { x: 0.00, y: 1.24, z: -1.56 },
      look: { x: 0.035, y: 1.19, z: -2.028 }
    },
    gap: {
      pos: { x: -0.34, y: 0.34, z: -0.78 },
      look: { x: -0.34, y: -0.14, z: -1.55 }
    },
    shoes: {
      pos: { x: 0.34, y: 0.48, z: -1.04 },
      look: { x: 0.50, y: -0.22, z: -1.64 }
    },
    door: {
      pos: { x: 0.0, y: 1.38, z: 0.16 },
      look: { x: -0.14, y: 0.96, z: -2.10 }
    },
    talk: {
      pos: { x: -0.34, y: 0.78, z: -0.60 },
      look: { x: -0.34, y: 0.14, z: -2.03 }
    }
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInQuad(t) {
    return t * t;
  }

  function makeBevelBox(w, h, d, radius, bevel) {
    var r = Math.min(radius || 0.008, w * 0.45, h * 0.45);
    var b = Math.min(bevel || 0.005, d * 0.35, r);
    var innerW = Math.max(0.002, w - b * 2);
    var innerH = Math.max(0.002, h - b * 2);
    var hw = innerW / 2;
    var hh = innerH / 2;
    var cr = Math.min(r, hw * 0.8, hh * 0.8);
    var shape = new THREE.Shape();
    shape.moveTo(-hw + cr, -hh);
    shape.lineTo(hw - cr, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
    shape.lineTo(hw, hh - cr);
    shape.quadraticCurveTo(hw, hh, hw - cr, hh);
    shape.lineTo(-hw + cr, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
    shape.lineTo(-hw, -hh + cr);
    shape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
    var depth = Math.max(0.002, d - b * 2);
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 2,
      curveSegments: 4
    });
    geo.translate(0, 0, -depth / 2);
    geo.computeVertexNormals();
    sharedGeos.push(geo);
    return geo;
  }

  function trackGeo(geo) {
    sharedGeos.push(geo);
    return geo;
  }

  function trackMat(mat) {
    sharedMats.push(mat);
    return mat;
  }

  function registerTex(c, repeatX, repeatY, isColor) {
    var tex = new THREE.CanvasTexture(c);
    if (isColor !== false) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    tex.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
    sharedTex.push(tex);
    return tex;
  }

  function renderOnce() {
    if (!running && renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  }

  function loadArtTexture(key, opts) {
    opts = opts || {};
    var src = (typeof ART !== 'undefined' && ART && typeof ART[key] === 'string') ? ART[key] : '';
    if (!src) {
      if (opts.onError) {
        opts.onError();
      }
      return;
    }

    var applyLoaded = function (entry) {
      if (opts.imageOnly) {
        if (opts.onLoad) {
          opts.onLoad(null, entry.image);
        }
        renderOnce();
        return;
      }

      var wrapS = opts.wrapS !== undefined ? opts.wrapS : THREE.MirroredRepeatWrapping;
      var wrapT = opts.wrapT !== undefined ? opts.wrapT : THREE.MirroredRepeatWrapping;
      var rx = opts.repeatX !== undefined ? opts.repeatX : 1;
      var ry = opts.repeatY !== undefined ? opts.repeatY : rx;
      var variantKey = wrapS + '|' + wrapT + '|' + rx + '|' + ry;
      var tex = entry.texMap[variantKey];

      if (!tex) {
        if (!entry.baseTex) {
          tex = new THREE.Texture(entry.image);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 8;
          entry.baseTex = tex;
        } else {
          tex = entry.baseTex.clone();
        }
        tex.wrapS = wrapS;
        tex.wrapT = wrapT;
        tex.repeat.set(rx, ry);
        tex.needsUpdate = true;
        sharedTex.push(tex);
        entry.texMap[variantKey] = tex;
      }

      if (opts.material) {
        opts.material.map = tex;
        if (opts.color !== undefined) {
          opts.material.color.set(opts.color);
        }
        opts.material.needsUpdate = true;
      }
      if (opts.mesh) {
        opts.mesh.visible = true;
      }
      if (opts.onLoad) {
        opts.onLoad(tex, entry.image);
      }
      renderOnce();
    };

    var entry = artImageCache[key];
    if (entry) {
      if (entry.status === 'loaded') {
        applyLoaded(entry);
      } else if (entry.status === 'loading') {
        entry.callbacks.push(applyLoaded);
        if (opts.onError) {
          entry.errCallbacks.push(opts.onError);
        }
      } else if (opts.onError) {
        opts.onError();
      }
      return;
    }

    entry = {
      status: 'loading',
      image: null,
      baseTex: null,
      texMap: {},
      callbacks: [applyLoaded],
      errCallbacks: opts.onError ? [opts.onError] : []
    };
    artImageCache[key] = entry;

    var img = new Image();
    img.onload = function () {
      entry.status = 'loaded';
      entry.image = img;
      var cbs = entry.callbacks;
      entry.callbacks = [];
      entry.errCallbacks = [];
      for (var i = 0; i < cbs.length; i++) {
        cbs[i](entry);
      }
    };
    img.onerror = function () {
      entry.status = 'error';
      var ecbs = entry.errCallbacks;
      entry.callbacks = [];
      entry.errCallbacks = [];
      for (var i = 0; i < ecbs.length; i++) {
        ecbs[i]();
      }
    };
    img.src = src;
  }

  function makeUvBox(w, h, d) {
    var geo = new THREE.BoxGeometry(w, h, d);
    var uv = geo.attributes.uv;
    var faceScales = [
      [d, h], [d, h],
      [w, d], [w, d],
      [w, h], [w, h]
    ];
    for (var i = 0; i < 24; i++) {
      var scale = faceScales[Math.floor(i / 4)];
      uv.setXY(i, uv.getX(i) * scale[0], uv.getY(i) * scale[1]);
    }
    return geo;
  }

  function addArtPlane(key, w, h, x, y, z, ry, opts, parent) {
    opts = opts || {};
    var isBasic = !!opts.basic;
    var lv = opts.lv !== undefined ? opts.lv : 1;
    var mat = trackMat(
      isBasic
        ? new THREE.MeshBasicMaterial({
            toneMapped: false,
            color: opts.colorHex !== undefined ? new THREE.Color(opts.colorHex) : new THREE.Color(opts.basic, opts.basic, opts.basic)
          })
        : new THREE.MeshStandardMaterial({
            roughness: opts.rough !== undefined ? opts.rough : 0.6,
            metalness: opts.metal || 0,
            color: opts.colorHex !== undefined ? new THREE.Color(opts.colorHex) : new THREE.Color(lv, lv, lv)
          })
    );
    var plane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    plane.position.set(x, y, z);
    plane.rotation.y = ry;
    plane.receiveShadow = !isBasic;
    plane.visible = false;
    (parent || scene).add(plane);

    loadArtTexture(key, {
      wrapS: opts.repeatX && opts.repeatX < 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping,
      wrapT: opts.flipV ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping,
      repeatX: opts.repeatX !== undefined ? opts.repeatX : 1,
      repeatY: opts.flipV ? -1 : 1,
      material: mat,
      mesh: plane,
      onLoad: opts.onLoad
    });
    return plane;
  }

  function addShadowBlob(x, y, z, w, d, opacity) {
    if (!blobTex) {
      var c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      var ctx = c.getContext('2d');
      var grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.45, 'rgba(0,0,0,0.6)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      blobTex = registerTex(c, 1, 1, true);
    }
    var mat = trackMat(new THREE.MeshBasicMaterial({
      map: blobTex,
      transparent: true,
      opacity: opacity,
      depthWrite: false
    }));
    var mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.renderOrder = 1;
    scene.add(mesh);
    return mesh;
  }

  function getCreaseTexture() {
    if (!creaseTex) {
      var c = document.createElement('canvas');
      c.width = 16;
      c.height = 128;
      var ctx = c.getContext('2d');
      var grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, 'rgba(0,0,0,0.92)');
      grad.addColorStop(0.28, 'rgba(0,0,0,0.42)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 16, 128);
      creaseTex = registerTex(c, 0, 0, true);
      creaseTex.wrapS = THREE.ClampToEdgeWrapping;
      creaseTex.wrapT = THREE.ClampToEdgeWrapping;
    }
    return creaseTex;
  }

  function addCreaseStrip(w, h, x, y, z, rx, ry, rz, opacity) {
    var mat = trackMat(new THREE.MeshBasicMaterial({
      map: getCreaseTexture(),
      transparent: true,
      opacity: opacity,
      depthWrite: false,
      side: THREE.DoubleSide
    }));
    var mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.renderOrder = 1;
    scene.add(mesh);
    return mesh;
  }

  function wrapTextLines(ctx, text, maxWidth) {
    var result = [];
    if (!text) {
      return result;
    }
    var words = String(text).split(/\s+/);
    var line = '';
    for (var i = 0; i < words.length; i++) {
      var word = words[i];
      if (!word) {
        continue;
      }
      var testLine = line ? (line + ' ' + word) : word;
      if (ctx.measureText(testLine).width <= maxWidth) {
        line = testLine;
        continue;
      }
      if (line) {
        result.push(line);
        line = '';
      }
      if (ctx.measureText(word).width <= maxWidth) {
        line = word;
      } else {
        var chunk = '';
        for (var j = 0; j < word.length; j++) {
          var ch = word.charAt(j);
          var testChunk = chunk + ch;
          if (chunk && ctx.measureText(testChunk).width > maxWidth) {
            result.push(chunk);
            chunk = ch;
          } else {
            chunk = testChunk;
          }
        }
        line = chunk;
      }
    }
    if (line) {
      result.push(line);
    }
    return result;
  }

  function makeNoticeTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 680;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#eeeae0';
    ctx.fillRect(0, 0, 512, 680);

    // 가장자리 옅은 닳음 테두리
    ctx.strokeStyle = 'rgba(70,66,58,0.22)';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, 484, 652);

    // 상단 제목 바
    ctx.fillStyle = '#252a33';
    ctx.fillRect(42, 48, 428, 96);

    var noticeItem = (typeof STORY !== 'undefined' && STORY && STORY.items && STORY.items.notice)
      ? STORY.items.notice
      : null;
    var noticeTitle = (noticeItem && typeof noticeItem.name === 'string') ? noticeItem.name : '';
    var noticeLine = (noticeItem && Array.isArray(noticeItem.lines) && typeof noticeItem.lines[0] === 'string')
      ? noticeItem.lines[0]
      : '';

    if (noticeTitle) {
      ctx.fillStyle = '#f2efe6';
      ctx.font = 'bold 56px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(noticeTitle, 256, 98, 404);
    }

    // 구분선
    ctx.fillStyle = '#3c424d';
    ctx.fillRect(48, 174, 416, 4);

    // 첫 줄 본문 (STORY가 있을 때만 표시)
    var ly = 214;
    if (noticeLine) {
      ctx.fillStyle = '#202630';
      ctx.font = 'bold 36px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      var wrapped = wrapTextLines(ctx, noticeLine, 404);
      for (var w = 0; w < wrapped.length; w++) {
        ctx.fillText(wrapped[w], 54, 228 + w * 52, 404);
      }
      ly = Math.max(228 + wrapped.length * 52 + 24, 340);
    }

    // 줄글 느낌 막대 (글자 없는 문서 행으로 표현)
    var lineWidths = [
      392, 368, 404, 340, 0,
      384, 400, 356, 260, 0,
      376, 396, 348, 310
    ];
    for (var i = 0; i < lineWidths.length; i++) {
      if (ly > 526) {
        break;
      }
      if (lineWidths[i] === 0) {
        ly += 22;
        continue;
      }
      ctx.fillStyle = i < 4 ? '#4a4e54' : '#666a70';
      ctx.fillRect(54, ly, lineWidths[i], 14);
      ly += 30;
    }

    // 하단 강조 박스
    ctx.fillStyle = 'rgba(37,42,51,0.08)';
    ctx.fillRect(48, 560, 416, 68);
    ctx.strokeStyle = 'rgba(37,42,51,0.32)';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 560, 416, 68);
    ctx.fillStyle = '#40454e';
    ctx.fillRect(88, 586, 336, 16);

    return registerTex(c, 0, 0, true);
  }

  function makeBillTexture() {
    var c = document.createElement('canvas');
    c.width = 1024;
    c.height = 668;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#f1efe8';
    ctx.fillRect(0, 0, 1024, 668);

    var billName = (typeof STORY !== 'undefined' && STORY && STORY.items && STORY.items.bill && typeof STORY.items.bill.name === 'string')
      ? STORY.items.bill.name
      : '';
    var addrText = (typeof STORY !== 'undefined' && STORY && STORY.clues && STORY.clues.address && typeof STORY.clues.address.summary === 'string')
      ? STORY.clues.address.summary
      : '';

    // 상단 청남 띠
    ctx.fillStyle = '#203b5e';
    ctx.fillRect(0, 0, 1024, 132);
    if (billName) {
      ctx.fillStyle = '#f4f7fb';
      ctx.font = 'bold 78px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(billName, 54, 68, 916);
    }

    // 외곽선
    ctx.strokeStyle = '#2a3340';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, 984, 628);

    // 중앙 흰 주소 상자
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(46, 166, 932, 226);
    ctx.strokeStyle = '#203b5e';
    ctx.lineWidth = 5;
    ctx.strokeRect(46, 166, 932, 226);

    if (addrText) {
      ctx.fillStyle = '#101620';
      ctx.font = 'bold 148px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(addrText, 512, 282, 880);
    }

    // 하단 옅은 표선
    ctx.strokeStyle = '#b4b8bd';
    ctx.lineWidth = 3;
    ctx.strokeRect(54, 424, 916, 108);
    ctx.beginPath();
    ctx.moveTo(54, 478);
    ctx.lineTo(970, 478);
    ctx.moveTo(350, 424);
    ctx.lineTo(350, 532);
    ctx.moveTo(660, 424);
    ctx.lineTo(660, 532);
    ctx.stroke();

    ctx.fillStyle = '#8d9298';
    ctx.fillRect(82, 444, 180, 14);
    ctx.fillRect(380, 444, 190, 14);
    ctx.fillRect(690, 444, 160, 14);
    ctx.fillRect(82, 498, 210, 14);
    ctx.fillRect(380, 498, 220, 14);
    ctx.fillRect(690, 498, 140, 14);

    // 바코드
    ctx.fillStyle = '#1d2228';
    for (var i = 0; i < 42; i++) {
      var bx = 64 + i * 21;
      var bw = (i % 4 === 0) ? 10 : ((i % 3 === 0) ? 6 : 4);
      ctx.fillRect(bx, 554, bw, 70);
    }

    return registerTex(c, 0, 0, true);
  }

  function makePhoneScreenTexture() {
    var c = document.createElement('canvas');
    c.width = 540;
    c.height = 984;
    var ctx = c.getContext('2d');
    var bg = ctx.createLinearGradient(0, 0, 0, 984);
    bg.addColorStop(0, '#0a1628');
    bg.addColorStop(0.55, '#122640');
    bg.addColorStop(1, '#0d1d33');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 540, 984);

    // 상단 상태바 느낌
    ctx.fillStyle = 'rgba(220,235,255,0.65)';
    ctx.fillRect(42, 34, 68, 10);
    ctx.fillRect(448, 32, 50, 16);

    var clockText = (typeof STORY !== 'undefined' && STORY && STORY.intercom && typeof STORY.intercom.clock === 'string')
      ? STORY.intercom.clock
      : '';
    var rawPhoneLines = (typeof STORY !== 'undefined' && STORY && STORY.items && STORY.items.phone && Array.isArray(STORY.items.phone.lines))
      ? STORY.items.phone.lines
      : null;

    if (clockText) {
      ctx.fillStyle = '#e6f0ff';
      ctx.font = 'bold 124px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(clockText, 270, 148, 460);
    }

    // 날짜 자리 표시 막대
    ctx.fillStyle = 'rgba(210,228,255,0.45)';
    ctx.fillRect(192, 218, 156, 16);

    // 알림 카드 박스
    var cardX = 16;
    var cardY = 258;
    var cardW = 508;
    var cardH = 610;
    ctx.fillStyle = 'rgba(226,238,255,0.18)';
    ctx.strokeStyle = 'rgba(210,230,255,0.34)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(cardX, cardY, cardW, cardH, 28) : ctx.rect(cardX, cardY, cardW, cardH);
    ctx.fill();
    ctx.stroke();

    // 작은 택배 상자 아이콘
    ctx.fillStyle = '#8ec0ff';
    ctx.fillRect(cardX + 26, cardY + 28, 56, 48);
    ctx.fillStyle = '#2d5380';
    ctx.fillRect(cardX + 49, cardY + 28, 10, 48);
    ctx.fillStyle = '#b9d8ff';
    ctx.fillRect(cardX + 26, cardY + 28, 56, 10);

    // 배송 문구 (STORY.items.phone.lines의 두 줄만 사용)
    if (rawPhoneLines) {
      var l0 = typeof rawPhoneLines[0] === 'string' ? rawPhoneLines[0] : '';
      var l1 = typeof rawPhoneLines[1] === 'string' ? rawPhoneLines[1] : '';
      var fontSize = 74;
      var lineH = 88;
      ctx.font = 'bold ' + fontSize + 'px sans-serif';
      var p0 = wrapTextLines(ctx, l0, 468);
      var p1 = wrapTextLines(ctx, l1, 468);
      if (p0.length + p1.length > 4) {
        fontSize = 64;
        lineH = 76;
        ctx.font = 'bold ' + fontSize + 'px sans-serif';
        p0 = wrapTextLines(ctx, l0, 468);
        p1 = wrapTextLines(ctx, l1, 468);
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      var py = 398;
      ctx.fillStyle = '#f2f7ff';
      for (var i = 0; i < p0.length; i++) {
        ctx.fillText(p0[i], 36, py, 468);
        py += lineH;
      }

      if (p0.length > 0 && p1.length > 0) {
        ctx.fillStyle = 'rgba(210,230,255,0.28)';
        ctx.fillRect(36, py - lineH / 2 + 12, 468, 3);
        py += 24;
      }

      ctx.fillStyle = '#dcebff';
      for (var j = 0; j < p1.length; j++) {
        ctx.fillText(p1[j], 36, py, 468);
        py += lineH;
      }
    }

    // 하단 홈 바
    ctx.fillStyle = 'rgba(235,244,255,0.55)';
    ctx.fillRect(180, 944, 180, 10);

    return registerTex(c, 0, 0, true);
  }

  function makeClockFaceTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#e4e2da';
    ctx.fillRect(0, 0, 512, 512);
    ctx.translate(256, 256);
    for (var i = 0; i < 60; i++) {
      var a = (i * Math.PI) / 30;
      var big = i % 5 === 0;
      ctx.strokeStyle = '#1b1f24';
      ctx.lineWidth = big ? 8 : 3;
      ctx.beginPath();
      ctx.moveTo(Math.sin(a) * (big ? 186 : 206), -Math.cos(a) * (big ? 186 : 206));
      ctx.lineTo(Math.sin(a) * 224, -Math.cos(a) * 224);
      ctx.stroke();
    }
    ctx.fillStyle = '#14181e';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('12', 0, -142);
    ctx.fillText('3', 142, 0);
    ctx.fillText('6', 0, 142);
    ctx.fillText('9', -142, 0);
    return registerTex(c, 0, 0, true);
  }

  function makeSneakersFallbackTexture() {
    var c = document.createElement('canvas');
    c.width = SNEAKER_CANVAS_W;
    c.height = SNEAKER_CANVAS_H;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, SNEAKER_CANVAS_W, SNEAKER_CANVAS_H);

    var drawSneaker = function (cx, cy, tilt) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      // 흰 밑창
      ctx.fillStyle = '#cfd2d8';
      ctx.beginPath();
      ctx.moveTo(-64, -108);
      ctx.bezierCurveTo(-72, -26, -74, 72, -56, 134);
      ctx.quadraticCurveTo(-38, 178, 0, 180);
      ctx.quadraticCurveTo(38, 178, 56, 134);
      ctx.bezierCurveTo(74, 72, 72, -26, 64, -108);
      ctx.quadraticCurveTo(56, -162, 0, -164);
      ctx.quadraticCurveTo(-56, -162, -64, -108);
      ctx.closePath();
      ctx.fill();

      // 회색 갑피
      ctx.fillStyle = '#848991';
      ctx.beginPath();
      ctx.moveTo(-54, -98);
      ctx.bezierCurveTo(-62, -20, -62, 66, -46, 120);
      ctx.quadraticCurveTo(-30, 156, 0, 158);
      ctx.quadraticCurveTo(30, 156, 46, 120);
      ctx.bezierCurveTo(62, 66, 62, -20, 54, -98);
      ctx.quadraticCurveTo(46, -148, 0, -150);
      ctx.quadraticCurveTo(-46, -148, -54, -98);
      ctx.closePath();
      ctx.fill();

      // 발목 입구
      ctx.fillStyle = '#383c44';
      ctx.beginPath();
      ctx.ellipse(0, -66, 36, 54, 0, 0, Math.PI * 2);
      ctx.fill();

      // 앞코
      ctx.fillStyle = '#cfd2d8';
      ctx.beginPath();
      ctx.ellipse(0, 124, 34, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // 끈
      ctx.strokeStyle = '#dde0e6';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      for (var i = 0; i < 4; i++) {
        var ly = 8 + i * 24;
        ctx.beginPath();
        ctx.moveTo(-26, ly);
        ctx.lineTo(26, ly);
        ctx.stroke();
      }
      ctx.restore();
    };

    drawSneaker(138, 256, -0.05);
    drawSneaker(322, 248, 0.08);

    var tex = registerTex(c, 0, 0, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  function addPickable(id, hitW, hitH, hitD, x, y, z, anchorPos) {
    var hitGeo = trackGeo(new THREE.BoxGeometry(hitW, hitH, hitD));
    var hitMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
    var hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.set(x, y, z);
    hitMesh.userData.pickId = id;
    scene.add(hitMesh);
    pickables.push(hitMesh);
    anchors[id] = new THREE.Vector3(anchorPos.x, anchorPos.y, anchorPos.z);
  }

  function buildShell(mats) {
    // 안쪽 나무 바닥 (z: -1.15 ~ +2.10, 상단 y = 0)
    var mainD = HALF_D - STEP_Z;
    var mainFloor = new THREE.Mesh(trackGeo(makeUvBox(ROOM_W, 0.08, mainD)), mats.floor);
    mainFloor.position.set(0, -0.04, STEP_Z + mainD / 2);
    mainFloor.receiveShadow = true;
    scene.add(mainFloor);

    // 현관 타일 바닥 (z: -2.10 ~ -1.15, 한 단 낮은 y = -0.070)
    var entryD = STEP_Z - (-HALF_D);
    var entryFloor = new THREE.Mesh(trackGeo(makeUvBox(ROOM_W, 0.08, entryD)), mats.entryTile);
    entryFloor.position.set(0, ENTRY_FLOOR_Y - 0.04, -HALF_D + entryD / 2);
    entryFloor.receiveShadow = true;
    scene.add(entryFloor);

    // 단차 마감턱
    var stepTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ROOM_W, 0.074, 0.04)), mats.woodDark);
    stepTrim.position.set(0, -0.036, STEP_Z);
    stepTrim.receiveShadow = true;
    scene.add(stepTrim);

    // 천장
    var ceiling = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ROOM_W + 0.12, 0.08, ROOM_D + 0.12)), mats.ceiling);
    ceiling.position.set(0, CEIL_H + 0.04, 0);
    scene.add(ceiling);

    // 정면 벽 (z = -2.10) — 문 개구부 x: -0.80 ~ +0.12, y: -0.07 ~ 2.00
    var frontLeftW = DOOR_HINGE_X - (-HALF_W);
    var frontLeft = new THREE.Mesh(trackGeo(makeUvBox(frontLeftW, CEIL_H + 0.12, 0.1)), mats.wall);
    frontLeft.position.set(-HALF_W + frontLeftW / 2, (CEIL_H - 0.12) / 2, -HALF_D - 0.05);
    frontLeft.receiveShadow = true;
    scene.add(frontLeft);

    var doorRightEdge = DOOR_HINGE_X + DOOR_W;
    var frontRightW = HALF_W - doorRightEdge;
    var frontRight = new THREE.Mesh(trackGeo(makeUvBox(frontRightW, CEIL_H + 0.12, 0.1)), mats.wall);
    frontRight.position.set(doorRightEdge + frontRightW / 2, (CEIL_H - 0.12) / 2, -HALF_D - 0.05);
    frontRight.receiveShadow = true;
    scene.add(frontRight);

    var frontTopH = CEIL_H - 2.00;
    var frontTop = new THREE.Mesh(trackGeo(makeUvBox(DOOR_W, frontTopH, 0.1)), mats.wall);
    frontTop.position.set(DOOR_CENTER_X, 2.00 + frontTopH / 2, -HALF_D - 0.05);
    frontTop.receiveShadow = true;
    scene.add(frontTop);

    // 좌측 벽 (x = -1.05)
    var leftWall = new THREE.Mesh(trackGeo(makeUvBox(0.1, CEIL_H + 0.12, ROOM_D)), mats.wall);
    leftWall.position.set(-HALF_W - 0.05, (CEIL_H - 0.12) / 2, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    // 우측 벽 (x = +1.05)
    var rightWall = new THREE.Mesh(trackGeo(makeUvBox(0.1, CEIL_H + 0.12, ROOM_D)), mats.wall);
    rightWall.position.set(HALF_W + 0.05, (CEIL_H - 0.12) / 2, 0);
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    // 뒤쪽 벽 (z = +2.10) — 방으로 이어지는 열린 문틀 개구부 x: -0.48 ~ +0.48, y: 0 ~ 2.02
    var backSideW = HALF_W - 0.48;
    var backLeft = new THREE.Mesh(trackGeo(makeUvBox(backSideW, CEIL_H, 0.1)), mats.wall);
    backLeft.position.set(-0.48 - backSideW / 2, CEIL_H / 2, HALF_D + 0.05);
    backLeft.receiveShadow = true;
    scene.add(backLeft);

    var backRight = new THREE.Mesh(trackGeo(makeUvBox(backSideW, CEIL_H, 0.1)), mats.wall);
    backRight.position.set(0.48 + backSideW / 2, CEIL_H / 2, HALF_D + 0.05);
    backRight.receiveShadow = true;
    scene.add(backRight);

    var backTop = new THREE.Mesh(trackGeo(makeUvBox(0.96, CEIL_H - 2.02, 0.1)), mats.wall);
    backTop.position.set(0, 2.02 + (CEIL_H - 2.02) / 2, HALF_D + 0.05);
    backTop.receiveShadow = true;
    scene.add(backTop);

    // 뒤쪽 열린 문틀
    var bFrameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 2.05, 0.14)), mats.woodDark);
    bFrameL.position.set(-0.48, 1.025, HALF_D + 0.04);
    scene.add(bFrameL);
    var bFrameR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 2.05, 0.14)), mats.woodDark);
    bFrameR.position.set(0.48, 1.025, HALF_D + 0.04);
    scene.add(bFrameR);
    var bFrameT = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 0.06, 0.14)), mats.woodDark);
    bFrameT.position.set(0, 2.02, HALF_D + 0.04);
    scene.add(bFrameT);

    // 뒤쪽 방 안쪽 공간 (z: +2.10 ~ +3.60)
    var roomFloor = new THREE.Mesh(trackGeo(makeUvBox(2.4, 0.08, 1.55)), mats.floor);
    roomFloor.position.set(0, -0.04, 2.86);
    roomFloor.receiveShadow = true;
    scene.add(roomFloor);

    var roomCeil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.08, 1.55)), mats.ceiling);
    roomCeil.position.set(0, CEIL_H + 0.04, 2.86);
    scene.add(roomCeil);

    var roomFar = new THREE.Mesh(trackGeo(makeUvBox(2.4, CEIL_H, 0.1)), mats.backWall);
    roomFar.position.set(0, CEIL_H / 2, 3.60);
    roomFar.receiveShadow = true;
    scene.add(roomFar);

    bedroomPlane = addArtPlane('bedroom', 2.4, 2.35, 0, CEIL_H / 2, 3.54, Math.PI, { rough: 0.9, colorHex: 0x5c7394 });

    var roomSideL = new THREE.Mesh(trackGeo(makeUvBox(0.1, CEIL_H, 1.55)), mats.backWall);
    roomSideL.position.set(-1.2, CEIL_H / 2, 2.86);
    scene.add(roomSideL);
    var roomSideR = new THREE.Mesh(trackGeo(makeUvBox(0.1, CEIL_H, 1.55)), mats.backWall);
    roomSideR.position.set(1.2, CEIL_H / 2, 2.86);
    scene.add(roomSideR);

    // 걸레받이 및 천장 몰딩
    var trimH = 0.085;
    var mouldH = 0.055;
    var leftBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, trimH, mainD)), mats.molding);
    leftBase.position.set(-HALF_W + 0.011, trimH / 2, STEP_Z + mainD / 2);
    scene.add(leftBase);

    var rightBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, trimH, mainD)), mats.molding);
    rightBase.position.set(HALF_W - 0.011, trimH / 2, STEP_Z + mainD / 2);
    scene.add(rightBase);

    var frontRightBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frontRightW, trimH, 0.022)), mats.molding);
    frontRightBase.position.set(doorRightEdge + frontRightW / 2, ENTRY_FLOOR_Y + trimH / 2, -HALF_D + 0.011);
    scene.add(frontRightBase);

    var leftMould = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, mouldH, ROOM_D)), mats.molding);
    leftMould.position.set(-HALF_W + 0.018, CEIL_H - mouldH / 2, 0);
    scene.add(leftMould);
    var rightMould = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, mouldH, ROOM_D)), mats.molding);
    rightMould.position.set(HALF_W - 0.018, CEIL_H - mouldH / 2, 0);
    scene.add(rightMould);
    var frontMould = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ROOM_W, mouldH, 0.036)), mats.molding);
    frontMould.position.set(0, CEIL_H - mouldH / 2, -HALF_D + 0.018);
    scene.add(frontMould);
    var backMould = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ROOM_W, mouldH, 0.036)), mats.molding);
    backMould.position.set(0, CEIL_H - mouldH / 2, HALF_D - 0.018);
    scene.add(backMould);

    // 모서리 접힘 그림자 (바닥-벽, 천장-벽, 네 수직 모서리)
    addCreaseStrip(ROOM_W, 0.24, 0, CEIL_H - 0.004, -HALF_D + 0.12, Math.PI / 2, 0, 0, 0.28);
    addCreaseStrip(ROOM_D, 0.24, -HALF_W + 0.12, CEIL_H - 0.004, 0, Math.PI / 2, 0, -Math.PI / 2, 0.28);
    addCreaseStrip(ROOM_D, 0.24, HALF_W - 0.12, CEIL_H - 0.004, 0, Math.PI / 2, 0, Math.PI / 2, 0.28);

    addCreaseStrip(mainD, 0.24, -HALF_W + 0.12, 0.004, STEP_Z + mainD / 2, -Math.PI / 2, 0, Math.PI / 2, 0.34);
    addCreaseStrip(mainD, 0.24, HALF_W - 0.12, 0.004, STEP_Z + mainD / 2, -Math.PI / 2, 0, -Math.PI / 2, 0.34);
    addCreaseStrip(entryD, 0.22, -HALF_W + 0.11, ENTRY_FLOOR_Y + 0.003, -HALF_D + entryD / 2, -Math.PI / 2, 0, Math.PI / 2, 0.36);
    addCreaseStrip(entryD, 0.22, HALF_W - 0.11, ENTRY_FLOOR_Y + 0.003, -HALF_D + entryD / 2, -Math.PI / 2, 0, -Math.PI / 2, 0.36);
    addCreaseStrip(ROOM_W, 0.20, 0, ENTRY_FLOOR_Y + 0.003, -HALF_D + 0.10, -Math.PI / 2, 0, 0, 0.32);

    // 네 수직 모서리
    addCreaseStrip(CEIL_H, 0.20, -HALF_W + 0.10, CEIL_H / 2, -HALF_D + 0.008, 0, 0, Math.PI / 2, 0.32);
    addCreaseStrip(CEIL_H, 0.20, HALF_W - 0.10, CEIL_H / 2, -HALF_D + 0.008, 0, 0, -Math.PI / 2, 0.32);
    addCreaseStrip(CEIL_H, 0.20, -HALF_W + 0.10, CEIL_H / 2, HALF_D - 0.008, 0, Math.PI, -Math.PI / 2, 0.30);
    addCreaseStrip(CEIL_H, 0.20, HALF_W - 0.10, CEIL_H / 2, HALF_D - 0.008, 0, Math.PI, Math.PI / 2, 0.30);

    // 천장 꺼진 센서등 기구 (장식)
    var sensorLamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.032, 18)), mats.lampOff);
    sensorLamp.position.set(-0.25, CEIL_H - 0.018, -1.58);
    scene.add(sensorLamp);
  }

  function buildFrontDoor(mats) {
    // 고정 문틀 (개구부 x: -0.80 ~ +0.12, 하단 타일 -0.070 ~ 상단 2.02)
    var frameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 2.11, 0.088)), mats.ironFrame);
    frameL.position.set(DOOR_HINGE_X - 0.025, 0.985, DOOR_Z);
    scene.add(frameL);

    var frameR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 2.11, 0.088)), mats.ironFrame);
    frameR.position.set(DOOR_HINGE_X + DOOR_W + 0.025, 0.985, DOOR_Z);
    scene.add(frameR);

    var frameT = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DOOR_W + 0.10, 0.05, 0.088)), mats.ironFrame);
    frameT.position.set(DOOR_CENTER_X, 2.025, DOOR_Z);
    scene.add(frameT);

    // 문짝 그룹 — rattle(strength) 시 이 그룹만 미세하게 흔들림
    frontDoorLeafGroup = new THREE.Group();
    frontDoorLeafGroup.position.set(DOOR_HINGE_X, 0, DOOR_Z);
    scene.add(frontDoorLeafGroup);

    var doorBottomY = ENTRY_FLOOR_Y + DOOR_GAP_H; // -0.040 (3.0cm 틈)
    var doorCenterY = doorBottomY + DOOR_H / 2;   // 0.980

    var steelDoor = new THREE.Mesh(makeBevelBox(DOOR_W, DOOR_H, 0.055, 0.008, 0.005), mats.steelDoor);
    steelDoor.position.set(DOOR_W / 2, doorCenterY, 0);
    steelDoor.receiveShadow = true;
    frontDoorLeafGroup.add(steelDoor);

    // ART.door가 없을 때만 보일 3D 대체 부품 그룹
    var doorFallbackGroup = new THREE.Group();
    frontDoorLeafGroup.add(doorFallbackGroup);

    // 문짝 기본 디테일 (ART.door 없을 때도 완성도 있게 보이게)
    var lockBody = new THREE.Mesh(makeBevelBox(0.075, 0.22, 0.032, 0.01, 0.004), mats.darkMetal);
    lockBody.position.set(0.80, 1.02, 0.030);
    doorFallbackGroup.add(lockBody);

    var handleBar = new THREE.Mesh(makeBevelBox(0.12, 0.024, 0.042, 0.008, 0.003), mats.metal);
    handleBar.position.set(0.76, 0.96, 0.052);
    doorFallbackGroup.add(handleBar);

    // 안전고리 (chain) — ART.door 없을 때만 표시
    var railPlate = new THREE.Mesh(makeBevelBox(0.13, 0.042, 0.014, 0.004, 0.002), mats.metal);
    railPlate.position.set(0.83, 1.26, 0.040);
    doorFallbackGroup.add(railPlate);

    var railSlot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.10, 0.012, 0.006)), mats.darkMetal);
    railSlot.position.set(0.83, 1.26, 0.046);
    doorFallbackGroup.add(railSlot);

    var railPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.026, 12)), mats.metal);
    railPin.rotation.x = Math.PI / 2;
    railPin.position.set(0.86, 1.26, 0.052);
    doorFallbackGroup.add(railPin);

    // 고정 문틀 쪽 3D 대체 걸쇠 브래킷 (문틀 앞면 바깥쪽)
    var frameLatch = new THREE.Mesh(makeBevelBox(0.032, 0.052, 0.026, 0.004, 0.002), mats.metal);
    frameLatch.position.set(DOOR_HINGE_X + DOOR_W + 0.020, 1.26, DOOR_Z + 0.055);
    scene.add(frameLatch);

    // 사슬 고리 7개 (살짝 늘어지게 문짝에 매달림)
    var linkGeo = trackGeo(new THREE.TorusGeometry(0.0105, 0.0032, 7, 14));
    for (var i = 0; i < 7; i++) {
      var t = i / 6;
      var lx = 0.86 + t * 0.082;
      var sag = Math.sin(t * Math.PI) * 0.038;
      var ly = 1.26 - sag;
      var lz = 0.050;
      var link = new THREE.Mesh(linkGeo, mats.metal);
      link.position.set(lx, ly, lz);
      if (i % 2 === 1) {
        link.rotation.y = Math.PI / 2;
      }
      doorFallbackGroup.add(link);
    }

    // ART.door 그림판 (하단을 문짝 하단과 일치시키고, 폭을 문짝과 맞춰 그려진 걸쇠가 문틀에 묻히지 않게 함)
    addArtPlane('door', DOOR_W, DOOR_H, DOOR_W / 2, doorBottomY + DOOR_H / 2, 0.032, 0, {
      rough: 0.55,
      metal: 0.1,
      lv: 1.15,
      onLoad: function () {
        doorFallbackGroup.visible = false;
        frameLatch.visible = false;
      }
    }, frontDoorLeafGroup);

    addPickable('chain', 0.24, 0.22, 0.20, 0.035, 1.24, -2.01, { x: 0.12, y: 1.46, z: -2.01 });

    // 관리실 안내문 (notice) — 문 안쪽 좌측 중상단
    var noticeMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.21, 0.28)), mats.notice);
    noticeMesh.position.set(0.26, 1.48, 0.036);
    noticeMesh.rotation.z = -0.02;
    frontDoorLeafGroup.add(noticeMesh);

    var noticeTape = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.065, 0.022)), mats.tape);
    noticeTape.position.set(0.26, 1.615, 0.038);
    noticeTape.rotation.z = 0.05;
    frontDoorLeafGroup.add(noticeTape);

    addPickable('notice', 0.30, 0.36, 0.20, -0.54, 1.48, -2.00, { x: -0.54, y: 1.19, z: -2.01 });
  }

  function redrawGapCanvases() {
    if (!gapStripCtx || !gapFanCtx || !gapShadowCtx) {
      return;
    }

    // 1) 문 아래 틈 띠 (512×32)
    var sw = gapStripCanvas.width;
    var sh = gapStripCanvas.height;
    gapStripCtx.clearRect(0, 0, sw, sh);
    var sGrad = gapStripCtx.createLinearGradient(0, 0, sw, 0);
    sGrad.addColorStop(0.0, 'rgba(255,244,218,0.0)');
    sGrad.addColorStop(0.06, 'rgba(255,244,218,0.92)');
    sGrad.addColorStop(0.5, 'rgba(255,248,228,1.0)');
    sGrad.addColorStop(0.94, 'rgba(255,244,218,0.92)');
    sGrad.addColorStop(1.0, 'rgba(255,244,218,0.0)');
    gapStripCtx.fillStyle = sGrad;
    gapStripCtx.fillRect(0, 0, sw, sh);

    if (shadowVis > 0.005) {
      var feetOffsets = [-FOOT_OFFSET_M, FOOT_OFFSET_M];
      gapStripCtx.globalCompositeOperation = 'source-atop';
      for (var fi = 0; fi < 2; fi++) {
        var footX = (0.5 + (shadowPos + feetOffsets[fi]) / DOOR_W) * sw;
        var halfW = (0.065 / DOOR_W) * sw;
        var fg = gapStripCtx.createLinearGradient(footX - halfW * 1.4, 0, footX + halfW * 1.4, 0);
        fg.addColorStop(0.0, 'rgba(8,10,16,0.0)');
        fg.addColorStop(0.24, 'rgba(8,10,16,' + (0.90 * shadowVis) + ')');
        fg.addColorStop(0.76, 'rgba(8,10,16,' + (0.90 * shadowVis) + ')');
        fg.addColorStop(1.0, 'rgba(8,10,16,0.0)');
        gapStripCtx.fillStyle = fg;
        gapStripCtx.fillRect(footX - halfW * 1.5, 0, halfW * 3.0, sh);
      }
      gapStripCtx.globalCompositeOperation = 'source-over';
    }
    gapStripTex.needsUpdate = true;

    // 2) 바닥 번진 빛 부채꼴 (512×512)
    var fw = gapFanCanvas.width;
    var fh = gapFanCanvas.height;
    gapFanCtx.clearRect(0, 0, fw, fh);

    var rad = gapFanCtx.createRadialGradient(fw * 0.5, -18, 22, fw * 0.5, 24, fh * 0.94);
    rad.addColorStop(0.0, 'rgba(255,244,214,0.88)');
    rad.addColorStop(0.26, 'rgba(255,232,188,0.44)');
    rad.addColorStop(0.58, 'rgba(240,214,170,0.16)');
    rad.addColorStop(1.0, 'rgba(240,214,170,0.0)');
    gapFanCtx.fillStyle = rad;
    gapFanCtx.beginPath();
    gapFanCtx.moveTo(fw * 0.18, 0);
    gapFanCtx.lineTo(fw * 0.82, 0);
    gapFanCtx.lineTo(fw * 0.98, fh);
    gapFanCtx.lineTo(fw * 0.02, fh);
    gapFanCtx.closePath();
    gapFanCtx.fill();

    // 3) 바닥 그림자 보강판 (256×256)
    var shw = gapShadowCanvas.width;
    var shh = gapShadowCanvas.height;
    gapShadowCtx.clearRect(0, 0, shw, shh);

    if (shadowVis > 0.005) {
      var offsets = [-FOOT_OFFSET_M, FOOT_OFFSET_M];
      // 부채꼴 빛에서 두 줄을 어둡게 깎아냄
      gapFanCtx.globalCompositeOperation = 'destination-out';
      for (var i = 0; i < 2; i++) {
        var rel = shadowPos + offsets[i];
        var topU = 0.5 + rel / 1.44;
        var botU = 0.5 + (rel * 1.42 + (i === 0 ? -0.055 : 0.055)) / 1.44;
        var tx = topU * fw;
        var bx = botU * fw;
        var tw = (0.095 / 1.44) * fw;
        var bw = (0.145 / 1.44) * fw;

        var cutGrad = gapFanCtx.createLinearGradient(0, 0, 0, fh * 0.92);
        cutGrad.addColorStop(0.0, 'rgba(0,0,0,' + (0.98 * shadowVis) + ')');
        cutGrad.addColorStop(0.65, 'rgba(0,0,0,' + (0.86 * shadowVis) + ')');
        cutGrad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
        gapFanCtx.fillStyle = cutGrad;
        gapFanCtx.beginPath();
        gapFanCtx.moveTo(tx - tw * 0.55, 0);
        gapFanCtx.lineTo(tx + tw * 0.55, 0);
        gapFanCtx.lineTo(bx + bw * 0.55, fh * 0.95);
        gapFanCtx.lineTo(bx - bw * 0.55, fh * 0.95);
        gapFanCtx.closePath();
        gapFanCtx.fill();

        // 어두운 그림자 보강판에도 동일 쐐기 그리기
        var stx = topU * shw;
        var sbx = botU * shw;
        var stw = (0.095 / 1.44) * shw;
        var sbw = (0.145 / 1.44) * shw;
        var dkGrad = gapShadowCtx.createLinearGradient(0, 0, 0, shh * 0.90);
        dkGrad.addColorStop(0.0, 'rgba(4,6,10,0.82)');
        dkGrad.addColorStop(0.62, 'rgba(4,6,10,0.52)');
        dkGrad.addColorStop(1.0, 'rgba(4,6,10,0.0)');
        gapShadowCtx.fillStyle = dkGrad;
        gapShadowCtx.beginPath();
        gapShadowCtx.moveTo(stx - stw * 0.5, 0);
        gapShadowCtx.lineTo(stx + stw * 0.5, 0);
        gapShadowCtx.lineTo(sbx + sbw * 0.5, shh * 0.92);
        gapShadowCtx.lineTo(sbx - sbw * 0.5, shh * 0.92);
        gapShadowCtx.closePath();
        gapShadowCtx.fill();
      }
      gapFanCtx.globalCompositeOperation = 'source-over';
    }

    gapFanTex.needsUpdate = true;
    gapShadowTex.needsUpdate = true;
  }

  function applyHallVisuals() {
    if (gapStripMat) {
      gapStripMat.opacity = hallCur;
    }
    if (gapFanMat) {
      gapFanMat.opacity = hallCur * 0.88;
    }
    if (gapShadowMat) {
      gapShadowMat.opacity = hallCur * shadowVis * 0.72;
    }
    if (hallFloorLight) {
      hallFloorLight.intensity = hallCur * HALL_LIGHT_MAX;
    }
  }

  function buildDoorGap() {
    gapStripCanvas = document.createElement('canvas');
    gapStripCanvas.width = 512;
    gapStripCanvas.height = 32;
    gapStripCtx = gapStripCanvas.getContext('2d');
    gapStripTex = registerTex(gapStripCanvas, 0, 0, true);
    gapStripTex.wrapS = THREE.ClampToEdgeWrapping;
    gapStripTex.wrapT = THREE.ClampToEdgeWrapping;

    gapStripMat = trackMat(new THREE.MeshBasicMaterial({
      map: gapStripTex,
      transparent: true,
      opacity: 1,
      toneMapped: false
    }));
    var gapStripMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(DOOR_W, DOOR_GAP_H)), gapStripMat);
    gapStripMesh.position.set(DOOR_CENTER_X, ENTRY_FLOOR_Y + DOOR_GAP_H / 2, DOOR_Z + 0.034);
    gapStripMesh.renderOrder = 3;
    scene.add(gapStripMesh);

    gapFanCanvas = document.createElement('canvas');
    gapFanCanvas.width = 512;
    gapFanCanvas.height = 512;
    gapFanCtx = gapFanCanvas.getContext('2d');
    gapFanTex = registerTex(gapFanCanvas, 0, 0, true);
    gapFanTex.wrapS = THREE.ClampToEdgeWrapping;
    gapFanTex.wrapT = THREE.ClampToEdgeWrapping;

    gapFanMat = trackMat(new THREE.MeshBasicMaterial({
      map: gapFanTex,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    }));
    var gapFanMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.44, 0.90)), gapFanMat);
    gapFanMesh.rotation.x = -Math.PI / 2;
    gapFanMesh.position.set(DOOR_CENTER_X, ENTRY_FLOOR_Y + 0.004, -1.60);
    gapFanMesh.renderOrder = 3;
    scene.add(gapFanMesh);

    gapShadowCanvas = document.createElement('canvas');
    gapShadowCanvas.width = 256;
    gapShadowCanvas.height = 256;
    gapShadowCtx = gapShadowCanvas.getContext('2d');
    gapShadowTex = registerTex(gapShadowCanvas, 0, 0, true);
    gapShadowTex.wrapS = THREE.ClampToEdgeWrapping;
    gapShadowTex.wrapT = THREE.ClampToEdgeWrapping;

    gapShadowMat = trackMat(new THREE.MeshBasicMaterial({
      map: gapShadowTex,
      transparent: true,
      opacity: 0,
      depthWrite: false
    }));
    var gapShadowMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.44, 0.90)), gapShadowMat);
    gapShadowMesh.rotation.x = -Math.PI / 2;
    gapShadowMesh.position.set(DOOR_CENTER_X, ENTRY_FLOOR_Y + 0.0025, -1.60);
    gapShadowMesh.renderOrder = 2;
    scene.add(gapShadowMesh);

    redrawGapCanvases();
    addPickable('gap', 1.06, 0.28, 0.76, DOOR_CENTER_X, -0.02, -1.74, { x: -0.46, y: -0.06, z: -1.46 });
  }

  function buildIntercom(mats) {
    var group = new THREE.Group();
    group.position.set(0.63, 1.40, -HALF_D + 0.026);
    scene.add(group);

    // 검은 몸체 (1.35배 확대: 폭 32.4cm, 높이 23.0cm)
    var body = new THREE.Mesh(makeBevelBox(0.324, 0.230, 0.036, 0.010, 0.004), mats.intercomBody);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 화면 오목 테두리
    var bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.276, 0.162, 0.005)), mats.darkMetal);
    bezel.position.set(0, 0.024, 0.0175);
    group.add(bezel);

    // 16:9 화면 (512×288 캔버스, 조명을 받지 않음)
    intercomCanvas = document.createElement('canvas');
    intercomCanvas.width = INTERCOM_W;
    intercomCanvas.height = INTERCOM_H;
    intercomCtx = intercomCanvas.getContext('2d');
    intercomCtx.fillStyle = '#070a10';
    intercomCtx.fillRect(0, 0, INTERCOM_W, INTERCOM_H);

    intercomScreenTex = registerTex(intercomCanvas, 0, 0, true);
    intercomScreenTex.wrapS = THREE.ClampToEdgeWrapping;
    intercomScreenTex.wrapT = THREE.ClampToEdgeWrapping;

    var screenMat = trackMat(new THREE.MeshBasicMaterial({
      map: intercomScreenTex,
      toneMapped: false
    }));
    var screenMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.260, 0.14625)), screenMat);
    screenMesh.position.set(0, 0.024, 0.0205);
    group.add(screenMesh);

    // 아래 작은 단추 세 개
    var btnGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.009, 14));
    for (var b = -1; b <= 1; b++) {
      var btn = new THREE.Mesh(btnGeo, b === 0 ? mats.metal : mats.intercomBtn);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(b * 0.062, -0.078, 0.019);
      group.add(btn);
    }

    // 작은 대기 LED 점
    var led = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.0042, 10)), mats.intercomLed);
    led.position.set(0.126, -0.078, 0.0195);
    group.add(led);

    addPickable('intercom', 0.40, 0.34, 0.20, 0.63, 1.40, -2.04, { x: 0.63, y: 1.13, z: -2.04 });
  }

  function buildRightSideAndShoes(mats) {
    // 신발장 (오른쪽 벽 x: +0.72 ~ +1.05, z: -1.05 ~ +0.35, 높이 0.95)
    var cabLen = 1.40;
    var cabCenterZ = -0.35;
    var cabBody = new THREE.Mesh(makeBevelBox(0.32, 0.86, cabLen, 0.01, 0.005), mats.cabinet);
    cabBody.position.set(HALF_W - 0.16, 0.46, cabCenterZ);
    cabBody.castShadow = true;
    cabBody.receiveShadow = true;
    scene.add(cabBody);

    var toeKick = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.27, 0.055, cabLen - 0.02)), mats.woodDark);
    toeKick.position.set(HALF_W - 0.145, 0.0275, cabCenterZ);
    scene.add(toeKick);

    // 문짝 2개
    var doorGeo = makeBevelBox(0.020, 0.80, 0.66, 0.007, 0.004);
    var d1 = new THREE.Mesh(doorGeo, mats.cabinetDoor);
    d1.position.set(HALF_W - 0.325, 0.47, cabCenterZ - 0.34);
    d1.receiveShadow = true;
    scene.add(d1);
    var d2 = new THREE.Mesh(doorGeo, mats.cabinetDoor);
    d2.position.set(HALF_W - 0.325, 0.47, cabCenterZ + 0.34);
    d2.receiveShadow = true;
    scene.add(d2);

    // ART.cab 앞면 (가로 절반만 사용해 2문짝 비율 유지)
    addArtPlane('cab', 1.36, 0.81, HALF_W - 0.337, 0.47, cabCenterZ, -Math.PI / 2, {
      rough: 0.56,
      lv: 1.55,
      repeatX: 0.5
    });

    // 신발장 나무 상판 (상단 y = 0.95)
    var cabTop = new THREE.Mesh(makeBevelBox(0.35, 0.036, cabLen + 0.02, 0.01, 0.004), mats.woodMid);
    cabTop.position.set(HALF_W - 0.175, 0.932, cabCenterZ);
    cabTop.receiveShadow = true;
    scene.add(cabTop);

    addShadowBlob(HALF_W - 0.22, 0.003, cabCenterZ, 0.46, cabLen + 0.12, 0.46);

    // 휴대폰 (phone) — 신발장 위 앞쪽, 오른쪽 벽을 바라볼 때 정방향으로 읽힘
    var phoneGroup = new THREE.Group();
    phoneGroup.position.set(0.83, 0.956, -0.44);
    phoneGroup.rotation.order = 'YXZ';
    phoneGroup.rotation.x = -Math.PI / 2;
    phoneGroup.rotation.y = -Math.PI / 2 - 0.06;
    scene.add(phoneGroup);

    var phoneBody = new THREE.Mesh(makeBevelBox(0.098, 0.176, 0.011, 0.01, 0.003), mats.phoneBody);
    phoneBody.castShadow = true;
    phoneGroup.add(phoneBody);

    var phoneScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.090, 0.164)), mats.phoneScreen);
    phoneScreen.position.z = 0.0068;
    phoneGroup.add(phoneScreen);

    addPickable('phone', 0.24, 0.18, 0.28, 0.83, 0.98, -0.44, { x: 0.68, y: 0.905, z: -0.44 });

    // 가스 고지서 (bill) — 신발장 위 뒤쪽
    var billMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.23, 0.15)), mats.bill);
    billMesh.position.set(0.85, 0.954, 0.08);
    billMesh.rotation.order = 'YXZ';
    billMesh.rotation.x = -Math.PI / 2;
    billMesh.rotation.y = -Math.PI / 2 + 0.06;
    billMesh.receiveShadow = true;
    scene.add(billMesh);

    addPickable('bill', 0.30, 0.16, 0.32, 0.85, 0.97, 0.08, { x: 0.68, y: 0.93, z: 0.08 });

    // 신발 (shoes) — 혼자 사는 집이므로 운동화 한 켤레만 잘라서 사용
    var shoeFallbackTex = makeSneakersFallbackTexture();
    var shoeMat = trackMat(new THREE.MeshStandardMaterial({
      map: shoeFallbackTex,
      transparent: true,
      alphaTest: 0.05,
      roughness: 0.72,
      color: 0xd8dce4
    }));

    var shoeW = 0.38;
    var shoeH = shoeW * (SNEAKER_CANVAS_H / SNEAKER_CANVAS_W);
    var tiltAngle = Math.PI * 0.34;
    var shoeHalfY = (shoeH / 2) * Math.cos(tiltAngle);

    var shoePlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(shoeW, shoeH)), shoeMat);
    shoePlane.rotation.x = -tiltAngle;
    shoePlane.position.set(0.52, ENTRY_FLOOR_Y + 0.002 + shoeHalfY, -1.68);
    scene.add(shoePlane);

    addShadowBlob(0.52, ENTRY_FLOOR_Y + 0.0015, -1.68, 0.42, 0.44, 0.56);

    loadArtTexture('shoes', {
      imageOnly: true,
      onLoad: function (_tex, img) {
        var iw = img.naturalWidth || img.width;
        var ih = img.naturalHeight || img.height;
        if (!iw || !ih) {
          return;
        }
        // shoes.webp 오른쪽 절반(53~100%)이 운동화 한 켤레
        var sx = Math.floor(iw * 0.53);
        var sw = Math.max(1, iw - sx);
        var cropCanvas = document.createElement('canvas');
        cropCanvas.width = SNEAKER_CANVAS_W;
        cropCanvas.height = SNEAKER_CANVAS_H;
        var cctx = cropCanvas.getContext('2d');
        cctx.clearRect(0, 0, SNEAKER_CANVAS_W, SNEAKER_CANVAS_H);
        var scale = Math.min((SNEAKER_CANVAS_W - 12) / sw, (SNEAKER_CANVAS_H - 12) / ih);
        var dw = sw * scale;
        var dh = ih * scale;
        cctx.drawImage(img, sx, 0, sw, ih, (SNEAKER_CANVAS_W - dw) / 2, (SNEAKER_CANVAS_H - dh) / 2, dw, dh);
        var croppedTex = registerTex(cropCanvas, 0, 0, true);
        croppedTex.wrapS = THREE.ClampToEdgeWrapping;
        croppedTex.wrapT = THREE.ClampToEdgeWrapping;
        shoeMat.map = croppedTex;
        shoeMat.needsUpdate = true;
      }
    });

    addPickable('shoes', 0.50, 0.28, 0.48, 0.52, -0.01, -1.68, { x: 0.50, y: -0.06, z: -1.36 });
  }

  function buildLeftSide(mats) {
    // 벽시계 (clock) — 5시 50분
    var clockGroup = new THREE.Group();
    clockGroup.position.set(-HALF_W + 0.02, 1.66, -0.35);
    clockGroup.rotation.y = Math.PI / 2;
    scene.add(clockGroup);

    var clockRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.038, 28)), mats.woodDark);
    clockRim.rotation.x = Math.PI / 2;
    clockGroup.add(clockRim);

    var clockFace = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.135, 28)), mats.clockFace);
    clockFace.position.z = 0.021;
    clockGroup.add(clockFace);

    // 5시 50분
    var hourPivot = new THREE.Group();
    hourPivot.position.z = 0.027;
    hourPivot.rotation.z = -((5 + 50 / 60) / 12) * Math.PI * 2;
    var hourHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.011, 0.068, 0.004)), mats.darkMetal);
    hourHand.position.y = 0.025;
    hourPivot.add(hourHand);
    clockGroup.add(hourPivot);

    var minPivot = new THREE.Group();
    minPivot.position.z = 0.031;
    minPivot.rotation.z = -(50 / 60) * Math.PI * 2;
    var minHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.098, 0.004)), mats.darkMetal);
    minHand.position.y = 0.038;
    minPivot.add(minHand);
    clockGroup.add(minPivot);

    clockSecondHand = new THREE.Group();
    clockSecondHand.position.z = 0.035;
    var secHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.004, 0.106, 0.003)), mats.accentRed);
    secHand.position.y = 0.042;
    clockSecondHand.add(secHand);
    clockGroup.add(clockSecondHand);

    addPickable('clock', 0.24, 0.40, 0.40, -1.00, 1.66, -0.35, { x: -0.99, y: 1.42, z: -0.35 });

    // 장식: 왼쪽 벽 현관 구석 우산꽂이 + 우산
    var stand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.075, 0.42, 14, 1, true)), mats.ironFrame);
    stand.position.set(-0.92, ENTRY_FLOOR_Y + 0.21, -1.75);
    scene.add(stand);

    var umbShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.72, 8)), mats.woodDark);
    umbShaft.position.set(-0.92, ENTRY_FLOOR_Y + 0.36, -1.75);
    umbShaft.rotation.z = -0.10;
    scene.add(umbShaft);

    var umbBody = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.044, 0.50, 10)), mats.darkMetal);
    umbBody.position.set(-0.90, ENTRY_FLOOR_Y + 0.31, -1.75);
    umbBody.rotation.z = -0.10;
    scene.add(umbBody);
  }

  function buildLights() {
    var hemi = new THREE.HemisphereLight(0x8395b0, 0x363940, 0.78);
    scene.add(hemi);

    // 유일한 그림자 지는 빛 (뒤쪽 방에서 새어 들어오는 새벽빛)
    var dawnSpot = new THREE.SpotLight(0x96b0d6, 3.9, 7.5, Math.PI / 2.6, 0.72, 1.3);
    dawnSpot.position.set(0, 1.98, 2.55);
    dawnSpot.target.position.set(0, 0.72, -1.20);
    dawnSpot.castShadow = true;
    dawnSpot.shadow.mapSize.set(1024, 1024);
    dawnSpot.shadow.bias = -0.0005;
    dawnSpot.shadow.radius = 2.5;
    scene.add(dawnSpot);
    scene.add(dawnSpot.target);

    // 인터폰 화면 푸르스름한 보조빛 (그림자 없음, 가까운 벽이 하얗게 날리지 않게 거리와 세기 조정)
    intercomLight = new THREE.PointLight(0x9fc2f5, INTERCOM_LIGHT_ON, 2.8, 1.45);
    intercomLight.position.set(0.63, 1.38, -1.72);
    scene.add(intercomLight);

    // 문 아래 틈 복도 바닥 보조빛 (그림자 없음, 문짝 얼룩을 줄이고 바닥에 붙임)
    hallFloorLight = new THREE.PointLight(0xffebc8, HALL_LIGHT_MAX, 2.4, 1.55);
    hallFloorLight.position.set(DOOR_CENTER_X, 0.02, -1.62);
    scene.add(hallFloorLight);

    // 뒤쪽 방 새벽빛 (그림자 없음)
    var bedroomDawnLight = new THREE.PointLight(0x6b8cc0, 1.65, 4.2, 1.5);
    bedroomDawnLight.position.set(0, 1.70, 2.95);
    scene.add(bedroomDawnLight);

    // 휴대폰·신발장 상판 보조빛 (그림자 없음)
    var phoneLight = new THREE.PointLight(0x7cb8ff, 0.38, 1.4, 1.8);
    phoneLight.position.set(0.74, 1.08, -0.42);
    scene.add(phoneLight);

    // 벽시계 가독성 보조빛 (그림자 없음)
    var clockFill = new THREE.PointLight(0x92a2b8, 0.36, 2.4, 1.8);
    clockFill.position.set(-0.55, 1.66, -0.35);
    scene.add(clockFill);
  }

  function applyFov() {
    if (!camera || !canvas) {
      return;
    }
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    var aspect = w / Math.max(1, h);
    camera.aspect = aspect;
    if (aspect < 1) {
      var hfovRad = (58 * Math.PI) / 180;
      var vfovDeg = (2 * Math.atan(Math.tan(hfovRad / 2) / aspect) * 180) / Math.PI;
      camera.fov = clamp(vfovDeg, 58, 102);
    } else {
      camera.fov = 58;
    }
    camera.updateProjectionMatrix();
  }

  function readReducedMotion() {
    if (window.matchMedia) {
      motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotion = !!motionQuery.matches;
      var handler = function (e) {
        reducedMotion = !!e.matches;
        if (reducedMotion) {
          hallAnim = null;
          hallCur = hallTarget;
          applyHallVisuals();
          if (rattleAnim) {
            rattleAnim = null;
            if (frontDoorLeafGroup) {
              frontDoorLeafGroup.position.set(DOOR_HINGE_X, 0, DOOR_Z);
              frontDoorLeafGroup.rotation.set(0, 0, 0);
            }
          }
          if (shadowAnim) {
            var endState = shadowAnim.endState;
            shadowAnim = null;
            if (endState === 'feet') {
              shadowPos = 0;
              shadowVis = 1;
            } else {
              shadowPos = SHADOW_OFF_RIGHT;
              shadowVis = 0;
            }
            redrawGapCanvases();
            applyHallVisuals();
          }
          renderOnce();
        }
      };
      if (motionQuery.addEventListener) {
        motionQuery.addEventListener('change', handler);
      } else if (motionQuery.addListener) {
        motionQuery.addListener(handler);
      }
    }
  }

  function getEffectTime(nowMs) {
    var t = nowMs === undefined ? performance.now() : nowMs;
    if (hiddenPaused && hiddenAt > 0) {
      var curHidden = Math.max(0, t - hiddenAt);
      var excess = curHidden > HIDDEN_TIME_CAP_MS ? (curHidden - HIDDEN_TIME_CAP_MS) : 0;
      return t - hiddenSkippedMs - excess;
    }
    return t - hiddenSkippedMs;
  }

  function handleVisibility() {
    var nowMs = performance.now();
    var wasHidden = hiddenPaused;
    hiddenPaused = !!document.hidden;
    if (hiddenPaused) {
      if (!wasHidden) {
        hiddenAt = nowMs;
      }
      resumeClamp = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      if (wasHidden && hiddenAt > 0) {
        var hiddenDur = Math.max(0, nowMs - hiddenAt);
        if (hiddenDur > HIDDEN_TIME_CAP_MS) {
          hiddenSkippedMs += hiddenDur - HIDDEN_TIME_CAP_MS;
        }
        hiddenAt = 0;
      }
      if (running && !rafId) {
        resumeClamp = true;
        lastTime = nowMs;
        rafId = requestAnimationFrame(tick);
      }
    }
  }

  function init(canvasEl) {
    if (renderer) {
      return true;
    }
    canvas = canvasEl;
    if (!canvas) {
      return false;
    }
    readReducedMotion();

    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch (err) {
      renderer = null;
      return false;
    }

    if (!renderer || !renderer.getContext()) {
      renderer = null;
      return false;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = BASE_EXPOSURE;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070a10);
    scene.fog = new THREE.FogExp2(0x070a10, 0.085);

    camera = new THREE.PerspectiveCamera(64, 1, 0.08, 22);
    camera.rotation.order = 'YXZ';
    curPos = new THREE.Vector3(BASE_POS.x, BASE_POS.y, BASE_POS.z);
    camera.position.copy(curPos);
    camera.rotation.set(curPitch, curYaw, 0);

    raycaster = new THREE.Raycaster();
    pointerNdc = new THREE.Vector2();
    projVec = new THREE.Vector3();
    lookTargetVec = new THREE.Vector3();
    lookMatrix = new THREE.Matrix4();
    lookEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    targetQuat = new THREE.Quaternion();
    upVec = new THREE.Vector3(0, 1, 0);

    var mats = {
      floor: trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.62, metalness: 0.04 })),
      entryTile: trackMat(new THREE.MeshStandardMaterial({ color: 0x35393d, roughness: 0.80, metalness: 0.06 })),
      wall: trackMat(new THREE.MeshStandardMaterial({ color: 0x8d8e90, roughness: 0.92, metalness: 0.0 })),
      backWall: trackMat(new THREE.MeshStandardMaterial({ color: 0x2f3b4d, roughness: 0.94, metalness: 0.0 })),
      ceiling: trackMat(new THREE.MeshStandardMaterial({ color: 0x62666c, roughness: 0.95, metalness: 0.0 })),
      molding: trackMat(new THREE.MeshStandardMaterial({ color: 0x45423d, roughness: 0.78 })),
      woodDark: trackMat(new THREE.MeshStandardMaterial({ color: 0x463425, roughness: 0.68 })),
      woodMid: trackMat(new THREE.MeshStandardMaterial({ color: 0x6e5138, roughness: 0.62 })),
      cabinet: trackMat(new THREE.MeshStandardMaterial({ color: 0x424a48, roughness: 0.62 })),
      cabinetDoor: trackMat(new THREE.MeshStandardMaterial({ color: 0x4b5350, roughness: 0.56 })),
      ironFrame: trackMat(new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.58, metalness: 0.42 })),
      steelDoor: trackMat(new THREE.MeshStandardMaterial({ color: 0x484f57, roughness: 0.52, metalness: 0.45 })),
      metal: trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.30, metalness: 0.85 })),
      darkMetal: trackMat(new THREE.MeshStandardMaterial({ color: 0x16191e, roughness: 0.46, metalness: 0.55 })),
      accentRed: trackMat(new THREE.MeshStandardMaterial({ color: 0x9e3b34, roughness: 0.45 })),
      lampOff: trackMat(new THREE.MeshStandardMaterial({ color: 0x8e9296, roughness: 0.6 })),
      intercomBody: trackMat(new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.42, metalness: 0.25 })),
      intercomBtn: trackMat(new THREE.MeshStandardMaterial({ color: 0x3b414a, roughness: 0.38, metalness: 0.5 })),
      intercomLed: trackMat(new THREE.MeshBasicMaterial({ color: 0x6aa8ff, toneMapped: false })),
      phoneBody: trackMat(new THREE.MeshStandardMaterial({ color: 0x14181e, roughness: 0.32, metalness: 0.68 })),
      phoneScreen: trackMat(new THREE.MeshStandardMaterial({
        map: makePhoneScreenTexture(),
        emissive: 0x7cb0f5,
        emissiveMap: null,
        emissiveIntensity: 0.72,
        roughness: 0.16
      })),
      bill: trackMat(new THREE.MeshStandardMaterial({ map: makeBillTexture(), roughness: 0.84 })),
      notice: trackMat(new THREE.MeshStandardMaterial({ map: makeNoticeTexture(), roughness: 0.86 })),
      tape: trackMat(new THREE.MeshStandardMaterial({ color: 0xc8b998, roughness: 0.74, transparent: true, opacity: 0.85 })),
      clockFace: trackMat(new THREE.MeshStandardMaterial({ map: makeClockFaceTexture(), roughness: 0.68 }))
    };
    mats.phoneScreen.emissiveMap = mats.phoneScreen.map;

    var addRelief = function (mat, opts) {
      return function (tex) {
        if (typeof Surface !== 'undefined' && Surface && Surface.relief) {
          Surface.relief(mat, tex, opts);
        }
      };
    };

    loadArtTexture('floor', { repeatX: 0.65, material: mats.floor, color: 0xffffff, onLoad: addRelief(mats.floor, { bump: 0.8, rough: 1.1 }) });
    loadArtTexture('entry', { repeatX: 0.95, material: mats.entryTile, color: 0xffffff, onLoad: addRelief(mats.entryTile, { bump: 3.5, rough: 1.5 }) });
    loadArtTexture('wall', { repeatX: 0.85, material: mats.wall, color: 0xd8d8da, onLoad: addRelief(mats.wall, { bump: 2.2 }) });
    loadArtTexture('wood', { repeatX: 1.1, material: mats.woodDark, color: 0xa3988e, onLoad: addRelief(mats.woodDark, { bump: 0.9, rough: 1.3 }) });
    loadArtTexture('wood', { repeatX: 1.1, material: mats.woodMid, color: 0xd8cfc4, onLoad: addRelief(mats.woodMid, { bump: 0.9, rough: 1.3 }) });

    var surf = (typeof Surface !== 'undefined' && Surface && Surface.create)
      ? Surface.create({
          THREE: THREE,
          art: (typeof SURFACE_ART !== 'undefined' && SURFACE_ART) ? SURFACE_ART : {},
          anisotropy: renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4,
          onTexture: function (tex) {
            sharedTex.push(tex);
          },
          onReady: renderOnce
        })
      : null;

    if (surf) {
      surf.cover(mats.ceiling, { key: 'ceiling', repeat: 0.75, bump: 1.8, color: 0x7d8188 });
      surf.cover(mats.molding, { key: 'steel', repeat: 1.2, bump: 0.6, color: 0x5a564f });
      surf.cover(mats.ironFrame, { key: 'steel', repeat: 1.6, bump: 1, rough: 0.9, color: 0x3a4048 });
      surf.cover(mats.steelDoor, { key: 'steel', repeat: 1.6, bump: 1, rough: 0.9, color: 0x626a73 });
      surf.cover(mats.cabinet, { key: 'steel', repeat: 1.2, bump: 0.7, color: 0x56605d });
    }

    buildShell(mats);
    buildFrontDoor(mats);
    buildDoorGap();
    buildIntercom(mats);
    buildRightSideAndShoes(mats);
    buildLeftSide(mats);
    buildLights();

    if (surf) {
      surf.projectScene(scene);
    }
    if (typeof BakeView !== 'undefined' && BakeView) {
      BakeView.apply({
        scene: scene,
        renderer: renderer,
        renderOnce: renderOnce,
        floor: mats.floor,
        tile: mats.entryTile,
        bedroom: bedroomPlane,
        screen: intercomScreenTex,
        strip: gapStripMat,
        intercom: intercomLight,
        hall: hallFloorLight,
        hallBase: HALL_LIGHT_MAX
      });
    }

    // 처음 상태
    hiddenPaused = !!document.hidden;
    hiddenAt = hiddenPaused ? performance.now() : 0;
    hiddenSkippedMs = 0;
    hallAnim = null;
    hallCur = 1;
    hallTarget = 1;
    setHall(true);
    setShadow('none');
    setScreen('look', 0);

    resize();
    document.addEventListener('visibilitychange', handleVisibility);
    renderer.render(scene, camera);
    return true;
  }

  function resize() {
    if (!renderer || !canvas) {
      return;
    }
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    applyFov();
  }

  function start() {
    if (!renderer) {
      return;
    }
    running = true;
    if (!hiddenPaused && !rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function stop() {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function setLook(yaw, pitch) {
    targetYaw = yaw;
    targetPitch = clamp(pitch, MIN_PITCH, MAX_PITCH);
    velYaw = 0;
    velPitch = 0;
    if (reducedMotion || !isFocused) {
      curYaw = targetYaw;
      curPitch = targetPitch;
    }
  }

  function addLook(dx, dy) {
    if (isFocused || camAnim) {
      return;
    }
    var sensYaw = 0.0052;
    var sensPitch = 0.0046;
    targetYaw -= dx * sensYaw;
    targetPitch = clamp(targetPitch - dy * sensPitch, MIN_PITCH, MAX_PITCH);
    if (reducedMotion) {
      curYaw = targetYaw;
      curPitch = targetPitch;
      velYaw = 0;
      velPitch = 0;
    } else {
      velYaw = -dx * sensYaw * 0.45;
      velPitch = -dy * sensPitch * 0.45;
    }
  }

  function computeAngles(fromPos, toPos) {
    lookMatrix.lookAt(
      projVec.set(fromPos.x, fromPos.y, fromPos.z),
      lookTargetVec.set(toPos.x, toPos.y, toPos.z),
      upVec
    );
    targetQuat.setFromRotationMatrix(lookMatrix);
    lookEuler.setFromQuaternion(targetQuat, 'YXZ');
    return { yaw: lookEuler.y, pitch: lookEuler.x };
  }

  function shortestAngleDelta(from, to) {
    var diff = (to - from) % (Math.PI * 2);
    if (diff > Math.PI) {
      diff -= Math.PI * 2;
    }
    if (diff < -Math.PI) {
      diff += Math.PI * 2;
    }
    return diff;
  }

  function focus(id) {
    var pose = FOCUS_POSES[id];
    if (!pose || !camera) {
      return;
    }
    if (!isFocused) {
      if (camAnim && camAnim.kind === 'unfocus' && camAnim.returnState) {
        preFocusState = {
          pos: camAnim.returnState.pos.clone(),
          yaw: camAnim.returnState.yaw,
          pitch: camAnim.returnState.pitch
        };
      } else if (camAnim) {
        preFocusState = {
          pos: camAnim.endPos.clone(),
          yaw: camAnim.endYaw,
          pitch: camAnim.endPitch
        };
      } else {
        preFocusState = {
          pos: curPos.clone(),
          yaw: curYaw,
          pitch: curPitch
        };
      }
    }
    isFocused = true;
    focusedId = id;
    velYaw = 0;
    velPitch = 0;

    var angles = computeAngles(pose.pos, pose.look);
    var endYaw = curYaw + shortestAngleDelta(curYaw, angles.yaw);
    var endPitch = clamp(angles.pitch, FOCUS_MIN_PITCH, MAX_PITCH);

    camAnim = {
      kind: 'focus',
      startTime: performance.now(),
      duration: reducedMotion ? 0.01 : 0.5,
      startPos: curPos.clone(),
      endPos: new THREE.Vector3(pose.pos.x, pose.pos.y, pose.pos.z),
      startYaw: curYaw,
      endYaw: endYaw,
      startPitch: curPitch,
      endPitch: endPitch
    };
  }

  function unfocus(keepAngles) {
    if (!camera) {
      return;
    }
    var restoreSaved = keepAngles !== false;
    if (!isFocused && restoreSaved && camAnim && camAnim.kind === 'unfocus') {
      return;
    }
    if (
      !isFocused &&
      restoreSaved &&
      !preFocusState &&
      curPos &&
      Math.hypot(curPos.x - BASE_POS.x, curPos.y - BASE_POS.y, curPos.z - BASE_POS.z) < 0.005
    ) {
      return;
    }
    var saved = restoreSaved ? preFocusState : null;
    preFocusState = null;
    isFocused = false;
    focusedId = null;
    velYaw = 0;
    velPitch = 0;
    var endPos;
    var endYaw;
    var endPitch;
    var returnState;
    if (saved) {
      endPos = saved.pos.clone();
      endYaw = curYaw + shortestAngleDelta(curYaw, saved.yaw);
      endPitch = clamp(saved.pitch, MIN_PITCH, MAX_PITCH);
      returnState = {
        pos: saved.pos.clone(),
        yaw: saved.yaw,
        pitch: endPitch
      };
    } else if (restoreSaved) {
      endPos = new THREE.Vector3(BASE_POS.x, BASE_POS.y, BASE_POS.z);
      endYaw = curYaw;
      endPitch = clamp(curPitch, MIN_PITCH, MAX_PITCH);
      returnState = {
        pos: endPos.clone(),
        yaw: endYaw,
        pitch: endPitch
      };
    } else {
      endPos = new THREE.Vector3(BASE_POS.x, BASE_POS.y, BASE_POS.z);
      endYaw = curYaw + shortestAngleDelta(curYaw, BASE_YAW);
      endPitch = BASE_PITCH;
      returnState = {
        pos: endPos.clone(),
        yaw: BASE_YAW,
        pitch: BASE_PITCH
      };
    }
    targetYaw = endYaw;
    targetPitch = endPitch;
    if (reducedMotion) {
      curPos.copy(endPos);
      curYaw = endYaw;
      curPitch = endPitch;
      camera.position.copy(curPos);
      camera.rotation.set(curPitch, curYaw, 0);
      camAnim = null;
      return;
    }
    camAnim = {
      kind: 'unfocus',
      returnState: returnState,
      startTime: performance.now(),
      duration: 0.5,
      startPos: curPos.clone(),
      endPos: endPos,
      startYaw: curYaw,
      endYaw: endYaw,
      startPitch: curPitch,
      endPitch: endPitch
    };
  }

  function isUnfocusing() {
    if (camAnim && camAnim.kind === 'unfocus') {
      if ((performance.now() - camAnim.startTime) >= camAnim.duration * 1000) {
        curPos.copy(camAnim.endPos);
        curYaw = camAnim.endYaw;
        curPitch = camAnim.endPitch;
        targetYaw = curYaw;
        targetPitch = curPitch;
        if (camera) {
          camera.position.copy(curPos);
          camera.rotation.set(curPitch, curYaw, 0);
        }
        camAnim = null;
        return false;
      }
      return true;
    }
    return false;
  }

  function pick(clientX, clientY) {
    if (!canvas || !camera || !raycaster) {
      return null;
    }
    var rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return null;
    }
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    var hits = raycaster.intersectObjects(pickables, false);
    if (hits.length > 0 && hits[0].object && hits[0].object.userData.pickId) {
      return hits[0].object.userData.pickId;
    }
    return null;
  }

  function screenPosition(id) {
    var anchor = anchors[id];
    if (!anchor || !camera || !canvas) {
      return { x: 0, y: 0, visible: false, distance: 999 };
    }
    projVec.copy(anchor).project(camera);
    var dist = camera.position.distanceTo(anchor);
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    var sx = (projVec.x * 0.5 + 0.5) * w;
    var sy = (-projVec.y * 0.5 + 0.5) * h;
    var visible = projVec.z > -1 && projVec.z < 1 && sx >= 16 && sx <= w - 16 && sy >= 64 && sy <= h - 92;
    return { x: sx, y: sy, visible: visible, distance: dist };
  }

  function setScreen(sheetKey, index) {
    screenKeyCur = sheetKey ? String(sheetKey) : null;
    screenIndexCur = Math.max(0, Math.floor(Number(index) || 0));

    if (!intercomCtx || !intercomScreenTex) {
      return;
    }

    if (!screenKeyCur) {
      intercomCtx.fillStyle = '#05070b';
      intercomCtx.fillRect(0, 0, INTERCOM_W, INTERCOM_H);
      intercomScreenTex.needsUpdate = true;
      if (intercomLight) {
        intercomLight.intensity = 0;
      }
      renderOnce();
      return;
    }

    var reqKey = screenKeyCur;
    var reqIdx = screenIndexCur;
    var sheets = (typeof STORY !== 'undefined' && STORY && STORY.intercom && STORY.intercom.sheets)
      ? STORY.intercom.sheets
      : null;
    var sheetInfo = (sheets && sheets[reqKey]) ? sheets[reqKey] : { cols: 1, rows: 1 };
    var cols = Math.max(1, sheetInfo.cols || 1);
    var rows = Math.max(1, sheetInfo.rows || 1);
    var clampedIdx = clamp(reqIdx, 0, cols * rows - 1);

    var showDarkWait = function () {
      if (screenKeyCur !== reqKey) {
        return;
      }
      intercomCtx.fillStyle = '#0a0e14';
      intercomCtx.fillRect(0, 0, INTERCOM_W, INTERCOM_H);
      intercomScreenTex.needsUpdate = true;
      if (intercomLight) {
        intercomLight.intensity = INTERCOM_LIGHT_DIM;
      }
      renderOnce();
    };

    var hasArt = (typeof ART !== 'undefined' && ART && typeof ART[reqKey] === 'string' && ART[reqKey]);
    if (!hasArt) {
      showDarkWait();
      return;
    }

    var cached = artImageCache[reqKey];
    if (!cached || cached.status !== 'loaded') {
      showDarkWait();
    }

    loadArtTexture(reqKey, {
      imageOnly: true,
      onLoad: function (_tex, img) {
        if (screenKeyCur !== reqKey || screenIndexCur !== reqIdx) {
          return;
        }
        var iw = img.naturalWidth || img.width;
        var ih = img.naturalHeight || img.height;
        if (!iw || !ih) {
          showDarkWait();
          return;
        }
        var col = clampedIdx % cols;
        var row = Math.floor(clampedIdx / cols);
        var cellW = iw / cols;
        var cellH = ih / rows;
        intercomCtx.clearRect(0, 0, INTERCOM_W, INTERCOM_H);
        intercomCtx.drawImage(
          img,
          col * cellW, row * cellH, cellW, cellH,
          0, 0, INTERCOM_W, INTERCOM_H
        );
        intercomScreenTex.needsUpdate = true;
        if (intercomLight) {
          intercomLight.intensity = INTERCOM_LIGHT_ON;
        }
        renderOnce();
      },
      onError: showDarkWait
    });
  }

  function setHall(on) {
    hallTarget = on ? 1 : 0;
    if (reducedMotion || !running) {
      hallAnim = null;
      hallCur = hallTarget;
      applyHallVisuals();
      renderOnce();
      return;
    }
    if (hallAnim && hallAnim.endVal === hallTarget) {
      return;
    }
    var dist = Math.abs(hallTarget - hallCur);
    if (dist <= 0.001) {
      hallAnim = null;
      hallCur = hallTarget;
      applyHallVisuals();
      return;
    }
    hallAnim = {
      startTime: getEffectTime(),
      duration: HALL_DURATION * dist,
      startVal: hallCur,
      endVal: hallTarget
    };
  }

  function setShadow(state) {
    if (state === 'feet') {
      if (reducedMotion) {
        shadowAnim = null;
        shadowPos = 0;
        shadowVis = 1;
        redrawGapCanvases();
        applyHallVisuals();
        renderOnce();
        return;
      }
      var startPos = shadowVis > 0.05 ? shadowPos : SHADOW_OFF_LEFT;
      shadowPos = startPos;
      shadowVis = 1;
      shadowAnim = {
        startTime: getEffectTime(),
        duration: SHADOW_FEET_DURATION,
        startPos: startPos,
        endPos: 0,
        endState: 'feet'
      };
      redrawGapCanvases();
      applyHallVisuals();
      renderOnce();
      return;
    }

    if (state === 'flee') {
      if (reducedMotion) {
        shadowAnim = null;
        shadowPos = SHADOW_OFF_RIGHT;
        shadowVis = 0;
        redrawGapCanvases();
        applyHallVisuals();
        renderOnce();
        return;
      }
      shadowVis = 1;
      shadowAnim = {
        startTime: getEffectTime(),
        duration: SHADOW_FLEE_DURATION,
        startPos: shadowPos,
        endPos: SHADOW_OFF_RIGHT,
        endState: 'flee'
      };
      redrawGapCanvases();
      applyHallVisuals();
      renderOnce();
      return;
    }

    // 'none' 또는 기타 값
    shadowAnim = null;
    shadowPos = SHADOW_OFF_LEFT;
    shadowVis = 0;
    redrawGapCanvases();
    applyHallVisuals();
    renderOnce();
  }

  function rattle(strength) {
    if (reducedMotion || !frontDoorLeafGroup) {
      return;
    }
    var s = strength === undefined ? 1 : Number(strength);
    if (!isFinite(s) || s <= 0) {
      return;
    }
    s = clamp(s, 0.1, 2.0);
    rattleAnim = {
      startTime: getEffectTime(),
      duration: RATTLE_DURATION,
      strength: s,
      startDx: frontDoorLeafGroup.position.x - DOOR_HINGE_X,
      startDz: frontDoorLeafGroup.position.z - DOOR_Z,
      startRy: frontDoorLeafGroup.rotation.y
    };
  }

  function setBlackout(val) {
    blackoutValue = clamp(Number(val) || 0, 0, 1);
    if (canvas) {
      canvas.style.opacity = String(1 - blackoutValue);
    }
    if (renderer) {
      renderer.toneMappingExposure = BASE_EXPOSURE * (1 - blackoutValue * 0.85);
    }
  }

  function setIdleSway(active) {
    idleSway = !!active;
    if (idleSway && camera && curPos) {
      camAnim = null;
      isFocused = false;
      focusedId = null;
      preFocusState = null;
      velYaw = 0;
      velPitch = 0;
      swayTime = 0;
      curPos.set(BASE_POS.x, BASE_POS.y, BASE_POS.z);
      curYaw = BASE_YAW;
      curPitch = BASE_PITCH;
      targetYaw = BASE_YAW;
      targetPitch = BASE_PITCH;
      camera.position.copy(curPos);
      camera.rotation.set(curPitch, curYaw, 0);
    }
  }

  function setOnFrame(fn) {
    onFrameHook = typeof fn === 'function' ? fn : null;
  }

  function tick(now) {
    rafId = 0;
    if (!running || hiddenPaused || !renderer) {
      return;
    }
    var rawDt = Math.max(0, (now - lastTime) / 1000);
    lastTime = now;
    var realDt = resumeClamp ? Math.min(rawDt, 0.25) : rawDt;
    resumeClamp = false;
    var dt = Math.min(realDt, 0.05);
    elapsed += realDt;
    var effectNow = getEffectTime();

    // 문 아래 복도 불빛 전환 (0.25초)
    if (hallAnim) {
      var hElapsed = Math.max(0, (effectNow - hallAnim.startTime) / 1000);
      var ht = hallAnim.duration > 0 ? clamp(hElapsed / hallAnim.duration, 0, 1) : 1;
      hallCur = hallAnim.startVal + (hallAnim.endVal - hallAnim.startVal) * ht;
      if (ht >= 1) {
        hallCur = hallAnim.endVal;
        hallAnim = null;
      }
      applyHallVisuals();
    } else if (hallCur !== hallTarget) {
      hallCur = hallTarget;
      applyHallVisuals();
    }

    // 신발 그림자 이동
    if (shadowAnim) {
      var sElapsed = Math.max(0, (effectNow - shadowAnim.startTime) / 1000);
      var st = shadowAnim.duration > 0 ? clamp(sElapsed / shadowAnim.duration, 0, 1) : 1;
      var sk = shadowAnim.endState === 'feet' ? easeOutCubic(st) : easeInQuad(st);
      shadowPos = shadowAnim.startPos + (shadowAnim.endPos - shadowAnim.startPos) * sk;
      if (st >= 1) {
        var finishedState = shadowAnim.endState;
        shadowAnim = null;
        if (finishedState === 'flee') {
          shadowVis = 0;
        }
      }
      redrawGapCanvases();
      applyHallVisuals();
    }

    // 문짝 덜컹임 (카메라는 움직이지 않음)
    if (rattleAnim && frontDoorLeafGroup) {
      var rElapsed = Math.max(0, (effectNow - rattleAnim.startTime) / 1000);
      var rt = rattleAnim.duration > 0 ? clamp(rElapsed / rattleAnim.duration, 0, 1) : 1;
      if (rt >= 1) {
        rattleAnim = null;
        frontDoorLeafGroup.position.set(DOOR_HINGE_X, 0, DOOR_Z);
        frontDoorLeafGroup.rotation.set(0, 0, 0);
      } else {
        var decay = Math.pow(1 - rt, 1.8) * rattleAnim.strength;
        var carry = Math.exp(-rElapsed * 24);
        var wave = Math.sin(rElapsed * 64);
        var wave2 = Math.sin(rElapsed * 92 + 0.8) - Math.sin(0.8) * carry;
        frontDoorLeafGroup.position.set(
          DOOR_HINGE_X + rattleAnim.startDx * carry + wave2 * 0.0015 * decay,
          0,
          DOOR_Z + rattleAnim.startDz * carry + wave * 0.0055 * decay
        );
        frontDoorLeafGroup.rotation.set(0, rattleAnim.startRy * carry + wave * 0.006 * decay, 0);
      }
    }

    // 카메라 보간 및 둘러보기 관성
    if (camAnim) {
      var camElapsed = (performance.now() - camAnim.startTime) / 1000;
      var t = camAnim.duration > 0 ? clamp(camElapsed / camAnim.duration, 0, 1) : 1;
      var k = easeInOutCubic(t);
      curPos.lerpVectors(camAnim.startPos, camAnim.endPos, k);
      curYaw = camAnim.startYaw + (camAnim.endYaw - camAnim.startYaw) * k;
      curPitch = camAnim.startPitch + (camAnim.endPitch - camAnim.startPitch) * k;
      if (t >= 1) {
        targetYaw = curYaw;
        targetPitch = curPitch;
        camAnim = null;
      }
    } else if (idleSway && !reducedMotion) {
      swayTime += dt;
      curPos.set(BASE_POS.x, BASE_POS.y, BASE_POS.z);
      curYaw = BASE_YAW + Math.sin(swayTime * 0.22) * 0.20;
      curPitch = BASE_PITCH + Math.sin(swayTime * 0.14) * 0.025;
      targetYaw = curYaw;
      targetPitch = curPitch;
    } else if (!reducedMotion) {
      targetYaw += velYaw * dt * 8;
      targetPitch = clamp(targetPitch + velPitch * dt * 8, isFocused ? FOCUS_MIN_PITCH : MIN_PITCH, MAX_PITCH);
      var friction = Math.exp(-7.5 * dt);
      velYaw *= friction;
      velPitch *= friction;
      if (Math.abs(velYaw) < 0.0002) {
        velYaw = 0;
      }
      if (Math.abs(velPitch) < 0.0002) {
        velPitch = 0;
      }
      var follow = 1 - Math.exp(-14 * dt);
      curYaw += (targetYaw - curYaw) * follow;
      curPitch += (targetPitch - curPitch) * follow;
    } else {
      curYaw = targetYaw;
      curPitch = targetPitch;
    }

    camera.position.copy(curPos);
    camera.rotation.set(curPitch, curYaw, 0);

    // 벽시계 초침
    if (clockSecondHand && !reducedMotion) {
      var sec = Math.floor(elapsed) % 60;
      if (sec !== lastClockSec) {
        lastClockSec = sec;
        clockSecondHand.rotation.z = -(sec / 60) * Math.PI * 2;
      }
    }

    renderer.render(scene, camera);

    if (onFrameHook) {
      onFrameHook();
    }

    if (running && !hiddenPaused) {
      rafId = requestAnimationFrame(tick);
    }
  }

  return {
    init: init,
    resize: resize,
    start: start,
    stop: stop,
    setLook: setLook,
    addLook: addLook,
    focus: focus,
    unfocus: unfocus,
    isUnfocusing: isUnfocusing,
    pick: pick,
    screenPosition: screenPosition,
    setBlackout: setBlackout,
    setIdleSway: setIdleSway,
    setOnFrame: setOnFrame,
    setScreen: setScreen,
    setHall: setHall,
    setShadow: setShadow,
    rattle: rattle
  };
})();

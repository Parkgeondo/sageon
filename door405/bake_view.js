// 미리 구운 빛(light_art.js)을 현관의 바닥, 벽, 천장, 문, 신발장에 입힌다.
// 재질은 그대로 두고 셰이더에 두 가지만 끼운다: 구운 빛, 그리고 바닥에 흐리게 비친 현관 풍경.
// 인터폰 화면 빛과 문틈의 복도 불빛은 켜지고 꺼지므로 따로 구워 지금 세기만큼 더한다.
var BakeView = (function () {
  'use strict';

  var REQUIRED_PLANES = ['front', 'back', 'left', 'right', 'floor', 'entry', 'door', 'cabFront'];

  var PARS = [
    '#include <common>',
    'varying vec3 vLit; varying vec3 vLitW;',
    'uniform sampler2D litDay; uniform sampler2D litPol; uniform float litOn; uniform float litGain;',
    'uniform vec3 litScreen; uniform vec3 litHall;',
    'vec3 litBase(vec2 uv) { return texture2D(litDay, uv).rgb * litGain + litScreen * texture2D(litPol, uv).r; }',
    'vec3 litGap(vec2 uv) { return litHall * texture2D(litPol, uv).g; }',
    'vec3 litAt(vec2 uv) { return litBase(uv) + litGap(uv); }'
  ].join('\n');

  var FLOOR_PARS = [
    'uniform sampler2D litRoom; uniform sampler2D litMonitor; uniform sampler2D litStrip; uniform float litHallK; uniform float litScreenK;',
    'uniform vec4 litR[6]; uniform float litGloss;',
    'float litBand(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) * (1.0 - smoothstep(b - s, b + s, x)); }',
    'vec2 litSlab(vec3 o, vec3 r, vec3 a, vec3 b) {',
    '  vec3 t0 = (a - o) / r; vec3 t1 = (b - o) / r; vec3 lo = min(t0, t1); vec3 hi = max(t0, t1);',
    '  float n = max(max(lo.x, lo.y), lo.z); float f = min(min(hi.x, hi.y), hi.z); return (n < f && f > 0.0) ? vec2(max(n, 0.0), f - n) : vec2(-1.0, 0.0);',
    '}',
    'vec3 litWall(vec4 rc, vec2 q) { return litAt(rc.xy + rc.zw * clamp(q, 0.01, 0.99)); }',
    'vec3 litMirror(vec3 o, vec3 r) {',
    '  float sx = (sign(r.x) * 1.05 - o.x) / r.x; float sz = (sign(r.z) * 2.1 - o.z) / r.z; float s = min(sx, sz);',
    '  vec3 h = o + r * s; float b = 0.012 + s * 0.045; vec3 c; float y = (h.y + 0.07) / 2.42; vec3 wall = vec3(0.30, 0.30, 0.31);',
    '  if (sx < sz) {',
    '    c = r.x < 0.0 ? litWall(litR[2], vec2((2.1 - h.z) / 4.2, y)) * wall : litWall(litR[3], vec2((h.z + 2.1) / 4.2, y)) * wall;',
    '  } else if (r.z < 0.0) {',
    '    c = litWall(litR[0], vec2((h.x + 1.05) / 2.1, y)) * wall;',
    '    float w = litBand(h.x, -0.80, 0.12, b) * (1.0 - smoothstep(2.0 - b, 2.0 + b, h.y));',
    '    c = mix(c, litWall(litR[4], vec2((h.x + 0.80) / 0.92, (h.y + 0.04) / 2.04)) * vec3(0.10, 0.10, 0.105), w);',
    '    vec4 g = textureLod(litStrip, vec2((h.x + 0.80) / 0.92, 0.5), 2.0 + s * 2.0);',
    '    c += g.rgb * g.a * litHallK * 2.4 * litBand(h.x, -0.80, 0.12, b) * exp(-pow((h.y + 0.055) / (0.03 + b), 2.0)) * 0.03 / (0.03 + b);',
    '    float e = litBand(h.x, 0.43, 0.83, 0.04 + b) * litBand(h.y, 1.25, 1.55, 0.04 + b);',
    '    c = mix(c, litWall(litR[0], vec2((h.x + 1.05) / 2.1, 0.535)) * wall * 1.3, e);',
    '    vec2 m = vec2((h.x - 0.63) / (0.13 + s * 0.03), (h.y - 1.424) / (0.08 + s * 0.05));',
    '    c += textureLod(litMonitor, vec2(0.5), 9.0).rgb * vec3(0.80, 0.97, 1.25) * litScreenK * 5.0 * exp(-dot(m, m));',
    '  } else {',
    '    c = litWall(litR[1], vec2((1.05 - h.x) / 2.1, h.y / 2.35)) * wall;',
    '    float w = litBand(h.x, -0.45, 0.45, b) * (1.0 - smoothstep(1.99 - b, 1.99 + b, h.y));',
    '    vec3 q = o + r * ((3.54 - o.z) / r.z);',
    '    c = mix(c, textureLod(litRoom, clamp(vec2(0.5 - q.x / 2.4, q.y / 2.35), 0.0, 1.0), 4.5).rgb * vec3(0.10, 0.17, 0.30), w);',
    '  }',
    '  c = mix(c, vec3(0.010, 0.013, 0.020), smoothstep(2.35 - b * 4.0, 2.35 + b * 4.0, h.y));',
    '  vec2 f = litSlab(o, r, vec3(0.713, 0.0, -1.05), vec3(1.05, 0.95, 0.35));',
    '  if (f.x >= 0.0 && f.x < s) { vec3 k = o + r * f.x; c = mix(c, litWall(litR[5], vec2((k.z + 1.03) / 1.36, (k.y - 0.065) / 0.81)) * vec3(0.05, 0.06, 0.065), exp(-f.x * f.x * 1.2) * smoothstep(0.0, 0.22, f.y)); }',
    '  return c;',
    '}'
  ].join('\n');

  // 바닥의 비침: 실시간 전등 점 대신 현관 풍경이 흐리게 비친다
  var FLOOR_ADD = [
    '#include <lights_fragment_end>',
    '{',
    '  vec3 lv = normalize(vLitW - cameraPosition);',
    '  vec3 ln = normalize(mix(vec3(0.0, 1.0, 0.0), inverseTransformDirection(normal, viewMatrix), 0.10));',
    '  vec3 lr = reflect(lv, ln); lr.y = max(lr.y, 0.003); lr += vec3(1e-5);',
    '  float lf = 0.05 + 0.75 * pow(1.0 - clamp(-dot(lv, ln), 0.0, 1.0), 3.0);',
    '  float lg = clamp(1.25 - roughnessFactor * 0.9, 0.25, 1.0);',
    '  float lw = vLit.z * litOn;',
    '  reflectedLight.directSpecular *= mix(1.0, 0.35, lw);',
    '  reflectedLight.indirectSpecular += litMirror(vLitW, lr) * lf * lg * litGloss * lw;',
    '}'
  ].join('\n');

  var current = null;
  var applySerial = 0;

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function isObj(val) {
    return !!(val && typeof val === 'object');
  }

  function isFiniteNum(val) {
    return typeof val === 'number' && isFinite(val);
  }

  function isPosFinite(val) {
    return isFiniteNum(val) && val > 0;
  }

  function isNonEmptyStr(val) {
    return typeof val === 'string' && val.trim().length > 0;
  }

  function isFiniteVec(arr, len) {
    if (!Array.isArray(arr) || arr.length !== len) {
      return false;
    }
    for (var i = 0; i < len; i++) {
      if (!isFiniteNum(arr[i])) {
        return false;
      }
    }
    return true;
  }

  function vecLenSq(arr) {
    return arr[0] * arr[0] + arr[1] * arr[1] + arr[2] * arr[2];
  }

  function isValidPlane(pl) {
    if (!isObj(pl) || Array.isArray(pl)) {
      return false;
    }
    if (!isFiniteVec(pl.o, 3) || !isFiniteVec(pl.u, 3) || !isFiniteVec(pl.v, 3) || !isFiniteVec(pl.rect, 4)) {
      return false;
    }
    if (vecLenSq(pl.u) <= 0 || vecLenSq(pl.v) <= 0) {
      return false;
    }
    var cx = pl.u[1] * pl.v[2] - pl.u[2] * pl.v[1];
    var cy = pl.u[2] * pl.v[0] - pl.u[0] * pl.v[2];
    var cz = pl.u[0] * pl.v[1] - pl.u[1] * pl.v[0];
    return (cx * cx + cy * cy + cz * cz) > 0;
  }

  function hasExactlyOne(str, token) {
    return typeof str === 'string' && str.split(token).length === 2;
  }

  function isDebugOff() {
    var search = (typeof window !== 'undefined' && window && window.location && typeof window.location.search === 'string')
      ? window.location.search
      : '';
    if (!search || typeof URLSearchParams !== 'function') {
      return false;
    }
    try {
      var params = new URLSearchParams(search);
      return params.get('debug') === '1' && params.get('light') === '0';
    } catch (err) {
      return false;
    }
  }

  function isValidThree(THREE) {
    if (!isObj(THREE)) {
      return false;
    }
    if (!isObj(THREE.ShaderChunk) || typeof THREE.ShaderChunk.lights_fragment_begin !== 'string') {
      return false;
    }
    if (
      typeof THREE.DataTexture !== 'function' ||
      typeof THREE.Texture !== 'function' ||
      typeof THREE.Vector3 !== 'function' ||
      typeof THREE.Vector4 !== 'function' ||
      typeof THREE.Color !== 'function' ||
      typeof THREE.Matrix3 !== 'function' ||
      typeof THREE.BufferAttribute !== 'function'
    ) {
      return false;
    }
    if (THREE.SRGBColorSpace === undefined || THREE.LinearFilter === undefined) {
      return false;
    }
    return typeof Image === 'function';
  }

  function isValidArt(art) {
    if (!isObj(art)) {
      return false;
    }
    if (!isNonEmptyStr(art.day) || !isNonEmptyStr(art.pol)) {
      return false;
    }
    if (!isPosFinite(art.scale)) {
      return false;
    }
    if (!Array.isArray(art.polScale) || art.polScale.length !== 2) {
      return false;
    }
    for (var s = 0; s < 2; s++) {
      if (!isPosFinite(art.polScale[s])) {
        return false;
      }
    }
    if (!isObj(art.planes) || Array.isArray(art.planes)) {
      return false;
    }
    for (var i = 0; i < REQUIRED_PLANES.length; i++) {
      if (!hasOwn(art.planes, REQUIRED_PLANES[i])) {
        return false;
      }
    }
    var keys = Object.keys(art.planes);
    for (var k = 0; k < keys.length; k++) {
      if (!isValidPlane(art.planes[keys[k]])) {
        return false;
      }
    }
    return true;
  }

  function isValidLight(light) {
    return isObj(light) && isObj(light.color) && isFiniteNum(light.intensity);
  }

  function isValidOptions(o) {
    if (!isObj(o)) {
      return false;
    }
    if (!isObj(o.scene) || typeof o.scene.traverse !== 'function' || typeof o.scene.updateMatrixWorld !== 'function') {
      return false;
    }
    if (!isObj(o.renderer) || !isObj(o.renderer.debug)) {
      return false;
    }
    if (typeof o.renderOnce !== 'function') {
      return false;
    }
    if (!isObj(o.floor) || !isObj(o.tile) || !isObj(o.screen) || !isObj(o.strip)) {
      return false;
    }
    if (!isObj(o.bedroom) || !isObj(o.bedroom.material)) {
      return false;
    }
    if (!isValidLight(o.intercom) || !isValidLight(o.hall) || !isPosFinite(o.hallBase)) {
      return false;
    }
    return true;
  }

  function buildLightsChunk(THREE) {
    var c = THREE.ShaderChunk.lights_fragment_begin;
    var steps = [
      [
        'IncidentLight directLight;',
        'IncidentLight directLight; float litW = vLit.z * litOn; vec3 litKeep = reflectedLight.directDiffuse;'
      ],
      [
        '#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )',
        'reflectedLight.directDiffuse = mix( reflectedLight.directDiffuse, litKeep, litW ); reflectedLight.directSpecular *= 1.0 - 0.96 * litW;\n#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )'
      ],
      [
        '#if defined( RE_IndirectSpecular )',
        [
          '#if defined( RE_IndirectDiffuse )',
          '\tif ( litW > 0.0 ) {',
          '\t\tvec3 litL = normalize( ( viewMatrix * vec4( 0.1, 1.8, 0.9, 1.0 ) ).xyz - geometryPosition );',
          '\t\tvec3 litG = normalize( ( viewMatrix * vec4( - 0.34, 0.06, - 1.98, 1.0 ) ).xyz - geometryPosition );',
          '\t\tfloat litB = clamp( 1.0 + 0.9 * ( dot( normal, litL ) - dot( nonPerturbedNormal, litL ) ), 0.4, 1.6 );',
          '\t\tfloat litC = clamp( 1.0 + 1.6 * ( dot( normal, litG ) - dot( nonPerturbedNormal, litG ) ), 0.25, 2.2 );',
          '\t\treflectedLight.directDiffuse = mix( reflectedLight.directDiffuse, litKeep, litW );',
          '\t\tirradiance = mix( irradiance, litBase( vLit.xy ) * litB + litGap( vLit.xy ) * litC, litW );',
          '\t}',
          '#endif',
          '#if defined( RE_IndirectSpecular )'
        ].join('\n')
      ]
    ];
    for (var i = 0; i < steps.length; i++) {
      if (!hasExactlyOne(c, steps[i][0])) {
        return null;
      }
      c = c.replace(steps[i][0], steps[i][1]);
    }
    return c;
  }

  function hasStandardAnchors(THREE) {
    var std = (isObj(THREE.ShaderLib) && isObj(THREE.ShaderLib.standard)) ? THREE.ShaderLib.standard : null;
    if (!std || typeof std.vertexShader !== 'string' || typeof std.fragmentShader !== 'string') {
      return false;
    }
    if (!hasExactlyOne(std.vertexShader, '#include <common>')) {
      return false;
    }
    if (!hasExactlyOne(std.vertexShader, '#include <project_vertex>')) {
      return false;
    }
    if (!hasExactlyOne(std.fragmentShader, '#include <common>')) {
      return false;
    }
    if (!hasExactlyOne(std.fragmentShader, '#include <lights_fragment_begin>')) {
      return false;
    }
    if (!hasExactlyOne(std.fragmentShader, '#include <lights_fragment_end>')) {
      return false;
    }
    return true;
  }

  function clearTimerHandle(timer) {
    var clearT = (typeof window !== 'undefined' && window && typeof window.clearTimeout === 'function')
      ? window.clearTimeout
      : clearTimeout;
    if (typeof clearT === 'function') {
      clearT(timer);
    }
  }

  function dispose() {
    var st = current;
    if (!st) {
      return;
    }
    current = null;
    st.disposed = true;

    if (st.recoverTimer !== null) {
      clearTimerHandle(st.recoverTimer);
      st.recoverTimer = null;
    }

    for (var i = 0; i < st.meshes.length; i++) {
      var mesh = st.meshes[i];
      if (mesh && mesh.geometry && typeof mesh.geometry.deleteAttribute === 'function') {
        mesh.geometry.deleteAttribute('lit');
      }
    }

    for (var j = 0; j < st.matRecords.length; j++) {
      var rec = st.matRecords[j];
      var mat = rec.mat;
      if (rec.ownCompile) {
        mat.onBeforeCompile = rec.prevCompile;
      } else {
        delete mat.onBeforeCompile;
      }
      if (rec.ownCacheKey) {
        mat.customProgramCacheKey = rec.prevCacheKey;
      } else {
        delete mat.customProgramCacheKey;
      }
      mat.needsUpdate = true;
    }

    if (st.ownBefore) {
      st.scene.onBeforeRender = st.prevBefore;
    } else {
      delete st.scene.onBeforeRender;
    }

    if (st.ownError) {
      st.renderer.debug.onShaderError = st.prevError;
    } else {
      delete st.renderer.debug.onShaderError;
    }

    for (var t = 0; t < st.textures.length; t++) {
      if (st.textures[t] && typeof st.textures[t].dispose === 'function') {
        st.textures[t].dispose();
      }
    }
  }

  // 각 면의 꼭짓점이 구운 면 위에 있으면 그 자리의 그림 좌표를 적는다. 구운 면이 아니면 0(원래 조명)
  function mark(THREE, mesh, planes, skip) {
    var g = mesh.geometry;
    var pos = g.attributes.position;
    var nor = g.attributes.normal;
    var out = new Float32Array(pos.count * 3);
    var hit = 0;

    if (!skip) {
      var idx = g.index;
      var n = idx ? idx.count : pos.count;
      var p = new THREE.Vector3();
      var q = new THREE.Vector3();
      var d = new THREE.Vector3();
      var nm = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);

      for (var t = 0; t < n; t += 3) {
        for (var k = 0; k < planes.length; k++) {
          var pl = planes[k];
          var uv = [];
          var ok = true;
          for (var j = 0; j < 3 && ok; j++) {
            var i = idx ? idx.getX(t + j) : t + j;
            p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
            q.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
            d.copy(p).sub(pl.o);
            var a = d.dot(pl.u) / pl.uu;
            var b = d.dot(pl.v) / pl.vv;
            ok = Math.abs(d.dot(pl.n)) < 0.013 && q.dot(pl.n) > 0.7 && a > -0.03 && a < 1.03 && b > -0.03 && b < 1.03;
            uv.push(i, pl.r[0] + pl.r[2] * a, pl.r[1] + pl.r[3] * b);
          }
          if (ok) {
            for (var m = 0; m < 9; m += 3) {
              out[uv[m] * 3] = uv[m + 1];
              out[uv[m] * 3 + 1] = uv[m + 2];
              out[uv[m] * 3 + 2] = 1;
            }
            hit++;
            break;
          }
        }
      }
    }

    return { arr: out, hit: hit };
  }

  function apply(o) {
    if (isDebugOff()) {
      return false;
    }

    var art = (typeof LIGHT_ART !== 'undefined') ? LIGHT_ART : null;
    var THREE = (typeof window !== 'undefined' && window && window.THREE) ? window.THREE : null;

    if (!isValidThree(THREE) || !isValidArt(art) || !isValidOptions(o)) {
      return false;
    }

    var code = buildLightsChunk(THREE);
    if (!code || !hasStandardAnchors(THREE)) {
      return false;
    }

    dispose();
    applySerial += 1;
    var serial = applySerial;

    var flat = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    flat.needsUpdate = true;

    var rectVec = function (name) {
      return new THREE.Vector4().fromArray(art.planes[name].rect);
    };

    var U = {
      litDay: { value: flat },
      litPol: { value: flat },
      litOn: { value: 0 },
      litGain: { value: art.scale * 1.3 },
      litScreen: { value: new THREE.Color() },
      litHall: { value: new THREE.Color() },
      litRoom: { value: flat },
      litMonitor: { value: o.screen },
      litStrip: { value: flat },
      litHallK: { value: 1 },
      litScreenK: { value: 1 },
      litGloss: { value: 1.3 },
      litR: { value: [rectVec('front'), rectVec('back'), rectVec('left'), rectVec('right'), rectVec('door'), rectVec('cabFront')] }
    };

    var st = {
      disposed: false,
      scene: o.scene,
      renderer: o.renderer,
      ownBefore: hasOwn(o.scene, 'onBeforeRender'),
      prevBefore: o.scene.onBeforeRender,
      ownError: hasOwn(o.renderer.debug, 'onShaderError'),
      prevError: o.renderer.debug.onShaderError,
      recoverScheduled: false,
      recoverTimer: null,
      meshes: [],
      matRecords: [],
      textures: [flat],
      count: 0
    };
    current = st;

    function scheduleRecover() {
      if (st.disposed || st.recoverScheduled) {
        return;
      }
      st.recoverScheduled = true;
      var setT = (typeof window !== 'undefined' && window && typeof window.setTimeout === 'function')
        ? window.setTimeout
        : setTimeout;
      st.recoverTimer = setT(function () {
        st.recoverTimer = null;
        if (!st.disposed) {
          dispose();
          o.renderOnce();
        }
      }, 0);
    }

    var planeKeys = Object.keys(art.planes);
    var planes = [];
    for (var pk = 0; pk < planeKeys.length; pk++) {
      var a = art.planes[planeKeys[pk]];
      var u = new THREE.Vector3().fromArray(a.u);
      var v = new THREE.Vector3().fromArray(a.v);
      planes.push({
        o: new THREE.Vector3().fromArray(a.o),
        u: u,
        v: v,
        uu: u.lengthSq(),
        vv: v.lengthSq(),
        n: new THREE.Vector3().crossVectors(u, v).normalize(),
        r: a.rect
      });
    }

    o.scene.updateMatrixWorld(true);

    var uses = new Map();
    var list = [];
    o.scene.traverse(function (m) {
      if (!m || !m.isMesh || !m.geometry) {
        return;
      }
      uses.set(m.geometry, (uses.get(m.geometry) || 0) + 1);
      if (
        m.material &&
        m.material.isMeshStandardMaterial &&
        m.geometry.attributes &&
        m.geometry.attributes.position &&
        m.geometry.attributes.normal
      ) {
        list.push(m);
      }
    });

    var mats = [];
    var marks = [];
    var hitCount = 0;
    for (var li = 0; li < list.length; li++) {
      var mesh = list[li];
      var res = mark(THREE, mesh, planes, uses.get(mesh.geometry) > 1);
      marks.push(res);
      if (res.hit) {
        hitCount++;
        if (mats.indexOf(mesh.material) === -1) {
          mats.push(mesh.material);
        }
      }
    }

    for (var mi = 0; mi < list.length; mi++) {
      var target = list[mi];
      if (mats.indexOf(target.material) !== -1 && !target.geometry.attributes.lit) {
        target.geometry.setAttribute('lit', new THREE.BufferAttribute(marks[mi].arr, 3));
        st.meshes.push(target);
      }
    }
    st.count = hitCount;

    var uniformKeys = Object.keys(U);
    for (var ri = 0; ri < mats.length; ri++) {
      (function (m) {
        var isFloor = m === o.floor || m === o.tile;
        var rec = {
          mat: m,
          ownCompile: hasOwn(m, 'onBeforeCompile'),
          prevCompile: m.onBeforeCompile,
          ownCacheKey: hasOwn(m, 'customProgramCacheKey'),
          prevCacheKey: m.customProgramCacheKey
        };
        st.matRecords.push(rec);

        m.onBeforeCompile = function (s, r) {
          if (rec.ownCompile && typeof rec.prevCompile === 'function') {
            rec.prevCompile.call(this, s, r);
          }
          if (!s || !isObj(s.uniforms) || typeof s.vertexShader !== 'string' || typeof s.fragmentShader !== 'string') {
            scheduleRecover();
            return;
          }
          if (
            !hasExactlyOne(s.vertexShader, '#include <common>') ||
            !hasExactlyOne(s.vertexShader, '#include <project_vertex>') ||
            !hasExactlyOne(s.fragmentShader, '#include <common>') ||
            !hasExactlyOne(s.fragmentShader, '#include <lights_fragment_begin>') ||
            (isFloor && !hasExactlyOne(s.fragmentShader, '#include <lights_fragment_end>'))
          ) {
            scheduleRecover();
            return;
          }
          for (var ui = 0; ui < uniformKeys.length; ui++) {
            var uk = uniformKeys[ui];
            s.uniforms[uk] = U[uk];
          }
          s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\nattribute vec3 lit; varying vec3 vLit; varying vec3 vLitW;')
            .replace('#include <project_vertex>', '#include <project_vertex>\nvLit = lit; vLitW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
          s.fragmentShader = s.fragmentShader
            .replace('#include <common>', PARS + (isFloor ? '\n' + FLOOR_PARS : ''))
            .replace('#include <lights_fragment_begin>', code);
          if (isFloor) {
            s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', FLOOR_ADD);
          }
        };

        m.customProgramCacheKey = function () {
          var suffix = (isFloor ? 'lit-floor:' : 'lit:') + serial;
          if (rec.ownCacheKey && typeof rec.prevCacheKey === 'function') {
            return String(rec.prevCacheKey.call(this)) + '|' + suffix;
          }
          if (rec.ownCompile && typeof rec.prevCompile === 'function') {
            return String(rec.prevCompile.toString()) + '|' + suffix;
          }
          return suffix;
        };

        m.needsUpdate = true;
      })(mats[ri]);
    }

    var left = 2;
    var loadImage = function (src, slot) {
      var done = false;
      var img = new Image();
      img.onload = function () {
        if (st.disposed || done) {
          return;
        }
        done = true;
        var tex = new THREE.Texture(img);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        tex.needsUpdate = true;
        st.textures.push(tex);
        slot.value = tex;
        left -= 1;
        if (left === 0) {
          U.litOn.value = 1;
        }
        o.renderOnce();
      };
      img.onerror = function () {
        done = true;
      };
      img.src = src;
    };
    loadImage(art.day, U.litDay);
    loadImage(art.pol, U.litPol);

    o.renderer.debug.onShaderError = function () {
      scheduleRecover();
      if (typeof st.prevError === 'function') {
        st.prevError.apply(this, arguments);
      }
    };

    var SCREEN = 3.2;
    var HALL = 2.2;
    o.scene.onBeforeRender = function () {
      if (typeof st.prevBefore === 'function') {
        st.prevBefore.apply(this, arguments);
      }
      U.litScreen.value.copy(o.intercom.color).multiplyScalar(o.intercom.intensity * art.polScale[0] * SCREEN);
      U.litHall.value.copy(o.hall.color).multiplyScalar(o.hall.intensity * art.polScale[1] * HALL);
      U.litHallK.value = o.hall.intensity / o.hallBase;
      U.litScreenK.value = o.intercom.intensity > 0 ? 1 : 0;
      U.litRoom.value = o.bedroom.material.map || flat;
      U.litStrip.value = o.strip.map || flat;
    };

    return true;
  }

  return { apply: apply, dispose: dispose };
})();

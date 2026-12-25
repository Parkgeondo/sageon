// 미리 구운 빛(light_art.js)을 정류장의 보도, 도로, 연석, 의자, 기둥, 지붕 밑면에 입힌다.
// 재질은 그대로 두고 셰이더에 두 가지만 끼운다: 구운 빛, 그리고 젖은 길에 흐리게 비친 거리 풍경.
// 천장등은 깜빡이고 가까운 가로등은 사람이 가리므로 따로 구워 지금 상태만큼 더한다. 경광등은 원래처럼 실시간이다.
var BakeView = (function () {
  'use strict';

  var REQUIRED_PLANES = ['side', 'near', 'road', 'roof'];

  var PARS = [
    '#include <common>',
    'varying vec3 vLit; varying vec3 vLitW;',
    'uniform sampler2D litDay; uniform sampler2D litPol; uniform float litOn; uniform float litGain;',
    'uniform vec3 litTube; uniform vec3 litLamp; uniform vec4 litNear; uniform float litLive;',
    // 구운 길의 양 끝에서는 원래 조명으로 부드럽게 넘어간다
    'float litWeight() { return min(vLit.z, 1.0) * litOn * smoothstep(-12.0, -9.5, vLitW.x) * (1.0 - smoothstep(15.5, 18.0, vLitW.x)); }',
    // 정류장 둘레의 보도는 더 촘촘히 구운 그림으로 바꿔 읽는다
    'vec4 litSpot() {',
    '  vec2 q = vec2((vLitW.x + 3.4) / 6.8, (3.4 - vLitW.z) / 4.95); vec2 e = smoothstep(vec2(0.0), vec2(0.10), q) * vec2(1.0 - smoothstep(0.90, 1.0, q.x), 1.0);',
    '  return vec4(litNear.xy + litNear.zw * clamp(q, 0.002, 0.998), vLit.z > 1.5 ? e.x * e.y : 0.0, 0.0);',
    '}',
    'vec3 litTex(sampler2D m, vec2 uv, vec4 n) { return mix(texture2D(m, uv).rgb, texture2D(m, n.xy).rgb, n.z); }',
    'vec3 litAt(vec2 uv) { vec3 p = texture2D(litPol, uv).rgb; return texture2D(litDay, uv).rgb * litGain + litTube * p.r + litLamp * p.g; }'
  ].join('\n');

  var GROUND_PARS = [
    'uniform sampler2D litAcross; uniform sampler2D litRowR; uniform sampler2D litRowL; uniform sampler2D litMan;',
    'uniform vec4 litManPos; uniform vec4 litManSize; uniform vec4 litManUv; uniform vec4 litBody[2]; uniform vec4 litCar; uniform vec4 litRoofR; uniform float litGloss; uniform float litTubeK;',
    'float litBand(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) * (1.0 - smoothstep(b - s, b + s, x)); }',
    'float litPost(vec3 o, vec3 r, vec2 p) {',
    '  vec2 d = p - o.xz; float t = dot(d, r.xz) / max(dot(r.xz, r.xz), 1e-4); float h = length(d - r.xz * t); float y = o.y + r.y * t; float b = 0.01 + t * 0.03;',
    '  return t > 0.0 ? (1.0 - smoothstep(0.055 - b * 0.5, 0.055 + b, h)) * (1.0 - smoothstep(2.4, 2.5, y)) * 0.06 / (0.05 + b * 0.6) : 0.0;',
    '}',
    'vec3 litGlow(vec3 o, vec3 r, vec3 l) {',
    '  vec3 d = l - o; float t = max(dot(d, r), 0.1); vec3 p = (d - r * t) / t; vec3 a = normalize(vec3(r.z, 0.0, -r.x) + vec3(1e-4)); float h = dot(p, a); float v = dot(p, p) - h * h;',
    '  return vec3(1.0, 0.50, 0.16) * exp(-h * h / 0.004 - v / 0.05) * 22.0 / (6.0 + t * t * 0.5);',
    '}',
    // 사람이 가까운 가로등을 가린 만큼(움직이면 그림자도 따라간다)
    'float litShade(vec3 p, vec4 b) {',
    '  vec3 d = vec3(1.62, 4.45, -1.65) - p; vec2 q = b.xy - p.xz; float t = clamp(dot(q, d.xz) / max(dot(d.xz, d.xz), 1e-4), 0.0, 1.0); float y = p.y + d.y * t;',
    '  return 1.0 - 0.85 * b.w * (1.0 - smoothstep(0.10, 0.26 + 0.25 * t, length(q - d.xz * t))) * (1.0 - smoothstep(b.z - 0.25, b.z + 0.15, y));',
    '}',
    // 건너편 건물 그림을 위아래로 번지게 읽는다(젖은 길에서는 세로로 늘어져 비친다)
    'vec4 litCity(vec3 h, float s) {',
    '  float l = 3.5 + min(s, 14.0) * 0.12; float e = 0.1 + s * 0.02; vec4 t = vec4(0.0);',
    '  for (int i = 0; i < 3; i++) {',
    '    float y = h.y + 0.02 + (float(i) - 1.0) * (0.10 + s * 0.043); vec4 a = textureLod(litAcross, clamp(vec2(h.x / 17.0 + 0.5, y / 8.84), 0.002, 0.998), l);',
    '    if (abs(h.x) > 8.5 - e) {',
    '      vec4 b = h.x > 0.0 ? textureLod(litRowR, clamp(vec2((h.x - 19.5) / 22.0 + 0.5, y / 11.2), 0.002, 0.998), l) : textureLod(litRowL, clamp(vec2((h.x + 19.5) / 22.0 + 0.5, y / 11.48), 0.002, 0.998), l);',
    '      a = mix(a, b * vec4(vec3(0.92), 1.0), smoothstep(8.5 - e, 8.5 + e, abs(h.x)));',
    '    }',
    '    a.a *= 1.0 - smoothstep(8.6, 11.2, y); t += vec4(a.rgb * a.a, a.a) / 3.0;',
    '  }',
    '  return t * exp(-s * 0.03);',
    '}',
    'vec3 litMirror(vec3 o, vec3 r, vec3 w0) {',
    '  vec3 c = vec3(0.010, 0.014, 0.026); float s = 40.0;',
    '  if (r.z < 0.0) {',
    '    s = (-9.4 - o.z) / r.z; vec4 a = litCity(o + r * s, s); c = c * (1.0 - a.a) + a.rgb * a.rgb * 0.9 + a.rgb * 0.75;',
    '  } else { s = (5.95 - o.z) / max(r.z, 1e-3); c = mix(vec3(0.030, 0.028, 0.024), c, smoothstep(1.6, 3.4, o.y + r.y * s)); }',
    '  c += litGlow(o, w0, vec3(1.62, 4.45, -1.65)) + litGlow(o, w0, vec3(-6.42, 4.45, -1.65)) + litGlow(o, w0, vec3(-9.02, 4.45, -8.7)) + litGlow(o, w0, vec3(8.22, 4.45, -1.65)) + litGlow(o, w0, vec3(15.72, 4.45, -1.65));',
    '  float k = (2.435 - o.y) / w0.y; vec3 p = o + w0 * k; float g = 0.02 + k * 0.03;',
    '  float w = litBand(p.x, -2.18, 2.18, g) * litBand(p.z, -1.10, 1.58, g);',
    '  if (w > 0.0) {',
    '    vec3 u = litAt(litRoofR.xy + litRoofR.zw * clamp(vec2((p.x + 2.15) / 4.3, (p.z + 1.08) / 2.64), 0.01, 0.99)) * vec3(0.05, 0.06, 0.07);',
    '    u = min(u, vec3(0.25)); float z = 0.02 + k * 0.05; u += vec3(0.80, 0.90, 1.0) * 5.0 * litTubeK * litBand(p.x, -1.10, 0.70, 0.04 + k * 0.03) * litBand(p.z, 0.28, 0.42, z) * 0.10 / (0.07 + z); c = mix(c, u, w);',
    '  }',
    '  float q = max(max(litPost(o, r, vec2(-1.94, -0.72)), litPost(o, r, vec2(1.94, -0.72))), max(max(litPost(o, r, vec2(-1.94, 1.40)), litPost(o, r, vec2(1.94, 1.40))), litPost(o, r, vec2(0.0, 1.40))));',
    '  c = mix(c, vec3(0.012, 0.014, 0.018), min(q, 1.0));',
    // 경찰차와 경찰관은 뒤 건물의 비침을 가린다
    '  if (litCar.w > 0.01) {',
    '    vec3 t0 = (vec3(litCar.x - 2.1, 0.05, litCar.y - 0.75) - o) / r; vec3 t1 = (vec3(litCar.x + 2.1, 1.35, litCar.y + 0.75) - o) / r; vec3 lo = min(t0, t1); vec3 hi = max(t0, t1);',
    '    float n = max(max(lo.x, lo.y), lo.z); float f = min(min(hi.x, hi.y), hi.z);',
    '    if (n < f && f > 0.0) c = mix(c, mix(vec3(0.02, 0.022, 0.03), vec3(0.16, 0.18, 0.23), smoothstep(0.25, 0.8, o.y + r.y * max(n, 0.0))), smoothstep(0.0, 0.5, f - max(n, 0.0)));',
    '  }',
    '  if (litBody[1].w > 0.01) {',
    '    vec2 d = litBody[1].xy - o.xz; float t = dot(d, r.xz) / max(dot(r.xz, r.xz), 1e-4); float y = o.y + r.y * t;',
    '    if (t > 0.0) c = mix(c, vec3(0.02, 0.022, 0.028) + vec3(0.05, 0.055, 0.02) * litBand(y, 0.75, 1.25, 0.12), (1.0 - smoothstep(0.16, 0.26 + t * 0.03, length(d - r.xz * t))) * (1.0 - smoothstep(1.55, 1.75, y)));',
    '  }',
    '  if (litManPos.w > 0.01) {',
    '    vec3 n = vec3(litManSize.z, 0.0, litManSize.w); float ms = dot(litManPos.xyz - o, n) / dot(r, n); vec3 m = o + r * ms - litManPos.xyz;',
    '    vec2 e = vec2(dot(m, vec3(n.z, 0.0, -n.x)) / litManSize.x + 0.5, m.y / litManSize.y);',
    '    if (ms > 0.0 && e.x > 0.0 && e.x < 1.0 && e.y > 0.0 && e.y < 1.0) { vec4 a = textureLod(litMan, e * litManUv.xy + litManUv.zw, 1.0 + ms); c = mix(c, a.rgb * 0.35, a.a); }',
    '  }',
    '  return c;',
    '}'
  ].join('\n');

  // 젖은 길의 비침: 실시간 전등 점 대신 건너편 건물, 가로등, 정류장 지붕, 남자가 흐리게 비친다
  var GROUND_ADD = [
    '#include <lights_fragment_end>',
    '{',
    '  float lw = litWeight();',
    '  if (lw > 0.0) {',
    '    vec3 lv = normalize(vLitW - cameraPosition);',
    '    vec3 lb = inverseTransformDirection(normal, viewMatrix); vec3 ln = normalize(mix(vec3(0.0, 1.0, 0.0), lb, 0.22));',
    '    vec3 lr = reflect(lv, ln); lr.y = max(lr.y, 0.003); lr += vec3(1e-5);',
    '    vec3 lq = reflect(lv, normalize(mix(vec3(0.0, 1.0, 0.0), lb, 0.45))); lq.y = max(lq.y, 0.003); lq += vec3(1e-5);',
    '    float lf = 0.04 + 0.75 * pow(1.0 - clamp(-dot(lv, ln), 0.0, 1.0), 3.0);',
    '    float lg = clamp(1.45 - roughnessFactor * 1.25, 0.12, 1.15);',
    '    reflectedLight.indirectSpecular += litMirror(vLitW, lr, lq) * lf * lg * litGloss * lw;',
    '  }',
    '}'
  ].join('\n');

  // 지붕 밑면은 조명을 받지 않는 그림이라, 구운 빛을 그림의 밝기에 곱한다
  var ROOF_ADD = [
    '#include <map_fragment>',
    '{ vec3 lq = litAt(vLit.xy); diffuseColor.rgb *= mix(vec3(1.0), 0.30 + lq * 3.2 / (1.0 + lq * 0.9), vLit.z * litOn); }'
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
    if (!Array.isArray(o.ground) || o.ground.length !== 3) {
      return false;
    }
    for (var gi = 0; gi < 3; gi++) {
      if (!isObj(o.ground[gi]) || o.ground[gi].isMeshStandardMaterial !== true) {
        return false;
      }
    }
    if (o.ground[0] === o.ground[1] || o.ground[0] === o.ground[2] || o.ground[1] === o.ground[2]) {
      return false;
    }
    if (!isObj(o.roof) || o.roof.isMeshBasicMaterial !== true) {
      return false;
    }
    if (
      !isObj(o.pool) || o.pool.isMaterial !== true || !isFiniteNum(o.pool.opacity) ||
      !isObj(o.streak) || o.streak.isMaterial !== true || !isFiniteNum(o.streak.opacity) ||
      o.pool === o.streak
    ) {
      return false;
    }
    if (
      !isObj(o.across) || o.across.isMaterial !== true ||
      !isObj(o.rowR) || o.rowR.isMaterial !== true ||
      !isObj(o.rowL) || o.rowL.isMaterial !== true
    ) {
      return false;
    }
    if (
      !isObj(o.man) ||
      !isObj(o.man.material) ||
      !isObj(o.man.geometry) ||
      typeof o.man.updateWorldMatrix !== 'function' ||
      !isObj(o.man.matrixWorld) ||
      !isObj(o.man.geometry.parameters) ||
      !isPosFinite(o.man.geometry.parameters.width) ||
      !isPosFinite(o.man.geometry.parameters.height)
    ) {
      return false;
    }
    if (!isObj(o.manGroup) || !isObj(o.manGroup.position) || !isObj(o.police) || !isObj(o.car) || !isObj(o.car.position) || !isObj(o.officer) || !isObj(o.officer.position)) {
      return false;
    }
    if (!isValidLight(o.tube) || !isPosFinite(o.tubeBase) || !isValidLight(o.lamp) || !isPosFinite(o.lampBase)) {
      return false;
    }
    if (!isValidLight(o.live) || !isPosFinite(o.live.distance)) {
      return false;
    }
    return true;
  }

  function buildLightsChunk(THREE) {
    var c = THREE.ShaderChunk.lights_fragment_begin;
    var steps = [
      ['IncidentLight directLight;', 'IncidentLight directLight; float litW = litWeight();\n#ifdef LIT_GROUND\n\tfloat litCut = 1.0;\n#else\n\tfloat litCut = 0.0;\n#endif'],
      // 구운 길에서는 실시간 조명을 끄고 경찰차 경광등(거리 값으로 알아본다)만 남긴다.
      // 기둥과 의자는 실시간 반짝임을 남기고 퍼진 빛만 구운 빛으로 바꾼다.
      [
        'getPointLightInfo( pointLight, geometryPosition, directLight );',
        'getPointLightInfo( pointLight, geometryPosition, directLight );\n\t\tdirectLight.color *= abs( pointLight.distance - litLive ) < 0.001 ? 1.0 : 1.0 - litW * litCut;'
      ],
      [
        'getSpotLightInfo( spotLight, geometryPosition, directLight );',
        'getSpotLightInfo( spotLight, geometryPosition, directLight );\n\t\tdirectLight.color *= 1.0 - litW * litCut;\n\t\tdirectLight.visible = directLight.visible && litW * litCut < 0.999;'
      ],
      [
        'getDirectionalLightInfo( directionalLight, directLight );',
        'getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= 1.0 - litW * litCut;'
      ],
      [
        '#if defined( RE_IndirectSpecular )',
        [
          '#if defined( RE_IndirectDiffuse )',
          '\tif ( litW > 0.0 ) {',
          '\t\tvec4 litN = litSpot(); vec3 litP = litTex( litPol, vLit.xy, litN );',
          '\t\tvec3 litA = normalize( ( viewMatrix * vec4( - 0.2, 2.4, 0.35, 1.0 ) ).xyz - geometryPosition );',
          '\t\tvec3 litB = normalize( ( viewMatrix * vec4( 1.62, 4.45, - 1.65, 1.0 ) ).xyz - geometryPosition );',
          '\t\tfloat litC = clamp( 1.0 + 1.1 * ( dot( normal, litA ) - dot( nonPerturbedNormal, litA ) ), 0.3, 1.8 );',
          '\t\tfloat litD = clamp( 1.0 + 1.3 * ( dot( normal, litB ) - dot( nonPerturbedNormal, litB ) ), 0.25, 2.0 );',
          '\t\tfloat litE = clamp( 1.0 + 0.7 * ( dot( normal, nonPerturbedNormal ) - 1.0 ), 0.5, 1.0 );',
          '\t\t#ifdef LIT_GROUND',
          '\t\tlitP.g *= litShade( vLitW, litBody[ 0 ] ) * litShade( vLitW, litBody[ 1 ] );',
          '\t\t#else',
          '\t\treflectedLight.directDiffuse *= 1.0 - litW; reflectedLight.directSpecular *= 1.0 - 0.45 * litW;',
          '\t\t#endif',
          '\t\tirradiance = mix( irradiance, litTex( litDay, vLit.xy, litN ) * litGain * litE + litTube * litP.r * litC + litLamp * litP.g * litD, litW );',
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
    var basic = isObj(THREE.ShaderLib.basic) ? THREE.ShaderLib.basic : null;
    if (!basic || typeof basic.vertexShader !== 'string' || typeof basic.fragmentShader !== 'string') {
      return false;
    }
    return hasExactlyOne(basic.vertexShader, '#include <common>') &&
      hasExactlyOne(basic.vertexShader, '#include <project_vertex>') &&
      hasExactlyOne(basic.fragmentShader, '#include <common>') &&
      hasExactlyOne(basic.fragmentShader, '#include <map_fragment>');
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

    for (var c = 0; c < st.clones.length; c++) {
      st.clones[c].mesh.geometry = st.clones[c].from;
      st.clones[c].copy.dispose();
    }

    for (var f = 0; f < st.fades.length; f++) {
      st.fades[f].mat.opacity = st.fades[f].from;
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
  function mark(THREE, mesh, planes) {
    var g = mesh.geometry;
    var pos = g.attributes.position;
    var nor = g.attributes.normal;
    var out = new Float32Array(pos.count * 3);
    var hit = 0;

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
          ok = Math.abs(d.dot(pl.n)) < 0.013 && q.dot(pl.n) > 0.7 && (pl.wide || (a > -0.03 && a < 1.03)) && b > -0.03 && b < pl.far;
          uv.push(i, pl.r[0] + pl.r[2] * a, pl.r[1] + pl.r[3] * b);
        }
        if (ok) {
          for (var m = 0; m < 9; m += 3) {
            out[uv[m] * 3] = uv[m + 1];
            out[uv[m] * 3 + 1] = uv[m + 2];
            out[uv[m] * 3 + 2] = pl.kind;
          }
          hit++;
          break;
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
      litGain: { value: art.scale },
      litTube: { value: new THREE.Color() },
      litLamp: { value: new THREE.Color() },
      litTubeK: { value: 1 },
      litLive: { value: o.live.distance },
      litNear: { value: rectVec('near') },
      litRoofR: { value: rectVec('roof') },
      litAcross: { value: flat },
      litRowR: { value: flat },
      litRowL: { value: flat },
      litMan: { value: flat },
      litManPos: { value: new THREE.Vector4() },
      litManSize: { value: new THREE.Vector4(1, 1, 0, 1) },
      litManUv: { value: new THREE.Vector4(1, 1, 0, 0) },
      litBody: { value: [new THREE.Vector4(), new THREE.Vector4()] },
      litCar: { value: new THREE.Vector4() },
      litGloss: { value: 1.6 }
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
      clones: [],
      fades: [],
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
      if (planeKeys[pk] === 'near') {
        continue;
      }
      planes.push({
        o: new THREE.Vector3().fromArray(a.o),
        u: u,
        v: v,
        uu: u.lengthSq(),
        vv: v.lengthSq(),
        n: new THREE.Vector3().crossVectors(u, v).normalize(),
        r: a.rect,
        wide: a.wide === true,
        far: isPosFinite(a.far) ? a.far : 1.03,
        kind: planeKeys[pk] === 'side' ? 2 : 1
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
        (m.material.isMeshStandardMaterial || m.material === o.roof) &&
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
      var res = mark(THREE, mesh, planes);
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
      if (mats.indexOf(target.material) !== -1) {
        if (uses.get(target.geometry) > 1) {
          var copy = target.geometry.clone();
          st.clones.push({ mesh: target, from: target.geometry, copy: copy });
          target.geometry = copy;
        }
        target.geometry.setAttribute('lit', new THREE.BufferAttribute(marks[mi].arr, 3));
        st.meshes.push(target);
      }
    }
    st.count = hitCount;

    var uniformKeys = Object.keys(U);
    for (var ri = 0; ri < mats.length; ri++) {
      (function (m) {
        var isGround = o.ground.indexOf(m) !== -1;
        var isRoof = m === o.roof;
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
            !hasExactlyOne(s.fragmentShader, isRoof ? '#include <map_fragment>' : '#include <lights_fragment_begin>') ||
            (isGround && !hasExactlyOne(s.fragmentShader, '#include <lights_fragment_end>'))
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
            .replace('#include <common>', PARS + (isGround ? '\n#define LIT_GROUND\n' + GROUND_PARS : ''))
            .replace(isRoof ? '#include <map_fragment>' : '#include <lights_fragment_begin>', isRoof ? ROOF_ADD : code);
          if (isGround) {
            s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', GROUND_ADD);
          }
        };

        m.customProgramCacheKey = function () {
          var suffix = (isGround ? 'lit-ground:' : isRoof ? 'lit-roof:' : 'lit:') + serial;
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

    var fade = function (mat, k) {
      st.fades.push({ mat: mat, from: mat.opacity });
      mat.opacity *= k;
    };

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
          // 바닥에 덧댄 가짜 불빛은 구운 빛과 겹치지 않게 옅게 한다
          fade(o.pool, 0.22);
          fade(o.streak, 0.45);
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

    var q = new THREE.Vector3();
    var z = new THREE.Vector3();
    o.scene.onBeforeRender = function () {
      if (typeof st.prevBefore === 'function') {
        st.prevBefore.apply(this, arguments);
      }
      U.litTubeK.value = o.tube.intensity / o.tubeBase;
      U.litTube.value.copy(o.tube.color).multiplyScalar(U.litTubeK.value * art.polScale[0]);
      U.litLamp.value.copy(o.lamp.color).multiplyScalar(o.lamp.intensity / o.lampBase * art.polScale[1]);
      U.litAcross.value = o.across.map || flat;
      U.litRowR.value = o.rowR.map || flat;
      U.litRowL.value = o.rowL.map || flat;

      var m = o.man;
      var t = m.material.map;
      var on = !!(t && t.image && o.manGroup.visible);
      var p = o.manGroup.position;
      U.litBody.value[0].set(p.x, p.z, p.y + 1.78, on ? 1 : 0);
      p = o.officer.position;
      U.litBody.value[1].set(p.x, p.z, p.y + 1.80, o.police.visible && o.officer.visible ? 1 : 0);
      p = o.car.position;
      U.litCar.value.set(p.x, p.z, 0, o.police.visible ? 1 : 0);
      U.litManPos.value.w = on ? 1 : 0;
      if (on) {
        m.updateWorldMatrix(true, false);
        q.setFromMatrixPosition(m.matrixWorld);
        z.setFromMatrixColumn(m.matrixWorld, 2);
        U.litMan.value = t;
        U.litManPos.value.set(q.x, q.y - m.geometry.parameters.height / 2, q.z, 1);
        U.litManSize.value.set(m.geometry.parameters.width, m.geometry.parameters.height, z.x, z.z);
        U.litManUv.value.set(t.repeat.x, t.repeat.y, t.offset.x, t.offset.y);
      }
    };

    return true;
  }

  return { apply: apply, dispose: dispose };
})();

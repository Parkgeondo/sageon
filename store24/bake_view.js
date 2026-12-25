// 미리 구운 빛(light_art.js)을 벽, 바닥, 천장, 계산대에 입히고 바닥과 계산대 윗면에 비침을 더한다.
// 비침은 바라보는 방향으로 방(벽 네 장, 형광등, 계산대, 사람)을 되짚어 그린다. 빛 자체는 다시 계산하지 않는다.
var BakeView = (function () {
  'use strict';

  var W = 6.2, D = 5.2, H = 2.66;
  var REQUIRED_KEYS = [
    'floor', 'ceiling', 'back', 'shelves', 'fridge',
    'counterIn', 'counterOut', 'counterR', 'counterL', 'counterTop'
  ];

  var VERT = [
    'varying vec2 vUv; varying vec3 vW;',
    'void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }'
  ].join('\n');

  var LIT = [
    'varying vec2 vUv; varying vec3 vW;',
    'uniform sampler2D map; uniform sampler2D day; uniform sampler2D pol;',
    'uniform vec4 mapT; uniform vec4 litT; uniform vec3 tint; uniform float gain; uniform float keep;',
    'uniform float dayK; uniform float con; uniform vec3 red; uniform vec3 blue; uniform float polK;',
    'vec3 lightAt(vec2 uv) {',
    '  vec2 q = uv * litT.xy + litT.zw;',
    '  vec3 d = texture2D(day, q).rgb * gain; float l = dot(d, vec3(0.333)); d = mix(vec3(l), d, 0.35) * vec3(0.995, 1.0, 1.01) * pow(max(l, 0.001), 0.55);',
    '  vec2 p = texture2D(pol, q).rg * polK;',
    '  return mix(d, vec3(1.0), keep) * dayK + red * p.r + blue * p.g;',
    '}'
  ].join('\n');

  var FRAG = LIT + [
    '',
    'void main() {',
    '  vec3 a = texture2D(map, vUv * mapT.xy + mapT.zw).rgb;',
    '  a = pow(a / 0.8, vec3(con)) * 0.8 * tint;',
    '  gl_FragColor = vec4(a * lightAt(vUv), 1.0);',
    '  #include <tonemapping_fragment>',
    '  #include <colorspace_fragment>',
    '}'
  ].join('\n');

  // 비침: 바닥(FLOOR)과 계산대 윗면이 같이 쓴다
  var SHINY = LIT + [
    '',
    'uniform sampler2D tFront; uniform sampler2D tBack; uniform sampler2D tShelves; uniform sampler2D tFridge;',
    'uniform sampler2D tP0; uniform sampler2D tP1; uniform sampler2D tP2;',
    'uniform vec4 pPos[3]; uniform vec4 pSize[3]; uniform vec4 pUv[3];',
    'uniform float gloss; uniform float rough; uniform float tile; uniform float lampK;',
    'float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
    'vec4 person(sampler2D t, vec4 pos, vec4 size, vec4 st, vec3 o, vec3 r, float k) {',
    '  if (pos.w < 0.01) return vec4(0.0);',
    '  vec3 n = vec3(size.z, 0.0, size.w);',
    '  float dn = dot(r, n); if (abs(dn) < 1e-4) return vec4(0.0);',
    '  float s = dot(pos.xyz - o, n) / dn; if (s < 0.0) return vec4(0.0);',
    '  vec3 h = o + r * s - pos.xyz;',
    '  vec2 uv = vec2(dot(h, vec3(n.z, 0.0, -n.x)) / size.x + 0.5, h.y / size.y);',
    '  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);',
    '  vec4 c = textureLod(t, uv * st.xy + st.zw, 1.0 + s * k);',
    '  return vec4(c.rgb, c.a * pos.w);',
    '}',
    'float lamp(vec3 o, vec3 r, float z, float k) {',
    '  float s = (2.615 - o.y) / max(r.y, 1e-3); vec2 h = o.xz + r.xz * s - vec2(0.0, z);',
    '  float b = 0.05 + s * k; vec2 e = vec2(0.74, 0.05);',
    '  vec2 a = smoothstep(-e - b, -e + b, h) - smoothstep(e - b, e + b, h);',
    '  return a.x * a.y * min(1.0, 0.10 / b + 0.25);',
    '}',
    'vec3 roomAt(vec3 o, vec3 r) {',
    '  float k = rough;',
    '  float sx = (sign(r.x) * 3.1 - o.x) / r.x; float sz = (sign(r.z) * 2.6 - o.z) / r.z; float s = min(sx, sz);',
    '  vec3 h = o + r * s; vec3 c; float lod = 0.6 + s * k * 0.8;',
    '  float v = h.y / 2.66;',
    '  if (sx < sz) {',
    '    c = r.x < 0.0 ? textureLod(tShelves, vec2(0.5 - h.z / 5.2, v), lod).rgb * 0.62 : textureLod(tFridge, vec2(0.5 + h.z / 5.2, v), lod).rgb * 1.15;',
    '  } else {',
    '    c = r.z < 0.0 ? textureLod(tFront, vec2(0.5 + h.x / 6.2, v), lod).rgb * 0.55 : textureLod(tBack, vec2(0.5 - h.x / 6.2, v), lod).rgb * 0.62;',
    '  }',
    '  if (v > 1.0) c = vec3(0.24);',
    '#ifdef FLOOR',
    '  vec3 t0 = (vec3(-1.5, 0.0, 0.05) - o) / r; vec3 t1 = (vec3(1.5, 0.92, 0.5) - o) / r;',
    '  vec3 lo = min(t0, t1); vec3 hi = max(t0, t1); float n = max(max(lo.x, lo.y), lo.z); float f = min(min(hi.x, hi.y), hi.z);',
    '  float block = (n < f && f > 0.0) ? 1.0 : 0.0;',
    '  c = mix(c, vec3(0.022), block);',
    '#else',
    '  float block = 0.0;',
    '#endif',
    '  vec4 p = person(tP0, pPos[0], pSize[0], pUv[0], o, r, k * 1.6); c = mix(c, p.rgb * 0.85, p.a);',
    '  p = person(tP1, pPos[1], pSize[1], pUv[1], o, r, k * 1.6); c = mix(c, p.rgb * 0.85, p.a);',
    '  p = person(tP2, pPos[2], pSize[2], pUv[2], o, r, k * 1.6); c = mix(c, p.rgb * 0.85, p.a);',
    '  c *= mix(0.25, 1.0, dayK);',
    '  c += (lamp(o, r, -1.0, k * 0.035) + lamp(o, r, 0.85, k * 0.035)) * lampK * dayK * (1.0 - block) * vec3(0.95, 0.98, 1.0);',
    '  return c;',
    '}',
    'void main() {',
    '  vec2 mu = vUv * mapT.xy + mapT.zw;',
    '  vec3 a = texture2D(map, mu).rgb;',
    '  vec3 v = normalize(vW - cameraPosition);',
    '  vec2 id = floor(mu * tile); vec3 n = vec3((hash(id) - 0.5) * 0.010, 1.0, (hash(id + 7.0) - 0.5) * 0.010);',
    '  n = tile > 0.0 ? normalize(n) : vec3(0.0, 1.0, 0.0);',
    '  float cosv = clamp(-dot(v, n), 0.0, 1.0);',
    '  float fres = 0.085 + 0.85 * pow(1.0 - cosv, 3.0);',
    '  float lum = dot(a, vec3(0.333));',
    '  float wear = tile > 0.0 ? smoothstep(0.10, 0.50, lum) * (0.80 + 0.30 * hash(id + 3.0)) : 1.0;',
    '  vec3 r = reflect(v, n); r.y = max(r.y, 0.002);',
    '  vec3 c = a * tint * lightAt(vUv) * (1.0 - fres * 0.5);',
    '#ifdef FLOOR',
    '  for (int i = 0; i < 3; i++) { vec2 e = (vW.xz - pPos[i].xz - vec2(0.0, -0.05)) / vec2(0.34, 0.20); c *= 1.0 - 0.55 * pPos[i].w * exp(-dot(e, e)); }',
    '#endif',
    '  c += roomAt(vW, r) * fres * gloss * wear;',
    '  gl_FragColor = vec4(c, 1.0);',
    '  #include <tonemapping_fragment>',
    '  #include <colorspace_fragment>',
    '}'
  ].join('\n');

  var current = null;

  function setTimer(fn, ms) {
    if (typeof window !== 'undefined' && typeof window.setTimeout === 'function') {
      return window.setTimeout(fn, ms);
    }
    return setTimeout(fn, ms);
  }

  function clearTimer(id) {
    if (typeof window !== 'undefined' && typeof window.clearTimeout === 'function') {
      window.clearTimeout(id);
      return;
    }
    clearTimeout(id);
  }

  function hasRequiredArt(art) {
    if (!art || typeof art !== 'object') {
      return false;
    }
    for (var i = 0; i < REQUIRED_KEYS.length; i++) {
      var item = art[REQUIRED_KEYS[i]];
      if (!item || typeof item !== 'object') {
        return false;
      }
      if (typeof item.day !== 'string' || item.day.length === 0) {
        return false;
      }
      if (typeof item.pol !== 'string' || item.pol.length === 0) {
        return false;
      }
      if (typeof item.scale !== 'number' || !isFinite(item.scale) || item.scale <= 0) {
        return false;
      }
      if (typeof item.polScale !== 'number' || !isFinite(item.polScale) || item.polScale <= 0) {
        return false;
      }
    }
    return true;
  }

  function hasRequiredArgs(o) {
    if (!o || typeof o !== 'object') {
      return false;
    }
    if (!o.scene || typeof o.scene.traverse !== 'function') {
      return false;
    }
    var m = o.mats;
    if (!m || !m.front || !m.back || !m.shelves || !m.fridge || !m.floor || !m.ceiling) {
      return false;
    }
    if (!o.guest || !o.man || !o.officer) {
      return false;
    }
    if (!o.lamps || !o.lamps.length || !o.lamps[0]) {
      return false;
    }
    if (typeof o.lampBase !== 'number' || !isFinite(o.lampBase) || o.lampBase <= 0) {
      return false;
    }
    if (!o.red || !o.blue) {
      return false;
    }
    if (!o.renderer || typeof o.renderer !== 'object') {
      return false;
    }
    if (!o.renderer.debug || typeof o.renderer.debug !== 'object') {
      return false;
    }
    if (typeof o.renderOnce !== 'function') {
      return false;
    }
    return true;
  }

  function dispose() {
    if (!current) {
      return;
    }
    var st = current;
    current = null;
    st.disposed = true;

    if (st.shaderErrorTimer !== null) {
      clearTimer(st.shaderErrorTimer);
      st.shaderErrorTimer = null;
    }

    for (var i = 0; i < st.savedMeshes.length; i++) {
      var saved = st.savedMeshes[i];
      saved.mesh.material = saved.material;
    }
    st.savedMeshes.length = 0;

    if (st.hadOwnOnBeforeRender) {
      st.scene.onBeforeRender = st.prevOnBeforeRender;
    } else {
      delete st.scene.onBeforeRender;
    }

    if (st.hadOwnOnShaderError) {
      st.renderer.debug.onShaderError = st.prevOnShaderError;
    } else {
      delete st.renderer.debug.onShaderError;
    }

    var cacheKeys = Object.keys(st.imageCache);
    for (var c = 0; c < cacheKeys.length; c++) {
      st.imageCache[cacheKeys[c]].slots.length = 0;
    }

    for (var mi = 0; mi < st.materials.length; mi++) {
      if (st.materials[mi] && typeof st.materials[mi].dispose === 'function') {
        st.materials[mi].dispose();
      }
    }
    st.materials.length = 0;

    for (var ti = 0; ti < st.textures.length; ti++) {
      if (st.textures[ti] && typeof st.textures[ti].dispose === 'function') {
        st.textures[ti].dispose();
      }
    }
    st.textures.length = 0;
  }

  function apply(o) {
    if (typeof window !== 'undefined' && window.location && typeof window.location.search === 'string') {
      var params = new URLSearchParams(window.location.search);
      if (params.get('debug') === '1' && params.get('light') === '0') {
        return false;
      }
    }
    if (!hasRequiredArgs(o)) {
      return false;
    }
    var art = (typeof LIGHT_ART !== 'undefined' && LIGHT_ART) ? LIGHT_ART : (o.LIGHT_ART || null);
    if (!hasRequiredArt(art)) {
      return false;
    }
    var THREE = o.THREE || (typeof window !== 'undefined' && window.THREE) || (typeof globalThis !== 'undefined' && globalThis.THREE);
    if (!THREE) {
      return false;
    }

    if (current) {
      dispose();
    }

    var renderOnce = o.renderOnce;

    var white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    white.needsUpdate = true;
    // 구운 그림을 다 받기 전에 쓰는 고른 빛(까맣게 보이지 않게)
    var plain = new THREE.DataTexture(new Uint8Array([190, 190, 190, 255]), 1, 1);
    plain.colorSpace = THREE.SRGBColorSpace;
    plain.needsUpdate = true;
    var none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    none.needsUpdate = true;

    var st = {
      disposed: false,
      scene: o.scene,
      hadOwnOnBeforeRender: Object.prototype.hasOwnProperty.call(o.scene, 'onBeforeRender'),
      prevOnBeforeRender: o.scene.onBeforeRender,
      renderer: o.renderer,
      hadOwnOnShaderError: Object.prototype.hasOwnProperty.call(o.renderer.debug, 'onShaderError'),
      prevOnShaderError: o.renderer.debug.onShaderError,
      shaderErrorTimer: null,
      shaderErrorTriggered: false,
      savedMeshes: [],
      materials: [],
      textures: [white, plain, none],
      imageCache: {}
    };
    current = st;

    var shared = {
      dayK: { value: 1 },
      red: { value: new THREE.Color(0, 0, 0) },
      blue: { value: new THREE.Color(0, 0, 0) }
    };
    var all = st.materials;

    // 같은 그림은 한 번만 불러 여러 재질이 함께 쓴다.
    function loadShared(src, srgb, slot) {
      var cacheKey = (srgb ? '1|' : '0|') + src;
      var entry = st.imageCache[cacheKey];
      if (entry) {
        if (entry.ready) {
          slot.value = entry.tex;
        } else if (!entry.failed) {
          entry.slots.push(slot);
        }
        return;
      }
      entry = { tex: null, ready: false, failed: false, slots: [slot] };
      st.imageCache[cacheKey] = entry;
      if (typeof Image === 'undefined') {
        entry.failed = true;
        entry.slots.length = 0;
        return;
      }
      var img = new Image();
      img.onload = function () {
        if (st.disposed || entry.ready || entry.failed) {
          return;
        }
        var t = new THREE.Texture();
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        t.image = img;
        t.needsUpdate = true;
        st.textures.push(t);
        entry.tex = t;
        entry.ready = true;
        for (var i = 0; i < entry.slots.length; i++) {
          entry.slots[i].value = t;
        }
        entry.slots.length = 0;
        renderOnce();
      };
      img.onerror = function () {
        if (st.disposed) {
          return;
        }
        entry.failed = true;
        entry.slots.length = 0;
      };
      img.src = src;
    }

    function make(key, src, opt) {
      var L = art[key];
      var u = {
        map: { value: white }, day: { value: plain }, pol: { value: none },
        mapT: { value: new THREE.Vector4(1, 1, 0, 0) }, litT: { value: new THREE.Vector4(1, 1, 0, 0) },
        tint: { value: new THREE.Color(opt.tint === undefined ? 0xffffff : opt.tint) },
        gain: { value: L.scale * opt.gain }, keep: { value: opt.keep || 0 }, con: { value: opt.con || 1 }, polK: { value: L.polScale * (opt.pol || 1) },
        dayK: shared.dayK, red: shared.red, blue: shared.blue
      };
      loadShared(L.day, true, u.day);
      loadShared(L.pol, true, u.pol);
      if (opt.litT) { u.litT.value.fromArray(opt.litT); }
      if (opt.more) {
        var moreKeys = Object.keys(opt.more);
        for (var i = 0; i < moreKeys.length; i++) {
          u[moreKeys[i]] = opt.more[moreKeys[i]];
        }
      }
      var m = new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: VERT,
        fragmentShader: opt.shiny ? SHINY : FRAG,
        defines: opt.floor ? { FLOOR: 1 } : {}
      });
      m.userData.source = src;
      all.push(m);
      return m;
    }

    var mats = o.mats;
    var people = [o.guest, o.man, o.officer];
    var pPosArr = [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()];
    var pSizeArr = [new THREE.Vector4(1, 1, 0, 1), new THREE.Vector4(1, 1, 0, 1), new THREE.Vector4(1, 1, 0, 1)];
    var pUvArr = [new THREE.Vector4(1, 1, 0, 0), new THREE.Vector4(1, 1, 0, 0), new THREE.Vector4(1, 1, 0, 0)];
    var room = {
      tFront: { value: white }, tBack: { value: white }, tShelves: { value: white }, tFridge: { value: white },
      tP0: { value: white }, tP1: { value: white }, tP2: { value: white },
      pPos: { value: pPosArr },
      pSize: { value: pSizeArr },
      pUv: { value: pUvArr }
    };
    var personTexSlots = [room.tP0, room.tP1, room.tP2];

    function shiny(more) {
      var merged = {};
      var rKeys = Object.keys(room);
      for (var i = 0; i < rKeys.length; i++) {
        merged[rKeys[i]] = room[rKeys[i]];
      }
      var mKeys = Object.keys(more);
      for (var j = 0; j < mKeys.length; j++) {
        merged[mKeys[j]] = more[mKeys[j]];
      }
      return merged;
    }

    var swapKeys = [mats.back, mats.shelves, mats.fridge, mats.ceiling, mats.floor];
    var swapVals = [
      make('back', mats.back, { gain: 5.3, keep: 0.15, pol: 0.5, tint: 0xeeedea }),
      make('shelves', mats.shelves, { gain: 7.6, keep: 0.15, pol: 0.4, tint: 0xeeedea }),
      make('fridge', mats.fridge, { gain: 7.8, keep: 0.25, pol: 0.4, tint: 0xffffff }),
      make('ceiling', mats.ceiling, { gain: 3.6, con: 2.2, pol: 0.35, tint: 0xd8d8d6 }),
      make('floor', mats.floor, {
        gain: 3.7, pol: 0.4, tint: 0xd9d6cf, shiny: true, floor: true,
        more: shiny({ gloss: { value: 1.35 }, rough: { value: 0.7 }, tile: { value: 4 }, lampK: { value: 5.0 } })
      })
    ];

    o.scene.traverse(function (mesh) {
      if (!mesh.isMesh) { return; }
      var swapIdx = swapKeys.indexOf(mesh.material);
      if (swapIdx !== -1) {
        st.savedMeshes.push({ mesh: mesh, material: mesh.material });
        mesh.material = swapVals[swapIdx];
        return;
      }
      var g = mesh.geometry && mesh.geometry.parameters;
      if (g && g.width === 3.0 && g.depth === 0.45) {
        st.savedMeshes.push({ mesh: mesh, material: mesh.material });
        if (g.height === 0.88) {
          var old = mesh.material;
          var face = function (key, src, tint) {
            return make(key, src, { gain: 5.2, tint: tint, litT: [1, 0.88 / 0.92, 0, 0], pol: 0.6 });
          };
          mesh.material = [
            face('counterR', null, 0x33363b),
            face('counterL', null, 0x33363b),
            old[2],
            old[3],
            face('counterIn', old[4], 0xffffff),
            face('counterOut', old[5], 0xffffff)
          ];
        } else {
          var edge = function (key) {
            return make(key, null, { gain: 5.0, tint: 0x33373e, litT: [1, 0.04, 0, 0.955], pol: 0.6 });
          };
          mesh.material = [
            edge('counterR'),
            edge('counterL'),
            make('counterTop', null, {
              gain: 1.9, pol: 0.4, tint: 0x33373e, shiny: true,
              more: shiny({ gloss: { value: 0.9 }, rough: { value: 1.7 }, tile: { value: 0 }, lampK: { value: 2.4 } })
            }),
            mesh.material,
            edge('counterIn'),
            edge('counterOut')
          ];
        }
      }
    });

    // 셰이더 실패 시 렌더 도중 재질을 바꾸지 않고 다음 틱으로 미뤄 원래 재질로 되돌린다.
    o.renderer.debug.onShaderError = function () {
      if (!st.disposed && !st.shaderErrorTriggered) {
        st.shaderErrorTriggered = true;
        st.shaderErrorTimer = setTimer(function () {
          st.shaderErrorTimer = null;
          if (st.disposed) {
            return;
          }
          dispose();
          renderOnce();
        }, 0);
      }
      if (typeof st.prevOnShaderError === 'function') {
        st.prevOnShaderError.apply(this, arguments);
      }
    };

    var q = new THREE.Vector3();
    var e = new THREE.Vector3();
    o.scene.onBeforeRender = function () {
      if (typeof st.prevOnBeforeRender === 'function') {
        st.prevOnBeforeRender.apply(this, arguments);
      }
      shared.dayK.value = o.lamps[0].intensity / o.lampBase;
      shared.red.value.copy(o.red.color).multiplyScalar(o.red.intensity);
      shared.blue.value.copy(o.blue.color).multiplyScalar(o.blue.intensity);
      for (var i = 0; i < all.length; i++) {
        var s = all[i].userData.source;
        if (s && s.map && s.map.image) {
          all[i].uniforms.map.value = s.map;
          all[i].uniforms.mapT.value.set(s.map.repeat.x, s.map.repeat.y, s.map.offset.x, s.map.offset.y);
        }
      }
      room.tFront.value = mats.front.map || white;
      room.tBack.value = mats.back.map || white;
      room.tShelves.value = mats.shelves.map || white;
      room.tFridge.value = mats.fridge.map || white;
      for (var p = 0; p < 3; p++) {
        var m = people[p];
        var t = m.material.map;
        var on = !!(t && t.image);
        for (var x = m; x && on; x = x.parent) { on = x.visible; }
        pPosArr[p].w = on ? m.material.opacity : 0;
        if (!on) { continue; }
        m.updateWorldMatrix(true, false);
        q.setFromMatrixPosition(m.matrixWorld);
        e.setFromMatrixColumn(m.matrixWorld, 2);
        personTexSlots[p].value = t;
        pPosArr[p].set(q.x, 0, q.z, m.material.opacity);
        pSizeArr[p].set(m.geometry.parameters.width, m.geometry.parameters.height, e.x, e.z);
        pUvArr[p].set(t.repeat.x, t.repeat.y, t.offset.x, t.offset.y);
      }
    };
    return true;
  }

  return { apply: apply, dispose: dispose };
})();

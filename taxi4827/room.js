// 그림 판으로 만든 3D 무대. 무대 모양과 물건 자리는 scene.js의 SCENE이 정하고, 이 파일은 두 편이 똑같이 쓴다.
var Room = (function () {
  'use strict';

  var DEG = Math.PI / 180;
  var LOOK_SPEED = 0.0042;
  var FOCUS_SEC = 0.6;
  var DIP_SEC = 0.18;
  var MAN_FADE_SEC = 0.3;
  var OFFICER_WAIT_SEC = 1.6;
  var MIN_FOV = 14;
  var MAX_FOV = 74;
  var FLICKER = [0, 0.55, 0.12, 0.62, 0.05, 0.4, 0];
  var FLICKER_SEC = 0.7;

  var canvas = null;
  var renderer = null;
  var scene = null;
  var camera = null;
  var running = false;
  var rafId = 0;
  var lastTime = 0;
  var onFrame = null;
  var viewW = 1;
  var viewH = 1;
  var reducedMotion = false;

  var maskEl = null;
  var holeEl = null;
  var fadeEl = null;
  var sirenEl = null;
  var tensionEl = null;
  var flickerEl = null;

  var textures = {};
  var groups = {};
  var panels = {};
  var hits = {};
  var anchors = {};

  var setName = '';
  var viewName = null;
  var cam = null;
  var anim = null;
  var unfocusing = false;
  var lookYaw = 0;
  var lookPitch = 0;
  var safe = null;
  var tension = 0;
  var tensionGoal = 0;
  var blackout = 0;
  var dip = 0;
  var dipNext = null;
  var flickerAt = -1;
  var idleSway = false;
  var clock = 0;

  var props = {};
  var playing = {};

  var manMeshes = [];
  var manSheets = {};
  var manMat = null;
  var manPose = 'gone';
  var manNext = null;
  var manAlpha = 0;
  var manAct = null;

  var road = null;
  var driveSpeed = 0;
  var roadPhase = 0;

  var officer = null;
  var policeActive = false;
  var officerAlpha = 0;
  var officerGoal = 0;
  var policeLeft = -1;
  var onArrive = null;

  var ray = null;
  var ndc = null;
  var tmp = null;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function ease(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // ---- 그림과 판 ----
  function getTexture(key) {
    if (textures[key]) {
      return textures[key];
    }
    var tex = new THREE.Texture();
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    textures[key] = tex;
    if (typeof ART !== 'undefined' && ART[key]) {
      var img = new Image();
      img.onload = function () {
        tex.image = img;
        tex.needsUpdate = true;
        renderIfPaused();
      };
      img.src = ART[key];
    }
    return tex;
  }

  function renderIfPaused() {
    if (!running && renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  }

  // 이음새를 덮는 부드러운 그늘. 'post'는 가운데가 짙고, 'floor'는 아래로 갈수록 짙다.
  function getShade(kind) {
    var key = 'shade-' + kind;
    if (!textures[key]) {
      var c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      var g = c.getContext('2d');
      var grad = kind === 'post' ? g.createLinearGradient(0, 0, 64, 0) : g.createLinearGradient(0, 0, 0, 64);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      if (kind === 'post') {
        grad.addColorStop(0.34, 'rgba(255,255,255,1)');
        grad.addColorStop(0.66, 'rgba(255,255,255,1)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
      } else {
        grad.addColorStop(1, 'rgba(255,255,255,1)');
      }
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      textures[key] = new THREE.CanvasTexture(c);
    }
    return textures[key];
  }

  function getGroup(name) {
    if (!groups[name]) {
      groups[name] = new THREE.Group();
      groups[name].visible = false;
      scene.add(groups[name]);
    }
    return groups[name];
  }

  function makeMaterial(def) {
    var mat = new THREE.MeshBasicMaterial({
      color: def.color !== undefined ? def.color : 0xffffff,
      transparent: !!def.alpha,
      depthWrite: !def.alpha,
      side: def.flip ? THREE.DoubleSide : THREE.FrontSide,
      toneMapped: false
    });
    if (def.shade) {
      mat.map = getShade(def.shade);
    } else if (def.art) {
      mat.map = getTexture(def.art);
      if (def.repeat) {
        mat.map.wrapS = THREE.RepeatWrapping;
        mat.map.wrapT = THREE.RepeatWrapping;
        mat.map.repeat.set(def.repeat[0], def.repeat[1]);
      }
    }
    return mat;
  }

  function addPanel(def) {
    var geo = def.depth
      ? new THREE.BoxGeometry(def.w, def.h, def.depth)
      : new THREE.PlaneGeometry(def.w, def.h);
    var mesh = new THREE.Mesh(geo, makeMaterial(def));
    mesh.position.set(def.pos[0], def.pos[1], def.pos[2]);
    var rot = def.rot || [0, 0, 0];
    mesh.rotation.order = 'YXZ';
    mesh.rotation.set(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG);
    if (def.flip) {
      mesh.scale.x = -1;
    }
    mesh.renderOrder = def.order || 0;
    mesh.visible = !def.hidden;
    getGroup(def.set).add(mesh);
    if (def.id) {
      panels[def.id] = { def: def, mesh: mesh };
    }
    return mesh;
  }

  // 그림 판 위의 한 점(왼쪽 위가 0,0)을 무대 자리로 바꾼다
  function pointOnPanel(panelId, uv) {
    var p = panels[panelId];
    var v = new THREE.Vector3((uv[0] - 0.5) * p.def.w, (0.5 - uv[1]) * p.def.h, 0.004);
    p.mesh.updateMatrixWorld(true);
    return v.applyMatrix4(p.mesh.matrixWorld);
  }

  function buildItems() {
    var ids = Object.keys(SCENE.items);
    for (var i = 0; i < ids.length; i++) {
      var it = SCENE.items[ids[i]];
      var p = panels[it.panel];
      var uv = it.uv || [0.5, 0.5];
      var size = it.size || [1, 1];
      var at = pointOnPanel(it.panel, uv);
      var hit = new THREE.Mesh(
        new THREE.PlaneGeometry(size[0] * p.def.w, size[1] * p.def.h),
        new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
      );
      hit.material.colorWrite = false;
      hit.material.depthWrite = false;
      hit.position.copy(at);
      hit.rotation.copy(p.mesh.rotation);
      hit.userData.itemId = ids[i];
      getGroup(p.def.set).add(hit);
      hits[ids[i]] = hit;
      anchors[ids[i]] = { set: p.def.set, at: at };
    }
  }

  // ---- 인물 ----
  function createManAct() {
    if (!SCENE.man) {
      manAct = null;
      return;
    }
    manAct = ManAct.create({
      data: STORY.manAct,
      onCut: function (sheet, cut) {
        var tex2 = manSheets[sheet];
        if (!tex2) {
          return;
        }
        manMat.map = tex2;
        tex2.offset.set((cut % 5) / 5, cut < 5 ? 0.5 : 0);
      }
    });
    manAct.setStill(reducedMotion);
  }

  function buildMan() {
    var man = SCENE.man;
    if (!man) {
      return;
    }
    manMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    var sheets = man.sheets;
    for (var i = 0; i < sheets.length; i++) {
      var tex = getTexture(sheets[i]);
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.repeat.set(1 / 5, 1 / 2);
      manSheets[sheets[i]] = tex;
    }
    manMat.map = manSheets[sheets[0]];
    var poses = Object.keys(man.poses);
    for (var j = 0; j < poses.length; j++) {
      var places = man.poses[poses[j]].places;
      for (var k = 0; k < places.length; k++) {
        var pl = places[k];
        var mesh = new THREE.Mesh(new THREE.PlaneGeometry(pl.h * man.aspect, pl.h), manMat);
        mesh.position.set(pl.at[0], pl.at[1] + pl.h / 2, pl.at[2]);
        mesh.rotation.y = (pl.rotY || 0) * DEG;
        if (pl.flip) {
          mesh.scale.x = -1;
        }
        mesh.renderOrder = 6;
        mesh.visible = false;
        getGroup(pl.set).add(mesh);
        manMeshes.push({ mesh: mesh, pose: poses[j], place: pl });
      }
    }
    createManAct();
  }

  function applyManPose(pose) {
    manPose = pose;
    var def = SCENE.man && SCENE.man.poses ? SCENE.man.poses[pose] : null;
    if (def && manAct && manMat) {
      manAct.setLoop(def.loop || pose);
      manMat.color.setScalar(def.dim !== undefined ? def.dim : 1);
    }
    syncManMeshes();
  }

  function syncManMeshes() {
    if (!manMat) {
      return;
    }
    for (var i = 0; i < manMeshes.length; i++) {
      manMeshes[i].mesh.visible = manMeshes[i].pose === manPose && manAlpha > 0.001;
    }
    manMat.opacity = manAlpha;
    var ids = Object.keys(panels);
    for (var j = 0; j < ids.length; j++) {
      var p = panels[ids[j]];
      if (p.def.withMan) {
        p.mesh.visible = manPose === p.def.withMan && manAlpha > 0.001;
        p.mesh.material.opacity = manAlpha;
      }
    }
  }

  function setMan(pose, instant) {
    if (!renderer) {
      return;
    }
    if (instant || reducedMotion) {
      manNext = null;
      manAlpha = pose === 'gone' ? 0 : 1;
      applyManPose(pose);
      return;
    }
    if (pose === manPose) {
      manNext = null;
      return;
    }
    manNext = pose;
  }

  function updateMan(dt) {
    if (manNext !== null) {
      manAlpha = manPose === 'gone' ? 0 : Math.max(0, manAlpha - dt / MAN_FADE_SEC);
      if (manAlpha === 0) {
        var next = manNext;
        manNext = null;
        applyManPose(next);
      }
      syncManMeshes();
    } else if (manPose !== 'gone' && manAlpha < 1) {
      manAlpha = Math.min(1, manAlpha + dt / MAN_FADE_SEC);
      syncManMeshes();
    }
    if (manPose !== 'gone' && manAct) {
      manAct.update(dt);
    }
  }

  function manPlaceHere() {
    if (manPose === 'gone' || manNext !== null) {
      return null;
    }
    for (var i = 0; i < manMeshes.length; i++) {
      if (manMeshes[i].pose === manPose && manMeshes[i].place.set === setName) {
        return manMeshes[i];
      }
    }
    return null;
  }

  // ---- 바뀌는 물건(화면, 창밖, 종이) ----
  function showPropValue(panelId, value) {
    var p = panels[panelId];
    if (!p) {
      return;
    }
    if (typeof value === 'boolean') {
      p.mesh.visible = value;
      return;
    }
    p.mesh.material.map = value ? getTexture(value) : null;
    p.mesh.material.color.set(value ? 0xffffff : 0x050506);
    p.mesh.material.needsUpdate = true;
  }

  function applyProp(name, value, settled) {
    if (!renderer) {
      return;
    }
    var def = SCENE.props && SCENE.props[name];
    if (!def || !Object.prototype.hasOwnProperty.call(def.values, String(value))) {
      return;
    }
    props[name] = value;
    delete playing[name];
    var v = def.values[String(value)];
    if (def.road) {
      if (!road) {
        return;
      }
      road.goal = v.speed;
      if (settled || reducedMotion || (v.speed === 0 && road.key !== v.art)) {
        driveSpeed = reducedMotion ? 0 : v.speed;
      }
      road.key = v.art;
      road.near.material.map = getTexture(v.art);
      road.far.material.map = road.near.material.map;
      road.y = v.y || 0;
      if (v.speed === 0 && v.art !== SCENE.road.art) {
        roadPhase = 0;
      }
      layoutRoad();
      return;
    }
    if (Array.isArray(v)) {
      if (v.length === 0) {
        return;
      }
      if (settled) {
        showPropValue(def.panel, v[v.length - 1][0]);
        return;
      }
      playing[name] = { list: v, index: 0, left: v[0][1] / 1000 };
      showPropValue(def.panel, v[0][0]);
      return;
    }
    showPropValue(def.panel, v);
  }

  function setProp(name, value) {
    applyProp(name, value, false);
  }

  function updateProps(dt) {
    var names = Object.keys(playing);
    for (var i = 0; i < names.length; i++) {
      var pl = playing[names[i]];
      pl.left -= dt;
      if (pl.left > 0) {
        continue;
      }
      if (pl.index + 1 >= pl.list.length) {
        delete playing[names[i]];
        continue;
      }
      pl.index += 1;
      pl.left = pl.list[pl.index][1] / 1000;
      showPropValue(SCENE.props[names[i]].panel, pl.list[pl.index][0]);
    }
  }

  // ---- 창밖 길: 같은 그림 두 장을 번갈아 키워 앞으로 가는 느낌을 낸다 ----
  function buildRoad() {
    var r = SCENE.road;
    if (!r) {
      return;
    }
    var mk = function (order, alpha) {
      return addPanel({ set: r.set, art: r.art, w: r.w, h: r.h, pos: [0, 0, r.z + order * 0.001], order: order - 9, alpha: alpha });
    };
    road = { far: mk(0, false), near: mk(1, true), key: r.art, goal: 0, y: 0 };
    layoutRoad();
  }

  function layoutRoad() {
    if (!road || !SCENE.road) {
      return;
    }
    var r = SCENE.road;
    var vx = (r.vanish[0] - 0.5) * r.w;
    var vy = (0.5 - r.vanish[1]) * r.h;
    var place = function (mesh, phase) {
      var s = 1 + phase * r.zoom;
      mesh.scale.set(s, s, 1);
      mesh.position.x = r.x + vx * (1 - s);
      mesh.position.y = r.y + road.y + vy * (1 - s);
    };
    var nearPhase = (roadPhase + 0.5) % 1;
    place(road.far, roadPhase);
    place(road.near, nearPhase);
    var moving = road.key === r.art;
    road.near.visible = moving;
    road.near.material.opacity = Math.pow(Math.sin(Math.PI * nearPhase), 2);
  }

  function updateRoad(dt) {
    if (!road) {
      return;
    }
    var goal = reducedMotion ? 0 : road.goal;
    driveSpeed += clamp(goal - driveSpeed, -dt / 1.4, dt / 1.4);
    if (driveSpeed > 0.001) {
      roadPhase = (roadPhase + driveSpeed * dt / SCENE.road.sec) % 1;
      layoutRoad();
    }
  }

  // ---- 카메라 ----
  function getSafe() {
    if (safe && safe.bottom - safe.top > 80) {
      return safe;
    }
    return { top: 64, bottom: Math.max(150, viewH * 0.68) };
  }

  function anglesTo(from, to) {
    var dx = to[0] - from[0];
    var dy = to[1] - from[1];
    var dz = to[2] - from[2];
    return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), dist: Math.hypot(dx, dy, dz) };
  }

  function baseGoal() {
    var b = SCENE.base;
    var fov = viewW / viewH < 0.8 ? b.fovTall : b.fovWide;
    return { set: b.set, x: b.pos[0], y: b.pos[1], z: b.pos[2], yaw: lookYaw, pitch: lookPitch, fov: fov, oy: 0, mask: null };
  }

  function goalFor(name) {
    var v = SCENE.views[name];
    var look = v && v.look;
    var pos = (v && v.pos) || SCENE.base.pos;
    var fit = v && v.fit;
    var set = (v && v.set) || SCENE.base.set;
    if (!v) {
      var it = SCENE.items[name];
      if (!it) {
        return null;
      }
      if (it.view) {
        return goalFor(it.view);
      }
      var a = anchors[name];
      if (!a) {
        return null;
      }
      look = [a.at.x, a.at.y, a.at.z];
      pos = it.from || SCENE.base.pos;
      fit = it.fit;
      set = a.set;
    }
    var ang = anglesTo(pos, look);
    var s = getSafe();
    var ppu = Math.min(viewW / fit[0], (s.bottom - s.top) / fit[1]);
    var fov = clamp(2 * Math.atan(viewH / 2 / ppu / ang.dist) / DEG, MIN_FOV, (v && v.maxFov) || MAX_FOV);
    ppu = viewH / 2 / Math.tan(fov * DEG / 2) / ang.dist;
    var mid = (s.top + s.bottom) / 2;
    return {
      set: set, x: pos[0], y: pos[1], z: pos[2], yaw: ang.yaw, pitch: ang.pitch, fov: fov, oy: mid - viewH / 2,
      mask: v && v.mask ? { kind: v.mask, w: fit[0] * ppu * 0.94, h: fit[1] * ppu * 0.94, y: mid } : null
    };
  }

  function applyCamera() {
    var sway = idleSway && !reducedMotion ? Math.sin(clock * 0.35) * 0.03 : 0;
    var bump = driveSpeed > 0.01 && !reducedMotion
      ? (Math.sin(clock * 11) * 0.0011 + Math.sin(clock * 4.3) * 0.0016) * driveSpeed
      : 0;
    camera.position.set(cam.x, cam.y + bump, cam.z);
    camera.rotation.set(cam.pitch, cam.yaw + sway, 0);
    camera.fov = cam.fov * (1 - 0.07 * tension);
    camera.aspect = viewW / viewH;
    if (Math.abs(cam.oy) > 0.5) {
      camera.setViewOffset(viewW, viewH, 0, -cam.oy, viewW, viewH);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  function showSet(name) {
    setName = name;
    var names = Object.keys(groups);
    for (var i = 0; i < names.length; i++) {
      groups[names[i]].visible = names[i] === name;
    }
  }

  function applyMask(goal) {
    var m = goal && goal.mask;
    if (!maskEl) {
      return;
    }
    if (!m) {
      maskEl.hidden = true;
      return;
    }
    maskEl.className = 'view-mask view-mask--' + m.kind;
    holeEl.style.width = Math.round(m.w) + 'px';
    holeEl.style.height = Math.round(m.h) + 'px';
    holeEl.style.left = Math.round((viewW - m.w) / 2) + 'px';
    holeEl.style.top = Math.round(m.y - m.h / 2) + 'px';
    maskEl.hidden = false;
  }

  function jumpTo(goal) {
    anim = null;
    unfocusing = false;
    cam = { x: goal.x, y: goal.y, z: goal.z, yaw: goal.yaw, pitch: goal.pitch, fov: goal.fov, oy: goal.oy };
    showSet(goal.set);
    applyMask(goal);
    applyCamera();
  }

  function shortest(from, to) {
    var d = (to - from) % (Math.PI * 2);
    if (d > Math.PI) {
      d -= Math.PI * 2;
    } else if (d < -Math.PI) {
      d += Math.PI * 2;
    }
    return d;
  }

  function moveTo(goal, sec) {
    dipNext = null;
    if (reducedMotion) {
      dip = 0;
      jumpTo(goal);
      syncOverlays();
      return;
    }
    if (goal.set !== setName) {
      anim = null;
      unfocusing = false;
      dipNext = goal;
      return;
    }
    applyMask(goal);
    anim = {
      from: { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov, oy: cam.oy },
      to: goal, dyaw: shortest(cam.yaw, goal.yaw), t: 0, sec: sec
    };
  }

  function updateCamera(dt) {
    if (reducedMotion) {
      dip = 0;
    } else if (dipNext) {
      dip = Math.min(1, dip + dt / DIP_SEC);
      if (dip >= 1) {
        var g = dipNext;
        dipNext = null;
        jumpTo(g);
      }
    } else if (dip > 0) {
      dip = Math.max(0, dip - dt / (DIP_SEC * 1.6));
    }
    if (anim) {
      anim.t = Math.min(1, anim.t + dt / anim.sec);
      var k = ease(anim.t);
      var f = anim.from;
      var to = anim.to;
      cam.x = f.x + (to.x - f.x) * k;
      cam.y = f.y + (to.y - f.y) * k;
      cam.z = f.z + (to.z - f.z) * k;
      cam.yaw = f.yaw + anim.dyaw * k;
      cam.pitch = f.pitch + (to.pitch - f.pitch) * k;
      cam.fov = f.fov + (to.fov - f.fov) * k;
      cam.oy = f.oy + (to.oy - f.oy) * k;
      if (anim.t >= 1) {
        anim = null;
        if (unfocusing) {
          unfocusing = false;
          lookYaw = cam.yaw;
        }
      }
    } else if (viewName === null && !dipNext) {
      var s = reducedMotion ? 1 : Math.min(1, dt * 16);
      cam.yaw += (lookYaw - cam.yaw) * s;
      cam.pitch += (lookPitch - cam.pitch) * s;
    }
  }

  function focus(name, instant) {
    if (!renderer) {
      return;
    }
    var goal = goalFor(name);
    if (!goal) {
      return;
    }
    viewName = name;
    unfocusing = false;
    if (road && road.goal === 0) {
      driveSpeed = 0;
    }
    if (instant) {
      dipNext = null;
      dip = 0;
      jumpTo(goal);
      syncOverlays();
      renderIfPaused();
    } else {
      moveTo(goal, FOCUS_SEC);
    }
  }

  function unfocus(keepAngles) {
    if (!renderer) {
      return;
    }
    if (!keepAngles) {
      lookYaw = SCENE.base.yaw * DEG;
      lookPitch = SCENE.base.pitch * DEG;
    }
    if (viewName === null && !dipNext && keepAngles) {
      return;
    }
    var wasSet = viewName !== null;
    viewName = null;
    unfocusing = wasSet && !reducedMotion && setName === SCENE.base.set;
    moveTo(baseGoal(), FOCUS_SEC * 0.8);
  }

  function isUnfocusing() {
    return unfocusing || !!dipNext;
  }

  function setLook(yaw, pitch) {
    lookYaw = yaw;
    lookPitch = clamp(pitch, SCENE.base.minPitch * DEG, SCENE.base.maxPitch * DEG);
  }

  // 오른쪽(+dx)과 아래(+dy)로 고개를 돌린다
  function addLook(dx, dy) {
    if (viewName !== null) {
      return;
    }
    setLook(lookYaw - dx * LOOK_SPEED, lookPitch - dy * LOOK_SPEED);
  }

  function setSafeArea(top, bottom, immediate) {
    var next = { top: top, bottom: bottom };
    if (!renderer || !cam) {
      safe = next;
      return;
    }
    if (safe && Math.abs(safe.top - top) < 6 && Math.abs(safe.bottom - bottom) < 6 && !immediate) {
      return;
    }
    safe = next;
    if (viewName !== null) {
      var goal = goalFor(viewName);
      if (!goal) {
        return;
      }
      if (immediate) {
        dipNext = null;
        dip = 0;
        jumpTo(goal);
        syncOverlays();
        renderIfPaused();
      } else if (dipNext) {
        dipNext = goal;
      } else {
        moveTo(goal, 0.35);
      }
    }
  }

  // ---- 누르기와 번호표 자리 ----
  function screenPosition(id) {
    if (!renderer || !camera) {
      return { x: 0, y: 0, visible: false, distance: 0 };
    }
    var at = null;
    var set = setName;
    if (id === 'man') {
      var here = manPlaceHere();
      if (here) {
        tmp.set(here.mesh.position.x, here.place.at[1] + here.place.h * (SCENE.man.anchor || 0.62), here.mesh.position.z);
        at = tmp;
      }
    } else if (anchors[id]) {
      tmp.copy(anchors[id].at);
      at = tmp;
      set = anchors[id].set;
    }
    if (!at || set !== setName || dipNext) {
      return { x: 0, y: 0, visible: false, distance: 0 };
    }
    var dist = at.distanceTo(camera.position);
    at.project(camera);
    return { x: (at.x + 1) / 2 * viewW, y: (1 - at.y) / 2 * viewH, visible: at.z < 1 && at.z > -1, distance: dist };
  }

  function pick(clientX, clientY) {
    if (!renderer || !camera || !canvas) {
      return null;
    }
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return null;
    }
    ndc.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(ndc, camera);
    if (viewName === null) {
      var list = [];
      var ids = Object.keys(hits);
      for (var i = 0; i < ids.length; i++) {
        if (anchors[ids[i]].set === setName) {
          list.push(hits[ids[i]]);
        }
      }
      var found = ray.intersectObjects(list);
      if (found.length > 0) {
        return found[0].object.userData.itemId;
      }
    }
    var here = manPlaceHere();
    if (here && ray.intersectObject(here.mesh).length > 0) {
      return 'man';
    }
    return null;
  }

  // ---- 분위기 ----
  function setTension(v) {
    tensionGoal = clamp(Number(v) || 0, 0, 1);
    if (reducedMotion) {
      tension = tensionGoal;
      syncOverlays();
    }
  }

  function setBlackout(v) {
    blackout = clamp(Number(v) || 0, 0, 1);
    syncOverlays();
  }

  function syncOverlays() {
    if (fadeEl) {
      fadeEl.style.opacity = String(Math.max(blackout, dip));
    }
    if (tensionEl) {
      tensionEl.style.opacity = String(tension * 0.85);
    }
  }

  function flickerLight() {
    if (!reducedMotion) {
      flickerAt = 0;
    }
  }

  function updateMood(dt) {
    if (reducedMotion) {
      tension = tensionGoal;
    } else {
      tension += (tensionGoal - tension) * Math.min(1, dt * 2.4);
    }
    if (flickerAt >= 0 && flickerEl) {
      flickerAt += dt;
      var i = Math.floor(flickerAt / FLICKER_SEC * FLICKER.length);
      if (i >= FLICKER.length) {
        flickerAt = -1;
        flickerEl.style.opacity = '0';
      } else {
        flickerEl.style.opacity = String(FLICKER[i]);
      }
    }
    syncOverlays();
  }

  // ---- 경찰 ----
  function buildOfficer() {
    var o = SCENE.officer;
    if (!o) {
      return;
    }
    officer = addPanel({ set: o.set, art: 'officer', w: o.h * 492 / 1024, h: o.h, pos: [o.at[0], o.at[1] + o.h / 2, o.at[2]], alpha: true, order: o.order || 7, hidden: true });
  }

  function setPolice(active, arrive) {
    if (!renderer) {
      return;
    }
    policeActive = !!active;
    if (sirenEl) {
      sirenEl.hidden = !policeActive || (SCENE.officer && SCENE.officer.siren === false);
    }
    onArrive = policeActive ? arrive || null : null;
    policeLeft = policeActive ? OFFICER_WAIT_SEC : -1;
    if (!policeActive) {
      officerGoal = 0;
      officerAlpha = 0;
      if (officer) {
        officer.visible = false;
      }
    }
  }

  function updatePolice(dt) {
    if (policeLeft >= 0) {
      policeLeft -= dt;
      if (policeLeft < 0) {
        officerGoal = 1;
        var cb = onArrive;
        onArrive = null;
        if (cb) {
          cb();
        }
      }
    }
    if (officer && officerAlpha < officerGoal) {
      officerAlpha = reducedMotion ? officerGoal : Math.min(officerGoal, officerAlpha + dt / 0.4);
      officer.visible = true;
      officer.material.opacity = officerAlpha;
    }
  }

  // ---- 상태 저장과 되돌리기 ----
  function snapshot() {
    if (!renderer) {
      return {
        man: 'gone',
        view: null,
        props: {},
        police: false,
        officerShown: false,
        tension: 0,
        lookYaw: 0,
        lookPitch: 0
      };
    }
    var copy = {};
    var names = Object.keys(props);
    for (var i = 0; i < names.length; i++) {
      copy[names[i]] = props[names[i]];
    }
    return {
      man: manNext !== null ? manNext : manPose,
      view: viewName,
      props: copy,
      police: policeActive,
      officerShown: officerGoal > 0,
      tension: tensionGoal,
      lookYaw: lookYaw,
      lookPitch: lookPitch
    };
  }

  function restore(s) {
    if (!renderer || !s) {
      return;
    }
    flickerAt = -1;
    if (flickerEl) {
      flickerEl.style.opacity = '0';
    }
    dip = 0;
    dipNext = null;
    anim = null;
    unfocusing = false;
    playing = {};
    if (s.props) {
      var names = Object.keys(s.props);
      for (var i = 0; i < names.length; i++) {
        applyProp(names[i], s.props[names[i]], true);
      }
    }
    createManAct();
    setMan(s.man || 'gone', true);
    if (!s.police) {
      setPolice(false);
    } else {
      policeActive = true;
      policeLeft = -1;
      onArrive = null;
      if (sirenEl) {
        sirenEl.hidden = SCENE.officer && SCENE.officer.siren === false;
      }
      if (s.officerShown && officer) {
        officerGoal = 1;
        officerAlpha = 1;
        officer.visible = true;
        officer.material.opacity = 1;
      } else {
        officerGoal = 0;
        officerAlpha = 0;
        if (officer) {
          officer.visible = false;
        }
      }
    }
    if (s.tension !== undefined) {
      tensionGoal = clamp(Number(s.tension) || 0, 0, 1);
      tension = tensionGoal;
    }
    if (typeof s.lookYaw === 'number' && isFinite(s.lookYaw) && typeof s.lookPitch === 'number' && isFinite(s.lookPitch)) {
      setLook(s.lookYaw, s.lookPitch);
    }
    if (s.view) {
      focus(s.view, true);
    } else {
      viewName = null;
      jumpTo(baseGoal());
    }
    syncOverlays();
    renderIfPaused();
  }

  function resetScene() {
    if (!renderer) {
      return;
    }
    setPolice(false);
    createManAct();
    setMan('gone', true);
    playing = {};
    var names = Object.keys(SCENE.props || {});
    for (var i = 0; i < names.length; i++) {
      applyProp(names[i], SCENE.props[names[i]].first, false);
    }
    flickerAt = -1;
    if (flickerEl) {
      flickerEl.style.opacity = '0';
    }
    dip = 0;
    dipNext = null;
    tension = 0;
    tensionGoal = 0;
    safe = null;
    viewName = null;
    setLook(SCENE.base.yaw * DEG, SCENE.base.pitch * DEG);
    jumpTo(baseGoal());
    syncOverlays();
  }

  // ---- 켜고 끄기 ----
  function resize() {
    if (!renderer || !canvas) {
      return;
    }
    viewW = Math.max(1, canvas.clientWidth || window.innerWidth || 1);
    viewH = Math.max(1, canvas.clientHeight || window.innerHeight || 1);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(viewW, viewH, false);
    if (cam) {
      anim = null;
      unfocusing = false;
      var goal = (viewName !== null && goalFor(viewName)) || baseGoal();
      if (dipNext) {
        dipNext = goal;
      } else {
        jumpTo(goal);
      }
      renderIfPaused();
    }
  }

  function tick(now) {
    if (!running) {
      return;
    }
    rafId = requestAnimationFrame(tick);
    var dt = clamp((now - lastTime) / 1000, 0, 0.1);
    lastTime = now;
    clock += dt;
    updateCamera(dt);
    updateMan(dt);
    updateProps(dt);
    updateRoad(dt);
    updatePolice(dt);
    updateMood(dt);
    applyCamera();
    renderer.render(scene, camera);
    if (onFrame) {
      onFrame();
    }
  }

  function start() {
    if (running || !renderer) {
      return;
    }
    running = true;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  function applyReducedMotionNow() {
    if (manAct) {
      manAct.setStill(reducedMotion);
    }
    if (!reducedMotion || !renderer) {
      return;
    }
    dip = 0;
    if (dipNext) {
      var target = dipNext;
      dipNext = null;
      jumpTo(target);
    } else if (anim) {
      var endGoal = anim.to;
      anim = null;
      unfocusing = false;
      jumpTo(endGoal);
    }
    if (manNext !== null) {
      var targetPose = manNext;
      manNext = null;
      manAlpha = targetPose === 'gone' ? 0 : 1;
      applyManPose(targetPose);
    } else if (manPose !== 'gone' && manAlpha < 1) {
      manAlpha = 1;
      syncManMeshes();
    }
    if (officerGoal > 0 && officer) {
      officerAlpha = officerGoal;
      officer.visible = true;
      officer.material.opacity = officerAlpha;
    }
    flickerAt = -1;
    if (flickerEl) {
      flickerEl.style.opacity = '0';
    }
    tension = tensionGoal;
    driveSpeed = 0;
    if (road) {
      layoutRoad();
    }
    syncOverlays();
    renderIfPaused();
  }

  function init(canvasEl) {
    if (typeof THREE === 'undefined' || !canvasEl) {
      renderer = null;
      return false;
    }
    canvas = canvasEl;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    } catch (err) {
      renderer = null;
      return false;
    }
    renderer.setClearColor(0x050506, 1);
    var query = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    reducedMotion = !!(query && query.matches);
    var onMotionChange = function (ev) {
      reducedMotion = !!ev.matches;
      applyReducedMotionNow();
    };
    if (query) {
      if (query.addEventListener) {
        query.addEventListener('change', onMotionChange);
      } else if (query.addListener) {
        query.addListener(onMotionChange);
      }
    }
    maskEl = document.getElementById('view-mask');
    holeEl = document.getElementById('view-mask-hole');
    fadeEl = document.getElementById('room-fade');
    sirenEl = document.getElementById('siren');
    tensionEl = document.getElementById('tension-vignette');
    flickerEl = document.getElementById('flicker-overlay');

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, 1, 0.02, 60);
    camera.rotation.order = 'YXZ';
    ray = new THREE.Raycaster();
    ndc = new THREE.Vector2();
    tmp = new THREE.Vector3();

    buildRoad();
    for (var i = 0; i < SCENE.panels.length; i++) {
      addPanel(SCENE.panels[i]);
    }
    buildItems();
    buildMan();
    buildOfficer();
    cam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 60, oy: 0 };
    resize();
    resetScene();
    return true;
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
    manAction: function () { return manPose === 'gone' || !manAct ? null : manAct.currentAction(); },
    setMan: setMan,
    setProp: setProp,
    setPolice: setPolice,
    setTension: setTension,
    setBlackout: setBlackout,
    setIdleSway: function (on) { idleSway = !!on; },
    setCallSafeArea: setSafeArea,
    setOnFrame: function (fn) { onFrame = fn; },
    flickerLight: flickerLight,
    snapshot: snapshot,
    restore: restore,
    resetScene: resetScene,
    debug: function () {
      return { set: setName, view: viewName, man: manPose, props: snapshot().props, drive: driveSpeed, officer: officerAlpha, police: policeActive, tension: tensionGoal, cam: cam };
    }
  };
})();

var Room = (function () {
  'use strict';

  var ROOM_W = 6.2;
  var ROOM_D = 5.2;
  var ROOM_H = 2.66;
  var HALF_W = ROOM_W / 2;
  var HALF_D = ROOM_D / 2;

  var BASE_POS = { x: 0.0, y: 1.55, z: 1.0 };
  var BASE_YAW = 0.0;
  var BASE_PITCH = (-6 * Math.PI) / 180;
  var MIN_PITCH = (-52 * Math.PI) / 180;
  var MAX_PITCH = (48 * Math.PI) / 180;
  var FOCUS_MIN_PITCH = (-72 * Math.PI) / 180;
  var FOCUS_MAX_PITCH = (55 * Math.PI) / 180;
  var BASE_EXPOSURE = 0.994;

  var SHEET_COLS = 5;
  var SHEET_ROWS = 2;
  var ART_ASPECT = 424 / 968;

  var MAN_PLANE_W = 0.8232;
  var MAN_PLANE_H = 1.879;
  var MAN_PLANE_Y = MAN_PLANE_H / 2;
  var MAN_COLOR_BASE = 0.95;
  var MAN_DARKEN_DUR = 0.22;
  var MAN_BRIGHTEN_DUR = 0.35;
  var MAN_MOVE_DUR = 1.1;
  var MAN_PLANE_SAMPLES = [
    [-0.5, -0.5], [0, -0.5], [0.5, -0.5],
    [-0.5, 0], [0.5, 0],
    [-0.5, 0.5], [0, 0.5], [0.5, 0.5]
  ];

  var MAN_POSES = {
    door: { x: 0.05, y: 0.0, z: -2.15, rotY: 0.0 },
    counter: { x: 0.10, y: 0.0, z: -0.55, rotY: 0.0 },
    shelves: { x: -0.78, y: 0.0, z: -1.9, rotY: 0.7 },
    storage: { x: 1.90, y: 0.0, z: 0.90, rotY: 2.6 },
    near: { x: 0.10, y: 0.0, z: -0.22, rotY: 0.0 }
  };
  var STORAGE_WP_FRONT = { x: 2.15, y: 0.0, z: -0.35 };
  var STORAGE_WP_BACK = { x: 2.15, y: 0.0, z: 0.85 };

  var GUEST_PLANE_H = 1.62;
  var GUEST_PLANE_W = GUEST_PLANE_H * ART_ASPECT;
  var GUEST_PLANE_Y = GUEST_PLANE_H / 2;
  var GUEST_BASE_POS = { x: -0.25, y: 0.0, z: -0.60 };
  var GUEST_FADE_DUR = 0.6;
  var GUEST_EXIT_DX = 0.55;

  var OFFICER_PLANE_W = 0.899;
  var OFFICER_PLANE_H = 1.872;
  var OFFICER_PLANE_Y = OFFICER_PLANE_H / 2;
  var OFFICER_POS = { x: 0.10, y: 0.0, z: -1.90 };
  var POLICE_ARRIVE_DUR = 1.6;
  var OFFICER_FADE_DUR = 0.35;

  // 바깥의 남자: front 그림의 눈높이(y 480)에 맞춘 길 위 크기와 자리
  var OUTSIDE_H = 0.82;
  var OUTSIDE_W = OUTSIDE_H * ART_ASPECT;
  var OUTSIDE_X = 0.165;
  var OUTSIDE_Y = 0.50 + OUTSIDE_H / 2;
  var OUTSIDE_Z = -2.58;
  // front 그림(2048x878)에서 남자를 가려야 하는 것: [왼쪽, 위, 오른쪽, 아래] 픽셀
  var FRONT_ART_W = 2048;
  var FRONT_ART_H = 878;
  var DOOR_GLASS_RECT = [1034, 232, 1284, 764];
  var DOOR_BAR_RECTS = [
    [1014, 232, 1034, 764],
    [982, 405, 993, 598],
    [1055, 405, 1066, 597]
  ];
  var DOOR_GLASS_OPACITY = 0.12;

  var TAG_POS = { x: 0.95, y: 0.012, z: -1.75 };
  var TAG_W = 0.30;
  var TAG_D = 0.16;

  var CAN_RADIUS = 0.034;
  var COUNTER_CAN_POSITIONS = [
    { x: -0.35, y: 0.92, z: 0.12 },
    { x: -0.25, y: 0.92, z: 0.135 }
  ];

  // 뒤쪽 벽 그림 속 감시 화면의 유리 자리와 크기
  var MONITOR_POS = { x: -0.394, y: 2.042, z: 2.594 };
  var MONITOR_W = 0.301;
  var MONITOR_H = 0.224;

  var CEILING_LIGHT_BASE = 2.2;
  var CEILING_LAMP_HEX = 0xe8eff8;
  var FLICKER_DUR = 0.70;
  var INTERIOR_WALL_EMISSIVE = 0.42;
  var TENSION_MAX_FOV_DROP = 5;
  var TENSION_FOV_DUR = 1.2;

  var CAM_MAX_DT = 1 / 30;
  var CAM_MAX_POS_SPEED = 6.6;
  var CAM_MAX_ANGLE_SPEED = 6.0;
  var CAM_MAX_FOV_SPEED = 150.0;
  var SAFE_AREA_TRANSITION_DUR = 0.35;

  var FOCUS_POSES = {
    front: {
      pos: { x: BASE_POS.x, y: BASE_POS.y, z: BASE_POS.z },
      look: { x: 0.0, y: 1.18, z: -2.55 },
      upperHalf: false
    },
    counter: {
      pos: { x: 0.0, y: 1.55, z: 0.95 },
      look: { x: 0.0, y: 1.28, z: -0.55 },
      upperHalf: false
    },
    door: {
      pos: { x: 0.0, y: 1.48, z: -0.95 },
      look: { x: 0.0, y: 1.25, z: -2.55 },
      upperHalf: true
    },
    tag: {
      pos: { x: 0.72, y: 0.78, z: -1.10 },
      look: { x: 0.95, y: 0.012, z: -1.75 },
      upperHalf: true
    },
    mirror: {
      pos: { x: -1.55, y: 1.92, z: -1.35 },
      look: { x: -3.05, y: 2.18, z: -2.20 },
      upperHalf: true
    },
    storage: {
      pos: { x: 0.72, y: 1.38, z: 0.95 },
      look: { x: 0.72, y: 1.10, z: 2.55 },
      upperHalf: true
    },
    monitor: {
      pos: { x: -0.38, y: 1.88, z: 1.48 },
      look: { x: -0.38, y: 2.02, z: 2.575 },
      upperHalf: true
    },
    phone: {
      pos: { x: -0.79, y: 1.38, z: 1.42 },
      look: { x: -0.79, y: 1.30, z: 2.55 },
      upperHalf: true
    },
    police: {
      pos: { x: 0.05, y: 1.50, z: -0.45 },
      look: { x: OFFICER_POS.x, y: 1.25, z: OFFICER_POS.z },
      upperHalf: true
    }
  };

  var canvas = null;
  var renderer = null;
  var scene = null;
  var camera = null;
  var running = false;
  var hiddenPaused = false;
  var hiddenAt = 0;
  var rafId = 0;
  var lastTime = 0;
  var onFrameHook = null;

  var reducedMotion = false;
  var motionQuery = null;
  var motionHandler = null;

  var idleSway = false;
  var swayTime = 0;

  var curYaw = BASE_YAW;
  var curPitch = BASE_PITCH;
  var targetYaw = BASE_YAW;
  var targetPitch = BASE_PITCH;
  var velYaw = 0;
  var velPitch = 0;

  var curPos = null;
  var targetPos = null;
  var isFocused = false;
  var focusedId = null;
  var preFocusState = null;
  var camAnim = null;

  var baseFov = 58;
  var curFov = 58;
  var targetFov = 58;
  var tensionValue = 0;
  var tensionFovOffset = 0;
  var tensionAnim = null;
  var tensionOverlayEl = null;
  var flickerOverlayEl = null;
  var callSafeArea = null;
  var blackoutValue = 0;

  var ceilingLights = [];
  var ceilingLampMat = null;
  var interiorWallMats = [];
  var lightFlicker = null;

  var manGroup = null;
  var manBillboard = null;
  var manPlane = null;
  var manPlaneMat = null;
  var manHitMesh = null;
  var manSheetEntries = null;
  var manSheetKey = null;
  var manCutIndex = 0;
  var manLoopKey = 'door';
  var manColorLevel = MAN_COLOR_BASE;
  var manSwap = null;
  var manAnim = null;
  var manAct = null;
  var manState = 'gone';

  var guestGroup = null;
  var guestPlane = null;
  var guestPlaneMat = null;
  var guestShadowMat = null;
  var guestHitMesh = null;
  var guestVisible = true;
  var guestFade = null;

  var outsideGroup = null;
  var outsideVisible = true;

  var tagGroup = null;
  var tagHitMesh = null;
  var tagVisible = true;

  var drinksCounterGroup = null;
  var drinksOutsideGroup = null;
  var outsideDrinkLight = null;
  var drinksWhere = 'none';

  var monitorScreenMat = null;
  var monitorEmptyEntry = null;
  var monitorCctvEntry = null;
  var monitorMode = 'idle';

  var policeActive = false;
  var policeArrived = false;
  var policeElapsedMs = 0;
  var policeClockFrom = 0;
  var policeArriveTimer = null;
  var onPoliceArriveHook = null;
  var policeTime = 0;
  var policeGroup = null;
  var policeOfficerGroup = null;
  var officerPlane = null;
  var officerPlaneMat = null;
  var officerShadowMat = null;
  var officerHitMesh = null;
  var officerFade = null;
  var policeLightRed = null;
  var policeLightBlue = null;
  var policeGlowRedMat = null;
  var policeGlowBlueMat = null;
  var policeRedColor = null;
  var policeBlueColor = null;

  var anchors = {};
  var pickables = [];
  var sharedGeos = [];
  var sharedMats = [];
  var sharedTex = [];
  var artTextureCache = {};

  var raycaster = null;
  var pointerNdc = null;
  var projVec = null;
  var lookTargetVec = null;
  var lookMatrix = null;
  var lookEuler = null;
  var targetQuat = null;
  var upVec = null;
  var callEvalCam = null;
  var callEvalPts = null;
  var callCamSpaceVec = null;
  var callProjVec = null;
  var manScreenPt = null;
  var tempVecA = null;
  var tempVecB = null;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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
    if (renderer && scene && camera && !running) {
      renderer.render(scene, camera);
    }
  }

  function hasArtSource(key) {
    return !!(typeof ART !== 'undefined' && ART && Object.prototype.hasOwnProperty.call(ART, key) && ART[key]);
  }

  function loadArtTexture(key, onReady) {
    var tex = new THREE.Texture();
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
    sharedTex.push(tex);
    var entry = { tex: tex, ready: false };
    if (!hasArtSource(key)) {
      return entry;
    }
    var src = ART[key];
    var img = new Image();
    var markReady = function () {
      if (entry.ready) {
        return;
      }
      entry.ready = true;
      tex.image = img;
      tex.needsUpdate = true;
      if (typeof onReady === 'function') {
        onReady(entry);
      }
      renderOnce();
    };
    img.onload = markReady;
    img.onerror = function () {};
    img.src = src;
    if (img.complete && img.naturalWidth > 0) {
      markReady();
    }
    return entry;
  }

  function getSharedArtTexture(key, onReady) {
    var cached = artTextureCache[key];
    if (cached) {
      if (cached.ready) {
        if (typeof onReady === 'function') {
          onReady(cached);
        }
      } else if (typeof onReady === 'function') {
        cached.listeners.push(onReady);
      }
      return cached;
    }
    var listeners = [];
    if (typeof onReady === 'function') {
      listeners.push(onReady);
    }
    var entry = loadArtTexture(key, function (loaded) {
      for (var i = 0; i < listeners.length; i++) {
        listeners[i](loaded);
      }
      listeners.length = 0;
    });
    entry.listeners = listeners;
    artTextureCache[key] = entry;
    return entry;
  }

  function makeWallMaterial(key, fallbackHex, isInterior) {
    var mat = trackMat(new THREE.MeshStandardMaterial({
      color: fallbackHex,
      roughness: isInterior ? 0.94 : 0.95,
      metalness: 0.0
    }));
    if (isInterior) {
      mat.userData.baseEmissive = INTERIOR_WALL_EMISSIVE;
      interiorWallMats.push(mat);
    }
    var applyLoaded = function (loaded) {
      if (mat.map) {
        return;
      }
      loaded.tex.wrapS = THREE.ClampToEdgeWrapping;
      loaded.tex.wrapT = THREE.ClampToEdgeWrapping;
      loaded.tex.needsUpdate = true;
      mat.map = loaded.tex;
      if (isInterior) {
        mat.color.setHex(0xfcfbf8);
        mat.emissive.setHex(0xfdfaf6);
        mat.emissiveMap = loaded.tex;
        mat.emissiveIntensity = INTERIOR_WALL_EMISSIVE;
      } else {
        mat.color.setHex(0xbcc3ca);
      }
      mat.needsUpdate = true;
    };
    var entry = getSharedArtTexture(key, applyLoaded);
    if (entry.ready && !mat.map) {
      applyLoaded(entry);
    }
    return mat;
  }

  function makeFrontWallMaterial(key, fallbackHex) {
    var mat = trackMat(new THREE.MeshBasicMaterial({
      color: fallbackHex,
      toneMapped: false,
      fog: false
    }));
    var applyLoaded = function (loaded) {
      if (mat.map) {
        return;
      }
      loaded.tex.wrapS = THREE.ClampToEdgeWrapping;
      loaded.tex.wrapT = THREE.ClampToEdgeWrapping;
      loaded.tex.needsUpdate = true;
      mat.map = loaded.tex;
      mat.color.setHex(0x8e959d);
      mat.needsUpdate = true;
    };
    var entry = getSharedArtTexture(key, applyLoaded);
    if (entry.ready && !mat.map) {
      applyLoaded(entry);
    }
    return mat;
  }

  function makeTiledSurfaceMaterial(key, repeatX, repeatY, fallbackHex, roughness, metalness, reliefOpts, matOpts) {
    var opts = matOpts || {};
    var mat = trackMat(new THREE.MeshStandardMaterial({
      color: fallbackHex,
      roughness: roughness,
      metalness: metalness,
      vertexColors: !!opts.vertexColors
    }));
    if (opts.emissiveIntensity > 0) {
      mat.userData.baseEmissive = opts.emissiveIntensity;
      interiorWallMats.push(mat);
    }
    var applyLoaded = function (loaded) {
      if (mat.map) {
        return;
      }
      loaded.tex.wrapS = THREE.MirroredRepeatWrapping;
      loaded.tex.wrapT = THREE.MirroredRepeatWrapping;
      loaded.tex.repeat.set(repeatX, repeatY);
      loaded.tex.needsUpdate = true;
      mat.map = loaded.tex;
      mat.color.setHex(opts.colorHex !== undefined ? opts.colorHex : 0xd8dde5);
      if (opts.emissiveIntensity > 0) {
        mat.emissive.setHex(opts.emissiveHex !== undefined ? opts.emissiveHex : 0xfff6e8);
        mat.emissiveMap = loaded.tex;
        mat.emissiveIntensity = opts.emissiveIntensity;
      }
      if (reliefOpts && typeof Surface !== 'undefined' && Surface && typeof Surface.relief === 'function') {
        Surface.relief(mat, loaded.tex, reliefOpts);
      }
      mat.needsUpdate = true;
    };
    var entry = getSharedArtTexture(key, applyLoaded);
    if (entry.ready && !mat.map) {
      applyLoaded(entry);
    }
    return mat;
  }

  function makeArtMaterial(opts) {
    var options = opts || {};
    var params = {
      color: new THREE.Color(0x505660),
      transparent: true,
      alphaTest: 0.03,
      toneMapped: false,
      fog: false
    };
    if (options.map) {
      params.map = options.map;
      if (typeof options.color === 'number') {
        params.color = new THREE.Color(options.color, options.color, options.color);
      } else if (options.color) {
        params.color = options.color;
      } else {
        params.color = new THREE.Color(0xffffff);
      }
    }
    if (typeof options.opacity === 'number') {
      params.opacity = options.opacity;
    }
    if (typeof options.depthWrite === 'boolean') {
      params.depthWrite = options.depthWrite;
    }
    return trackMat(new THREE.MeshBasicMaterial(params));
  }

  function makeSoftShadowTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    var g = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(0, 0, 0, 0.58)');
    g.addColorStop(0.4, 'rgba(0, 0, 0, 0.30)');
    g.addColorStop(0.74, 'rgba(0, 0, 0, 0.09)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return registerTex(c, 1, 1, true);
  }

  function makeCornerShadeTexture() {
    var c = document.createElement('canvas');
    c.width = 64;
    c.height = 16;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 64, 16);
    var g = ctx.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0.0, 'rgba(0, 0, 0, 0.62)');
    g.addColorStop(0.45, 'rgba(0, 0, 0, 0.24)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 16);
    return registerTex(c, 1, 1, true);
  }

  function makeNameTagTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 272;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#f3f5f8';
    ctx.fillRect(0, 0, 512, 272);

    ctx.fillStyle = '#2463c8';
    ctx.fillRect(0, 0, 512, 74);

    ctx.strokeStyle = '#c8d0da';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 262);

    ctx.fillStyle = '#18202c';
    ctx.font = 'bold 124px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('서윤', 256, 174);
    return registerTex(c, 1, 1, true);
  }

  function makePosScreenTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#13202e';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#1d3247';
    ctx.fillRect(10, 10, 236, 28);
    ctx.fillStyle = '#263f57';
    ctx.fillRect(10, 48, 134, 102);
    ctx.fillStyle = '#1d3247';
    ctx.fillRect(154, 48, 92, 62);
    ctx.fillStyle = '#2d5c4c';
    ctx.fillRect(154, 118, 92, 32);
    ctx.fillStyle = '#89b4d8';
    ctx.fillRect(20, 62, 92, 10);
    ctx.fillRect(20, 82, 74, 10);
    ctx.fillRect(20, 102, 84, 10);
    return registerTex(c, 1, 1, true);
  }

  function makeSirenGlowTexture() {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    var g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
    g.addColorStop(0.35, 'rgba(255, 255, 255, 0.55)');
    g.addColorStop(0.7, 'rgba(255, 255, 255, 0.14)');
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return registerTex(c, 1, 1, true);
  }

  function makeCounterTopTexture() {
    var c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#323840';
    ctx.fillRect(0, 0, 1024, 256);

    // 미세 라미네이트 결
    for (var y = 0; y < 256; y += 2) {
      var a = (y % 6 === 0) ? 0.035 : 0.015;
      ctx.fillStyle = (y % 4 === 0) ? 'rgba(255, 250, 240, ' + a + ')' : 'rgba(0, 0, 0, ' + a + ')';
      ctx.fillRect(0, y, 1024, 1);
    }

    // 형광등이 비친 가로로 긴 은은한 띠
    var bandH = 66;
    var bandY = 92;
    var vGrad = ctx.createLinearGradient(0, bandY - bandH / 2, 0, bandY + bandH / 2);
    vGrad.addColorStop(0.0, 'rgba(235, 240, 245, 0)');
    vGrad.addColorStop(0.28, 'rgba(235, 240, 245, 0.11)');
    vGrad.addColorStop(0.5, 'rgba(235, 240, 245, 0.22)');
    vGrad.addColorStop(0.72, 'rgba(235, 240, 245, 0.11)');
    vGrad.addColorStop(1.0, 'rgba(235, 240, 245, 0)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(120, bandY - bandH / 2, 784, bandH);

    // 양 끝 부드러운 감쇠
    var leftFade = ctx.createLinearGradient(110, 0, 220, 0);
    leftFade.addColorStop(0.0, 'rgba(50, 56, 64, 1)');
    leftFade.addColorStop(1.0, 'rgba(50, 56, 64, 0)');
    ctx.fillStyle = leftFade;
    ctx.fillRect(110, bandY - bandH / 2, 110, bandH);

    var rightFade = ctx.createLinearGradient(804, 0, 914, 0);
    rightFade.addColorStop(0.0, 'rgba(50, 56, 64, 0)');
    rightFade.addColorStop(1.0, 'rgba(50, 56, 64, 1)');
    ctx.fillStyle = rightFade;
    ctx.fillRect(804, bandY - bandH / 2, 110, bandH);

    // 앞모서리 미세 하이라이트
    var edgeGrad = ctx.createLinearGradient(0, 236, 0, 256);
    edgeGrad.addColorStop(0.0, 'rgba(240, 244, 248, 0)');
    edgeGrad.addColorStop(0.7, 'rgba(240, 244, 248, 0.08)');
    edgeGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.22)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 236, 1024, 20);

    return registerTex(c, 1, 1, true);
  }

  function makeCounterBodyTexture() {
    var c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#2e3136';
    ctx.fillRect(0, 0, 1024, 256);

    // 가로 6칸 극미세 명도 차
    var panelCount = 6;
    var panelW = 1024 / panelCount;
    var panelOffsets = [-2, 1, -1, 2, -2, 1];
    for (var p = 0; p < panelCount; p++) {
      var v = panelOffsets[p];
      var r = 46 + v;
      var g = 49 + v;
      var b = 54 + v;
      ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
      ctx.fillRect(Math.round(p * panelW), 0, Math.ceil(panelW), 256);
    }

    // 은은한 가로 결
    for (var y = 0; y < 224; y += 3) {
      ctx.fillStyle = (y % 6 === 0) ? 'rgba(255, 255, 255, 0.018)' : 'rgba(0, 0, 0, 0.02)';
      ctx.fillRect(0, y, 1024, 1);
    }

    // 상판 아래 그림자 띠
    var topShadow = ctx.createLinearGradient(0, 0, 0, 22);
    topShadow.addColorStop(0.0, 'rgba(10, 12, 16, 0.45)');
    topShadow.addColorStop(1.0, 'rgba(10, 12, 16, 0)');
    ctx.fillStyle = topShadow;
    ctx.fillRect(0, 0, 1024, 22);

    // 하단 걸레받이 띠
    ctx.fillStyle = '#181b20';
    ctx.fillRect(0, 224, 1024, 32);
    ctx.fillStyle = '#101216';
    ctx.fillRect(0, 222, 1024, 2);

    // 세로 판 이음선 5줄 (3D x = -1.0, -0.5, 0.0, 0.5, 1.0 대응)
    for (var i = 1; i < panelCount; i++) {
      var sx = Math.round((i / panelCount) * 1024);
      ctx.fillStyle = '#111318';
      ctx.fillRect(sx - 1, 0, 3, 256);
      ctx.fillStyle = '#383c43';
      ctx.fillRect(sx + 2, 0, 1, 222);
    }

    return registerTex(c, 1, 1, true);
  }

  function makeCoinTrayTexture() {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 96;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#243546';
    ctx.fillRect(0, 0, 128, 96);
    ctx.fillStyle = 'rgba(210, 224, 238, 0.16)';
    for (var y = 10; y < 88; y += 10) {
      for (var x = 10; x < 120; x += 10) {
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return registerTex(c, 1, 1, true);
  }

  function makeReceiptTexture() {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#ecebe2';
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = '#8d8c84';
    ctx.fillRect(28, 18, 72, 10);
    ctx.fillStyle = '#a8a79f';
    ctx.fillRect(16, 40, 96, 2);
    for (var y = 56; y < 146; y += 14) {
      ctx.fillStyle = '#9f9e96';
      ctx.fillRect(16, y, 54 + ((y * 7) % 24), 5);
      ctx.fillRect(88, y, 24, 5);
    }
    ctx.fillStyle = '#a8a79f';
    ctx.fillRect(16, 158, 96, 2);
    ctx.fillStyle = '#75746d';
    ctx.fillRect(16, 170, 38, 7);
    ctx.fillRect(76, 170, 36, 7);
    ctx.fillStyle = '#6f6e68';
    for (var bx = 20; bx < 108; bx += 4) {
      if ((bx / 4) % 3 !== 1) {
        ctx.fillRect(bx, 196, (bx % 8 === 0) ? 2.5 : 1.4, 34);
      }
    }
    return registerTex(c, 1, 1, true);
  }

  function makeManSilhouetteTexture() {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 292;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 292);
    ctx.fillStyle = 'rgba(20, 24, 31, 0.92)';

    // 모자 챙과 머리
    ctx.beginPath();
    ctx.ellipse(64, 30, 17, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(64, 24, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 목
    ctx.fillRect(55, 45, 18, 12);

    // 상체(점퍼)와 팔
    ctx.beginPath();
    ctx.moveTo(26, 66);
    ctx.quadraticCurveTo(64, 50, 102, 66);
    ctx.lineTo(108, 154);
    ctx.lineTo(91, 156);
    ctx.lineTo(88, 102);
    ctx.lineTo(88, 166);
    ctx.lineTo(40, 166);
    ctx.lineTo(40, 102);
    ctx.lineTo(37, 156);
    ctx.lineTo(20, 154);
    ctx.closePath();
    ctx.fill();

    // 다리와 신발
    ctx.fillRect(42, 164, 19, 114);
    ctx.fillRect(67, 164, 19, 114);
    ctx.beginPath();
    ctx.ellipse(50, 281, 13, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(78, 281, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    return registerTex(c, 1, 1, true);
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
    return hitMesh;
  }

  function buildShell(mats) {
    var frontWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_H)), mats.front);
    frontWall.position.set(0, ROOM_H / 2, -HALF_D);
    frontWall.rotation.y = 0;
    scene.add(frontWall);

    var backWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_H)), mats.back);
    backWall.position.set(0, ROOM_H / 2, HALF_D);
    backWall.rotation.y = Math.PI;
    scene.add(backWall);

    var leftWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(ROOM_D, ROOM_H)), mats.shelves);
    leftWall.position.set(-HALF_W, ROOM_H / 2, 0);
    leftWall.rotation.y = Math.PI / 2;
    scene.add(leftWall);

    var rightWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(ROOM_D, ROOM_H)), mats.fridge);
    rightWall.position.set(HALF_W, ROOM_H / 2, 0);
    rightWall.rotation.y = -Math.PI / 2;
    scene.add(rightWall);

    var floorGeo = trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D, 20, 18));
    var fPos = floorGeo.attributes.position;
    var fColors = new Float32Array(fPos.count * 3);
    for (var fi = 0; fi < fPos.count; fi++) {
      var wx = fPos.getX(fi);
      var wz = -fPos.getY(fi);
      var camSide = clamp((wz + 0.6) / 2.8, 0, 1);
      var shade = 1.0 - 0.34 * camSide;
      if (Math.abs(wx) < 1.65 && wz > -0.15 && wz < 0.72) {
        shade *= 0.86;
      }
      var edgeX = Math.max(0, (Math.abs(wx) - (HALF_W - 0.85)) / 0.85);
      var edgeZ = Math.max(0, (Math.abs(wz) - (HALF_D - 0.85)) / 0.85);
      shade *= 1.0 - 0.10 * Math.max(edgeX, edgeZ);
      var wave =
        0.045 * Math.sin(wx * 1.45 + 0.6) * Math.cos(wz * 1.35 - 0.4) +
        0.03 * Math.sin(wx * 2.9 - wz * 2.1) +
        0.015 * Math.cos(wx * 4.3 + wz * 3.7);
      var lum = clamp(shade + wave, 0.48, 1.08);
      var centerWarm = clamp(1.0 - Math.hypot(wx * 0.45, (wz + 0.3) * 0.35), 0, 1);
      fColors[fi * 3] = clamp(lum * (1.01 + 0.015 * centerWarm), 0, 1);
      fColors[fi * 3 + 1] = clamp(lum * (1.00 + 0.005 * centerWarm), 0, 1);
      fColors[fi * 3 + 2] = clamp(lum * (0.975 - 0.015 * centerWarm), 0, 1);
    }
    floorGeo.setAttribute('color', new THREE.BufferAttribute(fColors, 3));
    var floor = new THREE.Mesh(floorGeo, mats.floor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 0);
    scene.add(floor);

    var ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), mats.ceiling);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, ROOM_H, 0);
    scene.add(ceiling);

    // 모서리 이음새를 가리는 얇은 어두운 띠와 부드러운 그늘
    var cornerTrimGeo = trackGeo(new THREE.BoxGeometry(0.06, ROOM_H, 0.06));
    var cornerCoords = [
      [-HALF_W, -HALF_D],
      [HALF_W, -HALF_D],
      [-HALF_W, HALF_D],
      [HALF_W, HALF_D]
    ];
    for (var i = 0; i < cornerCoords.length; i++) {
      var trim = new THREE.Mesh(cornerTrimGeo, mats.seamTrim);
      trim.position.set(cornerCoords[i][0], ROOM_H / 2, cornerCoords[i][1]);
      scene.add(trim);
    }

    var shadeGeo = trackGeo(new THREE.PlaneGeometry(0.22, ROOM_H));
    var shadeDefs = [
      { x: -HALF_W + 0.11, z: -HALF_D + 0.004, ry: 0, flip: false },
      { x: HALF_W - 0.11, z: -HALF_D + 0.004, ry: 0, flip: true },
      { x: -HALF_W + 0.11, z: HALF_D - 0.004, ry: Math.PI, flip: true },
      { x: HALF_W - 0.11, z: HALF_D - 0.004, ry: Math.PI, flip: false },
      { x: -HALF_W + 0.004, z: -HALF_D + 0.11, ry: Math.PI / 2, flip: true },
      { x: -HALF_W + 0.004, z: HALF_D - 0.11, ry: Math.PI / 2, flip: false },
      { x: HALF_W - 0.004, z: -HALF_D + 0.11, ry: -Math.PI / 2, flip: false },
      { x: HALF_W - 0.004, z: HALF_D - 0.11, ry: -Math.PI / 2, flip: true }
    ];
    for (var s = 0; s < shadeDefs.length; s++) {
      var d = shadeDefs[s];
      var shade = new THREE.Mesh(shadeGeo, mats.cornerShade);
      shade.position.set(d.x, ROOM_H / 2, d.z);
      shade.rotation.y = d.ry;
      if (d.flip) {
        shade.scale.x = -1;
      }
      scene.add(shade);
    }

    // 천장·바닥 경계 몰딩
    var xBandGeo = trackGeo(new THREE.BoxGeometry(ROOM_W, 0.045, 0.04));
    var zBandGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.045, ROOM_D));
    var bandYs = [0.022, ROOM_H - 0.022];
    for (var by = 0; by < bandYs.length; by++) {
      var yPos = bandYs[by];
      var frontBand = new THREE.Mesh(xBandGeo, mats.seamTrim);
      frontBand.position.set(0, yPos, -HALF_D + 0.015);
      scene.add(frontBand);

      var backBand = new THREE.Mesh(xBandGeo, mats.seamTrim);
      backBand.position.set(0, yPos, HALF_D - 0.015);
      scene.add(backBand);

      var leftBand = new THREE.Mesh(zBandGeo, mats.seamTrim);
      leftBand.position.set(-HALF_W + 0.015, yPos, 0);
      scene.add(leftBand);

      var rightBand = new THREE.Mesh(zBandGeo, mats.seamTrim);
      rightBand.position.set(HALF_W - 0.015, yPos, 0);
      scene.add(rightBand);
    }

    // 천장 형광등 바 2개 (flickerLight 연동)
    var tubeHousingGeo = trackGeo(new THREE.BoxGeometry(1.55, 0.035, 0.14));
    var tubeGeo = trackGeo(new THREE.BoxGeometry(1.48, 0.025, 0.09));
    var lampZs = [-1.0, 0.85];
    for (var l = 0; l < lampZs.length; l++) {
      var housing = new THREE.Mesh(tubeHousingGeo, mats.seamTrim);
      housing.position.set(0, ROOM_H - 0.018, lampZs[l]);
      scene.add(housing);

      var tube = new THREE.Mesh(tubeGeo, mats.ceilingLamp);
      tube.position.set(0, ROOM_H - 0.032, lampZs[l]);
      scene.add(tube);
    }
  }

  function buildCounter(mats) {
    // 본체: x -1.5~1.5, z 0.05~0.50, y 0~0.88
    var counterBodyTex = makeCounterBodyTexture();
    var bodySideMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x2e3136,
      emissive: 0x2e3136,
      emissiveIntensity: 0.42,
      roughness: 0.85,
      metalness: 0.04
    }));
    bodySideMat.userData.baseEmissive = 0.42;
    interiorWallMats.push(bodySideMat);

    var bodyFaceMat = trackMat(new THREE.MeshStandardMaterial({
      map: counterBodyTex,
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveMap: counterBodyTex,
      emissiveIntensity: 0.42,
      roughness: 0.85,
      metalness: 0.04
    }));
    bodyFaceMat.userData.baseEmissive = 0.42;
    interiorWallMats.push(bodyFaceMat);

    var topMat = trackMat(new THREE.MeshStandardMaterial({
      map: makeCounterTopTexture(),
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.03
    }));

    var body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.0, 0.88, 0.45)),
      [bodySideMat, bodySideMat, bodySideMat, bodySideMat, bodyFaceMat, bodyFaceMat]
    );
    body.position.set(0, 0.44, 0.275);
    scene.add(body);

    var top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 0.04, 0.45)), topMat);
    top.position.set(0, 0.90, 0.275);
    scene.add(top);

    // 앞면(양면) 가는 이음선
    var seamMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0b0d11 }));
    var hSeamGeo = trackGeo(new THREE.BoxGeometry(2.98, 0.007, 0.004));
    var vSeamGeo = trackGeo(new THREE.BoxGeometry(0.007, 0.84, 0.004));
    var faceZs = [0.501, 0.049];
    var hSeamYs = [0.855, 0.10];
    var vSeamXs = [-1.0, -0.5, 0.0, 0.5, 1.0];
    for (var fz = 0; fz < faceZs.length; fz++) {
      var zPos = faceZs[fz];
      for (var hy = 0; hy < hSeamYs.length; hy++) {
        var hSeam = new THREE.Mesh(hSeamGeo, seamMat);
        hSeam.position.set(0, hSeamYs[hy], zPos);
        scene.add(hSeam);
      }
      for (var vx = 0; vx < vSeamXs.length; vx++) {
        var vSeam = new THREE.Mesh(vSeamGeo, seamMat);
        vSeam.position.set(vSeamXs[vx], 0.44, zPos);
        scene.add(vSeam);
      }
    }

    // 고무 잔돈 받침 (x -0.32 부근)
    var trayGroup = new THREE.Group();
    trayGroup.position.set(-0.32, 0.92, 0.24);
    scene.add(trayGroup);

    var trayBaseMat = trackMat(new THREE.MeshStandardMaterial({
      map: makeCoinTrayTexture(),
      color: 0xffffff,
      roughness: 0.90,
      metalness: 0.04
    }));
    var trayRimMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x1e2d3c,
      roughness: 0.90,
      metalness: 0.04
    }));
    var trayBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.155, 0.007, 0.115)), trayBaseMat);
    trayBase.position.set(0, 0.0035, 0);
    trayGroup.add(trayBase);

    var rimLongGeo = trackGeo(new THREE.BoxGeometry(0.155, 0.013, 0.010));
    var rimShortGeo = trackGeo(new THREE.BoxGeometry(0.010, 0.013, 0.095));
    var rimFront = new THREE.Mesh(rimLongGeo, trayRimMat);
    rimFront.position.set(0, 0.0065, 0.0525);
    trayGroup.add(rimFront);
    var rimBack = new THREE.Mesh(rimLongGeo, trayRimMat);
    rimBack.position.set(0, 0.0065, -0.0525);
    trayGroup.add(rimBack);
    var rimLeft = new THREE.Mesh(rimShortGeo, trayRimMat);
    rimLeft.position.set(-0.0725, 0.0065, 0);
    trayGroup.add(rimLeft);
    var rimRight = new THREE.Mesh(rimShortGeo, trayRimMat);
    rimRight.position.set(0.0725, 0.0065, 0);
    trayGroup.add(rimRight);

    // 영수증 몇 장 (초록 캔과 계산기 사이)
    var receiptMat = trackMat(new THREE.MeshStandardMaterial({
      map: makeReceiptTexture(),
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.0
    }));
    var receiptSpecs = [
      { x: 0.27, y: 0.922, z: 0.26, w: 0.062, d: 0.120, ry: 0.18 },
      { x: 0.33, y: 0.9235, z: 0.24, w: 0.058, d: 0.105, ry: -0.26 },
      { x: 0.37, y: 0.925, z: 0.29, w: 0.060, d: 0.115, ry: 0.06 }
    ];
    for (var ri = 0; ri < receiptSpecs.length; ri++) {
      var rs = receiptSpecs[ri];
      var receipt = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(rs.w, rs.d)), receiptMat);
      receipt.rotation.x = -Math.PI / 2;
      receipt.rotation.z = rs.ry;
      receipt.position.set(rs.x, rs.y, rs.z);
      scene.add(receipt);
    }

    // 계산기 (POS)
    var posGroup = new THREE.Group();
    posGroup.position.set(0.62, 0.92, 0.28);
    scene.add(posGroup);

    var posMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x141820,
      roughness: 0.55,
      metalness: 0.25
    }));
    var baseBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.09, 0.28)), posMat);
    baseBox.position.set(0, 0.045, 0);
    posGroup.add(baseBox);

    var stand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.12, 0.06)), posMat);
    stand.position.set(0, 0.14, 0.02);
    posGroup.add(stand);

    var monitorPivot = new THREE.Group();
    monitorPivot.position.set(0, 0.23, 0.04);
    monitorPivot.rotation.x = -0.22;
    posGroup.add(monitorPivot);

    var screenFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.19, 0.028)), posMat);
    monitorPivot.add(screenFrame);

    var screenFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.245, 0.155)), mats.posScreen);
    screenFace.position.set(0, 0, 0.0155);
    monitorPivot.add(screenFace);
  }

  function buildTag(mats) {
    tagGroup = new THREE.Group();
    tagGroup.position.set(TAG_POS.x, TAG_POS.y, TAG_POS.z);
    tagGroup.rotation.y = 0.20;
    tagGroup.visible = tagVisible;
    scene.add(tagGroup);

    var tagTex = makeNameTagTexture();
    var tagMat = trackMat(new THREE.MeshStandardMaterial({
      map: tagTex,
      emissive: 0x7b96b8,
      emissiveMap: tagTex,
      emissiveIntensity: 0.28,
      roughness: 0.55,
      metalness: 0.05
    }));
    var tagMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(TAG_W, TAG_D)), tagMat);
    tagMesh.rotation.x = -Math.PI / 2;
    tagGroup.add(tagMesh);

    var tagShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(TAG_W * 1.45, TAG_D * 1.75)), mats.softShadow);
    tagShadow.rotation.x = -Math.PI / 2;
    tagShadow.position.set(0, -0.004, 0);
    tagGroup.add(tagShadow);
  }

  function makeFrontPiece(rect, mat, z) {
    var u0 = rect[0] / FRONT_ART_W;
    var u1 = rect[2] / FRONT_ART_W;
    var v0 = 1 - rect[3] / FRONT_ART_H;
    var v1 = 1 - rect[1] / FRONT_ART_H;
    var geo = trackGeo(new THREE.PlaneGeometry((u1 - u0) * ROOM_W, (v1 - v0) * ROOM_H));
    var uv = geo.attributes.uv;
    for (var i = 0; i < uv.count; i++) {
      uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    }
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(((u0 + u1) / 2 - 0.5) * ROOM_W, (v0 + v1) / 2 * ROOM_H, z);
    return mesh;
  }

  // 남자 앞에 유리와 문틀을 한 번 더 그려, 문 밖에 있는 것으로 보이게 한다.
  function buildDoorFront(mats) {
    var glassMat = makeFrontWallMaterial('front', 0x1c2430);
    glassMat.transparent = true;
    glassMat.opacity = DOOR_GLASS_OPACITY;
    glassMat.depthWrite = false;
    var glass = makeFrontPiece(DOOR_GLASS_RECT, glassMat, -2.574);
    glass.renderOrder = -1;
    outsideGroup.updateMatrixWorld(true);
    outsideGroup.attach(glass);
    for (var i = 0; i < DOOR_BAR_RECTS.length; i++) {
      outsideGroup.attach(makeFrontPiece(DOOR_BAR_RECTS[i], mats.front, -2.568));
    }
  }

  function buildOutside(mats) {
    outsideGroup = new THREE.Group();
    outsideGroup.position.set(OUTSIDE_X, OUTSIDE_Y, OUTSIDE_Z);
    outsideGroup.visible = outsideVisible;
    scene.add(outsideGroup);

    var silhouetteTex = makeManSilhouetteTexture();
    var outsideMat = makeArtMaterial({
      map: silhouetteTex,
      color: new THREE.Color(0xffffff),
      opacity: 0.94,
      depthWrite: false
    });
    var outsideMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(OUTSIDE_W, OUTSIDE_H)), outsideMat);
    outsideMesh.visible = true;
    outsideMesh.renderOrder = -2;
    outsideGroup.add(outsideMesh);

    var outsideShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.42, 0.07)), mats.softShadow);
    outsideShadow.position.set(0, -OUTSIDE_H / 2 + 0.012, -0.004);
    outsideShadow.renderOrder = -3;
    outsideGroup.add(outsideShadow);
    buildDoorFront(mats);

    var entry = loadArtTexture('manLook', function (loaded) {
      loaded.tex.wrapS = THREE.ClampToEdgeWrapping;
      loaded.tex.wrapT = THREE.ClampToEdgeWrapping;
      loaded.tex.repeat.set(1 / SHEET_COLS, 1 / SHEET_ROWS);
      loaded.tex.offset.set(0, 0.5);
      loaded.tex.needsUpdate = true;
      outsideMat.map = loaded.tex;
      outsideMat.color.setScalar(0.35);
      outsideMat.needsUpdate = true;
    });
    entry.tex.wrapS = THREE.ClampToEdgeWrapping;
    entry.tex.wrapT = THREE.ClampToEdgeWrapping;
    entry.tex.repeat.set(1 / SHEET_COLS, 1 / SHEET_ROWS);
    entry.tex.offset.set(0, 0.5);
    if (entry.ready) {
      outsideMat.map = entry.tex;
      outsideMat.color.setScalar(0.35);
      outsideMat.needsUpdate = true;
    }
  }

  function makeDrinkCan(bodyMat, bandMat, stripeMat, lidMat, tabMat) {
    var g = new THREE.Group();
    var body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.033, 0.033, 0.112, 18)), bodyMat);
    body.position.y = 0.056;
    g.add(body);

    var band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0339, 0.0339, 0.034, 18)), bandMat);
    band.position.y = 0.064;
    g.add(band);

    var stripeGeo = trackGeo(new THREE.CylinderGeometry(0.0341, 0.0341, 0.004, 18));
    var stripeTop = new THREE.Mesh(stripeGeo, stripeMat);
    stripeTop.position.y = 0.083;
    g.add(stripeTop);
    var stripeBot = new THREE.Mesh(stripeGeo, stripeMat);
    stripeBot.position.y = 0.045;
    g.add(stripeBot);

    var shoulder = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0285, 0.033, 0.013, 18)), lidMat);
    shoulder.position.y = 0.1185;
    g.add(shoulder);

    var rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0295, 0.0295, 0.004, 18)), lidMat);
    rim.position.y = 0.1255;
    g.add(rim);

    var tab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, 0.0025, 0.022)), tabMat);
    tab.position.y = 0.128;
    g.add(tab);
    return g;
  }

  function buildDrinks(mats) {
    var silverMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xb9c0c4,
      emissive: 0x3b4146,
      emissiveIntensity: 0.38,
      roughness: 0.36,
      metalness: 0.16
    }));
    var silverBandMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x364d66,
      emissive: 0x1a2635,
      emissiveIntensity: 0.35,
      roughness: 0.44,
      metalness: 0.12
    }));
    var silverStripeMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xe4eaef,
      emissive: 0x565c62,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.12
    }));
    var greenMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x2f7a56,
      emissive: 0x133826,
      emissiveIntensity: 0.38,
      roughness: 0.38,
      metalness: 0.14
    }));
    var greenBandMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xe6efe8,
      emissive: 0x4d5650,
      emissiveIntensity: 0.35,
      roughness: 0.42,
      metalness: 0.10
    }));
    var greenStripeMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x1c4f37,
      emissive: 0x0c2419,
      emissiveIntensity: 0.35,
      roughness: 0.42,
      metalness: 0.10
    }));
    var lidMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xdfe5ea,
      emissive: 0x4b5158,
      emissiveIntensity: 0.40,
      roughness: 0.30,
      metalness: 0.18
    }));
    var tabMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x7d8690,
      roughness: 0.40,
      metalness: 0.25
    }));

    drinksCounterGroup = new THREE.Group();
    drinksCounterGroup.visible = drinksWhere === 'counter';
    scene.add(drinksCounterGroup);

    var canCounter1 = makeDrinkCan(silverMat, silverBandMat, silverStripeMat, lidMat, tabMat);
    canCounter1.position.set(COUNTER_CAN_POSITIONS[0].x, COUNTER_CAN_POSITIONS[0].y, COUNTER_CAN_POSITIONS[0].z);
    drinksCounterGroup.add(canCounter1);

    var canCounter2 = makeDrinkCan(greenMat, greenBandMat, greenStripeMat, lidMat, tabMat);
    canCounter2.position.set(COUNTER_CAN_POSITIONS[1].x, COUNTER_CAN_POSITIONS[1].y, COUNTER_CAN_POSITIONS[1].z);
    drinksCounterGroup.add(canCounter2);

    var counterShadowGeo = trackGeo(new THREE.PlaneGeometry(0.11, 0.11));
    var cSh1 = new THREE.Mesh(counterShadowGeo, mats.softShadow);
    cSh1.rotation.x = -Math.PI / 2;
    cSh1.position.set(COUNTER_CAN_POSITIONS[0].x, COUNTER_CAN_POSITIONS[0].y + 0.001, COUNTER_CAN_POSITIONS[0].z);
    drinksCounterGroup.add(cSh1);
    var cSh2 = new THREE.Mesh(counterShadowGeo, mats.softShadow);
    cSh2.rotation.x = -Math.PI / 2;
    cSh2.position.set(COUNTER_CAN_POSITIONS[1].x, COUNTER_CAN_POSITIONS[1].y + 0.001, COUNTER_CAN_POSITIONS[1].z);
    drinksCounterGroup.add(cSh2);

    var outSilverMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xb9c0c4,
      emissive: 0xb9c0c4,
      emissiveIntensity: 0.62,
      roughness: 0.34,
      metalness: 0.14
    }));
    var outSilverBandMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x39526d,
      emissive: 0x39526d,
      emissiveIntensity: 0.56,
      roughness: 0.42,
      metalness: 0.10
    }));
    var outSilverStripeMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xe6edf2,
      emissive: 0xe6edf2,
      emissiveIntensity: 0.58,
      roughness: 0.32,
      metalness: 0.10
    }));
    var outGreenMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x2f7a56,
      emissive: 0x2f7a56,
      emissiveIntensity: 0.62,
      roughness: 0.36,
      metalness: 0.14
    }));
    var outGreenBandMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xeaf2ec,
      emissive: 0xeaf2ec,
      emissiveIntensity: 0.58,
      roughness: 0.40,
      metalness: 0.10
    }));
    var outGreenStripeMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x1c4f37,
      emissive: 0x1c4f37,
      emissiveIntensity: 0.54,
      roughness: 0.40,
      metalness: 0.10
    }));
    var outLidMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xe3e8ed,
      emissive: 0xe3e8ed,
      emissiveIntensity: 0.64,
      roughness: 0.28,
      metalness: 0.14
    }));

    drinksOutsideGroup = new THREE.Group();
    drinksOutsideGroup.visible = drinksWhere === 'outside';
    scene.add(drinksOutsideGroup);

    outsideDrinkLight = new THREE.PointLight(0xfff3de, 1.35, 1.6, 1.6);
    outsideDrinkLight.position.set(-0.075, 0.72, -2.26);
    drinksOutsideGroup.add(outsideDrinkLight);

    var canOut1 = makeDrinkCan(outSilverMat, outSilverBandMat, outSilverStripeMat, outLidMat, tabMat);
    canOut1.scale.setScalar(1.6);
    canOut1.position.set(-0.15, 0.30, -2.53);
    drinksOutsideGroup.add(canOut1);

    var canOut2 = makeDrinkCan(outGreenMat, outGreenBandMat, outGreenStripeMat, outLidMat, tabMat);
    canOut2.scale.setScalar(1.6);
    canOut2.position.set(0.0, 0.30, -2.53);
    drinksOutsideGroup.add(canOut2);

    var outContactGeo = trackGeo(new THREE.PlaneGeometry(0.18, 0.13));
    var outCastGeo = trackGeo(new THREE.PlaneGeometry(0.20, 0.16));
    var outXs = [-0.15, 0.0];
    for (var oi = 0; oi < outXs.length; oi++) {
      var oSh = new THREE.Mesh(outContactGeo, mats.softShadow);
      oSh.rotation.x = -Math.PI / 2;
      oSh.position.set(outXs[oi], 0.302, -2.53);
      drinksOutsideGroup.add(oSh);

      var oCast = new THREE.Mesh(outCastGeo, mats.softShadow);
      oCast.rotation.x = -Math.PI / 2;
      oCast.position.set(outXs[oi], 0.301, -2.555);
      drinksOutsideGroup.add(oCast);
    }
  }

  function applyMonitorTexture() {
    if (!monitorScreenMat) {
      return;
    }
    var entry = monitorMode === 'man' ? monitorCctvEntry : monitorEmptyEntry;
    if (entry && entry.ready) {
      monitorScreenMat.map = entry.tex;
      monitorScreenMat.color.setHex(0xe8eef5);
    } else {
      monitorScreenMat.map = null;
      monitorScreenMat.color.setHex(0x2d323a);
    }
    monitorScreenMat.needsUpdate = true;
  }

  function buildMonitor() {
    monitorScreenMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x2d323a,
      toneMapped: false
    }));

    var screenMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(MONITOR_W, MONITOR_H)), monitorScreenMat);
    screenMesh.position.set(MONITOR_POS.x, MONITOR_POS.y, MONITOR_POS.z);
    screenMesh.rotation.y = Math.PI;
    scene.add(screenMesh);

    var onScreenReady = function (loaded) {
      loaded.tex.wrapS = THREE.ClampToEdgeWrapping;
      loaded.tex.wrapT = THREE.ClampToEdgeWrapping;
      loaded.tex.needsUpdate = true;
      applyMonitorTexture();
    };
    monitorCctvEntry = getSharedArtTexture('cctv', onScreenReady);
    monitorEmptyEntry = getSharedArtTexture('cctvEmpty', onScreenReady);
    applyMonitorTexture();
  }

  function buildPickables() {
    addPickable('door', 1.70, 2.10, 0.45, 0.0, 1.25, -2.55, { x: 0.0, y: 1.25, z: -2.55 });
    tagHitMesh = addPickable('tag', 0.62, 0.34, 0.50, TAG_POS.x, 0.10, TAG_POS.z, { x: TAG_POS.x, y: 0.08, z: TAG_POS.z });
    addPickable('mirror', 0.45, 0.72, 0.78, -3.05, 2.18, -2.20, { x: -3.05, y: 2.18, z: -2.20 });
    addPickable('storage', 1.15, 2.05, 0.45, 0.72, 1.10, 2.55, { x: 0.72, y: 1.10, z: 2.55 });
    addPickable('monitor', 0.76, 0.56, 0.42, -0.38, 2.02, 2.55, { x: -0.38, y: 2.02, z: 2.55 });
    addPickable('phone', 0.58, 0.64, 0.42, -0.79, 1.30, 2.55, { x: -0.79, y: 1.30, z: 2.55 });

    anchors.front = new THREE.Vector3(0.0, 1.55, -2.55);
    anchors.counter = new THREE.Vector3(0.0, 1.15, 0.25);
  }

  function setSheetOffset(tex, cut) {
    tex.offset.set((cut % SHEET_COLS) / SHEET_COLS, 1 - (Math.floor(cut / SHEET_COLS) + 1) / SHEET_ROWS);
  }

  function applyManCut(sheet, cut) {
    manSheetKey = sheet;
    manCutIndex = cut;
    var entry = manSheetEntries && manSheetEntries[sheet];
    if (!entry) {
      if (manPlaneMat) {
        manPlaneMat.map = null;
        manPlaneMat.color.setScalar(manColorLevel * 0.35);
        manPlaneMat.needsUpdate = true;
      }
      return;
    }
    if (entry.ready) {
      setSheetOffset(entry.tex, cut);
      if (manPlaneMat && manPlaneMat.map !== entry.tex) {
        manPlaneMat.map = entry.tex;
        manPlaneMat.color.setScalar(manColorLevel);
        manPlaneMat.needsUpdate = true;
      }
      if (manPlane) {
        manPlane.visible = true;
      }
    } else if (manPlaneMat) {
      manPlaneMat.map = null;
      manPlaneMat.color.setScalar(manColorLevel * 0.35);
      manPlaneMat.needsUpdate = true;
    }
  }

  function applyManLoop(loopName) {
    manLoopKey = loopName;
    if (manAct) {
      manAct.setLoop(loopName);
    }
  }

  function createManAct() {
    var actData = (typeof STORY !== 'undefined' && STORY && STORY.manAct) ? STORY.manAct : null;
    if (typeof ManAct === 'undefined' || !ManAct || typeof ManAct.create !== 'function' || !actData) {
      return null;
    }
    var inst = ManAct.create({
      data: actData,
      onCut: applyManCut,
      onAction: function () {}
    });
    inst.setStill(reducedMotion);
    inst.setLoop(manLoopKey && actData.loops && Object.prototype.hasOwnProperty.call(actData.loops, manLoopKey) ? manLoopKey : 'door');
    return inst;
  }

  function syncManAnchors() {
    if (!manGroup) {
      return;
    }
    var mx = manGroup.position.x;
    var my = manGroup.position.y;
    var mz = manGroup.position.z;
    if (manBillboard) {
      manBillboard.position.copy(manGroup.position);
    }
    if (manHitMesh) {
      manHitMesh.position.set(mx, my + 0.96, mz);
    }
    if (anchors.man) {
      anchors.man.set(mx, my + 1.38, mz);
    }
  }

  function buildMan(mats) {
    var initPose = MAN_POSES[manState] || MAN_POSES.door;
    manGroup = new THREE.Group();
    manGroup.position.set(initPose.x, initPose.y, initPose.z);
    manGroup.rotation.y = initPose.rotY;
    manGroup.visible = manState !== 'gone';
    scene.add(manGroup);

    manBillboard = new THREE.Group();
    manBillboard.position.copy(manGroup.position);
    manBillboard.visible = manGroup.visible;
    scene.add(manBillboard);

    var actData = (typeof STORY !== 'undefined' && STORY && STORY.manAct) ? STORY.manAct : null;
    var sheetKeys = ['manLook', 'manShoe', 'manDoor'];
    if (actData && actData.motions) {
      var motionKeys = Object.keys(actData.motions);
      for (var mk = 0; mk < motionKeys.length; mk++) {
        var sk = actData.motions[motionKeys[mk]].sheet;
        if (sk && sheetKeys.indexOf(sk) === -1) {
          sheetKeys.push(sk);
        }
      }
    }

    manSheetEntries = {};
    for (var si = 0; si < sheetKeys.length; si++) {
      (function (key) {
        var entry = loadArtTexture(key, function (loaded) {
          loaded.tex.wrapS = THREE.ClampToEdgeWrapping;
          loaded.tex.wrapT = THREE.ClampToEdgeWrapping;
          loaded.tex.repeat.set(1 / SHEET_COLS, 1 / SHEET_ROWS);
          if (renderer && typeof renderer.initTexture === 'function') {
            renderer.initTexture(loaded.tex);
          }
          if (manSheetKey === key) {
            setSheetOffset(loaded.tex, manCutIndex);
            if (manPlaneMat) {
              manPlaneMat.map = loaded.tex;
              manPlaneMat.color.setScalar(manColorLevel);
              manPlaneMat.needsUpdate = true;
            }
            if (manPlane) {
              manPlane.visible = true;
            }
          }
        });
        entry.tex.wrapS = THREE.ClampToEdgeWrapping;
        entry.tex.wrapT = THREE.ClampToEdgeWrapping;
        entry.tex.repeat.set(1 / SHEET_COLS, 1 / SHEET_ROWS);
        manSheetEntries[key] = entry;
      })(sheetKeys[si]);
    }

    manPlaneMat = makeArtMaterial({ color: manColorLevel });
    manPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(MAN_PLANE_W, MAN_PLANE_H)), manPlaneMat);
    manPlane.position.set(0, MAN_PLANE_Y, 0);
    manBillboard.add(manPlane);

    var manShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.95, 0.50)), mats.softShadow);
    manShadow.rotation.x = -Math.PI / 2;
    manShadow.position.set(0, 0.012, 0);
    manBillboard.add(manShadow);

    manHitMesh = addPickable('man', 0.72, 1.86, 0.58, initPose.x, initPose.y + 0.96, initPose.z, {
      x: initPose.x,
      y: initPose.y + 1.38,
      z: initPose.z
    });

    manAct = createManAct();
    if (manSheetKey) {
      applyManCut(manSheetKey, manCutIndex);
    }
  }

  function buildGuest(mats) {
    guestGroup = new THREE.Group();
    guestGroup.position.set(GUEST_BASE_POS.x, GUEST_BASE_POS.y, GUEST_BASE_POS.z);
    guestGroup.visible = guestVisible;
    scene.add(guestGroup);

    guestPlaneMat = makeArtMaterial({ color: 0.95, opacity: guestVisible ? 1 : 0 });
    guestPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(GUEST_PLANE_W, GUEST_PLANE_H)), guestPlaneMat);
    guestPlane.position.set(0, GUEST_PLANE_Y, 0);
    guestGroup.add(guestPlane);

    guestShadowMat = trackMat(new THREE.MeshBasicMaterial({
      map: mats.softShadow.map,
      transparent: true,
      opacity: guestVisible ? 1 : 0,
      depthWrite: false
    }));
    var guestShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.84, 0.44)), guestShadowMat);
    guestShadow.rotation.x = -Math.PI / 2;
    guestShadow.position.set(0, 0.012, 0);
    guestGroup.add(guestShadow);

    guestHitMesh = addPickable('guest', 0.68, 1.66, 0.54, GUEST_BASE_POS.x, 0.83, GUEST_BASE_POS.z, {
      x: GUEST_BASE_POS.x,
      y: 1.28,
      z: GUEST_BASE_POS.z
    });

    var guestArt = getSharedArtTexture('guest', function (loaded) {
      if (guestPlaneMat) {
        guestPlaneMat.map = loaded.tex;
        guestPlaneMat.color.setScalar(0.95);
        guestPlaneMat.needsUpdate = true;
      }
    });
    if (guestArt.ready && guestPlaneMat) {
      guestPlaneMat.map = guestArt.tex;
      guestPlaneMat.color.setScalar(0.95);
      guestPlaneMat.needsUpdate = true;
    }
  }

  function buildPolice(mats) {
    policeGroup = new THREE.Group();
    policeGroup.visible = policeActive;
    scene.add(policeGroup);

    var glowTex = makeSirenGlowTexture();
    policeGlowRedMat = trackMat(new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xd9383a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    }));
    policeGlowBlueMat = trackMat(new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0x2970eb,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    }));

    var glowGeo = trackGeo(new THREE.PlaneGeometry(2.6, 2.2));
    var glowRed = new THREE.Mesh(glowGeo, policeGlowRedMat);
    glowRed.position.set(-0.95, 1.35, -2.56);
    policeGroup.add(glowRed);

    var glowBlue = new THREE.Mesh(glowGeo, policeGlowBlueMat);
    glowBlue.position.set(0.95, 1.35, -2.56);
    policeGroup.add(glowBlue);

    policeLightRed = new THREE.PointLight(0xd9383a, 0, 8.5, 1.6);
    policeLightRed.position.set(-1.1, 1.55, -2.05);
    policeGroup.add(policeLightRed);

    policeLightBlue = new THREE.PointLight(0x2970eb, 0, 8.5, 1.6);
    policeLightBlue.position.set(1.1, 1.55, -2.05);
    policeGroup.add(policeLightBlue);

    policeOfficerGroup = new THREE.Group();
    policeOfficerGroup.position.set(OFFICER_POS.x, OFFICER_POS.y, OFFICER_POS.z);
    policeOfficerGroup.visible = policeActive && policeArrived;
    policeGroup.add(policeOfficerGroup);

    officerPlaneMat = makeArtMaterial({ color: 0.90, opacity: (policeActive && policeArrived) ? 1 : 0 });
    officerPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(OFFICER_PLANE_W, OFFICER_PLANE_H)), officerPlaneMat);
    officerPlane.position.set(0, OFFICER_PLANE_Y, 0);
    policeOfficerGroup.add(officerPlane);

    officerShadowMat = trackMat(new THREE.MeshBasicMaterial({
      map: mats.softShadow.map,
      transparent: true,
      opacity: (policeActive && policeArrived) ? 1 : 0,
      depthWrite: false
    }));
    var officerShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.95, 0.50)), officerShadowMat);
    officerShadow.rotation.x = -Math.PI / 2;
    officerShadow.position.set(0, 0.012, 0);
    policeOfficerGroup.add(officerShadow);

    officerHitMesh = addPickable('police', 0.72, 1.85, 0.60, OFFICER_POS.x, 0.92, OFFICER_POS.z, {
      x: OFFICER_POS.x,
      y: 1.08,
      z: OFFICER_POS.z
    });

    var officerArt = getSharedArtTexture('officer', function (loaded) {
      if (officerPlaneMat) {
        officerPlaneMat.map = loaded.tex;
        officerPlaneMat.color.setScalar(0.90);
        officerPlaneMat.needsUpdate = true;
      }
    });
    if (officerArt.ready && officerPlaneMat) {
      officerPlaneMat.map = officerArt.tex;
      officerPlaneMat.color.setScalar(0.90);
      officerPlaneMat.needsUpdate = true;
    }
  }

  function buildLights() {
    var hemi = new THREE.HemisphereLight(0xeeece8, 0x797672, 1.08);
    scene.add(hemi);

    ceilingLights = [];
    var lightZs = [-0.95, 0.85];
    for (var i = 0; i < lightZs.length; i++) {
      var light = new THREE.PointLight(0xf8f6f2, CEILING_LIGHT_BASE, 10.5, 1.5);
      light.position.set(0, 2.45, lightZs[i]);
      scene.add(light);
      ceilingLights.push(light);
    }
  }

  function updateBillboards() {
    if (!camera) {
      return;
    }
    var cx = camera.position.x;
    var cz = camera.position.z;
    if (manGroup && manBillboard) {
      manBillboard.visible = manGroup.visible;
      manBillboard.position.copy(manGroup.position);
      manBillboard.rotation.y = Math.atan2(cx - manGroup.position.x, cz - manGroup.position.z);
    }
    if (guestGroup) {
      guestGroup.rotation.y = Math.atan2(cx - guestGroup.position.x, cz - guestGroup.position.z);
    }
    if (policeOfficerGroup) {
      policeOfficerGroup.rotation.y = Math.atan2(cx - policeOfficerGroup.position.x, cz - policeOfficerGroup.position.z);
    }
  }

  function canUseTensionFov() {
    if (reducedMotion) {
      return false;
    }
    var h = (canvas && canvas.clientHeight) || window.innerHeight || 0;
    return h >= 560;
  }

  function getBaseDesiredFov() {
    return baseFov - (canUseTensionFov() ? tensionFovOffset : 0);
  }

  function applyCameraImmediate(pos, yaw, pitch, fov) {
    if (!camera || !curPos) {
      return;
    }
    if (pos) {
      curPos.copy(pos);
    }
    if (typeof yaw === 'number' && isFinite(yaw)) {
      curYaw = yaw;
    }
    if (typeof pitch === 'number' && isFinite(pitch)) {
      curPitch = pitch;
    }
    if (typeof fov === 'number' && isFinite(fov)) {
      curFov = fov;
    }
    camera.position.copy(curPos);
    camera.rotation.set(curPitch, curYaw, 0);
    if (Math.abs(camera.fov - curFov) > 1e-4) {
      camera.fov = curFov;
      camera.updateProjectionMatrix();
    }
  }

  function applyCameraFrame(nextPos, nextYaw, nextPitch, nextFov, stepDt, immediate) {
    if (!camera || !curPos) {
      return;
    }
    if (immediate || reducedMotion) {
      applyCameraImmediate(nextPos, nextYaw, nextPitch, nextFov);
      return;
    }
    var dtClamped = clamp(stepDt, 0, CAM_MAX_DT);

    if (nextPos) {
      tempVecB.copy(nextPos).sub(curPos);
      var posDist = tempVecB.length();
      var maxPosStep = CAM_MAX_POS_SPEED * dtClamped;
      if (posDist > maxPosStep) {
        if (posDist > 1e-9) {
          tempVecB.multiplyScalar(maxPosStep / posDist);
          curPos.add(tempVecB);
        }
      } else {
        curPos.copy(nextPos);
      }
    }

    var yawGoal = (typeof nextYaw === 'number' && isFinite(nextYaw)) ? nextYaw : curYaw;
    var pitchGoal = (typeof nextPitch === 'number' && isFinite(nextPitch)) ? nextPitch : curPitch;
    var yawDiff = yawGoal - curYaw;
    var pitchDiff = pitchGoal - curPitch;
    var angleDist = Math.hypot(yawDiff, pitchDiff);
    var maxAngleStep = CAM_MAX_ANGLE_SPEED * dtClamped;
    if (angleDist > maxAngleStep) {
      if (angleDist > 1e-9) {
        var angleScale = maxAngleStep / angleDist;
        curYaw += yawDiff * angleScale;
        curPitch += pitchDiff * angleScale;
      }
    } else {
      curYaw = yawGoal;
      curPitch = pitchGoal;
    }

    var fovGoal = (typeof nextFov === 'number' && isFinite(nextFov)) ? nextFov : curFov;
    var fovDiff = fovGoal - curFov;
    var maxFovStep = CAM_MAX_FOV_SPEED * dtClamped;
    if (Math.abs(fovDiff) > maxFovStep) {
      curFov += fovDiff > 0 ? maxFovStep : -maxFovStep;
    } else {
      curFov = fovGoal;
    }

    camera.position.copy(curPos);
    camera.rotation.set(curPitch, curYaw, 0);
    if (Math.abs(camera.fov - curFov) > 1e-4) {
      camera.fov = curFov;
      camera.updateProjectionMatrix();
    }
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
      baseFov = clamp(vfovDeg, 58, 102);
    } else {
      baseFov = 58;
    }
    if (!canUseTensionFov()) {
      tensionAnim = null;
      tensionFovOffset = 0;
    }
    var desiredFov = getBaseDesiredFov();
    curFov = desiredFov;
    camera.fov = desiredFov;
    if (camAnim && camAnim.kind === 'unfocus') {
      camAnim.anchorFov = desiredFov;
      camAnim.endFov = desiredFov;
    }
    if (!(isFocused && (focusedId === 'counter' || focusedId === 'guest'))) {
      targetFov = desiredFov;
    }
    camera.updateProjectionMatrix();
  }

  function startTensionFovTransition(immediate) {
    if (!camera) {
      return;
    }
    var allowFov = canUseTensionFov();
    var targetOffset = (allowFov && isFocused && focusedId === 'counter')
      ? tensionValue * TENSION_MAX_FOV_DROP
      : 0;
    if (immediate || !allowFov) {
      tensionAnim = null;
      tensionFovOffset = targetOffset;
      if (isFocused && (focusedId === 'counter' || focusedId === 'guest')) {
        syncCurrentFocus(false);
      } else if (!camAnim) {
        var nextFov = getBaseDesiredFov();
        targetFov = nextFov;
        if (reducedMotion || !running) {
          applyCameraImmediate(curPos, curYaw, curPitch, nextFov);
        }
      }
      return;
    }
    if (Math.abs(targetOffset - tensionFovOffset) > 0.001) {
      tensionAnim = {
        startTime: performance.now(),
        duration: TENSION_FOV_DUR,
        startVal: tensionFovOffset,
        endVal: targetOffset
      };
    } else {
      tensionAnim = null;
    }
  }

  function setTension(v) {
    tensionValue = clamp(Number(v) || 0, 0, 1);
    if (!tensionOverlayEl) {
      tensionOverlayEl = document.getElementById('tension-vignette');
    }
    if (tensionOverlayEl) {
      tensionOverlayEl.style.opacity = String(tensionValue);
    }
    startTensionFovTransition(reducedMotion || !(isFocused && focusedId === 'counter'));
    renderOnce();
  }

  function resetLightFlicker() {
    lightFlicker = null;
    for (var i = 0; i < ceilingLights.length; i++) {
      ceilingLights[i].intensity = CEILING_LIGHT_BASE;
    }
    for (var wi = 0; wi < interiorWallMats.length; wi++) {
      var wm = interiorWallMats[wi];
      if (wm && wm.userData.baseEmissive !== undefined) {
        wm.emissiveIntensity = wm.userData.baseEmissive;
      }
    }
    if (ceilingLampMat) {
      ceilingLampMat.color.setHex(CEILING_LAMP_HEX);
    }
    if (flickerOverlayEl) {
      flickerOverlayEl.style.opacity = '0';
    }
  }

  function flickerLight() {
    if (!renderer) {
      return;
    }
    lightFlicker = {
      startTime: performance.now(),
      duration: FLICKER_DUR
    };
  }

  function readReducedMotion() {
    if (!window.matchMedia || motionQuery) {
      return;
    }
    motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion = !!motionQuery.matches;
    motionHandler = function (e) {
      reducedMotion = !!e.matches;
      if (manAct) {
        manAct.setStill(reducedMotion);
      }
      startTensionFovTransition(true);
      renderOnce();
    };
    if (motionQuery.addEventListener) {
      motionQuery.addEventListener('change', motionHandler);
    } else if (motionQuery.addListener) {
      motionQuery.addListener(motionHandler);
    }
  }

  function handleVisibility() {
    var nowMs = performance.now();
    var wasHidden = hiddenPaused;
    hiddenPaused = document.hidden;
    if (hiddenPaused) {
      if (!wasHidden) {
        hiddenAt = nowMs;
        if (policeActive && !policeArrived && policeClockFrom > 0) {
          policeElapsedMs += Math.max(0, nowMs - policeClockFrom);
          policeClockFrom = 0;
        }
      }
      clearPoliceArriveTimer();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      if (wasHidden && hiddenAt > 0) {
        if (manAnim) {
          manAnim.startTime += Math.max(0, nowMs - Math.max(hiddenAt, manAnim.startTime));
        }
        if (manSwap) {
          manSwap.startTime += Math.max(0, nowMs - Math.max(hiddenAt, manSwap.startTime));
        }
        if (guestFade) {
          guestFade.startTime += Math.max(0, nowMs - Math.max(hiddenAt, guestFade.startTime));
        }
        if (officerFade) {
          officerFade.startTime += Math.max(0, nowMs - Math.max(hiddenAt, officerFade.startTime));
        }
        if (camAnim) {
          camAnim.startTime += Math.max(0, nowMs - Math.max(hiddenAt, camAnim.startTime));
        }
        if (tensionAnim) {
          tensionAnim.startTime += Math.max(0, nowMs - Math.max(hiddenAt, tensionAnim.startTime));
        }
        if (lightFlicker) {
          lightFlicker.startTime += Math.max(0, nowMs - Math.max(hiddenAt, lightFlicker.startTime));
        }
      }
      if (policeActive && !policeArrived && policeClockFrom === 0) {
        policeClockFrom = nowMs;
      }
      hiddenAt = 0;
      lastTime = nowMs;
      if (running && !rafId) {
        rafId = requestAnimationFrame(tick);
      } else {
        syncPoliceArriveTimer(nowMs);
      }
    }
  }

  function init(canvasEl) {
    if (renderer) {
      return true;
    }
    if (typeof THREE === 'undefined' || !THREE) {
      return false;
    }
    canvas = canvasEl;
    if (!canvas) {
      return false;
    }
    readReducedMotion();
    tensionOverlayEl = document.getElementById('tension-vignette');
    flickerOverlayEl = document.getElementById('flicker-overlay');
    if (tensionOverlayEl) {
      tensionOverlayEl.style.opacity = String(tensionValue);
    }
    hiddenPaused = !!document.hidden;
    hiddenAt = hiddenPaused ? performance.now() : 0;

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
    renderer.toneMappingExposure = BASE_EXPOSURE * (1 - blackoutValue * 0.85);
    renderer.shadowMap.enabled = false;

    artTextureCache = {};
    sharedGeos = [];
    sharedMats = [];
    sharedTex = [];
    pickables = [];
    anchors = {};
    interiorWallMats = [];

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0e14);

    camera = new THREE.PerspectiveCamera(58, 1, 0.05, 30);
    camera.rotation.order = 'YXZ';
    curPos = new THREE.Vector3(BASE_POS.x, BASE_POS.y, BASE_POS.z);
    targetPos = null;
    curFov = 58;
    targetFov = 58;
    applyCameraImmediate(curPos, curYaw, curPitch, curFov);

    raycaster = new THREE.Raycaster();
    pointerNdc = new THREE.Vector2();
    projVec = new THREE.Vector3();
    lookTargetVec = new THREE.Vector3();
    lookMatrix = new THREE.Matrix4();
    lookEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    targetQuat = new THREE.Quaternion();
    upVec = new THREE.Vector3(0, 1, 0);
    callEvalCam = new THREE.PerspectiveCamera(58, 1, 0.05, 30);
    callEvalCam.rotation.order = 'YXZ';
    callEvalPts = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    callCamSpaceVec = new THREE.Vector3();
    callProjVec = new THREE.Vector3();
    manScreenPt = new THREE.Vector3();
    tempVecA = new THREE.Vector3();
    tempVecB = new THREE.Vector3();
    policeRedColor = new THREE.Color(0xd9383a);
    policeBlueColor = new THREE.Color(0x2970eb);

    var mats = {
      front: makeFrontWallMaterial('front', 0x1c2430),
      back: makeWallMaterial('back', 0x353733, true),
      shelves: makeWallMaterial('shelves', 0x353733, true),
      fridge: makeWallMaterial('fridge', 0x2c343a, true),
      floor: makeTiledSurfaceMaterial(
        'floor',
        ROOM_W / 2.4,
        ROOM_D / 2.4,
        0x494844,
        0.68,
        0.04,
        { bump: 1.4, rough: 0.84 },
        { colorHex: 0xe9e5de, emissiveHex: 0xfbf6ef, emissiveIntensity: 0.16, vertexColors: true }
      ),
      ceiling: makeTiledSurfaceMaterial(
        'ceiling',
        ROOM_W / 1.2,
        ROOM_D / 1.2,
        0x363634,
        0.88,
        0.02,
        { bump: 1.0, rough: 1.0 },
        { colorHex: 0xd8d6d2 }
      ),
      seamTrim: trackMat(new THREE.MeshBasicMaterial({ color: 0x0b0e14 })),
      cornerShade: trackMat(new THREE.MeshBasicMaterial({
        map: makeCornerShadeTexture(),
        transparent: true,
        depthWrite: false
      })),
      ceilingLamp: trackMat(new THREE.MeshBasicMaterial({ color: CEILING_LAMP_HEX })),
      posScreen: trackMat(new THREE.MeshBasicMaterial({
        map: makePosScreenTexture(),
        toneMapped: false
      })),
      softShadow: trackMat(new THREE.MeshBasicMaterial({
        map: makeSoftShadowTexture(),
        transparent: true,
        depthWrite: false
      }))
    };
    ceilingLampMat = mats.ceilingLamp;

    buildShell(mats);
    buildCounter(mats);
    buildTag(mats);
    buildOutside(mats);
    buildDrinks(mats);
    buildMonitor();
    buildPickables();
    buildMan(mats);
    buildGuest(mats);
    buildPolice(mats);
    buildLights();
    if (typeof BakeView !== 'undefined' && BakeView && typeof BakeView.apply === 'function') {
      BakeView.apply({
        scene: scene, mats: mats, guest: guestPlane, man: manPlane, officer: officerPlane,
        lamps: ceilingLights, lampBase: CEILING_LIGHT_BASE, red: policeLightRed, blue: policeLightBlue,
        renderer: renderer, renderOnce: renderOnce
      });
    }

    if (blackoutValue > 0) {
      setBlackout(blackoutValue, true);
    }

    resize();
    updateBillboards();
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
    startTensionFovTransition(true);
    syncCurrentFocus(false, true);
    updateBillboards();
    renderOnce();
  }

  function start() {
    if (!renderer) {
      return;
    }
    running = true;
    clearPoliceArriveTimer();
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
    syncPoliceArriveTimer(performance.now());
  }

  function setLook(yaw, pitch) {
    targetYaw = yaw;
    targetPitch = clamp(pitch, MIN_PITCH, MAX_PITCH);
    velYaw = 0;
    velPitch = 0;
    if (reducedMotion || !isFocused) {
      curYaw = targetYaw;
      curPitch = targetPitch;
      applyCameraImmediate(curPos, targetYaw, targetPitch, curFov);
    }
    renderOnce();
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
      applyCameraImmediate(curPos, targetYaw, targetPitch, curFov);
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

  function computeUpperHalfPitch(basePitch) {
    if (!camera) {
      return basePitch;
    }
    var vfovRad = (camera.fov * Math.PI) / 180;
    var targetNdcY = camera.aspect < 1 ? 0.38 : 0.28;
    var offsetRad = Math.atan(targetNdcY * Math.tan(vfovRad / 2));
    return clamp(basePitch - offsetRad, FOCUS_MIN_PITCH, FOCUS_MAX_PITCH);
  }

  function getActiveCounterSubject(forceGuest) {
    if (!forceGuest && manGroup && manState !== 'gone') {
      if (manState === 'counter' || manState === 'near') {
        return {
          x: manGroup.position.x,
          y: manGroup.position.y,
          z: manGroup.position.z,
          headTopY: MAN_PLANE_H,
          faceY: 1.66,
          chestY: 1.32,
          handY: 0.75,
          halfW: MAN_PLANE_W * 0.5,
          isNear: manState === 'near'
        };
      }
      return {
        x: MAN_POSES.counter.x,
        y: MAN_POSES.counter.y,
        z: MAN_POSES.counter.z,
        headTopY: MAN_PLANE_H,
        faceY: 1.66,
        chestY: 1.32,
        handY: 0.75,
        halfW: MAN_PLANE_W * 0.5,
        isNear: false
      };
    }
    if (guestGroup && guestVisible) {
      return {
        x: guestGroup.position.x,
        y: guestGroup.position.y,
        z: guestGroup.position.z,
        headTopY: GUEST_PLANE_H,
        faceY: 1.44,
        chestY: 1.13,
        handY: 0.75,
        halfW: GUEST_PLANE_W * 0.5,
        isNear: false
      };
    }
    return {
      x: MAN_POSES.counter.x,
      y: MAN_POSES.counter.y,
      z: MAN_POSES.counter.z,
      headTopY: MAN_PLANE_H,
      faceY: 1.66,
      chestY: 1.32,
      handY: 0.75,
      halfW: MAN_PLANE_W * 0.5,
      isNear: false
    };
  }

  function evalCounterProjection(camX, camY, camZ, yaw, pitch, fov, aspect, w, h, subject) {
    callEvalCam.fov = fov;
    callEvalCam.aspect = aspect;
    callEvalCam.position.set(camX, camY, camZ);
    callEvalCam.rotation.set(pitch, yaw, 0);
    callEvalCam.updateProjectionMatrix();
    callEvalCam.updateMatrixWorld(true);

    var nearZ = -(callEvalCam.near || 0.05);
    var projY = function (px, py, pz) {
      callCamSpaceVec.set(px, py, pz).applyMatrix4(callEvalCam.matrixWorldInverse);
      if (callCamSpaceVec.z >= nearZ) {
        return NaN;
      }
      callProjVec.set(px, py, pz).project(callEvalCam);
      if (callProjVec.z <= -1 || callProjVec.z >= 1) {
        return NaN;
      }
      return (-callProjVec.y * 0.5 + 0.5) * h;
    };

    var rotY = Math.atan2(camX - subject.x, camZ - subject.z);
    var cosY = Math.cos(rotY);
    var sinY = Math.sin(rotY);
    var hw = subject.halfW;
    var valid = true;

    var hatY = Infinity;
    var hatOffsets = [-hw, 0, hw];
    for (var hi = 0; hi < 3; hi++) {
      var lxH = hatOffsets[hi];
      var pyH = projY(subject.x + lxH * cosY, subject.y + subject.headTopY, subject.z - lxH * sinY);
      if (!isFinite(pyH)) {
        valid = false;
      } else if (pyH < hatY) {
        hatY = pyH;
      }
    }

    var faceY = projY(subject.x, subject.y + subject.faceY, subject.z);
    if (!isFinite(faceY)) {
      valid = false;
    }

    var handY = -Infinity;
    for (var hdi = 0; hdi < 3; hdi++) {
      var lxD = hatOffsets[hdi];
      var pyD = projY(subject.x + lxD * cosY, subject.y + subject.handY, subject.z - lxD * sinY);
      if (!isFinite(pyD)) {
        valid = false;
      } else if (pyD > handY) {
        handY = pyD;
      }
    }

    var canY = -Infinity;
    for (var ci = 0; ci < COUNTER_CAN_POSITIONS.length; ci++) {
      var can = COUNTER_CAN_POSITIONS[ci];
      var dcx = camX - can.x;
      var dcz = camZ - can.z;
      var dLen = Math.hypot(dcx, dcz) || 1;
      var dirX = dcx / dLen;
      var dirZ = dcz / dLen;
      var canPtsX = [can.x + dirX * CAN_RADIUS, can.x + CAN_RADIUS, can.x - CAN_RADIUS, can.x, can.x];
      var canPtsZ = [can.z + dirZ * CAN_RADIUS, can.z, can.z, can.z + CAN_RADIUS, can.z - CAN_RADIUS];
      for (var cp = 0; cp < 5; cp++) {
        var pyC = projY(canPtsX[cp], can.y, canPtsZ[cp]);
        if (!isFinite(pyC)) {
          valid = false;
        } else if (pyC > canY) {
          canY = pyC;
        }
      }
    }

    if (!isFinite(hatY) || !isFinite(handY) || !isFinite(canY)) {
      valid = false;
    }
    return {
      valid: valid,
      hatY: hatY,
      faceY: faceY,
      handY: handY,
      canY: canY
    };
  }

  function solvePitchForTop(camX, cy, cz, yaw, fov, aspect, w, h, subject, targetHatY) {
    var elevHead = Math.atan2(subject.y + subject.headTopY - cy, cz - subject.z);
    var lo = FOCUS_MIN_PITCH;
    var hi = FOCUS_MAX_PITCH;
    for (var i = 0; i < 20; i++) {
      var mid = (lo + hi) * 0.5;
      var p = evalCounterProjection(camX, cy, cz, yaw, mid, fov, aspect, w, h, subject);
      if (!isFinite(p.hatY)) {
        if (mid < elevHead) {
          lo = mid;
        } else {
          hi = mid;
        }
      } else if (p.hatY < targetHatY) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    var finalProj = evalCounterProjection(camX, cy, cz, yaw, hi, fov, aspect, w, h, subject);
    return { pitch: hi, proj: finalProj };
  }

  function solveCounterCamera(forceGuest, requestedFov) {
    if (!camera || !canvas) {
      return {
        pos: { x: FOCUS_POSES.counter.pos.x, y: FOCUS_POSES.counter.pos.y, z: FOCUS_POSES.counter.pos.z },
        yaw: BASE_YAW,
        pitch: BASE_PITCH,
        fov: baseFov
      };
    }
    var subject = getActiveCounterSubject(forceGuest);
    var w = canvas.clientWidth || window.innerWidth || 390;
    var h = canvas.clientHeight || window.innerHeight || 844;
    var aspect = w / Math.max(1, h);
    var isLandscape = aspect >= 1;
    var desiredFov = (typeof requestedFov === 'number' && isFinite(requestedFov))
      ? requestedFov
      : getBaseDesiredFov();
    var camX = 0.0;
    var yaw = 0.0;
    var baseCamY = isLandscape ? 1.45 : 1.48;
    var zMin = isLandscape
      ? (subject.isNear ? 1.45 : 1.30)
      : (subject.isNear ? 0.95 : 0.80);
    var zMax = 2.42;
    var minCamY = 1.15;
    var maxFov = 102;

    var topLimit;
    var bottomLimit;
    var requireHand;
    if (callSafeArea) {
      var safeTop = clamp(callSafeArea.top, 0, Math.max(0, h - 24));
      var safeBottom = clamp(callSafeArea.bottom, safeTop + 24, h);
      var safeHeight = safeBottom - safeTop;
      topLimit = safeTop + 6.5;
      bottomLimit = Math.max(topLimit + 4, safeBottom - 6.5);
      requireHand = safeHeight >= 220;
    } else {
      topLimit = 6.5;
      bottomLimit = h * 0.86;
      requireHand = true;
    }

    var hatMin = h * 0.09;
    var hatMax = h * 0.20;
    var strictTopMin = Math.max(hatMin, topLimit);
    var preferredTop = strictTopMin <= hatMax
      ? clamp(h * 0.16, strictTopMin, hatMax)
      : topLimit;

    var fitsProj = function (proj, mode) {
      if (!proj.valid) {
        return false;
      }
      if (proj.hatY < topLimit - 0.05 || proj.faceY < topLimit - 0.05 || proj.faceY > bottomLimit + 0.05) {
        return false;
      }
      if (mode === 'all') {
        return proj.canY <= bottomLimit + 0.05 && proj.handY <= bottomLimit + 0.05;
      }
      if (mode === 'can') {
        return proj.canY <= bottomLimit + 0.05;
      }
      return true;
    };

    var evalAt = function (cy, cz, fov, targetHatY) {
      return solvePitchForTop(camX, cy, cz, yaw, fov, aspect, w, h, subject, targetHatY);
    };

    var pack = function (cy, cz, fov, solved) {
      return {
        pos: { x: camX, y: cy, z: cz },
        yaw: yaw,
        pitch: solved.pitch,
        fov: fov
      };
    };

    var tryHeightAndFov = function (mode) {
      var sMinY = evalAt(minCamY, zMax, desiredFov, topLimit);
      if (fitsProj(sMinY.proj, mode)) {
        var yLo = minCamY;
        var yHi = baseCamY;
        var yBest = sMinY;
        for (var yi = 0; yi < 14; yi++) {
          var yMid = (yLo + yHi) * 0.5;
          var sY = evalAt(yMid, zMax, desiredFov, topLimit);
          if (fitsProj(sY.proj, mode)) {
            yLo = yMid;
            yBest = sY;
          } else {
            yHi = yMid;
          }
        }
        return pack(yLo, zMax, desiredFov, yBest);
      }

      if (desiredFov < maxFov) {
        var sMaxF = evalAt(minCamY, zMax, maxFov, topLimit);
        if (fitsProj(sMaxF.proj, mode)) {
          var fLo = desiredFov;
          var fHi = maxFov;
          var fBest = sMaxF;
          for (var fi = 0; fi < 16; fi++) {
            var fMid = (fLo + fHi) * 0.5;
            var sF = evalAt(minCamY, zMax, fMid, topLimit);
            if (fitsProj(sF.proj, mode)) {
              fHi = fMid;
              fBest = sF;
            } else {
              fLo = fMid;
            }
          }
          return pack(minCamY, zMax, fHi, fBest);
        }
      }
      return null;
    };

    var primaryMode = requireHand ? 'all' : 'can';

    // 1단계: 기본 거리 zMin, baseCamY, desiredFov
    var sPref = evalAt(baseCamY, zMin, desiredFov, preferredTop);
    if (fitsProj(sPref.proj, primaryMode)) {
      return pack(baseCamY, zMin, desiredFov, sPref);
    }
    if (strictTopMin < preferredTop) {
      var sStrictMin = evalAt(baseCamY, zMin, desiredFov, strictTopMin);
      if (fitsProj(sStrictMin.proj, primaryMode)) {
        var tLo = strictTopMin;
        var tHi = preferredTop;
        var tBest = sStrictMin;
        for (var ti = 0; ti < 14; ti++) {
          var tMid = (tLo + tHi) * 0.5;
          var sT = evalAt(baseCamY, zMin, desiredFov, tMid);
          if (fitsProj(sT.proj, primaryMode)) {
            tLo = tMid;
            tBest = sT;
          } else {
            tHi = tMid;
          }
        }
        return pack(baseCamY, zMin, desiredFov, tBest);
      }
    }

    // 2단계: 거리 z ∈ [zMin, zMax] 후퇴 (baseCamY, desiredFov, strictTopMin)
    var sZMax = evalAt(baseCamY, zMax, desiredFov, strictTopMin);
    if (fitsProj(sZMax.proj, primaryMode)) {
      var zLo = zMin;
      var zHi = zMax;
      var zBest = sZMax;
      for (var zi = 0; zi < 16; zi++) {
        var zMid = (zLo + zHi) * 0.5;
        var sZ = evalAt(baseCamY, zMid, desiredFov, strictTopMin);
        if (fitsProj(sZ.proj, primaryMode)) {
          zHi = zMid;
          zBest = sZ;
        } else {
          zLo = zMid;
        }
      }
      return pack(baseCamY, zHi, desiredFov, zBest);
    }

    // 3단계: topLimit < strictTopMin일 때만 hatY를 strictTopMin -> topLimit으로 연속 완화
    if (topLimit < strictTopMin) {
      var sTopLim = evalAt(baseCamY, zMax, desiredFov, topLimit);
      if (fitsProj(sTopLim.proj, primaryMode)) {
        var rLo = topLimit;
        var rHi = strictTopMin;
        var rBest = sTopLim;
        for (var ri = 0; ri < 14; ri++) {
          var rMid = (rLo + rHi) * 0.5;
          var sR = evalAt(baseCamY, zMax, desiredFov, rMid);
          if (fitsProj(sR.proj, primaryMode)) {
            rLo = rMid;
            rBest = sR;
          } else {
            rHi = rMid;
          }
        }
        return pack(baseCamY, zMax, desiredFov, rBest);
      }
    }

    // 4~5단계: 카메라 높이 하강 + 시야각 확대
    var res = tryHeightAndFov(primaryMode);
    if (res) {
      return res;
    }

    // 6단계: 우선순위 폴백 (모자·얼굴 > 캔 > 손끝)
    if (primaryMode === 'all') {
      res = tryHeightAndFov('can');
      if (res) {
        return res;
      }
    }
    res = tryHeightAndFov('face');
    if (res) {
      return res;
    }

    var fallbackFov = Math.max(desiredFov, maxFov);
    var sFallback = evalAt(minCamY, zMax, fallbackFov, topLimit);
    return pack(minCamY, zMax, fallbackFov, sFallback);
  }

  function enforceCounterSafeBounds() {
    if (!callSafeArea || !camera || !canvas || !curPos || !isFocused || (focusedId !== 'counter' && focusedId !== 'guest')) {
      return;
    }
    var w = canvas.clientWidth || window.innerWidth || 390;
    var h = canvas.clientHeight || window.innerHeight || 844;
    var aspect = w / Math.max(1, h);
    var safeTop = clamp(callSafeArea.top, 0, Math.max(0, h - 24));
    var safeBottom = clamp(callSafeArea.bottom, safeTop + 24, h);
    var hardTop = safeTop + 6;
    var hardBottom = Math.max(hardTop + 2, safeBottom - 6);
    var requireHand = (safeBottom - safeTop) >= 220;
    var subject = getActiveCounterSubject(focusedId === 'guest');

    var checkPos;
    var checkYaw;
    var checkPitch;
    var checkFov;
    if (camAnim && (camAnim.kind === 'focus' || camAnim.kind === 'adjust')) {
      checkPos = camAnim.endPos;
      checkYaw = camAnim.endYaw;
      checkPitch = camAnim.endPitch;
      checkFov = camAnim.endFov !== undefined ? camAnim.endFov : curFov;
    } else {
      checkPos = targetPos || curPos;
      checkYaw = targetYaw;
      checkPitch = targetPitch;
      checkFov = targetFov;
    }

    var targetProj = evalCounterProjection(checkPos.x, checkPos.y, checkPos.z, checkYaw, checkPitch, checkFov, aspect, w, h, subject);
    var isOk = function (p, needHand) {
      return p.valid &&
        p.hatY >= hardTop &&
        p.faceY >= hardTop &&
        p.faceY <= hardBottom &&
        p.canY <= hardBottom &&
        (!needHand || p.handY <= hardBottom);
    };
    if (isOk(targetProj, requireHand)) {
      return;
    }
    syncCurrentFocus(!reducedMotion);
  }

  function computeOutsideDrinksGoal() {
    var pos = { x: -0.06, y: 0.78, z: -1.72 };
    var tanHalf = camera ? Math.tan((camera.fov * Math.PI) / 360) : Math.tan((58 * Math.PI) / 360);
    var elevBot = Math.atan2(0.30 - pos.y, pos.z - (-2.53));
    var pitch = clamp(elevBot - Math.atan((1 - 2 * 0.35) * tanHalf), FOCUS_MIN_PITCH, FOCUS_MAX_PITCH);
    return { pos: pos, yaw: 0.0, pitch: pitch, fov: baseFov };
  }

  function computeFocusGoal(id) {
    if (id === 'counter' || id === 'guest') {
      if (id === 'guest' && (!guestGroup || !guestVisible)) {
        return null;
      }
      return solveCounterCamera(id === 'guest', getBaseDesiredFov());
    }
    if (id === 'door' && drinksWhere === 'outside') {
      return computeOutsideDrinksGoal();
    }
    if (id === 'front') {
      return {
        pos: { x: BASE_POS.x, y: BASE_POS.y, z: BASE_POS.z },
        yaw: BASE_YAW,
        pitch: BASE_PITCH,
        fov: baseFov
      };
    }
    var pose = resolveDynamicFocusPose(id);
    if (!pose) {
      return null;
    }
    var angles = computeAngles(pose.pos, pose.look);
    var pitch = pose.upperHalf
      ? computeUpperHalfPitch(angles.pitch)
      : clamp(angles.pitch, FOCUS_MIN_PITCH, FOCUS_MAX_PITCH);
    return {
      pos: { x: pose.pos.x, y: pose.pos.y, z: pose.pos.z },
      yaw: angles.yaw,
      pitch: pitch,
      fov: baseFov
    };
  }

  function syncCurrentFocus(smooth, forceImmediate, restart) {
    if (!isFocused || !focusedId || !camera || !curPos) {
      return;
    }
    var goal = computeFocusGoal(focusedId);
    if (!goal) {
      return;
    }
    if (!targetPos) {
      targetPos = new THREE.Vector3();
    }
    targetPos.set(goal.pos.x, goal.pos.y, goal.pos.z);

    var newEndYaw = curYaw + shortestAngleDelta(curYaw, goal.yaw);
    var instant = reducedMotion || !running || !!forceImmediate;
    if (instant) {
      targetYaw = newEndYaw;
      targetPitch = goal.pitch;
      targetFov = goal.fov;
      camAnim = null;
      applyCameraImmediate(targetPos, targetYaw, targetPitch, targetFov);
      return;
    }

    if (camAnim && (camAnim.kind === 'focus' || camAnim.kind === 'adjust')) {
      var posDelta = camAnim.endPos.distanceTo(targetPos);
      var yawDelta = Math.abs(shortestAngleDelta(camAnim.endYaw, goal.yaw));
      var pitchDelta = Math.abs(camAnim.endPitch - goal.pitch);
      var fovDelta = Math.abs((camAnim.endFov !== undefined ? camAnim.endFov : curFov) - goal.fov);
      if (posDelta < 1e-5 && yawDelta < 1e-5 && pitchDelta < 1e-5 && fovDelta < 1e-4) {
        return;
      }
      var nowMs = performance.now();
      var remTime = camAnim.duration - Math.max(0, (nowMs - camAnim.startTime) / 1000);
      if (
        (restart || (1 - camAnim.lastK) < 0.08 || remTime < 0.18) &&
        (posDelta > 0.015 || yawDelta > 0.015 || pitchDelta > 0.015 || fovDelta > 0.15)
      ) {
        var distToGoal = curPos.distanceTo(targetPos);
        var needDur = (restart || camAnim.kind === 'adjust')
          ? SAFE_AREA_TRANSITION_DUR
          : clamp(Math.max(0.25, distToGoal / 1.8), 0.25, 0.90);
        camAnim.duration = needDur * 2;
        camAnim.startTime = nowMs - needDur * 1000;
        camAnim.anchorK = 0.5;
        camAnim.lastK = 0.5;
      } else {
        camAnim.anchorK = camAnim.lastK;
      }
      camAnim.anchorPos.copy(curPos);
      camAnim.anchorYaw = curYaw;
      camAnim.anchorPitch = curPitch;
      camAnim.anchorFov = curFov;
      camAnim.endPos.copy(targetPos);
      camAnim.endYaw = newEndYaw;
      camAnim.endPitch = goal.pitch;
      camAnim.endFov = goal.fov;
      targetYaw = camAnim.endYaw;
      targetPitch = camAnim.endPitch;
      targetFov = camAnim.endFov;
      return;
    }

    targetYaw = newEndYaw;
    targetPitch = goal.pitch;
    targetFov = goal.fov;
    if (focusedId === 'counter' || focusedId === 'guest') {
      var diffPos = curPos.distanceTo(targetPos);
      var diffYaw = Math.abs(targetYaw - curYaw);
      var diffPitch = Math.abs(targetPitch - curPitch);
      var diffFov = Math.abs(targetFov - curFov);
      if (diffPos > 1e-4 || diffYaw > 1e-4 || diffPitch > 1e-4 || diffFov > 1e-3) {
        camAnim = {
          kind: 'adjust',
          startTime: performance.now(),
          duration: SAFE_AREA_TRANSITION_DUR,
          anchorPos: curPos.clone(),
          endPos: targetPos.clone(),
          anchorYaw: curYaw,
          endYaw: targetYaw,
          anchorPitch: curPitch,
          endPitch: targetPitch,
          anchorFov: curFov,
          endFov: targetFov,
          anchorK: 0,
          lastK: 0
        };
      }
    }
  }

  function setCallSafeArea(top, bottom, immediate) {
    if (!isFinite(top) || !isFinite(bottom)) {
      return;
    }
    if (
      !immediate && callSafeArea &&
      Math.abs(callSafeArea.top - top) < 0.5 &&
      Math.abs(callSafeArea.bottom - bottom) < 0.5
    ) {
      return;
    }
    callSafeArea = { top: top, bottom: bottom };
    if (isFocused && (focusedId === 'counter' || focusedId === 'guest')) {
      syncCurrentFocus(true, false, true);
    }
  }

  function resolveDynamicFocusPose(id) {
    if (id === 'man') {
      if (!manGroup || manState === 'gone') {
        return null;
      }
      var mx = manGroup.position.x;
      var my = manGroup.position.y;
      var mz = manGroup.position.z;
      var dx = BASE_POS.x - mx;
      var dz = BASE_POS.z - mz;
      var len = Math.hypot(dx, dz) || 1;
      var dist = 1.55;
      var cx = clamp(mx + (dx / len) * dist, -2.55, 2.55);
      var rawCz = clamp(mz + (dz / len) * dist, -2.05, 2.05);
      var tX = clamp((1.90 - Math.abs(cx)) / 0.45, 0, 1);
      var xWeight = tX * tX * (3 - 2 * tX);
      var tZ = clamp((rawCz + 0.55) / 1.50, 0, 1);
      var sinZ = Math.sin(Math.PI * tZ);
      var cz = clamp(rawCz + xWeight * 0.45 * sinZ * sinZ, -2.05, 2.05);
      return {
        pos: { x: cx, y: 1.50, z: cz },
        look: { x: mx, y: my + 1.38, z: mz },
        upperHalf: true
      };
    }
    return FOCUS_POSES[id] || null;
  }

  function focus(id) {
    if (!camera || !curPos) {
      return;
    }
    var goal = computeFocusGoal(id);
    if (!goal) {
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

    var startFov = curFov;
    var endYaw = curYaw + shortestAngleDelta(curYaw, goal.yaw);
    var endPitch = goal.pitch;
    if (!targetPos) {
      targetPos = new THREE.Vector3();
    }
    targetPos.set(goal.pos.x, goal.pos.y, goal.pos.z);
    targetYaw = endYaw;
    targetPitch = endPitch;
    targetFov = goal.fov;

    if (reducedMotion) {
      applyCameraImmediate(targetPos, endYaw, endPitch, goal.fov);
      camAnim = null;
      startTensionFovTransition(id !== 'counter');
      renderOnce();
      return;
    }

    camAnim = {
      kind: 'focus',
      startTime: performance.now(),
      duration: 0.5,
      anchorPos: curPos.clone(),
      endPos: targetPos.clone(),
      anchorYaw: curYaw,
      endYaw: endYaw,
      anchorPitch: curPitch,
      endPitch: endPitch,
      anchorFov: startFov,
      endFov: goal.fov,
      anchorK: 0,
      lastK: 0
    };
    startTensionFovTransition(id !== 'counter');
  }

  function unfocus(keepAngles) {
    if (!camera || !curPos) {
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
      Math.hypot(curPos.x - BASE_POS.x, curPos.y - BASE_POS.y, curPos.z - BASE_POS.z) < 0.005
    ) {
      return;
    }
    var startFov = curFov;
    var saved = restoreSaved ? preFocusState : null;
    preFocusState = null;
    isFocused = false;
    focusedId = null;
    targetPos = null;
    startTensionFovTransition(true);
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
      returnState = { pos: saved.pos.clone(), yaw: saved.yaw, pitch: saved.pitch };
    } else if (restoreSaved) {
      endPos = new THREE.Vector3(BASE_POS.x, BASE_POS.y, BASE_POS.z);
      endYaw = curYaw;
      endPitch = clamp(curPitch, MIN_PITCH, MAX_PITCH);
      returnState = { pos: endPos.clone(), yaw: endYaw, pitch: endPitch };
    } else {
      endPos = new THREE.Vector3(BASE_POS.x, BASE_POS.y, BASE_POS.z);
      endYaw = curYaw + shortestAngleDelta(curYaw, BASE_YAW);
      endPitch = BASE_PITCH;
      returnState = { pos: endPos.clone(), yaw: BASE_YAW, pitch: BASE_PITCH };
    }

    targetYaw = endYaw;
    targetPitch = endPitch;
    targetFov = baseFov;
    if (reducedMotion) {
      applyCameraImmediate(endPos, endYaw, endPitch, baseFov);
      camAnim = null;
      renderOnce();
      return;
    }

    camAnim = {
      kind: 'unfocus',
      returnState: returnState,
      startTime: performance.now(),
      duration: 0.5,
      anchorPos: curPos.clone(),
      endPos: endPos,
      anchorYaw: curYaw,
      endYaw: endYaw,
      anchorPitch: curPitch,
      endPitch: endPitch,
      anchorFov: startFov,
      endFov: baseFov,
      anchorK: 0,
      lastK: 0
    };
  }

  function isUnfocusing() {
    if (camAnim && camAnim.kind === 'unfocus') {
      var refNow = (hiddenPaused && hiddenAt > 0) ? hiddenAt : performance.now();
      var elapsedMs = refNow - camAnim.startTime;
      var finishMs = camAnim.duration * 1000;
      if ((!running || hiddenPaused) && elapsedMs >= finishMs) {
        targetYaw = camAnim.endYaw;
        targetPitch = camAnim.endPitch;
        if (camAnim.endFov !== undefined) {
          targetFov = camAnim.endFov;
        }
        applyCameraImmediate(camAnim.endPos, camAnim.endYaw, camAnim.endPitch, camAnim.endFov !== undefined ? camAnim.endFov : curFov);
        camAnim = null;
        return false;
      }
      return true;
    }
    return false;
  }

  function isPickTargetVisible(id) {
    if (id === 'man') {
      return manState !== 'gone' && !!manGroup && manGroup.visible;
    }
    if (id === 'guest') {
      return guestVisible && !!guestGroup && guestGroup.visible;
    }
    if (id === 'police') {
      return policeActive && policeArrived && !!policeOfficerGroup && policeOfficerGroup.visible;
    }
    if (id === 'tag') {
      return tagVisible;
    }
    return true;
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
    for (var i = 0; i < hits.length; i++) {
      var id = hits[i].object && hits[i].object.userData.pickId;
      if (!id || !isPickTargetVisible(id)) {
        continue;
      }
      return id;
    }
    return null;
  }

  function screenPosition(id) {
    var anchor = anchors[id];
    if (!anchor || !camera || !canvas || !isPickTargetVisible(id)) {
      return { x: 0, y: 0, visible: false, distance: 999 };
    }
    projVec.copy(anchor).project(camera);
    var dist = camera.position.distanceTo(anchor);
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    var sx = (projVec.x * 0.5 + 0.5) * w;
    var sy = (-projVec.y * 0.5 + 0.5) * h;
    var visible = projVec.z > -1 && projVec.z < 1 && sx >= 24 && sx <= w - 24 && sy >= 64 && sy <= h - 92;
    return { x: sx, y: sy, visible: visible, distance: dist };
  }

  function setMan(state, instant) {
    if (state === 'gone') {
      manState = 'gone';
      manAnim = null;
      manSwap = null;
      manColorLevel = MAN_COLOR_BASE;
      if (manPlaneMat) {
        manPlaneMat.color.setScalar(manPlaneMat.map ? MAN_COLOR_BASE : MAN_COLOR_BASE * 0.35);
      }
      if (manGroup) {
        manGroup.visible = false;
      }
      if (manBillboard) {
        manBillboard.visible = false;
      }
      renderOnce();
      return;
    }

    var key = Object.prototype.hasOwnProperty.call(MAN_POSES, state) ? state : 'door';
    var prevState = manState;
    var pose = MAN_POSES[key];
    manState = key;

    if (!manGroup) {
      manLoopKey = key;
      return;
    }

    var enteringFromGone = prevState === 'gone';
    if (enteringFromGone && !instant) {
      manGroup.position.set(MAN_POSES.door.x, MAN_POSES.door.y, MAN_POSES.door.z);
      manGroup.rotation.y = MAN_POSES.door.rotY;
      syncManAnchors();
    }

    manGroup.visible = true;
    if (manBillboard) {
      manBillboard.visible = true;
    }

    if (instant || reducedMotion || enteringFromGone) {
      manSwap = null;
      manColorLevel = MAN_COLOR_BASE;
      if (manPlaneMat) {
        manPlaneMat.color.setScalar(manPlaneMat.map ? MAN_COLOR_BASE : MAN_COLOR_BASE * 0.35);
      }
      applyManLoop(key);
    } else if (manSwap && manSwap.phase === 'darken') {
      if (key === manLoopKey) {
        manSwap = {
          phase: 'brighten',
          startTime: performance.now(),
          duration: Math.max(0.01, MAN_BRIGHTEN_DUR * ((MAN_COLOR_BASE - manColorLevel) / MAN_COLOR_BASE)),
          startVal: manColorLevel,
          targetLoop: key
        };
      } else {
        manSwap.targetLoop = key;
      }
    } else if (manSwap && manSwap.phase === 'brighten') {
      if (key !== manLoopKey) {
        manSwap = {
          phase: 'darken',
          startTime: performance.now(),
          duration: Math.max(0.01, MAN_DARKEN_DUR * (manColorLevel / MAN_COLOR_BASE)),
          startVal: manColorLevel,
          targetLoop: key
        };
      }
    } else if (key !== manLoopKey) {
      manSwap = {
        phase: 'darken',
        startTime: performance.now(),
        duration: MAN_DARKEN_DUR,
        startVal: manColorLevel,
        targetLoop: key
      };
    }

    if (instant || reducedMotion) {
      manGroup.position.set(pose.x, pose.y, pose.z);
      manGroup.rotation.y = pose.rotY;
      syncManAnchors();
      manAnim = null;
      updateBillboards();
      if (isFocused && (focusedId === 'man' || focusedId === 'counter')) {
        syncCurrentFocus(false);
      }
      renderOnce();
      return;
    }

    var pushWaypoint = function (list, x, y, z) {
      var prev = list[list.length - 1];
      if (!prev || Math.hypot(prev.x - x, prev.y - y, prev.z - z) >= 0.05) {
        list.push(new THREE.Vector3(x, y, z));
      }
    };

    var startPos = manGroup.position.clone();
    var endPos = new THREE.Vector3(pose.x, pose.y, pose.z);
    var waypoints = [startPos];
    var sx = startPos.x;
    var sz = startPos.z;
    if (key === 'storage') {
      if (sz < 0.65) {
        if (sx < 1.80) {
          pushWaypoint(waypoints, STORAGE_WP_FRONT.x, STORAGE_WP_FRONT.y, STORAGE_WP_FRONT.z);
          pushWaypoint(waypoints, STORAGE_WP_BACK.x, STORAGE_WP_BACK.y, STORAGE_WP_BACK.z);
        } else {
          pushWaypoint(waypoints, STORAGE_WP_BACK.x, STORAGE_WP_BACK.y, STORAGE_WP_BACK.z);
        }
      }
    } else {
      if (sz >= 0.65) {
        pushWaypoint(waypoints, STORAGE_WP_BACK.x, STORAGE_WP_BACK.y, STORAGE_WP_BACK.z);
        pushWaypoint(waypoints, STORAGE_WP_FRONT.x, STORAGE_WP_FRONT.y, STORAGE_WP_FRONT.z);
      } else if (sz > -0.10) {
        if (sx >= 1.80) {
          pushWaypoint(waypoints, STORAGE_WP_FRONT.x, STORAGE_WP_FRONT.y, STORAGE_WP_FRONT.z);
        } else if (sz >= 0.50) {
          pushWaypoint(waypoints, STORAGE_WP_BACK.x, STORAGE_WP_BACK.y, STORAGE_WP_BACK.z);
          pushWaypoint(waypoints, STORAGE_WP_FRONT.x, STORAGE_WP_FRONT.y, STORAGE_WP_FRONT.z);
        }
      }
    }
    pushWaypoint(waypoints, endPos.x, endPos.y, endPos.z);

    var cumLens = [0];
    var totalLen = 0;
    for (var wi = 1; wi < waypoints.length; wi++) {
      totalLen += waypoints[wi - 1].distanceTo(waypoints[wi]);
      cumLens.push(totalLen);
    }

    if (totalLen < 0.01) {
      manGroup.position.copy(endPos);
      manGroup.rotation.y = pose.rotY;
      syncManAnchors();
      manAnim = null;
    } else {
      manAnim = {
        startTime: performance.now(),
        duration: MAN_MOVE_DUR,
        waypoints: waypoints,
        cumLens: cumLens,
        totalLen: totalLen,
        startRotY: manGroup.rotation.y,
        endRotY: pose.rotY
      };
    }
    if (isFocused && (focusedId === 'man' || focusedId === 'counter')) {
      syncCurrentFocus(true);
    }
  }

  function playMan(motionName) {
    if (!manAct || !manGroup || !manGroup.visible || manState === 'gone' || manSwap) {
      return false;
    }
    return !!manAct.play(motionName);
  }

  function setManLoop(loopName) {
    if (typeof STORY === 'undefined' || !STORY || !STORY.manAct || !STORY.manAct.loops) {
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(STORY.manAct.loops, loopName)) {
      return;
    }
    manSwap = null;
    manColorLevel = MAN_COLOR_BASE;
    if (manPlaneMat) {
      manPlaneMat.color.setScalar(manPlaneMat.map ? MAN_COLOR_BASE : MAN_COLOR_BASE * 0.35);
    }
    applyManLoop(loopName);
  }

  function manAction() {
    if (!manAct || !manGroup || !manGroup.visible || manState === 'gone') {
      return null;
    }
    return manAct.currentAction();
  }

  function isManPlaneOffScreenAt(px, py, pz) {
    if (!camera || !manScreenPt) {
      return true;
    }
    var rotY = Math.atan2(camera.position.x - px, camera.position.z - pz);
    var cosY = Math.cos(rotY);
    var sinY = Math.sin(rotY);
    var nearZ = -(camera.near || 0.05);
    var behindCount = 0;
    var frontCount = 0;
    var nearClipCount = 0;
    var minX = Infinity;
    var maxX = -Infinity;
    var minY = Infinity;
    var maxY = -Infinity;
    var minZ = Infinity;

    for (var i = 0; i < MAN_PLANE_SAMPLES.length; i++) {
      var lx = MAN_PLANE_SAMPLES[i][0] * MAN_PLANE_W;
      var ly = MAN_PLANE_SAMPLES[i][1] * MAN_PLANE_H;
      manScreenPt.set(px + lx * cosY, py + MAN_PLANE_Y + ly, pz - lx * sinY);
      callCamSpaceVec.copy(manScreenPt).applyMatrix4(camera.matrixWorldInverse);
      if (callCamSpaceVec.z >= 0) {
        behindCount += 1;
      } else {
        frontCount += 1;
        if (callCamSpaceVec.z >= nearZ) {
          nearClipCount += 1;
        } else {
          callProjVec.copy(manScreenPt).project(camera);
          if (callProjVec.x < minX) { minX = callProjVec.x; }
          if (callProjVec.x > maxX) { maxX = callProjVec.x; }
          if (callProjVec.y < minY) { minY = callProjVec.y; }
          if (callProjVec.y > maxY) { maxY = callProjVec.y; }
          if (callProjVec.z < minZ) { minZ = callProjVec.z; }
        }
      }
    }

    if (frontCount === 0) {
      return true;
    }
    if (behindCount > 0 || nearClipCount > 0) {
      return false;
    }
    if (minZ > 1) {
      return true;
    }
    var margin = 1.10;
    return !(maxX >= -margin && minX <= margin && maxY >= -margin && minY <= margin);
  }

  function getManScreenInfo() {
    if (!manGroup || !manGroup.visible || manState === 'gone' || !camera || !canvas) {
      return { onScreen: false, fullyOffScreen: true, pan: 0 };
    }
    camera.updateMatrixWorld(true);
    var mx = manGroup.position.x;
    var my = manGroup.position.y;
    var mz = manGroup.position.z;

    callCamSpaceVec.set(mx, my + 0.95, mz).applyMatrix4(camera.matrixWorldInverse);
    var pan = clamp(Math.sin(Math.atan2(callCamSpaceVec.x, -callCamSpaceVec.z)), -1, 1);

    callCamSpaceVec.set(mx, my + 1.38, mz).applyMatrix4(camera.matrixWorldInverse);
    var onScreen = false;
    if (callCamSpaceVec.z < -0.1) {
      callProjVec.set(mx, my + 1.38, mz).project(camera);
      if (
        callProjVec.z > -1 && callProjVec.z < 1 &&
        Math.abs(callProjVec.x) <= 0.88 &&
        callProjVec.y >= -0.75 && callProjVec.y <= 0.88
      ) {
        onScreen = true;
      }
    }

    return {
      onScreen: onScreen,
      fullyOffScreen: isManPlaneOffScreenAt(mx, my, mz),
      pan: pan
    };
  }

  function syncGuestAnchor() {
    if (!guestGroup) {
      return;
    }
    if (guestHitMesh) {
      guestHitMesh.position.set(guestGroup.position.x, 0.83, guestGroup.position.z);
    }
    if (anchors.guest) {
      anchors.guest.set(guestGroup.position.x, 1.28, guestGroup.position.z);
    }
  }

  function setGuest(visible, instant) {
    var next = !!visible;
    if (!guestGroup) {
      guestVisible = next;
      return;
    }
    if (next) {
      guestVisible = true;
      guestFade = null;
      guestGroup.visible = true;
      guestGroup.position.set(GUEST_BASE_POS.x, GUEST_BASE_POS.y, GUEST_BASE_POS.z);
      syncGuestAnchor();
      if (guestPlaneMat) {
        guestPlaneMat.opacity = 1;
      }
      if (guestShadowMat) {
        guestShadowMat.opacity = 1;
      }
      if (isFocused && (focusedId === 'counter' || focusedId === 'guest')) {
        syncCurrentFocus(!instant);
      }
      renderOnce();
      return;
    }

    if (instant || reducedMotion || !guestVisible) {
      guestVisible = false;
      guestFade = null;
      guestGroup.visible = false;
      guestGroup.position.set(GUEST_BASE_POS.x + GUEST_EXIT_DX, GUEST_BASE_POS.y, GUEST_BASE_POS.z);
      syncGuestAnchor();
      if (guestPlaneMat) {
        guestPlaneMat.opacity = 0;
      }
      if (guestShadowMat) {
        guestShadowMat.opacity = 0;
      }
      if (isFocused && (focusedId === 'counter' || focusedId === 'guest')) {
        syncCurrentFocus(false);
      }
      renderOnce();
      return;
    }

    guestVisible = false;
    guestFade = {
      startTime: performance.now(),
      duration: GUEST_FADE_DUR,
      startX: guestGroup.position.x,
      endX: GUEST_BASE_POS.x + GUEST_EXIT_DX
    };
    if (isFocused && (focusedId === 'counter' || focusedId === 'guest')) {
      syncCurrentFocus(true);
    }
  }

  function setOutside(visible) {
    outsideVisible = !!visible;
    if (outsideGroup) {
      outsideGroup.visible = outsideVisible;
    }
    renderOnce();
  }

  function setTag(visible) {
    tagVisible = !!visible;
    if (tagGroup) {
      tagGroup.visible = tagVisible;
    }
    if (tagHitMesh) {
      tagHitMesh.visible = false;
    }
    renderOnce();
  }

  function setDrinks(where) {
    drinksWhere = (where === 'counter' || where === 'outside') ? where : 'none';
    if (drinksCounterGroup) {
      drinksCounterGroup.visible = drinksWhere === 'counter';
    }
    if (drinksOutsideGroup) {
      drinksOutsideGroup.visible = drinksWhere === 'outside';
    }
    if (isFocused && (focusedId === 'door' || focusedId === 'counter' || focusedId === 'guest')) {
      syncCurrentFocus(true);
    }
    renderOnce();
  }

  function setMonitor(mode) {
    monitorMode = mode === 'man' ? 'man' : 'idle';
    applyMonitorTexture();
    renderOnce();
  }

  function resetPoliceLights() {
    if (policeLightRed) {
      policeLightRed.intensity = 0;
    }
    if (policeLightBlue) {
      policeLightBlue.intensity = 0;
    }
    if (policeGlowRedMat) {
      policeGlowRedMat.opacity = 0;
    }
    if (policeGlowBlueMat) {
      policeGlowBlueMat.opacity = 0;
    }
  }

  function clearPoliceArriveTimer() {
    if (policeArriveTimer) {
      window.clearTimeout(policeArriveTimer);
      policeArriveTimer = null;
    }
  }

  function getPoliceElapsedMs(nowMs) {
    if (!policeActive) {
      return 0;
    }
    if (policeArrived) {
      return POLICE_ARRIVE_DUR * 1000;
    }
    if (!hiddenPaused && policeClockFrom > 0) {
      return policeElapsedMs + Math.max(0, nowMs - policeClockFrom);
    }
    return policeElapsedMs;
  }

  function syncPoliceArriveTimer(nowMs) {
    clearPoliceArriveTimer();
    if (!policeActive || policeArrived || hiddenPaused) {
      return;
    }
    if (running && renderer) {
      return;
    }
    var rem = Math.max(0, POLICE_ARRIVE_DUR * 1000 - getPoliceElapsedMs(nowMs));
    if (rem <= 0) {
      finishPoliceArrival();
    } else {
      policeArriveTimer = window.setTimeout(finishPoliceArrival, rem);
    }
  }

  function finishPoliceArrival() {
    if (!policeActive || policeArrived) {
      return;
    }
    clearPoliceArriveTimer();
    policeArrived = true;
    policeClockFrom = 0;
    policeElapsedMs = POLICE_ARRIVE_DUR * 1000;
    if (policeOfficerGroup) {
      policeOfficerGroup.visible = true;
    }
    if (reducedMotion || !running || !renderer) {
      officerFade = null;
      if (officerPlaneMat) {
        officerPlaneMat.opacity = 1;
      }
      if (officerShadowMat) {
        officerShadowMat.opacity = 1;
      }
    } else {
      if (officerPlaneMat) {
        officerPlaneMat.opacity = 0;
      }
      if (officerShadowMat) {
        officerShadowMat.opacity = 0;
      }
      officerFade = { startTime: performance.now(), duration: OFFICER_FADE_DUR };
    }
    var arriveCb = onPoliceArriveHook;
    onPoliceArriveHook = null;
    if (arriveCb) {
      arriveCb();
    }
    renderOnce();
  }

  function setPolice(active, onArrive) {
    clearPoliceArriveTimer();
    policeActive = !!active;
    if (!policeActive) {
      policeArrived = false;
      policeElapsedMs = 0;
      policeClockFrom = 0;
      onPoliceArriveHook = null;
      policeTime = 0;
      officerFade = null;
      if (policeGroup) {
        policeGroup.visible = false;
      }
      if (policeOfficerGroup) {
        policeOfficerGroup.visible = false;
      }
      if (officerPlaneMat) {
        officerPlaneMat.opacity = 0;
      }
      if (officerShadowMat) {
        officerShadowMat.opacity = 0;
      }
      resetPoliceLights();
      renderOnce();
      return;
    }

    var nowMs = performance.now();
    hiddenPaused = !!(typeof document !== 'undefined' && document.hidden);
    onPoliceArriveHook = typeof onArrive === 'function' ? onArrive : null;
    policeTime = 0;
    officerFade = null;
    policeElapsedMs = 0;
    policeClockFrom = hiddenPaused ? 0 : nowMs;
    policeArrived = false;
    if (policeGroup) {
      policeGroup.visible = true;
    }
    if (policeOfficerGroup) {
      policeOfficerGroup.visible = false;
    }
    if (officerPlaneMat) {
      officerPlaneMat.opacity = 0;
    }
    if (officerShadowMat) {
      officerShadowMat.opacity = 0;
    }
    if (reducedMotion) {
      if (policeLightRed) {
        policeLightRed.color.copy(policeRedColor);
        policeLightRed.intensity = 1.4;
      }
      if (policeLightBlue) {
        policeLightBlue.color.copy(policeBlueColor);
        policeLightBlue.intensity = 1.6;
      }
      if (policeGlowRedMat) {
        policeGlowRedMat.opacity = 0.28;
      }
      if (policeGlowBlueMat) {
        policeGlowBlueMat.opacity = 0.30;
      }
    }
    syncPoliceArriveTimer(nowMs);
    renderOnce();
  }

  function resetScene() {
    isFocused = false;
    focusedId = null;
    preFocusState = null;
    camAnim = null;
    targetPos = null;
    velYaw = 0;
    velPitch = 0;
    tensionAnim = null;
    tensionFovOffset = 0;

    setMan('gone', true);
    setGuest(true, true);
    setOutside(true);
    setTag(true);
    setDrinks('none');
    setMonitor('idle');
    setPolice(false);
    resetLightFlicker();
    setTension(0);
    setBlackout(0, true);
    setIdleSway(false);

    manLoopKey = 'door';
    manSheetKey = null;
    manCutIndex = 0;
    manSwap = null;
    manAnim = null;
    manColorLevel = MAN_COLOR_BASE;
    manAct = createManAct();
    if (!manAct) {
      applyManCut('manLook', 0);
    }

    if (camera && curPos) {
      applyFov();
      targetFov = curFov;
      curPos.set(BASE_POS.x, BASE_POS.y, BASE_POS.z);
      targetYaw = BASE_YAW;
      targetPitch = BASE_PITCH;
      applyCameraImmediate(curPos, BASE_YAW, BASE_PITCH, curFov);
    }
    updateBillboards();
    renderOnce();
  }

  function setBlackout(val, instant) {
    blackoutValue = clamp(Number(val) || 0, 0, 1);
    if (canvas) {
      if (instant) {
        canvas.style.transition = 'none';
        canvas.style.opacity = String(1 - blackoutValue);
        void canvas.offsetWidth;
        canvas.style.transition = '';
      } else {
        canvas.style.opacity = String(1 - blackoutValue);
      }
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
      targetPos = null;
      velYaw = 0;
      velPitch = 0;
      swayTime = 0;
      curPos.set(BASE_POS.x, BASE_POS.y, BASE_POS.z);
      targetYaw = BASE_YAW;
      targetPitch = BASE_PITCH;
      targetFov = baseFov;
      applyCameraImmediate(curPos, BASE_YAW, BASE_PITCH, baseFov);
    }
  }

  function setOnFrame(fn) {
    onFrameHook = typeof fn === 'function' ? fn : null;
  }

  function dispose() {
    stop();
    if (typeof BakeView !== 'undefined' && BakeView && typeof BakeView.dispose === 'function') {
      BakeView.dispose();
    }
    policeActive = false;
    policeClockFrom = 0;
    policeElapsedMs = 0;
    clearPoliceArriveTimer();
    onPoliceArriveHook = null;
    document.removeEventListener('visibilitychange', handleVisibility);
    if (motionQuery && motionHandler) {
      if (motionQuery.removeEventListener) {
        motionQuery.removeEventListener('change', motionHandler);
      } else if (motionQuery.removeListener) {
        motionQuery.removeListener(motionHandler);
      }
      motionHandler = null;
      motionQuery = null;
    }
    for (var i = 0; i < sharedGeos.length; i++) {
      sharedGeos[i].dispose();
    }
    for (var m = 0; m < sharedMats.length; m++) {
      sharedMats[m].dispose();
    }
    for (var t = 0; t < sharedTex.length; t++) {
      sharedTex[t].dispose();
    }
    sharedGeos = [];
    sharedMats = [];
    sharedTex = [];
    artTextureCache = {};
    pickables = [];
    anchors = {};
    ceilingLights = [];
    interiorWallMats = [];
    outsideDrinkLight = null;
    targetPos = null;
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
    scene = null;
    camera = null;
    canvas = null;
  }

  function tick(now) {
    rafId = 0;
    if (!running || hiddenPaused || !renderer) {
      return;
    }
    var nowMs = performance.now();
    var realDt = Math.max(0, (now - lastTime) / 1000);
    var dt = Math.min(realDt, 0.05);
    lastTime = now;

    // 남자 이동 (창고 오갈 때 계산대 오른쪽을 확실히 우회, 실제 경과 시간 기준)
    var manMoved = false;
    if (manAnim && manGroup) {
      var manElapsed = Math.max(0, (nowMs - manAnim.startTime) / 1000);
      var mt = manAnim.duration > 0 ? clamp(manElapsed / manAnim.duration, 0, 1) : 1;
      var mk = easeInOutCubic(mt);
      var targetDist = mk * manAnim.totalLen;
      var wps = manAnim.waypoints;
      var cl = manAnim.cumLens;
      var segIdx = 0;
      while (segIdx < cl.length - 2 && targetDist > cl[segIdx + 1]) {
        segIdx += 1;
      }
      var segLen = Math.max(0.0001, cl[segIdx + 1] - cl[segIdx]);
      var segT = clamp((targetDist - cl[segIdx]) / segLen, 0, 1);
      manGroup.position.lerpVectors(wps[segIdx], wps[segIdx + 1], segT);
      manGroup.rotation.y = manAnim.startRotY + (manAnim.endRotY - manAnim.startRotY) * mk;
      syncManAnchors();
      manMoved = true;
      if (mt >= 1) {
        manAnim = null;
      }
    }

    // 남자 상태 전환 시 어두워졌다 밝아지기
    if (manSwap && manPlaneMat) {
      if (reducedMotion) {
        applyManLoop(manSwap.targetLoop);
        manColorLevel = MAN_COLOR_BASE;
        manPlaneMat.color.setScalar(manPlaneMat.map ? MAN_COLOR_BASE : MAN_COLOR_BASE * 0.35);
        manSwap = null;
      } else {
        var swapElapsed = Math.max(0, (nowMs - manSwap.startTime) / 1000);
        if (manSwap.phase === 'darken') {
          var st = manSwap.duration > 0 ? clamp(swapElapsed / manSwap.duration, 0, 1) : 1;
          manColorLevel = manSwap.startVal * (1 - st);
          manPlaneMat.color.setScalar(manPlaneMat.map ? manColorLevel : manColorLevel * 0.35);
          if (swapElapsed >= manSwap.duration) {
            applyManLoop(manSwap.targetLoop);
            var brightenStart = manSwap.startTime + manSwap.duration * 1000;
            var brightenElapsed = Math.max(0, (nowMs - brightenStart) / 1000);
            var bt = MAN_BRIGHTEN_DUR > 0 ? clamp(brightenElapsed / MAN_BRIGHTEN_DUR, 0, 1) : 1;
            manColorLevel = MAN_COLOR_BASE * bt;
            manPlaneMat.color.setScalar(manPlaneMat.map ? manColorLevel : manColorLevel * 0.35);
            if (bt >= 1) {
              manColorLevel = MAN_COLOR_BASE;
              manPlaneMat.color.setScalar(manPlaneMat.map ? MAN_COLOR_BASE : MAN_COLOR_BASE * 0.35);
              manSwap = null;
            } else {
              manSwap = {
                phase: 'brighten',
                startTime: brightenStart,
                duration: MAN_BRIGHTEN_DUR,
                startVal: 0,
                targetLoop: manSwap.targetLoop
              };
            }
          }
        } else {
          var brRatio = manSwap.duration > 0 ? clamp(swapElapsed / manSwap.duration, 0, 1) : 1;
          manColorLevel = manSwap.startVal + (MAN_COLOR_BASE - manSwap.startVal) * brRatio;
          manPlaneMat.color.setScalar(manPlaneMat.map ? manColorLevel : manColorLevel * 0.35);
          if (brRatio >= 1) {
            manColorLevel = MAN_COLOR_BASE;
            manPlaneMat.color.setScalar(manPlaneMat.map ? MAN_COLOR_BASE : MAN_COLOR_BASE * 0.35);
            manSwap = null;
          }
        }
      }
    }

    // 손님 퇴장 페이드
    if (guestFade && guestGroup) {
      var gfElapsed = Math.max(0, (nowMs - guestFade.startTime) / 1000);
      var gt = guestFade.duration > 0 ? clamp(gfElapsed / guestFade.duration, 0, 1) : 1;
      var gk = easeInOutCubic(gt);
      guestGroup.position.x = guestFade.startX + (guestFade.endX - guestFade.startX) * gk;
      syncGuestAnchor();
      if (guestPlaneMat) {
        guestPlaneMat.opacity = 1 - gt;
      }
      if (guestShadowMat) {
        guestShadowMat.opacity = 1 - gt;
      }
      if (gt >= 1) {
        guestFade = null;
        guestGroup.visible = false;
      }
    }

    // 긴장감 시야각
    var fovChanged = false;
    if (tensionAnim && camera) {
      if (!canUseTensionFov()) {
        tensionAnim = null;
        tensionFovOffset = 0;
        fovChanged = true;
      } else {
        var fovElapsed = Math.max(0, (nowMs - tensionAnim.startTime) / 1000);
        var ft = tensionAnim.duration > 0 ? clamp(fovElapsed / tensionAnim.duration, 0, 1) : 1;
        var fk = easeInOutCubic(ft);
        var nextOffset = tensionAnim.startVal + (tensionAnim.endVal - tensionAnim.startVal) * fk;
        if (Math.abs(nextOffset - tensionFovOffset) > 0.0001) {
          tensionFovOffset = nextOffset;
          fovChanged = true;
        }
        if (ft >= 1) {
          tensionFovOffset = tensionAnim.endVal;
          tensionAnim = null;
          fovChanged = true;
        }
      }
      if (fovChanged && !(isFocused && (focusedId === 'counter' || focusedId === 'guest')) && !camAnim) {
        targetFov = getBaseDesiredFov();
      }
    }

    // 형광등 한 번만 어두워졌다 복구
    if (lightFlicker) {
      var flElapsed = Math.max(0, (nowMs - lightFlicker.startTime) / 1000);
      var flT = clamp(flElapsed / lightFlicker.duration, 0, 1);
      var flDim = 0;
      if (reducedMotion) {
        flDim = 0.25 * Math.sin(flT * Math.PI);
      } else if (flT < 0.30) {
        flDim = Math.sin((flT / 0.30) * Math.PI * 0.5);
      } else {
        flDim = Math.cos(((flT - 0.30) / 0.70) * Math.PI * 0.5);
      }
      var flFactor = 1 - 0.72 * flDim;
      for (var li = 0; li < ceilingLights.length; li++) {
        ceilingLights[li].intensity = CEILING_LIGHT_BASE * flFactor;
      }
      for (var wli = 0; wli < interiorWallMats.length; wli++) {
        var wlm = interiorWallMats[wli];
        if (wlm && wlm.userData.baseEmissive !== undefined) {
          wlm.emissiveIntensity = wlm.userData.baseEmissive * (0.28 + 0.72 * flFactor);
        }
      }
      if (ceilingLampMat) {
        ceilingLampMat.color.setHex(CEILING_LAMP_HEX).multiplyScalar(0.35 + 0.65 * flFactor);
      }
      if (flickerOverlayEl) {
        var maxOverlay = reducedMotion ? 0.14 : 0.42;
        flickerOverlayEl.style.opacity = String(clamp(flDim * maxOverlay, 0, maxOverlay));
      }
      if (flT >= 1) {
        resetLightFlicker();
      }
    }

    // 카메라 이동 및 회전
    var camStepDt = clamp(realDt, 0, CAM_MAX_DT);
    if (isFocused && (focusedId === 'counter' || focusedId === 'guest')) {
      if (manMoved || fovChanged) {
        syncCurrentFocus(!reducedMotion);
      }
      enforceCounterSafeBounds();
    } else if (camAnim && manMoved && isFocused && focusedId === 'man') {
      syncCurrentFocus(!reducedMotion);
    }

    tempVecA.copy(curPos);
    var nextYaw = curYaw;
    var nextPitch = curPitch;
    var nextFov = curFov;
    var activeAnim = camAnim;
    var animT = 0;

    if (activeAnim) {
      var camElapsed = Math.max(0, (nowMs - activeAnim.startTime) / 1000);
      animT = (!reducedMotion && activeAnim.duration > 0) ? clamp(camElapsed / activeAnim.duration, 0, 1) : 1;
      var k = easeInOutCubic(animT);
      var remK = 1 - activeAnim.anchorK;
      var u = remK > 1e-6 ? clamp((k - activeAnim.anchorK) / remK, 0, 1) : 1;
      tempVecA.lerpVectors(activeAnim.anchorPos, activeAnim.endPos, u);
      nextYaw = activeAnim.anchorYaw + (activeAnim.endYaw - activeAnim.anchorYaw) * u;
      nextPitch = activeAnim.anchorPitch + (activeAnim.endPitch - activeAnim.anchorPitch) * u;
      if (activeAnim.anchorFov !== undefined && activeAnim.endFov !== undefined) {
        nextFov = activeAnim.anchorFov + (activeAnim.endFov - activeAnim.anchorFov) * u;
      }
      activeAnim.lastK = k;
    } else if (isFocused && focusedId === 'man' && manGroup && manState !== 'gone') {
      var manGoal = computeFocusGoal('man');
      if (manGoal) {
        if (!targetPos) {
          targetPos = new THREE.Vector3();
        }
        targetPos.set(manGoal.pos.x, manGoal.pos.y, manGoal.pos.z);
      }
      var manFollow = reducedMotion ? 1 : (1 - Math.exp(-14 * camStepDt));
      if (targetPos) {
        if (manFollow >= 0.999 || curPos.distanceToSquared(targetPos) < 1e-6) {
          tempVecA.copy(targetPos);
        } else {
          tempVecA.copy(curPos).lerp(targetPos, manFollow);
        }
      }
      var manLookAngles = computeAngles(tempVecA, {
        x: manGroup.position.x,
        y: manGroup.position.y + 1.38,
        z: manGroup.position.z
      });
      targetYaw = curYaw + shortestAngleDelta(curYaw, manLookAngles.yaw);
      targetPitch = computeUpperHalfPitch(manLookAngles.pitch);
      if (manFollow >= 0.999) {
        nextYaw = targetYaw;
        nextPitch = targetPitch;
      } else {
        nextYaw = curYaw + (targetYaw - curYaw) * manFollow;
        nextPitch = curPitch + (targetPitch - curPitch) * manFollow;
        if (Math.abs(targetYaw - nextYaw) < 0.0005) {
          nextYaw = targetYaw;
        }
        if (Math.abs(targetPitch - nextPitch) < 0.0005) {
          nextPitch = targetPitch;
        }
      }
    } else if (idleSway && !reducedMotion) {
      swayTime += dt;
      tempVecA.set(BASE_POS.x, BASE_POS.y, BASE_POS.z);
      nextYaw = BASE_YAW + Math.sin(swayTime * 0.22) * 0.14;
      nextPitch = BASE_PITCH + Math.sin(swayTime * 0.14) * 0.02;
      targetYaw = nextYaw;
      targetPitch = nextPitch;
      nextFov = targetFov;
    } else {
      if (!reducedMotion) {
        targetYaw += velYaw * dt * 8;
        var minP = isFocused ? FOCUS_MIN_PITCH : MIN_PITCH;
        var maxP = isFocused ? FOCUS_MAX_PITCH : MAX_PITCH;
        targetPitch = clamp(targetPitch + velPitch * dt * 8, minP, maxP);
        var friction = Math.exp(-7.5 * dt);
        velYaw *= friction;
        velPitch *= friction;
        if (Math.abs(velYaw) < 0.0002) {
          velYaw = 0;
        }
        if (Math.abs(velPitch) < 0.0002) {
          velPitch = 0;
        }
        var follow = 1 - Math.exp(-14 * camStepDt);
        nextYaw = curYaw + (targetYaw - curYaw) * follow;
        nextPitch = curPitch + (targetPitch - curPitch) * follow;
        if (Math.abs(targetPitch - nextPitch) < 0.0005) {
          nextPitch = targetPitch;
        }
        if (isFocused && targetPos) {
          tempVecA.lerp(targetPos, follow);
        }
        if (Math.abs(targetFov - curFov) > 0.0001) {
          nextFov = curFov + (targetFov - curFov) * follow;
          if (Math.abs(targetFov - nextFov) < 0.005) {
            nextFov = targetFov;
          }
        }
      } else {
        if (isFocused && targetPos) {
          tempVecA.copy(targetPos);
        }
        nextYaw = targetYaw;
        nextPitch = targetPitch;
        nextFov = targetFov;
      }
    }

    applyCameraFrame(tempVecA, nextYaw, nextPitch, nextFov, camStepDt, reducedMotion);

    if (activeAnim && animT >= 1) {
      var donePos = curPos.distanceTo(activeAnim.endPos) < 1e-4;
      var doneYaw = Math.abs(activeAnim.endYaw - curYaw) < 1e-4;
      var donePitch = Math.abs(activeAnim.endPitch - curPitch) < 1e-4;
      var doneFov = activeAnim.endFov === undefined || Math.abs(activeAnim.endFov - curFov) < 1e-3;
      if (donePos && doneYaw && donePitch && doneFov) {
        targetYaw = curYaw;
        targetPitch = curPitch;
        targetFov = curFov;
        if (targetPos) {
          targetPos.copy(curPos);
        }
        camAnim = null;
      }
    }

    // 경찰 불빛(0.625Hz, 초당 3회 미만) 및 도착 처리
    if (policeActive && policeOfficerGroup) {
      if (!policeArrived) {
        if (getPoliceElapsedMs(nowMs) >= POLICE_ARRIVE_DUR * 1000) {
          finishPoliceArrival();
        }
      }

      if (officerFade) {
        if (reducedMotion) {
          if (officerPlaneMat) { officerPlaneMat.opacity = 1; }
          if (officerShadowMat) { officerShadowMat.opacity = 1; }
          officerFade = null;
        } else {
          var fadeElapsed = Math.max(0, (nowMs - officerFade.startTime) / 1000);
          var ot = officerFade.duration > 0 ? clamp(fadeElapsed / officerFade.duration, 0, 1) : 1;
          if (officerPlaneMat) { officerPlaneMat.opacity = ot; }
          if (officerShadowMat) { officerShadowMat.opacity = ot; }
          if (ot >= 1) {
            officerFade = null;
          }
        }
      }

      if (reducedMotion) {
        if (policeLightRed) {
          policeLightRed.color.copy(policeRedColor);
          policeLightRed.intensity = 1.4;
        }
        if (policeLightBlue) {
          policeLightBlue.color.copy(policeBlueColor);
          policeLightBlue.intensity = 1.6;
        }
        if (policeGlowRedMat) { policeGlowRedMat.opacity = 0.28; }
        if (policeGlowBlueMat) { policeGlowBlueMat.opacity = 0.30; }
      } else {
        policeTime += dt;
        var phaseAng = (policeTime / 1.6) * Math.PI * 2;
        var blueMix = 0.5 + 0.5 * Math.sin(phaseAng);
        var redMix = 1.0 - blueMix;
        if (policeLightBlue) {
          policeLightBlue.color.copy(policeBlueColor);
          policeLightBlue.intensity = 0.6 + blueMix * 2.4;
        }
        if (policeLightRed) {
          policeLightRed.color.copy(policeRedColor);
          policeLightRed.intensity = 0.5 + redMix * 2.2;
        }
        if (policeGlowBlueMat) {
          policeGlowBlueMat.opacity = 0.08 + blueMix * 0.38;
        }
        if (policeGlowRedMat) {
          policeGlowRedMat.opacity = 0.08 + redMix * 0.36;
        }
      }
    }

    if (manAct && manGroup && manGroup.visible && manState !== 'gone' && !manSwap) {
      manAct.update(dt);
    }

    updateBillboards();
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
    playMan: playMan,
    setManLoop: setManLoop,
    manAction: manAction,
    setTension: setTension,
    getManScreenInfo: getManScreenInfo,
    setBlackout: setBlackout,
    setIdleSway: setIdleSway,
    setOnFrame: setOnFrame,
    setCallSafeArea: setCallSafeArea,
    setMan: setMan,
    setGuest: setGuest,
    setOutside: setOutside,
    setTag: setTag,
    setDrinks: setDrinks,
    setMonitor: setMonitor,
    setPolice: setPolice,
    resetScene: resetScene,
    flickerLight: flickerLight,
    dispose: dispose
  };
})();

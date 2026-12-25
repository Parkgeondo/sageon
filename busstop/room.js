var Room = (function () {
  'use strict';

  var BASE_POS = { x: 0.0, y: 1.5, z: 0.0 };
  var BASE_YAW = -0.05;
  var BASE_PITCH = 0.0;
  var MIN_PITCH = (-50 * Math.PI) / 180;
  var MAX_PITCH = (45 * Math.PI) / 180;
  var BASE_EXPOSURE = 1.55;

  var MAN_POSES = {
    room: { x: 0.68, y: 0.03, z: -1.52, rotY: -1.85 },
    door: { x: 0.52, y: 0, z: -1.12, rotY: -0.82 },
    near: { x: 0.24, y: 0, z: -0.46, rotY: -0.43 }
  };

  var MAN_COLOR_BASE = 0.95;
  var MAN_DARKEN_DUR = 0.22;
  var MAN_BRIGHTEN_DUR = 0.35;
  var MAN_PLANE_W = 0.6834;
  var MAN_PLANE_H = 1.879;
  var MAN_PLANE_Y = 0.8915;
  var MAN_PLANE_SAMPLES = [
    [-0.5, -0.5], [0, -0.5], [0.5, -0.5],
    [-0.5, 0], [0.5, 0],
    [-0.5, 0.5], [0, 0.5], [0.5, 0.5]
  ];
  var SHEET_COLS = 5;
  var SHEET_ROWS = 2;
  var STREET_SPOT_BASE = 12.0;
  var SHELTER_SPOT_BASE = 7.2;
  var CEILING_FILL_BASE = 2.4;
  var CEILING_LAMP_HEX = 0xe6effc;
  var TENSION_MAX_FOV_DROP = 5;
  var TENSION_FOV_DUR = 1.2;
  var FLICKER_DUR = 1.8;

  var POLICE_START_X = -16.0;
  var POLICE_STOP_X = -2.65;
  var POLICE_CAR_Z = -3.55;
  var POLICE_ROAD_Y = -0.14;
  var POLICE_DRIVE_DURATION = 1.9;
  var POLICE_CAR_W = 4.6;
  var POLICE_CAR_H = 1.926;
  var POLICE_CAR_ROT_Y = 0.3;
  var POLICE_CAR_PLANE_Y = 0.925;

  var canvas = null;
  var renderer = null;
  var scene = null;
  var camera = null;
  var running = false;
  var hiddenPaused = false;
  var hiddenAt = 0;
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

  var manGroup = null;
  var manBillboard = null;
  var manPlane = null;
  var manPlaneMat = null;
  var manHitMesh = null;
  var manSheetEntries = null;
  var manSheetKey = null;
  var manCutIndex = 0;
  var manLoopKey = 'room';
  var manColorLevel = MAN_COLOR_BASE;
  var manSwap = null;
  var manAnim = null;
  var manAct = null;
  var manState = 'room';
  var tensionOverlayEl = null;
  var flickerOverlayEl = null;
  var baseFov = 58;
  var tensionValue = 0;
  var tensionFovOffset = 0;
  var tensionAnim = null;
  var shelterSpotLight = null;
  var ceilingFillLight = null;
  var streetSpotLight = null;
  var acrossMat = null;
  var rowRightMat = null;
  var rowLeftMat = null;
  var ceilingLampMat = null;
  var roofUnderMat = null;
  var shelterFlicker = null;
  var callSafeArea = null;
  var callEvalCam = null;
  var callEvalPts = null;
  var callCamSpaceVec = null;
  var callProjVec = null;
  var manScreenPt = null;

  var snowPoints = null;
  var snowSpeeds = null;

  var policeActive = false;
  var policeArrived = false;
  var policeDriveStartTime = 0;
  var onPoliceArriveHook = null;
  var policeTime = 0;
  var policeGroup = null;
  var policeCarGroup = null;
  var policeCarShadow = null;
  var policeRearWheelShadow = null;
  var policeFrontWheelShadow = null;
  var policeOfficerGroup = null;
  var officerPlane = null;
  var officerPlaneMat = null;
  var officerShadowMat = null;
  var officerFade = null;
  var policeLightBlue = null;
  var policeLightRed = null;
  var policeBarBlueMat = null;
  var policeBarRedMat = null;
  var policeBlueColor = null;
  var policeRedColor = null;

  var blackoutValue = 0;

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

  var FOCUS_POSES = {
    library: {
      pos: { x: 0.0, y: 1.55, z: -2.0 },
      look: { x: 0.0, y: 3.55, z: -9.30 }
    },
    mirror: {
      pos: { x: 0.62, y: 1.48, z: 0.40 },
      look: { x: 0.72, y: 1.40, z: 1.39 }
    },
    man: {
      pos: { x: -0.08, y: 1.48, z: 0.20 },
      look: { x: 0.68, y: 1.38, z: -1.52 }
    },
    board: {
      pos: { x: -0.75, y: 1.56, z: -0.05 },
      look: { x: -1.78, y: 1.62, z: -0.35 }
    },
    map: {
      pos: { x: -0.98, y: 1.38, z: 0.36 },
      look: { x: -1.10, y: 1.35, z: 1.38 }
    },
    road: {
      pos: { x: -0.30, y: 1.50, z: -0.45 },
      look: { x: -3.00, y: 0.45, z: -4.80 }
    },
    shop: {
      pos: { x: -4.20, y: 1.50, z: -4.00 },
      look: { x: -6.30, y: 1.75, z: -9.35 }
    },
    phone: {
      pos: { x: -0.18, y: 1.38, z: 0.78 },
      look: { x: -0.18, y: 1.09, z: 1.265 }
    },
    police: {
      pos: { x: -0.18, y: 1.48, z: -0.20 },
      look: { x: -0.75, y: 1.28, z: -2.15 }
    },
    call: {
      pos: { x: -0.18, y: 1.48, z: 0.45 },
      look: { x: 0.52, y: 1.36, z: -1.12 }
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
    if (renderer && scene && camera && !running) {
      renderer.render(scene, camera);
    }
  }

  function loadArtTexture(key, onReady) {
    var tex = new THREE.Texture();
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
    sharedTex.push(tex);
    var entry = { tex: tex, ready: false };
    var src = (typeof ART !== 'undefined' && ART && ART[key]) ? ART[key] : '';
    if (!src) {
      return entry;
    }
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

  function makeFloorMaterial(key, repeatX, repeatY, fallbackColor, roughness, metalness, reliefOpts) {
    var mat = trackMat(new THREE.MeshStandardMaterial({
      color: fallbackColor,
      roughness: roughness,
      metalness: metalness
    }));
    var applyLoaded = function (loaded) {
      if (mat.map) {
        return;
      }
      loaded.tex.wrapS = THREE.MirroredRepeatWrapping;
      loaded.tex.wrapT = THREE.MirroredRepeatWrapping;
      loaded.tex.repeat.set(repeatX, repeatY);
      loaded.tex.needsUpdate = true;
      mat.map = loaded.tex;
      mat.color.setHex(0xffffff);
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

  function makeArtMaterial(tex, opts) {
    var options = opts || {};
    var params = {
      map: tex,
      transparent: true,
      alphaTest: 0.03,
      toneMapped: false,
      fog: false
    };
    if (typeof options.color === 'number') {
      params.color = new THREE.Color(options.color, options.color, options.color);
    } else if (options.color) {
      params.color = options.color;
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
    g.addColorStop(0.0, 'rgba(0, 0, 0, 0.62)');
    g.addColorStop(0.38, 'rgba(0, 0, 0, 0.34)');
    g.addColorStop(0.72, 'rgba(0, 0, 0, 0.10)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return registerTex(c, 1, 1, true);
  }

  function makeCarShadowTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    var g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(0, 0, 0, 0.90)');
    g.addColorStop(0.45, 'rgba(0, 0, 0, 0.68)');
    g.addColorStop(0.76, 'rgba(0, 0, 0, 0.24)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return registerTex(c, 1, 1, true);
  }

  function makeWheelContactShadowTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    var g = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(0, 0, 0, 0.96)');
    g.addColorStop(0.42, 'rgba(0, 0, 0, 0.78)');
    g.addColorStop(0.74, 'rgba(0, 0, 0, 0.26)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return registerTex(c, 1, 1, true);
  }

  function makeSirenGlowTexture() {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    var g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.28, 'rgba(255, 255, 255, 0.72)');
    g.addColorStop(0.64, 'rgba(255, 255, 255, 0.20)');
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return registerTex(c, 1, 1, true);
  }

  function makeSkyTexture() {
    var c = document.createElement('canvas');
    c.width = 64;
    c.height = 512;
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#070d18');
    g.addColorStop(0.32, '#0b1424');
    g.addColorStop(0.50, '#172236');
    g.addColorStop(0.56, '#111a29');
    g.addColorStop(1.0, '#121b2c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 512);
    return registerTex(c, 1, 1, true);
  }

  function makeStreetInfoBoardTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 384;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#e5dcc8';
    ctx.fillRect(0, 0, 512, 384);

    ctx.fillStyle = '#2d3b4e';
    ctx.fillRect(0, 0, 512, 46);

    ctx.fillStyle = '#d3cbb7';
    ctx.fillRect(36, 78, 130, 96);
    ctx.fillRect(196, 78, 118, 96);
    ctx.fillRect(344, 78, 132, 96);
    ctx.fillRect(36, 214, 190, 122);
    ctx.fillRect(262, 214, 214, 122);

    ctx.strokeStyle = '#9aa3ad';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(20, 194);
    ctx.lineTo(492, 194);
    ctx.moveTo(244, 62);
    ctx.lineTo(244, 356);
    ctx.stroke();

    ctx.fillStyle = '#c46c3a';
    ctx.beginPath();
    ctx.arc(244, 194, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#5c6673';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 376);
    return registerTex(c, 1, 1, true);
  }

  function makeLampPoolTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    var g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(255, 195, 110, 0.72)');
    g.addColorStop(0.32, 'rgba(255, 155, 62, 0.34)');
    g.addColorStop(0.68, 'rgba(255, 128, 44, 0.10)');
    g.addColorStop(1.0, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return registerTex(c, 1, 1, true);
  }

  function makeWetStreakTexture() {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 512;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 512);
    for (var y = 16; y < 496; y += 6) {
      var ny = (y - 256) / 240;
      var vFade = Math.max(0, 1 - ny * ny);
      var ripple = 0.55 + 0.45 * Math.sin(y * 0.17) * Math.cos(y * 0.07);
      var w = (18 + ripple * 26) * (0.45 + 0.55 * vFade);
      var alpha = 0.28 * vFade * ripple;
      var g = ctx.createLinearGradient(64 - w, 0, 64 + w, 0);
      g.addColorStop(0, 'rgba(255, 145, 55, 0)');
      g.addColorStop(0.5, 'rgba(255, 186, 102, ' + alpha.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255, 145, 55, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(64 - w, y, w * 2, 5);
    }
    return registerTex(c, 1, 1, true);
  }

  function makeHazeTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    var g = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(235, 185, 130, 0.85)');
    g.addColorStop(0.45, 'rgba(170, 165, 175, 0.40)');
    g.addColorStop(1.0, 'rgba(100, 120, 150, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return registerTex(c, 1, 1, true);
  }

  function makeSnowflakeTexture() {
    var c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 64, 64);
    var g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.35, 'rgba(230, 240, 255, 0.72)');
    g.addColorStop(0.75, 'rgba(210, 226, 248, 0.16)');
    g.addColorStop(1.0, 'rgba(210, 226, 248, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return registerTex(c, 1, 1, true);
  }

  function makeBusBoardTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#0d1422';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#2d3b52';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.fillStyle = '#243044';
    ctx.fillRect(24, 24, 464, 52);
    ctx.fillStyle = '#c5d0e0';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('버스 도착 안내', 256, 50);

    ctx.fillStyle = '#e6ebf2';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('운행 종료', 256, 158);
    return registerTex(c, 1, 1, true);
  }

  function makeRouteMapTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 640;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#dfe4ea';
    ctx.fillRect(0, 0, 512, 640);

    ctx.fillStyle = '#1f2938';
    ctx.fillRect(0, 0, 512, 86);
    ctx.fillStyle = '#eef2f6';
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('버스 노선도', 256, 56);

    ctx.strokeStyle = '#3b485c';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(116, 148);
    ctx.lineTo(116, 568);
    ctx.stroke();

    var stops = [
      '한빛역',
      '한빛사거리',
      '한빛도서관',
      '한빛공원',
      '한빛시장',
      '한빛초등학교'
    ];
    ctx.textAlign = 'left';
    for (var i = 0; i < stops.length; i++) {
      var sy = 156 + i * 80;
      ctx.beginPath();
      ctx.arc(116, sy, i === 2 ? 15 : 10, 0, Math.PI * 2);
      ctx.fillStyle = i === 2 ? '#1f2938' : '#dfe4ea';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1f2938';
      ctx.stroke();

      ctx.fillStyle = '#1c2430';
      ctx.font = i === 2 ? 'bold 32px sans-serif' : '28px sans-serif';
      ctx.fillText(stops[i], 158, sy + 10);
    }
    return registerTex(c, 1, 1, true);
  }

  function makePhoneScreenTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    var ctx = c.getContext('2d');
    var bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#163456');
    bg.addColorStop(1, '#255282');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#eef6ff';
    ctx.font = 'bold 74px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('12:50', 128, 175);
    ctx.fillStyle = 'rgba(232,243,255,0.88)';
    ctx.font = '26px sans-serif';
    ctx.fillText('12월', 128, 224);
    ctx.fillStyle = 'rgba(156,210,255,0.52)';
    ctx.fillRect(36, 368, 184, 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('긴급전화 112', 128, 407);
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

  function addBackdrop(key, x, w, h, z, level, flip) {
    var mesh = null;
    var entry = getSharedArtTexture(key, function () {
      if (mesh) {
        mesh.visible = true;
      }
    });
    var mat = trackMat(new THREE.MeshBasicMaterial({
      map: entry.tex,
      transparent: true,
      alphaTest: 0.02,
      toneMapped: false,
      fog: true,
      side: THREE.DoubleSide
    }));
    mat.color.setScalar(level);
    mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    mesh.position.set(x, h / 2 - 0.02, z);
    if (flip) {
      mesh.scale.x = -1;
    }
    mesh.visible = !!entry.ready;
    mesh.renderOrder = -2;
    scene.add(mesh);
    return mesh;
  }

  function buildRoadLines() {
    var whiteLineMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xb9c0c8,
      roughness: 0.7,
      transparent: true,
      opacity: 0.6
    }));
    var yellowLineMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xc79a3a,
      roughness: 0.7,
      transparent: true,
      opacity: 0.6
    }));
    var lineGeo = trackGeo(new THREE.PlaneGeometry(68, 0.1));
    var laneDefs = [
      { z: -1.95, mat: whiteLineMat },
      { z: -8.15, mat: whiteLineMat },
      { z: -5.0, mat: yellowLineMat },
      { z: -5.2, mat: yellowLineMat }
    ];
    for (var i = 0; i < laneDefs.length; i++) {
      var line = new THREE.Mesh(lineGeo, laneDefs[i].mat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(6, -0.133, laneDefs[i].z);
      scene.add(line);
    }
  }

  function buildStreetTrees(mats) {
    var treeXs = [6.2, 12.6, 19.2];
    var treeMeshes = [];
    var treeEntry = getSharedArtTexture('tree', function () {
      for (var i = 0; i < treeMeshes.length; i++) {
        treeMeshes[i].visible = true;
      }
    });
    var treeMat = trackMat(new THREE.MeshBasicMaterial({
      map: treeEntry.tex,
      transparent: true,
      alphaTest: 0.05,
      toneMapped: false,
      fog: true
    }));
    var treeGeo = trackGeo(new THREE.PlaneGeometry(4.4, 4.37));
    for (var t = 0; t < treeXs.length; t++) {
      var tx = treeXs[t];
      var planter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.12, 0.92)), mats.curb);
      planter.position.set(tx, 0.04, -1.05);
      scene.add(planter);

      var tree = new THREE.Mesh(treeGeo, treeMat);
      tree.position.set(tx, 2.2, -1.05);
      tree.rotation.y = Math.atan2(-tx, 1.05);
      tree.visible = !!treeEntry.ready;
      scene.add(tree);
      treeMeshes.push(tree);
    }
  }

  function buildSky(mats) {
    var sky = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(52, 24, 16)), mats.sky);
    scene.add(sky);
  }

  function buildStreet(mats) {
    // 정류장 쪽 보도 (x: -26 ~ +38, z: -1.55 ~ +4.2)
    var nearSidewalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(64, 0.14, 5.75)), mats.sidewalk);
    nearSidewalk.position.set(6, -0.07, 1.325);
    nearSidewalk.receiveShadow = true;
    scene.add(nearSidewalk);

    // 연석
    var nearCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(64, 0.17, 0.24)), mats.curb);
    nearCurb.position.set(6, -0.055, -1.55);
    nearCurb.receiveShadow = true;
    scene.add(nearCurb);

    // 2차선 도로 (z: -1.55 ~ -8.55, 폭 7.0m)
    var road = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(68, 7.0)), mats.asphalt);
    road.rotation.x = -Math.PI / 2;
    road.position.set(6, -0.14, -5.05);
    road.receiveShadow = true;
    scene.add(road);
    buildRoadLines();

    // 건너편 보도 (z: -8.55 ~ -13.0)
    var farSidewalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(64, 0.14, 4.45)), mats.sidewalk);
    farSidewalk.position.set(6, -0.07, -10.775);
    farSidewalk.receiveShadow = true;
    scene.add(farSidewalk);

    var farCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(64, 0.17, 0.24)), mats.curb);
    farCurb.position.set(6, -0.055, -8.55);
    scene.add(farCurb);

    // 뒤쪽 낮은 담장 (배경 그림)
    var fence = addBackdrop('back', 6, 66, 5.95, 4.03, 0.8, false);
    fence.rotation.y = Math.PI;
    fence.material.map.wrapS = THREE.MirroredRepeatWrapping;
    fence.material.map.repeat.set(6, 1);
    fence.material.map.needsUpdate = true;

    buildStreetTrees(mats);

    addPickable('road', 10.0, 0.9, 6.2, -2.5, 0.0, -5.05, { x: -2.30, y: 0.05, z: -4.60 });
  }

  function buildAcrossStreet(mats) {
    // 도로 건너편 건물 배경 그림 (rowLeft/rowRight는 텍스처 공유)
    acrossMat = addBackdrop('across', 0, 17.0, 8.84, -9.40, 1.0, false).material;
    rowRightMat = addBackdrop('rowRight', 19.5, 22.0, 11.2, -9.42, 0.92, false).material;
    rowLeftMat = addBackdrop('rowLeft', -19.5, 22.0, 11.48, -9.42, 0.92, false).material;
    addBackdrop('rowLeft', 41.5, 22.0, 11.48, -9.42, 0.92, true);

    var westEnd = addBackdrop('rowRight', -29.5, 22.0, 11.2, -3.0, 0.62, false);
    westEnd.rotation.y = Math.PI / 2;

    var eastEnd = addBackdrop('rowLeft', 39.5, 22.0, 11.48, -3.0, 0.62, false);
    eastEnd.rotation.y = -Math.PI / 2;

    addPickable('library', 7.4, 3.4, 0.6, 0.0, 2.9, -9.25, { x: 0.0, y: 2.55, z: -9.25 });

    // 남자 뒤쪽 배경의 켜진 동네 안내판
    var infoGroup = new THREE.Group();
    infoGroup.position.set(3.9, 0.0, -8.75);
    var infoPostL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 1.35, 8)), mats.darkMetal);
    infoPostL.position.set(-0.68, 0.675, 0);
    infoGroup.add(infoPostL);
    var infoPostR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 1.35, 8)), mats.darkMetal);
    infoPostR.position.set(0.68, 0.675, 0);
    infoGroup.add(infoPostR);
    var infoFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.94, 1.34, 0.12)), mats.darkMetal);
    infoFrame.position.set(0, 1.85, 0);
    infoGroup.add(infoFrame);
    var infoFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.82, 1.22)), mats.streetInfoBoard);
    infoFace.position.set(0, 1.85, 0.07);
    infoGroup.add(infoFace);
    scene.add(infoGroup);

    addPickable('shop', 3.4, 3.4, 0.6, -6.3, 1.7, -9.25, { x: -6.3, y: 1.45, z: -9.25 });
  }

  function buildShelter(mats) {
    // 버스 정류장 골격 (폭 4.0m, 깊이 2.2m, 지붕 y = 2.48m)
    var postGeo = trackGeo(new THREE.BoxGeometry(0.11, 2.48, 0.11));
    var postCoords = [
      [-1.94, 1.40], [1.94, 1.40], [-1.94, -0.72], [1.94, -0.72], [0.0, 1.40]
    ];
    for (var i = 0; i < postCoords.length; i++) {
      var post = new THREE.Mesh(postGeo, mats.shelterMetal);
      post.position.set(postCoords[i][0], 1.24, postCoords[i][1]);
      post.castShadow = true;
      scene.add(post);
    }

    var roof = new THREE.Mesh(makeBevelBox(4.36, 0.12, 2.68, 0.02, 0.01), mats.shelterMetal);
    roof.position.set(0.0, 2.50, 0.24);
    roof.castShadow = true;
    roof.receiveShadow = true;
    scene.add(roof);

    // 지붕 아랫면 판 (형광등 주변은 청회색, 가장자리는 어두운 남회색 + 골판 이음선)
    var roofCanvas = document.createElement('canvas');
    roofCanvas.width = 512;
    roofCanvas.height = 512;
    var rctx = roofCanvas.getContext('2d');
    rctx.fillStyle = '#161b22';
    rctx.fillRect(0, 0, 512, 512);

    var lampX = ((-0.2 / 4.30) + 0.5) * 512;
    var lampY = (0.5 - ((0.35 - 0.24) / 2.64)) * 512;
    var roofGrad = rctx.createRadialGradient(lampX, lampY, 18, lampX, lampY, 330);
    roofGrad.addColorStop(0.0, '#38414b');
    roofGrad.addColorStop(0.35, '#313943');
    roofGrad.addColorStop(0.70, '#212830');
    roofGrad.addColorStop(1.0, '#161b22');
    rctx.fillStyle = roofGrad;
    rctx.fillRect(0, 0, 512, 512);

    var glowOffsets = [-65, 65];
    for (var gi = 0; gi < glowOffsets.length; gi++) {
      var gx = lampX + glowOffsets[gi];
      var subGrad = rctx.createRadialGradient(gx, lampY, 8, gx, lampY, 150);
      subGrad.addColorStop(0.0, 'rgba(56, 65, 75, 0.35)');
      subGrad.addColorStop(1.0, 'rgba(56, 65, 75, 0)');
      rctx.fillStyle = subGrad;
      rctx.fillRect(0, 0, 512, 512);
    }

    for (var s = 1; s <= 7; s++) {
      var sx = Math.round((512 * s) / 8);
      rctx.strokeStyle = 'rgba(10, 14, 20, 0.48)';
      rctx.lineWidth = 2;
      rctx.beginPath();
      rctx.moveTo(sx, 0);
      rctx.lineTo(sx, 512);
      rctx.stroke();

      rctx.strokeStyle = 'rgba(155, 175, 198, 0.12)';
      rctx.lineWidth = 1;
      rctx.beginPath();
      rctx.moveTo(sx + 2, 0);
      rctx.lineTo(sx + 2, 512);
      rctx.stroke();
    }

    var roofUnderTex = registerTex(roofCanvas, 1, 1, true);
    roofUnderMat = trackMat(new THREE.MeshBasicMaterial({
      map: roofUnderTex,
      color: 0xffffff,
      fog: false
    }));
    var roofUnder = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.30, 2.64)), roofUnderMat);
    roofUnder.rotation.x = Math.PI / 2;
    roofUnder.position.set(0.0, 2.435, 0.24);
    scene.add(roofUnder);

    // 지붕 앞 가장자리 및 양옆 금속 틀
    var roofTrimMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x545d66,
      roughness: 0.46,
      metalness: 0.22,
      emissive: 0x31363e,
      emissiveIntensity: 0.6
    }));
    var frontTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.37, 0.09, 0.05)), roofTrimMat);
    frontTrim.position.set(0.0, 2.46, -1.08);
    scene.add(frontTrim);

    var sideTrimGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.09, 2.635));
    var leftTrim = new THREE.Mesh(sideTrimGeo, roofTrimMat);
    leftTrim.position.set(-2.16, 2.46, 0.2625);
    scene.add(leftTrim);

    var rightTrim = new THREE.Mesh(sideTrimGeo, roofTrimMat);
    rightTrim.position.set(2.16, 2.46, 0.2625);
    scene.add(rightTrim);

    // 천장 은은한 형광등 바
    var tubeBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.04, 0.14)), mats.ceilingLamp);
    tubeBar.position.set(-0.2, 2.41, 0.35);
    scene.add(tubeBar);

    // 뒤쪽 유리 벽 & 좌측 유리 벽
    var backGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.84, 2.08, 0.03)), mats.shelterGlass);
    backGlass.position.set(0.0, 1.28, 1.42);
    scene.add(backGlass);

    var leftGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 2.08, 2.06)), mats.shelterGlass);
    leftGlass.position.set(-1.94, 1.28, 0.34);
    scene.add(leftGlass);

    // 버스 안내판 (왼쪽 기둥 안쪽, "운행 종료")
    var boardGroup = new THREE.Group();
    boardGroup.position.set(-1.78, 1.65, -0.35);
    boardGroup.rotation.y = 0.56;
    scene.add(boardGroup);

    var boardCase = new THREE.Mesh(makeBevelBox(0.84, 0.44, 0.07, 0.012, 0.005), mats.darkMetal);
    boardGroup.add(boardCase);

    var boardFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.76, 0.36)), mats.busBoard);
    boardFace.position.z = 0.04;
    boardGroup.add(boardFace);

    addPickable('board', 0.90, 0.58, 0.45, -1.78, 1.65, -0.35, { x: -1.44, y: 1.44, z: -0.51 });

    // 노선도 (뒤쪽 왼쪽 패널)
    var mapFrame = new THREE.Mesh(makeBevelBox(0.82, 1.02, 0.04, 0.01, 0.004), mats.darkMetal);
    mapFrame.position.set(-1.10, 1.38, 1.40);
    scene.add(mapFrame);

    var mapFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.74, 0.92)), mats.routeMap);
    mapFace.rotation.y = Math.PI;
    mapFace.position.set(-1.10, 1.38, 1.37);
    scene.add(mapFace);

    addPickable('map', 0.90, 1.12, 0.35, -1.10, 1.38, 1.36, { x: -1.49, y: 1.38, z: 1.36 });

    // 유리에 비친 나 (뒤쪽 오른쪽 유리 가운데, 이목구비 없는 실루엣)
    var reflection = null;
    var meArt = loadArtTexture('me', function () {
      if (reflection) {
        reflection.visible = true;
      }
    });
    var reflectionMat = makeArtMaterial(meArt.tex, {
      opacity: 0.74,
      depthWrite: false
    });
    reflection = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.80, 1.22)), reflectionMat);
    reflection.rotation.y = Math.PI;
    reflection.position.set(0.72, 1.34, 1.45);
    reflection.renderOrder = -1;
    reflection.visible = !!meArt.ready;
    scene.add(reflection);

    addPickable('mirror', 0.96, 1.32, 0.35, 0.72, 1.38, 1.36, { x: 0.72, y: 1.42, z: 1.36 });

    // 긴 의자 + 등받이 + 옆 선반
    var benchSeat = new THREE.Mesh(makeBevelBox(2.58, 0.055, 0.44, 0.014, 0.006), mats.benchWood);
    benchSeat.position.set(-0.08, 0.46, 1.12);
    benchSeat.castShadow = true;
    benchSeat.receiveShadow = true;
    scene.add(benchSeat);

    var benchBack = new THREE.Mesh(makeBevelBox(2.58, 0.24, 0.045, 0.01, 0.005), mats.benchWood);
    benchBack.position.set(-0.08, 0.84, 1.33);
    benchBack.castShadow = true;
    scene.add(benchBack);

    var shelf = new THREE.Mesh(makeBevelBox(0.42, 0.032, 0.26, 0.008, 0.004), mats.benchWood);
    shelf.position.set(-0.18, 1.02, 1.28);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    scene.add(shelf);

    var shelfLip = new THREE.Mesh(makeBevelBox(0.42, 0.022, 0.024, 0.005, 0.003), mats.benchWood);
    shelfLip.position.set(-0.18, 1.045, 1.385);
    shelfLip.castShadow = true;
    scene.add(shelfLip);

    var benchLegGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.44, 0.34));
    [-1.08, 0.92].forEach(function (lx) {
      var leg = new THREE.Mesh(benchLegGeo, mats.shelterMetal);
      leg.position.set(lx, 0.22, 1.12);
      leg.castShadow = true;
      scene.add(leg);
    });

    // 의자 등받이 위 선반에 놓인 휴대폰 (화면이 본체 바깥에서 위/카메라 쪽으로 기울어짐)
    var phoneGroup = new THREE.Group();
    phoneGroup.rotation.order = 'YXZ';
    phoneGroup.rotation.set(-1.04, Math.PI + 0.10, 0);
    phoneGroup.position.set(-0.18, 1.082, 1.265);
    scene.add(phoneGroup);

    var phoneBody = new THREE.Mesh(makeBevelBox(0.078, 0.162, 0.0085, 0.012, 0.002), mats.phoneBody);
    phoneBody.position.set(0, 0, 0);
    phoneBody.castShadow = true;
    phoneGroup.add(phoneBody);

    var phoneScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.070, 0.148)), mats.phoneScreen);
    phoneScreen.position.set(0, 0, 0.0052);
    phoneGroup.add(phoneScreen);

    addPickable('phone', 0.44, 0.30, 0.36, -0.18, 1.08, 1.27, { x: -0.18, y: 1.08, z: 1.27 });
  }

  function setSheetOffset(tex, cut) {
    tex.offset.set((cut % SHEET_COLS) / SHEET_COLS, 1 - (Math.floor(cut / SHEET_COLS) + 1) / SHEET_ROWS);
  }

  function applyManCut(sheet, cut) {
    manSheetKey = sheet;
    manCutIndex = cut;
    var entry = manSheetEntries && manSheetEntries[sheet];
    if (!entry) {
      if (manPlane) {
        manPlane.visible = false;
      }
      return;
    }
    setSheetOffset(entry.tex, cut);
    if (manPlaneMat && manPlaneMat.map !== entry.tex) {
      manPlaneMat.map = entry.tex;
      manPlaneMat.needsUpdate = true;
    }
    if (manPlane) {
      manPlane.visible = !!entry.ready;
    }
  }

  function applyManLoop(loopName) {
    manLoopKey = loopName;
    if (manAct) {
      manAct.setLoop(loopName);
    }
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
    if (policeOfficerGroup) {
      policeOfficerGroup.rotation.y = Math.atan2(cx - policeOfficerGroup.position.x, cz - policeOfficerGroup.position.z);
    }
  }

  function buildMan(mats) {
    // 위치와 회전만 갖는 빈 그룹 (computeCallPitch 및 조사 기준 유지)
    manGroup = new THREE.Group();
    manGroup.position.set(MAN_POSES.room.x, MAN_POSES.room.y, MAN_POSES.room.z);
    manGroup.rotation.y = MAN_POSES.room.rotY;
    scene.add(manGroup);

    manBillboard = new THREE.Group();
    manBillboard.position.copy(manGroup.position);
    scene.add(manBillboard);

    var actData = (typeof STORY !== 'undefined' && STORY && STORY.manAct) ? STORY.manAct : null;
    var sheetKeys = [];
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
            if (manPlaneMat && manPlaneMat.map !== loaded.tex) {
              manPlaneMat.map = loaded.tex;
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

    var firstSheet = sheetKeys[0] || null;
    var firstEntry = firstSheet ? manSheetEntries[firstSheet] : null;
    manSheetKey = null;
    manCutIndex = 0;
    manLoopKey = 'room';
    manColorLevel = MAN_COLOR_BASE;
    manSwap = null;
    manPlaneMat = makeArtMaterial(firstEntry ? firstEntry.tex : null, { color: MAN_COLOR_BASE });
    var manGeo = trackGeo(new THREE.PlaneGeometry(MAN_PLANE_W, MAN_PLANE_H));
    manPlane = new THREE.Mesh(manGeo, manPlaneMat);
    manPlane.position.set(0, MAN_PLANE_Y, 0);
    manPlane.visible = false;
    manBillboard.add(manPlane);

    manAct = createManAct();

    var manShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.95, 0.5)), mats.softShadow);
    manShadow.rotation.x = -Math.PI / 2;
    manShadow.position.set(0, 0.012, 0);
    manBillboard.add(manShadow);

    // 남자 뒤쪽 옅은 안개 (검은 실루엣 대비용)
    var haze = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 3.2)), mats.manHaze);
    haze.position.set(2.0, 1.55, -3.6);
    scene.add(haze);

    manHitMesh = addPickable('man', 0.68, 1.82, 0.56, MAN_POSES.room.x, MAN_POSES.room.y + 0.96, MAN_POSES.room.z, {
      x: MAN_POSES.room.x,
      y: MAN_POSES.room.y + 1.38,
      z: MAN_POSES.room.z
    });
  }

  function buildStreetLamp(mats, x, z, armDirX) {
    var g = new THREE.Group();
    g.position.set(x, 0, z);
    var pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.078, 4.6, 10)), mats.shelterMetal);
    pole.position.y = 2.3;
    g.add(pole);

    var arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.06, 0.06)), mats.shelterMetal);
    arm.position.set(armDirX * 0.42, 4.55, 0);
    g.add(arm);

    var lamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.08, 0.16)), mats.streetLampGlow);
    lamp.position.set(armDirX * 0.78, 4.49, 0);
    g.add(lamp);

    var poolZ = z < -5 ? 1.55 : -1.55;
    var pool = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.6, 5.6)), mats.lampPool);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(armDirX * 0.78, -0.128, poolZ);
    g.add(pool);

    var streak = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.5, 5.6)), mats.wetStreak);
    streak.rotation.x = -Math.PI / 2;
    streak.position.set(armDirX * 0.78, -0.124, poolZ);
    g.add(streak);

    scene.add(g);
  }

  function updatePoliceShadows() {
    if (!policeCarGroup || !camera || !policeCarShadow || !policeRearWheelShadow || !policeFrontWheelShadow) {
      return;
    }
    var carX = policeCarGroup.position.x;
    var carY = policeCarGroup.position.y;
    var carZ = policeCarGroup.position.z;
    var camRelX = camera.position.x - carX;
    var camRelY = camera.position.y - carY;
    var camRelZ = camera.position.z - carZ;
    var cosCar = Math.cos(POLICE_CAR_ROT_Y);
    var sinCar = Math.sin(POLICE_CAR_ROT_Y);

    function projectCarPointToRoad(leftFrac, topFrac, roadOffsetY) {
      var lx = (leftFrac - 0.5) * POLICE_CAR_W;
      var ly = POLICE_CAR_PLANE_Y + (0.5 - topFrac) * POLICE_CAR_H;
      var gx = lx * cosCar;
      var gz = -lx * sinCar;
      var dy = ly - camRelY;
      var t = Math.abs(dy) > 1e-4 ? (roadOffsetY - camRelY) / dy : 1;
      return {
        x: camRelX + (gx - camRelX) * t,
        z: camRelZ + (gz - camRelZ) * t
      };
    }

    var rearWheelPos = projectCarPointToRoad(0.135, 0.89, 0.018);
    var frontWheelPos = projectCarPointToRoad(0.655, 0.99, 0.018);
    var wheelYaw = Math.atan2(-(frontWheelPos.z - rearWheelPos.z), frontWheelPos.x - rearWheelPos.x);

    var carShadowX = (rearWheelPos.x + frontWheelPos.x) * 0.5 + Math.cos(wheelYaw) * 0.22;
    var carShadowZ = (rearWheelPos.z + frontWheelPos.z) * 0.5 - Math.sin(wheelYaw) * 0.22;
    policeCarShadow.rotation.set(-Math.PI / 2, wheelYaw, 0);
    policeCarShadow.position.set(carShadowX, 0.015, carShadowZ);

    policeRearWheelShadow.rotation.set(-Math.PI / 2, wheelYaw, 0);
    policeRearWheelShadow.position.set(rearWheelPos.x, 0.018, rearWheelPos.z);

    policeFrontWheelShadow.rotation.set(-Math.PI / 2, wheelYaw, 0);
    policeFrontWheelShadow.position.set(frontWheelPos.x, 0.018, frontWheelPos.z);
  }

  function buildPolice(mats) {
    policeGroup = new THREE.Group();
    policeGroup.visible = false;
    scene.add(policeGroup);

    policeCarGroup = new THREE.Group();
    policeCarGroup.position.set(POLICE_START_X, POLICE_ROAD_Y, POLICE_CAR_Z);
    policeGroup.add(policeCarGroup);

    // 경찰차 2D 그림 면 (y 0.3 고정, 바퀴 아래가 도로 면에 닿게 배치)
    var carW = POLICE_CAR_W;
    var carH = POLICE_CAR_H;
    var carRotY = POLICE_CAR_ROT_Y;
    var carPlane = null;
    var carArt = loadArtTexture('car', function () {
      if (carPlane) {
        carPlane.visible = true;
      }
    });
    var carMat = makeArtMaterial(carArt.tex, { color: 0.85 });
    carPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(carW, carH)), carMat);
    carPlane.position.set(0, POLICE_CAR_PLANE_Y, 0);
    carPlane.rotation.y = carRotY;
    carPlane.renderOrder = 0;
    carPlane.visible = !!carArt.ready;
    policeCarGroup.add(carPlane);

    policeCarShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.2, 2.15)), mats.carShadow);
    policeCarShadow.rotation.order = 'YXZ';
    policeCarGroup.add(policeCarShadow);

    var wheelShadowGeo = trackGeo(new THREE.PlaneGeometry(1.15, 0.62));
    policeRearWheelShadow = new THREE.Mesh(wheelShadowGeo, mats.wheelShadow);
    policeRearWheelShadow.rotation.order = 'YXZ';
    policeCarGroup.add(policeRearWheelShadow);

    policeFrontWheelShadow = new THREE.Mesh(wheelShadowGeo, mats.wheelShadow);
    policeFrontWheelShadow.rotation.order = 'YXZ';
    policeCarGroup.add(policeFrontWheelShadow);

    updatePoliceShadows();

    // 경광등 번쩍임 (그림 기준 왼쪽 42% 파랑, 48% 빨강, 위 7%)
    var sirenTex = makeSirenGlowTexture();
    policeBarBlueMat = trackMat(new THREE.MeshBasicMaterial({
      map: sirenTex,
      color: 0x2970eb,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      toneMapped: false,
      fog: false
    }));
    policeBarRedMat = trackMat(new THREE.MeshBasicMaterial({
      map: sirenTex,
      color: 0xd9383a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      toneMapped: false,
      fog: false
    }));

    var glowGeo = trackGeo(new THREE.PlaneGeometry(0.56, 0.56));
    var glowBlue = new THREE.Mesh(glowGeo, policeBarBlueMat);
    glowBlue.position.set((0.42 - 0.5) * carW, (0.5 - 0.07) * carH, 0.02);
    glowBlue.renderOrder = 1;
    carPlane.add(glowBlue);

    var glowRed = new THREE.Mesh(glowGeo, policeBarRedMat);
    glowRed.position.set((0.48 - 0.5) * carW, (0.5 - 0.07) * carH, 0.02);
    glowRed.renderOrder = 1;
    carPlane.add(glowRed);

    policeLightBlue = new THREE.PointLight(0x2970eb, 0, 12.0, 1.6);
    policeLightBlue.position.set(-0.18, 1.98, 0.55);
    policeCarGroup.add(policeLightBlue);

    policeLightRed = new THREE.PointLight(0xd9383a, 0, 12.0, 1.6);
    policeLightRed.position.set(-0.18, 1.98, -0.55);
    policeCarGroup.add(policeLightRed);

    // 경찰관 2D 그림 면
    policeOfficerGroup = new THREE.Group();
    policeOfficerGroup.position.set(-0.75, POLICE_ROAD_Y, -2.15);
    policeOfficerGroup.visible = false;
    policeGroup.add(policeOfficerGroup);

    var officerArt = loadArtTexture('officer', function () {
      if (officerPlane) {
        officerPlane.visible = true;
      }
    });
    officerPlaneMat = makeArtMaterial(officerArt.tex, { color: 0.9, opacity: 0 });
    officerPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.899, 1.872)), officerPlaneMat);
    officerPlane.position.set(0, 0.90, 0);
    officerPlane.visible = !!officerArt.ready;
    policeOfficerGroup.add(officerPlane);

    officerShadowMat = trackMat(new THREE.MeshBasicMaterial({
      map: mats.softShadow.map,
      transparent: true,
      opacity: 0,
      depthWrite: false
    }));
    var officerShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.95, 0.5)), officerShadowMat);
    officerShadow.rotation.x = -Math.PI / 2;
    officerShadow.position.set(0, 0.012, 0);
    policeOfficerGroup.add(officerShadow);

    // 경찰 점은 얼굴(y~1.56)과 겹치지 않게 가슴 조끼 높이로 내림
    addPickable('police', 0.72, 1.85, 0.72, -0.75, 0.85, -2.15, { x: -0.75, y: 1.02, z: -2.15 });
  }

  function buildSnow() {
    var count = 110;
    var positions = new Float32Array(count * 3);
    snowSpeeds = new Float32Array(count);
    for (var i = 0; i < count; i++) {
      var sx = ((i * 73) % 100) / 100 * 18 - 9;
      var sy = ((i * 41) % 100) / 100 * 6.5 + 0.2;
      var sz = ((i * 97) % 100) / 100 * 14 - 11;
      if (Math.hypot(sx, sz) < 0.95) {
        sz -= 1.6;
      }
      positions[i * 3] = sx;
      positions[i * 3 + 1] = sy;
      positions[i * 3 + 2] = sz;
      snowSpeeds[i] = 0.28 + ((i * 19) % 10) * 0.04;
    }
    var geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    var mat = trackMat(new THREE.PointsMaterial({
      color: 0xe6effc,
      map: makeSnowflakeTexture(),
      size: 0.028,
      transparent: true,
      opacity: 0.62,
      alphaTest: 0.01,
      depthWrite: false
    }));
    snowPoints = new THREE.Points(geo, mat);
    scene.add(snowPoints);
  }

  function buildLights() {
    // 남색 하늘 환경광과 따뜻한 지면 반사 (가장 어두운 면도 배경과 구분)
    var hemi = new THREE.HemisphereLight(0x8c9ab4, 0x3f3834, 1.45);
    scene.add(hemi);

    // 비그림자 하늘 보조 방향등 (건물·인도 입체감)
    var skyFill = new THREE.DirectionalLight(0x9aabc6, 0.45);
    skyFill.position.set(-4.0, 9.0, 6.0);
    scene.add(skyFill);

    // 그림자 등 #1: 오른쪽 가로등 주황빛 (정류장과 남자 방향)
    var streetSpot = new THREE.SpotLight(0xffb45c, STREET_SPOT_BASE, 18.0, Math.PI / 2.5, 0.72, 1.2);
    streetSpot.position.set(2.05, 4.45, -1.75);
    streetSpot.target.position.set(0.35, 0.75, -0.75);
    streetSpot.castShadow = true;
    streetSpot.shadow.mapSize.set(1024, 1024);
    streetSpot.shadow.bias = -0.0005;
    streetSpot.shadow.radius = 2.4;
    scene.add(streetSpot);
    scene.add(streetSpot.target);
    streetSpotLight = streetSpot;

    // 그림자 등 #2: 정류장 천장 형광등 보조등
    var shelterSpot = new THREE.SpotLight(0xd8e8ff, SHELTER_SPOT_BASE, 10.0, Math.PI / 2.2, 0.75, 1.2);
    shelterSpot.position.set(-0.2, 2.38, 0.35);
    shelterSpot.target.position.set(-0.1, 0.45, 0.95);
    shelterSpot.castShadow = true;
    shelterSpot.shadow.mapSize.set(1024, 1024);
    shelterSpot.shadow.bias = -0.0005;
    shelterSpot.shadow.radius = 2.4;
    scene.add(shelterSpot);
    scene.add(shelterSpot.target);
    shelterSpotLight = shelterSpot;

    // 비그림자: 정류장 지붕 아래 약한 형광등 확산
    var ceilingFill = new THREE.PointLight(0xd8e8ff, CEILING_FILL_BASE, 6.2, 1.6);
    ceilingFill.position.set(0.0, 2.30, 0.32);
    scene.add(ceilingFill);
    ceilingFillLight = ceilingFill;

    // 비그림자: 도서관 간판 및 출입구 약한 실내등
    var signLight = new THREE.PointLight(0xeef4ff, 3.6, 13.0, 1.5);
    signLight.position.set(0.0, 4.1, -8.2);
    scene.add(signLight);

    var libDoorLight = new THREE.PointLight(0xffdfab, 2.8, 7.5, 1.6);
    libDoorLight.position.set(0.0, 2.2, -8.5);
    scene.add(libDoorLight);

    // 비그림자: 왼쪽 및 270도 방향 가로등 빛
    var farLampLight = new THREE.PointLight(0xffb45c, 5.6, 14.0, 1.4);
    farLampLight.position.set(-6.4, 4.2, -1.7);
    scene.add(farLampLight);

    var eastLamp1 = new THREE.PointLight(0xffb45c, 5.0, 14.0, 1.4);
    eastLamp1.position.set(8.2, 4.2, -1.7);
    scene.add(eastLamp1);

    var eastLamp2 = new THREE.PointLight(0xffb45c, 4.6, 14.0, 1.4);
    eastLamp2.position.set(15.7, 4.2, -1.7);
    scene.add(eastLamp2);

    // 비그림자: 휴대폰 미약한 푸른빛
    var phoneLight = new THREE.PointLight(0x7cbaff, 0.22, 1.6, 1.8);
    phoneLight.position.set(-0.18, 1.22, 1.15);
    scene.add(phoneLight);
  }

  function createManAct() {
    var actData = (typeof STORY !== 'undefined' && STORY && STORY.manAct) ? STORY.manAct : null;
    var inst = (typeof ManAct !== 'undefined' && ManAct && typeof ManAct.create === 'function' && actData)
      ? ManAct.create({
        data: actData,
        onCut: applyManCut,
        onAction: function () {}
      })
      : null;
    if (inst) {
      inst.setStill(reducedMotion);
      inst.setLoop('room');
    }
    return inst;
  }

  function resetMan() {
    manState = 'room';
    manLoopKey = 'room';
    manSheetKey = null;
    manCutIndex = 0;
    manSwap = null;
    manAnim = null;
    manColorLevel = MAN_COLOR_BASE;
    if (manPlaneMat) {
      manPlaneMat.color.setScalar(MAN_COLOR_BASE);
    }
    if (manGroup) {
      manGroup.visible = true;
      manGroup.position.set(MAN_POSES.room.x, MAN_POSES.room.y, MAN_POSES.room.z);
      manGroup.rotation.y = MAN_POSES.room.rotY;
    }
    if (manBillboard) {
      manBillboard.visible = true;
    }
    syncManAnchors();
    updateBillboards();
    manAct = createManAct();
    updateCallCameraPitch(false);
  }

  function canUseTensionFov() {
    if (reducedMotion) {
      return false;
    }
    var h = (canvas && canvas.clientHeight) || window.innerHeight || 0;
    return h >= 560;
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
    camera.fov = baseFov - (canUseTensionFov() ? tensionFovOffset : 0);
    camera.updateProjectionMatrix();
  }

  function startTensionFovTransition(immediate) {
    if (!camera) {
      return;
    }
    var allowFov = canUseTensionFov();
    var targetOffset = (allowFov && isFocused && focusedId === 'call')
      ? tensionValue * TENSION_MAX_FOV_DROP
      : 0;
    if (immediate || !allowFov) {
      tensionAnim = null;
      tensionFovOffset = targetOffset;
      camera.fov = baseFov - tensionFovOffset;
      camera.updateProjectionMatrix();
      updateCallCameraPitch(false);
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
    if (tensionOverlayEl) {
      tensionOverlayEl.style.opacity = String(tensionValue);
    }
    startTensionFovTransition(reducedMotion || !(isFocused && focusedId === 'call'));
    if (!running && renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  }

  function applyShelterLight(flFactor) {
    var lampScale = 0.45 + 0.55 * flFactor;
    if (shelterSpotLight) {
      shelterSpotLight.intensity = SHELTER_SPOT_BASE * flFactor;
    }
    if (ceilingFillLight) {
      ceilingFillLight.intensity = CEILING_FILL_BASE * flFactor;
    }
    if (ceilingLampMat) {
      ceilingLampMat.color.setHex(CEILING_LAMP_HEX).multiplyScalar(lampScale);
    }
    if (roofUnderMat) {
      roofUnderMat.color.setHex(0xffffff).multiplyScalar(lampScale);
    }
  }

  function resetShelterLight() {
    shelterFlicker = null;
    applyShelterLight(1);
    if (flickerOverlayEl) {
      flickerOverlayEl.style.opacity = '0';
    }
  }

  function flickerShelterLight() {
    shelterFlicker = {
      startTime: performance.now(),
      duration: FLICKER_DUR
    };
  }

  function readReducedMotion() {
    if (window.matchMedia) {
      motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotion = !!motionQuery.matches;
      var handler = function (e) {
        reducedMotion = !!e.matches;
        if (manAct) {
          manAct.setStill(reducedMotion);
        }
        startTensionFovTransition(true);
        if (!running && renderer && scene && camera) {
          renderer.render(scene, camera);
        }
      };
      if (motionQuery.addEventListener) {
        motionQuery.addEventListener('change', handler);
      } else if (motionQuery.addListener) {
        motionQuery.addListener(handler);
      }
    }
  }

  function handleVisibility() {
    var nowMs = performance.now();
    var wasHidden = hiddenPaused;
    hiddenPaused = document.hidden;
    if (hiddenPaused) {
      if (!wasHidden) {
        hiddenAt = nowMs;
      }
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      if (wasHidden && hiddenAt > 0) {
        if (manSwap) {
          manSwap.startTime += Math.max(0, nowMs - Math.max(hiddenAt, manSwap.startTime));
        }
        if (officerFade) {
          officerFade.startTime += Math.max(0, nowMs - Math.max(hiddenAt, officerFade.startTime));
        }
        if (policeActive && !policeArrived && policeDriveStartTime > 0) {
          policeDriveStartTime += Math.max(0, nowMs - Math.max(hiddenAt, policeDriveStartTime));
        }
        if (camAnim) {
          camAnim.startTime += Math.max(0, nowMs - Math.max(hiddenAt, camAnim.startTime));
        }
        if (tensionAnim) {
          tensionAnim.startTime += Math.max(0, nowMs - Math.max(hiddenAt, tensionAnim.startTime));
        }
        if (shelterFlicker) {
          shelterFlicker.startTime += Math.max(0, nowMs - Math.max(hiddenAt, shelterFlicker.startTime));
        }
      }
      hiddenAt = 0;
      lastTime = nowMs;
      if (running && !rafId) {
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
    tensionOverlayEl = document.getElementById('tension-vignette');
    flickerOverlayEl = document.getElementById('flicker-overlay');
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
    renderer.toneMappingExposure = BASE_EXPOSURE;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // 그림자를 드리우는 기둥, 지붕, 의자는 움직이지 않으므로 그림자 지도는 한 번만 그린다
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    artTextureCache = {};
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1424);
    scene.fog = new THREE.FogExp2(0x121b2a, 0.022);

    camera = new THREE.PerspectiveCamera(68, 1, 0.08, 65);
    camera.rotation.order = 'YXZ';
    curPos = new THREE.Vector3(BASE_POS.x, BASE_POS.y, BASE_POS.z);
    camera.position.copy(curPos);
    camera.rotation.set(curPitch, curYaw, 0);

    raycaster = new THREE.Raycaster();
    pointerNdc = new THREE.Vector2();
    projVec = new THREE.Vector3();
    manState = 'room';
    callEvalCam = new THREE.PerspectiveCamera(68, 1, 0.08, 65);
    callEvalCam.rotation.order = 'YXZ';
    callEvalPts = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    callCamSpaceVec = new THREE.Vector3();
    callProjVec = new THREE.Vector3();
    manScreenPt = new THREE.Vector3();
    lookTargetVec = new THREE.Vector3();
    lookMatrix = new THREE.Matrix4();
    lookEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    targetQuat = new THREE.Quaternion();
    upVec = new THREE.Vector3(0, 1, 0);
    policeBlueColor = new THREE.Color(0x2970eb);
    policeRedColor = new THREE.Color(0xd9383a);

    var surf = (typeof Surface !== 'undefined' && Surface && typeof Surface.create === 'function')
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

    var mats = {
      sky: trackMat(new THREE.MeshBasicMaterial({
        map: makeSkyTexture(),
        side: THREE.BackSide,
        fog: false,
        depthWrite: false
      })),
      sidewalk: makeFloorMaterial('paving', 22, 3.6, 0x2b303a, 0.62, 0.05, { bump: 3.5, rough: 1.3 }),
      curb: trackMat(new THREE.MeshStandardMaterial({ color: 0x77716a, roughness: 0.80, metalness: 0.06 })),
      asphalt: makeFloorMaterial('asphalt', 10, 1.85, 0x1a1f28, 0.42, 0.12, { bump: 2.5, rough: 1.35 }),
      streetInfoBoard: trackMat(new THREE.MeshBasicMaterial({ map: makeStreetInfoBoardTexture(), color: 0x9aa0a8 })),
      shelterMetal: trackMat(new THREE.MeshStandardMaterial({ color: 0x333c4b, roughness: 0.50, metalness: 0.52 })),
      darkMetal: trackMat(new THREE.MeshStandardMaterial({ color: 0x222936, roughness: 0.56, metalness: 0.42 })),
      shelterGlass: trackMat(new THREE.MeshStandardMaterial({
        color: 0x8aa2be,
        transparent: true,
        opacity: 0.16,
        roughness: 0.14,
        metalness: 0.12,
        depthWrite: false
      })),
      ceilingLamp: trackMat(new THREE.MeshBasicMaterial({ color: CEILING_LAMP_HEX })),
      busBoard: trackMat(new THREE.MeshStandardMaterial({
        map: makeBusBoardTexture(),
        emissive: 0xc5d8ee,
        emissiveMap: null,
        emissiveIntensity: 0.48,
        roughness: 0.22
      })),
      routeMap: trackMat(new THREE.MeshStandardMaterial({ map: makeRouteMapTexture(), roughness: 0.65 })),
      benchWood: trackMat(new THREE.MeshStandardMaterial({ color: 0x52463d, roughness: 0.70 })),
      phoneBody: trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1e22, roughness: 0.32, metalness: 0.65 })),
      phoneScreen: trackMat(new THREE.MeshStandardMaterial({
        map: makePhoneScreenTexture(),
        emissive: 0x9ecaff,
        emissiveMap: null,
        emissiveIntensity: 0.95,
        roughness: 0.16
      })),
      manHaze: trackMat(new THREE.MeshBasicMaterial({
        map: makeHazeTexture(),
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })),
      softShadow: trackMat(new THREE.MeshBasicMaterial({
        map: makeSoftShadowTexture(),
        transparent: true,
        depthWrite: false
      })),
      carShadow: trackMat(new THREE.MeshBasicMaterial({
        map: makeCarShadowTexture(),
        transparent: true,
        depthWrite: false
      })),
      wheelShadow: trackMat(new THREE.MeshBasicMaterial({
        map: makeWheelContactShadowTexture(),
        transparent: true,
        depthWrite: false
      })),
      streetLampGlow: trackMat(new THREE.MeshBasicMaterial({ color: 0xffc67d })),
      lampPool: trackMat(new THREE.MeshBasicMaterial({
        map: makeLampPoolTexture(),
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })),
      wetStreak: trackMat(new THREE.MeshBasicMaterial({
        map: makeWetStreakTexture(),
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }))
    };
    mats.busBoard.emissiveMap = mats.busBoard.map;
    mats.phoneScreen.emissiveMap = mats.phoneScreen.map;
    ceilingLampMat = mats.ceilingLamp;
    if (surf && typeof surf.cover === 'function') {
      surf.cover(mats.curb, { key: 'curb', repeat: 1.1, bump: 3, color: 0xb4aea6 });
      surf.cover(mats.benchWood, { key: 'bench', repeat: 1.0, bump: 2.6, color: 0xa8917f });
      surf.cover(mats.shelterMetal, { key: 'steel', repeat: 1.4, bump: 0.9, rough: 1.1, color: 0x4d5a70 });
      surf.cover(mats.darkMetal, { key: 'steel', repeat: 1.4, bump: 0.9, rough: 1.1, color: 0x333d4f });
    }

    buildSky(mats);
    buildStreet(mats);
    buildAcrossStreet(mats);
    buildShelter(mats);
    buildMan(mats);
    buildStreetLamp(mats, 2.4, -1.65, -1);
    buildStreetLamp(mats, -7.2, -1.65, 1);
    buildStreetLamp(mats, -9.8, -8.7, 1);
    buildStreetLamp(mats, 9.0, -1.65, -1);
    buildStreetLamp(mats, 16.5, -1.65, -1);
    buildStreetLamp(mats, 24.5, -1.65, -1);
    buildPolice(mats);
    buildSnow();
    buildLights();
    if (surf && typeof surf.projectScene === 'function') {
      surf.projectScene(scene);
    }
    if (typeof BakeView !== 'undefined' && BakeView) {
      BakeView.apply({
        scene: scene,
        renderer: renderer,
        renderOnce: renderOnce,
        ground: [mats.sidewalk, mats.asphalt, mats.curb],
        roof: roofUnderMat,
        pool: mats.lampPool,
        streak: mats.wetStreak,
        across: acrossMat,
        rowR: rowRightMat,
        rowL: rowLeftMat,
        man: manPlane,
        manGroup: manGroup,
        police: policeGroup,
        car: policeCarGroup,
        officer: policeOfficerGroup,
        tube: shelterSpotLight,
        tubeBase: SHELTER_SPOT_BASE,
        lamp: streetSpotLight,
        lampBase: STREET_SPOT_BASE,
        live: policeLightBlue
      });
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
    if (!running && scene && camera) {
      renderer.render(scene, camera);
    }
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

  function projectCallManPoints(pitch, yaw, h, headPt, leftShPt, rightShPt) {
    callEvalCam.rotation.set(pitch, yaw, 0);
    callEvalCam.updateMatrixWorld(true);
    var pts = [headPt, leftShPt, rightShPt];
    var ys = [0, 0, 0];
    for (var i = 0; i < 3; i++) {
      callCamSpaceVec.copy(pts[i]).applyMatrix4(callEvalCam.matrixWorldInverse);
      if (callCamSpaceVec.z >= -0.05) {
        return null;
      }
      callProjVec.copy(pts[i]).project(callEvalCam);
      ys[i] = (-callProjVec.y * 0.5 + 0.5) * h;
    }
    return { headY: ys[0], shoulderMaxY: Math.max(ys[1], ys[2]) };
  }

  function solveCallPitchBound(metric, targetY, lo, hi, yaw, h, headPt, leftShPt, rightShPt) {
    var rLo = projectCallManPoints(lo, yaw, h, headPt, leftShPt, rightShPt);
    var rHi = projectCallManPoints(hi, yaw, h, headPt, leftShPt, rightShPt);
    if (!rLo || !rHi) {
      return clamp((lo + hi) * 0.5, lo, hi);
    }
    if (targetY <= rLo[metric]) {
      return lo;
    }
    if (targetY >= rHi[metric]) {
      return hi;
    }
    var a = lo;
    var b = hi;
    for (var iter = 0; iter < 12; iter++) {
      var mid = (a + b) * 0.5;
      var rMid = projectCallManPoints(mid, yaw, h, headPt, leftShPt, rightShPt);
      if (!rMid) {
        break;
      }
      var val = rMid[metric];
      if (Math.abs(val - targetY) < 0.5) {
        return mid;
      }
      if (val < targetY) {
        a = mid;
      } else {
        b = mid;
      }
    }
    return (a + b) * 0.5;
  }

  function computeCallPitch(currentPitch, baseYaw, viewPos) {
    if (!camera || !canvas || !callEvalCam || !manGroup || manState === 'gone') {
      return currentPitch;
    }
    var startPitch = clamp(currentPitch, MIN_PITCH, MAX_PITCH);
    var h = canvas.clientHeight || window.innerHeight;
    if (h <= 0) {
      return startPitch;
    }
    var safeTop = callSafeArea ? clamp(callSafeArea.top, 0, h) : 0;
    var safeBottom = callSafeArea ? clamp(callSafeArea.bottom, 0, h) : h;

    callEvalCam.fov = camera.fov;
    callEvalCam.aspect = camera.aspect;
    callEvalCam.near = camera.near;
    callEvalCam.far = camera.far;
    callEvalCam.updateProjectionMatrix();
    var pos = viewPos || FOCUS_POSES.call.pos;
    callEvalCam.position.set(pos.x, pos.y, pos.z);

    var mx = manGroup.position.x;
    var my = manGroup.position.y;
    var mz = manGroup.position.z;
    var rotY = manGroup.rotation.y;
    var cosY = Math.cos(rotY);
    var sinY = Math.sin(rotY);

    var headPt = callEvalPts[0].set(mx, my + 1.75, mz);
    var leftShPt = callEvalPts[1].set(mx - 0.23 * cosY, my + 1.32, mz + 0.23 * sinY);
    var rightShPt = callEvalPts[2].set(mx + 0.23 * cosY, my + 1.32, mz - 0.23 * sinY);

    var rCur = projectCallManPoints(startPitch, baseYaw, h, headPt, leftShPt, rightShPt);
    if (!rCur) {
      return startPitch;
    }
    if (viewPos && Math.abs(callProjVec.copy(headPt).project(callEvalCam).x) > 1) {
      return startPitch;
    }
    if (rCur.headY >= safeTop && rCur.shoulderMaxY <= safeBottom) {
      return startPitch;
    }

    if (rCur.headY < safeTop) {
      return clamp(
        solveCallPitchBound('headY', safeTop, startPitch, MAX_PITCH, baseYaw, h, headPt, leftShPt, rightShPt),
        MIN_PITCH,
        MAX_PITCH
      );
    }

    var pShoulder = solveCallPitchBound('shoulderMaxY', safeBottom, MIN_PITCH, startPitch, baseYaw, h, headPt, leftShPt, rightShPt);
    var rSh = projectCallManPoints(pShoulder, baseYaw, h, headPt, leftShPt, rightShPt);
    if (rSh && rSh.headY < safeTop) {
      return clamp(
        solveCallPitchBound('headY', safeTop, pShoulder, startPitch, baseYaw, h, headPt, leftShPt, rightShPt),
        MIN_PITCH,
        MAX_PITCH
      );
    }
    return clamp(pShoulder, MIN_PITCH, MAX_PITCH);
  }

  function updateCallCameraPitch(smooth) {
    if (!isFocused || focusedId !== 'call' || !camera || !canvas) {
      return;
    }
    var callPose = FOCUS_POSES.call;
    var callAngles = computeAngles(callPose.pos, callPose.look);
    if (camAnim && camAnim.kind === 'focus') {
      var animPitch = computeCallPitch(camAnim.endPitch, callAngles.yaw);
      camAnim.endPitch = animPitch;
      targetPitch = animPitch;
      if (!smooth) {
        camAnim.checkCallPitch = true;
        curPitch = computeCallPitch(curPitch, curYaw, curPos);
        camera.rotation.set(curPitch, curYaw, 0);
      }
    } else if (!camAnim) {
      targetPitch = computeCallPitch(curPitch, callAngles.yaw);
      if (reducedMotion || !smooth || !running) {
        curPitch = targetPitch;
        camera.rotation.set(curPitch, curYaw, 0);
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
    updateCallCameraPitch(!immediate);
  }

  function focus(id) {
    var pose = FOCUS_POSES[id];
    if (!pose || !camera) {
      return;
    }
    var isFreshCall = id === 'call' && !(isFocused && focusedId === 'call');
    var prevCallPitch = (camAnim && camAnim.kind === 'focus') ? camAnim.endPitch : targetPitch;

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

    var lookTarget = id === 'man' && manGroup
      ? { x: manGroup.position.x, y: manGroup.position.y + 1.38 - 0.10, z: manGroup.position.z }
      : {
        x: pose.look.x,
        y: id === 'call' ? pose.look.y : pose.look.y - 0.10,
        z: pose.look.z
      };
    var angles = computeAngles(pose.pos, lookTarget);
    var endYaw = curYaw + shortestAngleDelta(curYaw, angles.yaw);
    var endPitch = clamp(
      id === 'call' ? computeCallPitch(isFreshCall ? angles.pitch : prevCallPitch, angles.yaw) : angles.pitch,
      MIN_PITCH,
      MAX_PITCH
    );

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
    startTensionFovTransition(id !== 'call');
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
      endPitch = saved.pitch;
      returnState = {
        pos: saved.pos.clone(),
        yaw: saved.yaw,
        pitch: saved.pitch
      };
    } else if (restoreSaved) {
      endPos = new THREE.Vector3(BASE_POS.x, BASE_POS.y, BASE_POS.z);
      endYaw = curYaw;
      endPitch = curPitch;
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
      var refNow = (hiddenPaused && hiddenAt > 0) ? hiddenAt : performance.now();
      if ((refNow - camAnim.startTime) >= camAnim.duration * 1000) {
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
    for (var i = 0; i < hits.length; i++) {
      var id = hits[i].object && hits[i].object.userData.pickId;
      if (!id) {
        continue;
      }
      if (id === 'police' && !(policeActive && policeArrived)) {
        continue;
      }
      if (id === 'man' && manState === 'gone') {
        continue;
      }
      return id;
    }
    return null;
  }

  function screenPosition(id) {
    var anchor = anchors[id];
    if (!anchor || !camera || !canvas) {
      return { x: 0, y: 0, visible: false, distance: 999 };
    }
    if (id === 'police' && !(policeActive && policeArrived)) {
      return { x: 0, y: 0, visible: false, distance: 999 };
    }
    if (id === 'road' && policeActive && policeArrived) {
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
    if (!manGroup) {
      return;
    }
    var prevState = manState;
    if (state === 'gone') {
      manState = 'gone';
      manGroup.visible = false;
      if (manBillboard) {
        manBillboard.visible = false;
      }
      manAnim = null;
      manSwap = null;
      manColorLevel = MAN_COLOR_BASE;
      if (manPlaneMat) {
        manPlaneMat.color.setScalar(MAN_COLOR_BASE);
      }
      return;
    }
    var key = state === 'door' ? 'door' : (state === 'near' ? 'near' : 'room');
    var pose = MAN_POSES[key];
    manState = key;
    manGroup.visible = true;
    if (manBillboard) {
      manBillboard.visible = true;
    }

    if (instant || reducedMotion || prevState === 'gone') {
      manSwap = null;
      manColorLevel = MAN_COLOR_BASE;
      if (manPlaneMat) {
        manPlaneMat.color.setScalar(MAN_COLOR_BASE);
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

    if (instant) {
      manGroup.position.set(pose.x, pose.y, pose.z);
      manGroup.rotation.y = pose.rotY;
      syncManAnchors();
      manAnim = null;
      updateCallCameraPitch(false);
      return;
    }

    manAnim = {
      elapsed: 0,
      duration: reducedMotion ? 0.01 : 1.1,
      startPos: manGroup.position.clone(),
      endPos: new THREE.Vector3(pose.x, pose.y, pose.z),
      startRotY: manGroup.rotation.y,
      endRotY: pose.rotY
    };
    updateCallCameraPitch(true);
  }

  function playMan(motionName) {
    if (!manAct || !manGroup || !manGroup.visible || manSwap) {
      return false;
    }
    return !!manAct.play(motionName);
  }

  function setManLoop(loopName) {
    if (!manAct || typeof STORY === 'undefined' || !STORY || !STORY.manAct || !STORY.manAct.loops) {
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(STORY.manAct.loops, loopName)) {
      return;
    }
    manSwap = null;
    manColorLevel = MAN_COLOR_BASE;
    if (manPlaneMat) {
      manPlaneMat.color.setScalar(MAN_COLOR_BASE);
    }
    applyManLoop(loopName);
  }

  function manAction() {
    if (!manAct || !manGroup || !manGroup.visible || manState === 'gone') {
      return null;
    }
    return manAct.currentAction();
  }

  function setManApproach(frac) {
    if (!manGroup || manState === 'gone') {
      return;
    }
    var k = clamp(Number(frac) || 0, 0, 1);
    var p0 = MAN_POSES.room;
    var p1 = MAN_POSES.door;
    manAnim = null;
    manGroup.position.set(
      p0.x + (p1.x - p0.x) * k,
      p0.y + (p1.y - p0.y) * k,
      p0.z + (p1.z - p0.z) * k
    );
    manGroup.rotation.y = p0.rotY + (p1.rotY - p0.rotY) * k;
    syncManAnchors();
    updateBillboards();
  }

  function isManPlaneOffScreenAt(px, py, pz, useActualPlane) {
    if (!camera || !manScreenPt) {
      return true;
    }
    var rotY = 0;
    var cosY = 1;
    var sinY = 0;
    if (useActualPlane && manPlane && manBillboard && manGroup) {
      manBillboard.position.copy(manGroup.position);
      manBillboard.rotation.y = Math.atan2(camera.position.x - manGroup.position.x, camera.position.z - manGroup.position.z);
      manBillboard.updateMatrixWorld(true);
      manPlane.updateMatrixWorld(true);
    } else {
      rotY = Math.atan2(camera.position.x - px, camera.position.z - pz);
      cosY = Math.cos(rotY);
      sinY = Math.sin(rotY);
    }

    var nearZ = -(camera.near || 0.08);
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
      if (useActualPlane && manPlane && manBillboard && manGroup) {
        manScreenPt.set(lx, ly, 0).applyMatrix4(manPlane.matrixWorld);
      } else {
        manScreenPt.set(px + lx * cosY, py + MAN_PLANE_Y + ly, pz - lx * sinY);
      }
      callCamSpaceVec.copy(manScreenPt).applyMatrix4(camera.matrixWorldInverse);
      if (callCamSpaceVec.z >= 0) {
        behindCount += 1;
      } else {
        frontCount += 1;
        if (callCamSpaceVec.z >= nearZ) {
          nearClipCount += 1;
        } else {
          callProjVec.copy(manScreenPt).project(camera);
          if (callProjVec.x < minX) {
            minX = callProjVec.x;
          }
          if (callProjVec.x > maxX) {
            maxX = callProjVec.x;
          }
          if (callProjVec.y < minY) {
            minY = callProjVec.y;
          }
          if (callProjVec.y > maxY) {
            maxY = callProjVec.y;
          }
          if (callProjVec.z < minZ) {
            minZ = callProjVec.z;
          }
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
    var overlaps = maxX >= -margin && minX <= margin && maxY >= -margin && minY <= margin;
    return !overlaps;
  }

  function getManScreenInfo(nextApproachFrac) {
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

    var fullyOffScreen = isManPlaneOffScreenAt(mx, my, mz, true);
    if (fullyOffScreen && typeof nextApproachFrac === 'number' && isFinite(nextApproachFrac)) {
      var k = clamp(nextApproachFrac, 0, 1);
      var p0 = MAN_POSES.room;
      var p1 = MAN_POSES.door;
      var nx = p0.x + (p1.x - p0.x) * k;
      var ny = p0.y + (p1.y - p0.y) * k;
      var nz = p0.z + (p1.z - p0.z) * k;
      fullyOffScreen = isManPlaneOffScreenAt(nx, ny, nz, false);
    }

    return { onScreen: onScreen, fullyOffScreen: fullyOffScreen, pan: pan };
  }

  function setPolice(active, onArrive) {
    policeActive = !!active;
    if (!policeGroup || !policeCarGroup || !policeOfficerGroup) {
      return;
    }
    if (!policeActive) {
      policeArrived = false;
      policeDriveStartTime = 0;
      onPoliceArriveHook = null;
      policeTime = 0;
      officerFade = null;
      policeGroup.visible = false;
      policeOfficerGroup.visible = false;
      policeCarGroup.position.set(POLICE_START_X, POLICE_ROAD_Y, POLICE_CAR_Z);
      updatePoliceShadows();
      if (officerPlaneMat) {
        officerPlaneMat.opacity = 0;
      }
      if (officerShadowMat) {
        officerShadowMat.opacity = 0;
      }
      if (policeBarBlueMat) {
        policeBarBlueMat.opacity = 0;
      }
      if (policeBarRedMat) {
        policeBarRedMat.opacity = 0;
      }
      if (policeLightBlue) {
        policeLightBlue.intensity = 0;
      }
      if (policeLightRed) {
        policeLightRed.intensity = 0;
      }
      return;
    }

    onPoliceArriveHook = typeof onArrive === 'function' ? onArrive : null;
    policeGroup.visible = true;
    policeTime = 0;
    officerFade = null;
    if (reducedMotion) {
      policeDriveStartTime = 0;
      policeCarGroup.position.set(POLICE_STOP_X, POLICE_ROAD_Y, POLICE_CAR_Z);
      updatePoliceShadows();
      policeArrived = true;
      policeOfficerGroup.visible = true;
      if (officerPlaneMat) {
        officerPlaneMat.opacity = 1;
      }
      if (officerShadowMat) {
        officerShadowMat.opacity = 1;
      }
      var instantCb = onPoliceArriveHook;
      onPoliceArriveHook = null;
      if (instantCb) {
        instantCb();
      }
    } else {
      policeDriveStartTime = performance.now();
      policeArrived = false;
      policeOfficerGroup.visible = false;
      if (officerPlaneMat) {
        officerPlaneMat.opacity = 0;
      }
      if (officerShadowMat) {
        officerShadowMat.opacity = 0;
      }
      policeCarGroup.position.set(POLICE_START_X, POLICE_ROAD_Y, POLICE_CAR_Z);
      updatePoliceShadows();
    }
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
    var nowMs = performance.now();
    var realDt = Math.max(0, (now - lastTime) / 1000);
    var dt = Math.min(realDt, 0.05);
    lastTime = now;
    elapsed += dt;

    var manMoved = false;
    if (manAnim && manGroup) {
      manAnim.elapsed += dt;
      var mt = clamp(manAnim.elapsed / manAnim.duration, 0, 1);
      var mk = easeInOutCubic(mt);
      manGroup.position.lerpVectors(manAnim.startPos, manAnim.endPos, mk);
      manGroup.rotation.y = manAnim.startRotY + (manAnim.endRotY - manAnim.startRotY) * mk;
      syncManAnchors();
      manMoved = true;
      if (mt >= 1) {
        manAnim = null;
      }
    }

    if (manSwap && manPlaneMat) {
      if (reducedMotion) {
        applyManLoop(manSwap.targetLoop);
        manColorLevel = MAN_COLOR_BASE;
        manPlaneMat.color.setScalar(MAN_COLOR_BASE);
        manSwap = null;
      } else {
        var swapElapsed = Math.max(0, (nowMs - manSwap.startTime) / 1000);
        if (manSwap.phase === 'darken') {
          var st = manSwap.duration > 0 ? clamp(swapElapsed / manSwap.duration, 0, 1) : 1;
          manColorLevel = manSwap.startVal * (1 - st);
          manPlaneMat.color.setScalar(manColorLevel);
          if (swapElapsed >= manSwap.duration) {
            applyManLoop(manSwap.targetLoop);
            var brightenStart = manSwap.startTime + manSwap.duration * 1000;
            var brightenElapsed = Math.max(0, (nowMs - brightenStart) / 1000);
            var bt = MAN_BRIGHTEN_DUR > 0 ? clamp(brightenElapsed / MAN_BRIGHTEN_DUR, 0, 1) : 1;
            manColorLevel = MAN_COLOR_BASE * bt;
            manPlaneMat.color.setScalar(manColorLevel);
            if (bt >= 1) {
              manColorLevel = MAN_COLOR_BASE;
              manPlaneMat.color.setScalar(MAN_COLOR_BASE);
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
          manPlaneMat.color.setScalar(manColorLevel);
          if (brRatio >= 1) {
            manColorLevel = MAN_COLOR_BASE;
            manPlaneMat.color.setScalar(MAN_COLOR_BASE);
            manSwap = null;
          }
        }
      }
    }

    var fovChanged = false;
    if (tensionAnim && camera) {
      if (!canUseTensionFov()) {
        tensionAnim = null;
        tensionFovOffset = 0;
        camera.fov = baseFov;
        camera.updateProjectionMatrix();
        fovChanged = true;
      } else {
        var fovElapsed = Math.max(0, (nowMs - tensionAnim.startTime) / 1000);
        var ft = tensionAnim.duration > 0 ? clamp(fovElapsed / tensionAnim.duration, 0, 1) : 1;
        var fk = easeInOutCubic(ft);
        var nextOffset = tensionAnim.startVal + (tensionAnim.endVal - tensionAnim.startVal) * fk;
        if (Math.abs(nextOffset - tensionFovOffset) > 0.0001) {
          tensionFovOffset = nextOffset;
          camera.fov = baseFov - tensionFovOffset;
          camera.updateProjectionMatrix();
          fovChanged = true;
        }
        if (ft >= 1) {
          tensionFovOffset = tensionAnim.endVal;
          camera.fov = baseFov - tensionFovOffset;
          camera.updateProjectionMatrix();
          tensionAnim = null;
          fovChanged = true;
        }
      }
    }

    if (shelterFlicker) {
      var flElapsed = Math.max(0, (nowMs - shelterFlicker.startTime) / 1000);
      var flT = clamp(flElapsed / shelterFlicker.duration, 0, 1);
      var flDim = 0;
      if (reducedMotion) {
        flDim = Math.sin(flT * Math.PI);
      } else if (flT < 0.45) {
        flDim = Math.sin((flT / 0.45) * Math.PI);
      } else {
        flDim = Math.sin(((flT - 0.45) / 0.55) * Math.PI);
      }
      var flFactor = 1 - 0.65 * flDim;
      applyShelterLight(flFactor);
      if (flickerOverlayEl) {
        var maxOverlay = reducedMotion ? 0.35 : 0.5;
        flickerOverlayEl.style.opacity = String(clamp(flDim * maxOverlay, 0, maxOverlay));
      }
      if (flT >= 1) {
        resetShelterLight();
      }
    }

    if (camAnim && camAnim.kind === 'focus' && focusedId === 'call') {
      var callAnglesAnim = computeAngles(FOCUS_POSES.call.pos, FOCUS_POSES.call.look);
      var animAdjusted = computeCallPitch(camAnim.endPitch, callAnglesAnim.yaw);
      camAnim.endPitch = animAdjusted;
      targetPitch = animAdjusted;
    }

    if (camAnim) {
      var camElapsed = (nowMs - camAnim.startTime) / 1000;
      var t = camAnim.duration > 0 ? clamp(camElapsed / camAnim.duration, 0, 1) : 1;
      var k = easeInOutCubic(t);
      curPos.lerpVectors(camAnim.startPos, camAnim.endPos, k);
      curYaw = camAnim.startYaw + (camAnim.endYaw - camAnim.startYaw) * k;
      curPitch = camAnim.startPitch + (camAnim.endPitch - camAnim.startPitch) * k;
      if (camAnim.checkCallPitch) {
        curPitch = computeCallPitch(curPitch, curYaw, curPos);
      }
      if (t >= 1) {
        targetYaw = curYaw;
        targetPitch = curPitch;
        camAnim = null;
      }
    } else if (idleSway && !reducedMotion) {
      swayTime += dt;
      curPos.set(BASE_POS.x, BASE_POS.y, BASE_POS.z);
      curYaw = BASE_YAW + Math.sin(swayTime * 0.22) * 0.16;
      curPitch = BASE_PITCH + Math.sin(swayTime * 0.14) * 0.02;
      targetYaw = curYaw;
      targetPitch = curPitch;
    } else {
      var callAnglesTick = null;
      if (isFocused && focusedId === 'call') {
        callAnglesTick = computeAngles(FOCUS_POSES.call.pos, FOCUS_POSES.call.look);
        targetPitch = computeCallPitch(targetPitch, callAnglesTick.yaw);
      }
      if (!reducedMotion) {
        targetYaw += velYaw * dt * 8;
        targetPitch = clamp(targetPitch + velPitch * dt * 8, MIN_PITCH, MAX_PITCH);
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
        if (isFocused && focusedId === 'call') {
          var pitchFollow = 1 - Math.exp(-14 * realDt);
          curPitch += (targetPitch - curPitch) * pitchFollow;
          if (Math.abs(targetPitch - curPitch) < 0.0005) {
            curPitch = targetPitch;
          }
          if (manMoved || fovChanged) {
            curPitch = computeCallPitch(curPitch, callAnglesTick.yaw);
          }
        } else {
          curPitch += (targetPitch - curPitch) * follow;
        }
      } else {
        curYaw = targetYaw;
        curPitch = targetPitch;
      }
    }

    camera.position.copy(curPos);
    camera.rotation.set(curPitch, curYaw, 0);

    // 눈송이 (움직임 줄이기 설정에서는 이동만 멈추고 카메라 0.8m 거리 검사는 계속 수행)
    if (snowPoints) {
      var attr = snowPoints.geometry.attributes.position;
      var arr = attr.array;
      var cx = camera.position.x;
      var cy = camera.position.y;
      var cz = camera.position.z;
      var snowChanged = false;
      for (var s = 0; s < snowSpeeds.length; s++) {
        var idx = s * 3;
        var outOfBounds = false;
        if (!reducedMotion) {
          arr[idx + 1] -= snowSpeeds[s] * dt;
          arr[idx] += Math.sin(elapsed * 0.6 + s) * 0.06 * dt;
          snowChanged = true;
          if (arr[idx + 1] < 0.05) {
            outOfBounds = true;
          }
        }
        var dxCam = arr[idx] - cx;
        var dyCam = arr[idx + 1] - cy;
        var dzCam = arr[idx + 2] - cz;
        var tooClose = (dxCam * dxCam + dyCam * dyCam + dzCam * dzCam) < 0.85 * 0.85;
        if (outOfBounds || tooClose) {
          var rx = ((s * 73 + Math.floor(elapsed * 13)) % 100) / 100 * 18 - 9;
          var rz = ((s * 97 + Math.floor(elapsed * 17)) % 100) / 100 * 14 - 11;
          if (Math.hypot(rx - cx, rz - cz) < 0.95) {
            rz = cz - 1.8;
          }
          arr[idx] = rx;
          arr[idx + 2] = rz;
          if (!reducedMotion) {
            arr[idx + 1] = 6.6;
          } else {
            var ndx = arr[idx] - cx;
            var ndy = arr[idx + 1] - cy;
            var ndz = arr[idx + 2] - cz;
            if ((ndx * ndx + ndy * ndy + ndz * ndz) < 0.95 * 0.95) {
              arr[idx + 1] = 6.6;
            }
          }
          snowChanged = true;
        }
      }
      if (snowChanged) {
        attr.needsUpdate = true;
      }
    }

    // 경찰차 진입 및 경광등 (실제 경과 시간으로 계산, 도착 순간 콜백)
    if (policeActive && policeCarGroup && policeOfficerGroup) {
      if (!policeArrived) {
        var driveElapsed = Math.max(0, (nowMs - policeDriveStartTime) / 1000);
        var pt = clamp(driveElapsed / POLICE_DRIVE_DURATION, 0, 1);
        var pk = easeOutCubic(pt);
        policeCarGroup.position.x = POLICE_START_X + (POLICE_STOP_X - POLICE_START_X) * pk;
        if (pt >= 1) {
          policeArrived = true;
          policeOfficerGroup.visible = true;
          if (reducedMotion) {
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
            officerFade = { startTime: nowMs, duration: 0.35 };
          }
          var arriveCb = onPoliceArriveHook;
          onPoliceArriveHook = null;
          if (arriveCb) {
            arriveCb();
          }
        }
      }

      updatePoliceShadows();

      if (officerFade) {
        if (reducedMotion) {
          if (officerPlaneMat) {
            officerPlaneMat.opacity = 1;
          }
          if (officerShadowMat) {
            officerShadowMat.opacity = 1;
          }
          officerFade = null;
        } else {
          var fadeElapsed = Math.max(0, (nowMs - officerFade.startTime) / 1000);
          var ot = officerFade.duration > 0 ? clamp(fadeElapsed / officerFade.duration, 0, 1) : 1;
          if (officerPlaneMat) {
            officerPlaneMat.opacity = ot;
          }
          if (officerShadowMat) {
            officerShadowMat.opacity = ot;
          }
          if (ot >= 1) {
            officerFade = null;
          }
        }
      }

      if (reducedMotion) {
        if (policeLightBlue) {
          policeLightBlue.color.copy(policeBlueColor);
          policeLightBlue.intensity = 2.4;
        }
        if (policeLightRed) {
          policeLightRed.color.copy(policeRedColor);
          policeLightRed.intensity = 1.6;
        }
        if (policeBarBlueMat) {
          policeBarBlueMat.color.copy(policeBlueColor);
          policeBarBlueMat.opacity = 0.78;
        }
        if (policeBarRedMat) {
          policeBarRedMat.color.copy(policeRedColor);
          policeBarRedMat.opacity = 0.72;
        }
      } else {
        policeTime += dt;
        var phaseAng = (policeTime / 1.6) * Math.PI * 2;
        var blueMix = 0.5 + 0.5 * Math.sin(phaseAng);
        var redMix = 1.0 - blueMix;

        if (policeLightBlue) {
          policeLightBlue.color.copy(policeBlueColor);
          policeLightBlue.intensity = 1.1 + blueMix * 2.4;
        }
        if (policeLightRed) {
          policeLightRed.color.copy(policeRedColor);
          policeLightRed.intensity = 0.8 + redMix * 2.0;
        }
        if (policeBarBlueMat) {
          policeBarBlueMat.color.copy(policeBlueColor);
          policeBarBlueMat.opacity = 0.18 + blueMix * 0.82;
        }
        if (policeBarRedMat) {
          policeBarRedMat.color.copy(policeRedColor);
          policeBarRedMat.opacity = 0.18 + redMix * 0.82;
        }
      }
    }

    if (manAct && manGroup && manGroup.visible && !manSwap) {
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
    setMan: setMan,
    resetMan: resetMan,
    playMan: playMan,
    setManLoop: setManLoop,
    manAction: manAction,
    setTension: setTension,
    setManApproach: setManApproach,
    getManScreenInfo: getManScreenInfo,
    flickerShelterLight: flickerShelterLight,
    resetShelterLight: resetShelterLight,
    setPolice: setPolice,
    policeDriveDuration: function () { return POLICE_DRIVE_DURATION; },
    setBlackout: setBlackout,
    setIdleSway: setIdleSway,
    setOnFrame: setOnFrame,
    setCallSafeArea: setCallSafeArea
  };
})();

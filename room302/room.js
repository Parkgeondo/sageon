var Room = (function () {
  'use strict';

  var ROOM_W = 3.4;
  var ROOM_D = 5.2;
  var HALF_W = ROOM_W / 2;
  var HALF_D = ROOM_D / 2;
  var CEIL_H = 2.35;
  var BASE_POS = { x: 0.25, y: 1.5, z: 0.5 };
  var BASE_YAW = -0.17;
  var BASE_PITCH = -0.34;
  var MIN_PITCH = (-50 * Math.PI) / 180;
  var MAX_PITCH = (45 * Math.PI) / 180;
  var DOOR_OPEN_BASE = (68 * Math.PI) / 180;
  var DOOR_OPEN_WIDE = (82 * Math.PI) / 180;
  var MAN_POS_ROOM = { x: 0.95, y: 0, z: -3.08 };
  var MAN_POS_DOOR = { x: 0.92, y: 0, z: -2.34 };
  var ROOM_BACK_LIGHT_BASE = 2.8;
  var TENSION_DURATION = 1.2;
  var BASE_EXPOSURE = 1.28;
  var SHOE_ASPECT = 900 / 482;
  var MAN_SWAP_OUT = 0.16;
  var MAN_SWAP_IN = 0.24;

  var canvas = null;
  var renderer = null;
  var scene = null;
  var camera = null;
  var running = false;
  var hiddenPaused = false;
  var hiddenAt = 0;
  var hiddenAccumMs = 0;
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
  var manPivot = null;
  var manMat = null;
  var manBill = null;
  var manBlob = null;
  var manHitMesh = null;
  var manSheets = {};
  var manAct = null;
  var manSheetName = null;
  var manCutIndex = 0;
  var manLoopCur = 'room';
  var manLoopTarget = 'room';
  var manSwap = null;
  var blobTex = null;
  var artImageCache = {};
  var manDoorPivot = null;
  var manAnim = null;
  var manState = 'room';
  var roomBackLight = null;
  var roomBackLightScale = 1;
  var roomBackLightAnim = null;
  var tensionCur = 0;
  var tensionTarget = 0;
  var tensionAnim = null;
  var tensionEl = null;
  var tmpViewVec = null;
  var tmpProjVec = null;
  var callSafeArea = null;
  var callEvalCam = null;
  var callEvalPts = null;
  var callCamSpaceVec = null;
  var callProjVec = null;
  var doorAngleCur = DOOR_OPEN_BASE;
  var doorAngleStart = DOOR_OPEN_BASE;
  var doorAngleTarget = DOOR_OPEN_BASE;

  var clockSecondHand = null;
  var lastClockSec = -1;

  var policeActive = false;
  var policeTime = 0;
  var policeWindowLight = null;
  var policeDoorLight = null;
  var windowGlowMat = null;
  var doorGlassGlowMat = null;
  var policeBlue = null;
  var policeRed = null;
  var policeWinColor = null;
  var policeDoorColor = null;

  var blackoutValue = 0;
  var bedroomPlane = null;
  var manPlaneMesh = null;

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
    box: {
      pos: { x: 0.73, y: 0.96, z: 0.42 },
      look: { x: 1.22, y: 0.86, z: 0.51 }
    },
    flyer: {
      pos: { x: 0.25, y: 1.30, z: -1.10 },
      look: { x: 1.00, y: 1.34, z: -1.16 }
    },
    room: {
      pos: { x: 0.34, y: 1.46, z: -0.92 },
      look: { x: 0.95, y: 1.34, z: -3.08 }
    },
    door: {
      pos: { x: 0.25, y: 1.35, z: 0.85 },
      look: { x: 0.12, y: 1.08, z: 2.58 }
    },
    shoes: {
      pos: { x: 0.16, y: 0.54, z: 1.66 },
      look: { x: 0.16, y: -0.02, z: 2.22 }
    },
    window: {
      pos: { x: -0.18, y: 1.46, z: 1.50 },
      look: { x: -1.72, y: 1.44, z: 1.50 }
    },
    clock: {
      pos: { x: 0.48, y: 1.72, z: -0.15 },
      look: { x: 1.69, y: 1.72, z: -0.18 }
    },
    mug: {
      pos: { x: -0.45, y: 1.18, z: 0.26 },
      look: { x: -1.32, y: 0.92, z: 0.24 }
    },
    phone: {
      pos: { x: -0.50, y: 1.18, z: -0.10 },
      look: { x: -1.28, y: 0.88, z: -0.12 }
    },
    call: {
      pos: { x: 0.14, y: 1.50, z: 0.48 },
      look: { x: 0.88, y: 0.34, z: -2.60 }
    }
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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
      }
      return;
    }

    entry = {
      status: 'loading',
      image: null,
      baseTex: null,
      texMap: {},
      callbacks: [applyLoaded]
    };
    artImageCache[key] = entry;

    var img = new Image();
    img.onload = function () {
      entry.status = 'loaded';
      entry.image = img;
      var cbs = entry.callbacks;
      entry.callbacks = [];
      for (var i = 0; i < cbs.length; i++) {
        cbs[i](entry);
      }
    };
    img.onerror = function () {
      entry.status = 'error';
      entry.callbacks = [];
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

  function addArtPlane(key, w, h, x, y, z, ry, opts) {
    opts = opts || {};
    var isBasic = !!opts.basic;
    var lv = opts.lv !== undefined ? opts.lv : 1;
    var mat = trackMat(
      isBasic
        ? new THREE.MeshBasicMaterial({
            toneMapped: false,
            color: new THREE.Color(opts.basic, opts.basic, opts.basic)
          })
        : new THREE.MeshStandardMaterial({
            roughness: opts.rough !== undefined ? opts.rough : 0.6,
            metalness: opts.metal || 0,
            color: new THREE.Color(lv, lv, lv)
          })
    );
    var plane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    plane.position.set(x, y, z);
    plane.rotation.y = ry;
    plane.receiveShadow = !isBasic;
    plane.visible = false;
    scene.add(plane);

    loadArtTexture(key, {
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: opts.flipV ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping,
      repeatX: 1,
      repeatY: opts.flipV ? -1 : 1,
      material: mat,
      mesh: plane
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

  function makeReededGlassTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 1024;
    var ctx = c.getContext('2d');
    var vGrad = ctx.createLinearGradient(0, 0, 0, 1024);
    vGrad.addColorStop(0, '#5f6f86');
    vGrad.addColorStop(0.3, '#c9d6e8');
    vGrad.addColorStop(0.55, '#8796ab');
    vGrad.addColorStop(1, '#3c4656');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, 256, 1024);

    for (var i = 0; i < 16; i++) {
      var x = i * 16;
      var hGrad = ctx.createLinearGradient(x, 0, x + 16, 0);
      hGrad.addColorStop(0, 'rgba(0,0,0,0.45)');
      hGrad.addColorStop(0.35, 'rgba(255,255,255,0.28)');
      hGrad.addColorStop(1, 'rgba(0,0,0,0.4)');
      ctx.fillStyle = hGrad;
      ctx.fillRect(x, 0, 16, 1024);
    }
    return registerTex(c, 1, 1, true);
  }

  function makeParcelLabelTexture() {
    var c = document.createElement('canvas');
    c.width = 1024;
    c.height = 768;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#f2efe6';
    ctx.fillRect(0, 0, 1024, 768);
    ctx.strokeStyle = '#1c1e1c';
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, 976, 720);

    ctx.fillStyle = '#161816';
    ctx.fillRect(56, 64, 912, 8);
    ctx.font = 'bold 50px sans-serif';
    ctx.fillText('받는 사람', 68, 154);

    ctx.font = 'bold 112px sans-serif';
    ctx.fillText('행복빌라 302호', 68, 336);

    ctx.fillRect(56, 408, 912, 6);
    ctx.font = '46px sans-serif';
    ctx.fillStyle = '#383c38';
    ctx.fillText('문 앞 보관', 68, 496);

    ctx.fillStyle = '#151715';
    for (var i = 0; i < 42; i++) {
      var bx = 68 + i * 20;
      var bw = (i % 4 === 0) ? 10 : ((i % 3 === 0) ? 6 : 4);
      ctx.fillRect(bx, 572, bw, 124);
    }
    return registerTex(c, 1, 1, true);
  }

  function makePizzaFlyerTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 680;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#f4ebd7';
    ctx.fillRect(0, 0, 512, 680);

    ctx.fillStyle = '#9c3127';
    ctx.fillRect(0, 0, 512, 152);
    ctx.fillStyle = '#f7efe2';
    ctx.font = 'bold 70px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('피자 라지', 256, 114);

    ctx.save();
    ctx.translate(256, 340);
    ctx.beginPath();
    ctx.arc(0, 0, 152, 0, Math.PI * 2);
    ctx.fillStyle = '#c98842';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.fillStyle = '#f0c762';
    ctx.fill();
    var pep = [
      [-55, -40], [20, -68], [68, -10], [-10, 8],
      [-70, 42], [18, 66], [62, 52], [-18, -82]
    ];
    for (var i = 0; i < pep.length; i++) {
      ctx.beginPath();
      ctx.arc(pep[i][0], pep[i][1], 19, 0, Math.PI * 2);
      ctx.fillStyle = '#b13529';
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(130,72,22,0.45)';
    ctx.lineWidth = 4;
    for (var s = 0; s < 4; s++) {
      ctx.beginPath();
      var ang = (s * Math.PI) / 4;
      ctx.moveTo(Math.cos(ang) * -128, Math.sin(ang) * -128);
      ctx.lineTo(Math.cos(ang) * 128, Math.sin(ang) * 128);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#241e1a';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('야간 배달 가능', 256, 560);
    ctx.fillStyle = '#5c4b3f';
    ctx.font = '26px sans-serif';
    ctx.fillText('오후 11시 50분까지', 256, 610);
    ctx.strokeStyle = '#9c3127';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 660);

    var ft = registerTex(c, 1, 1, true);
    loadArtTexture('pizza', {
      imageOnly: true,
      onLoad: function (_tex, img) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(256, 340, 166, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, 256 - 188, 340 - 188, 376, 376);
        ctx.restore();
        ft.needsUpdate = true;
      }
    });
    return ft;
  }

  function makeClockFaceTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#e7e4da';
    ctx.fillRect(0, 0, 256, 256);
    ctx.translate(128, 128);
    for (var i = 0; i < 60; i++) {
      var a = (i * Math.PI) / 30;
      var big = i % 5 === 0;
      ctx.strokeStyle = '#1f2220';
      ctx.lineWidth = big ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(Math.sin(a) * (big ? 92 : 102), -Math.cos(a) * (big ? 92 : 102));
      ctx.lineTo(Math.sin(a) * 112, -Math.cos(a) * 112);
      ctx.stroke();
    }
    ctx.fillStyle = '#191c1a';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('12', 0, -70);
    ctx.fillText('3', 70, 0);
    ctx.fillText('6', 0, 70);
    ctx.fillText('9', -70, 0);
    return registerTex(c, 1, 1, true);
  }

  function makeCalendarTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 360;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#ebe6db';
    ctx.fillRect(0, 0, 256, 360);
    ctx.fillStyle = '#252a2b';
    ctx.fillRect(0, 0, 256, 82);
    ctx.fillStyle = '#f2efe8';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('12월', 128, 56);
    ctx.fillStyle = '#222624';
    ctx.font = '18px sans-serif';
    var d = 1;
    for (var row = 0; row < 5; row++) {
      for (var col = 0; col < 7; col++) {
        if (d > 31) {
          break;
        }
        if (row === 0 && col < 2) {
          continue;
        }
        ctx.fillStyle = col === 0 ? '#8e3830' : '#252927';
        ctx.fillText(String(d), 26 + col * 34, 128 + row * 42);
        d++;
      }
    }
    return registerTex(c, 1, 1, true);
  }

  function makePhoneScreenTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    var ctx = c.getContext('2d');
    var bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#0f2238');
    bg.addColorStop(1, '#1a3858');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#dcebff';
    ctx.font = 'bold 74px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('11:40', 128, 175);
    ctx.fillStyle = 'rgba(220,235,255,0.72)';
    ctx.font = '26px sans-serif';
    ctx.fillText('12월', 128, 224);
    ctx.fillStyle = 'rgba(130,192,255,0.34)';
    ctx.fillRect(36, 368, 184, 58);
    ctx.fillStyle = '#f1f6ff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('긴급전화 112', 128, 407);
    return registerTex(c, 1, 1, true);
  }

  function makeShoesFallbackTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 274;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 274);

    var drawLoafer = function (cx, cy, tilt) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      // 밑창
      ctx.fillStyle = '#0a0b0d';
      ctx.beginPath();
      ctx.moveTo(-36, -60);
      ctx.bezierCurveTo(-40, -16, -42, 42, -32, 78);
      ctx.quadraticCurveTo(-22, 102, 0, 103);
      ctx.quadraticCurveTo(24, 102, 34, 76);
      ctx.bezierCurveTo(44, 40, 42, -16, 36, -60);
      ctx.quadraticCurveTo(32, -88, 0, -90);
      ctx.quadraticCurveTo(-32, -88, -36, -60);
      ctx.closePath();
      ctx.fill();

      // 갑피
      ctx.fillStyle = '#17181b';
      ctx.beginPath();
      ctx.moveTo(-32, -56);
      ctx.bezierCurveTo(-36, -14, -36, 40, -27, 72);
      ctx.quadraticCurveTo(-18, 92, 0, 93);
      ctx.quadraticCurveTo(18, 92, 27, 72);
      ctx.bezierCurveTo(36, 40, 36, -14, 32, -56);
      ctx.quadraticCurveTo(28, -82, 0, -84);
      ctx.quadraticCurveTo(-28, -82, -32, -56);
      ctx.closePath();
      ctx.fill();

      // 발목 입구
      ctx.fillStyle = '#070809';
      ctx.beginPath();
      ctx.ellipse(0, -40, 22, 34, 0, 0, Math.PI * 2);
      ctx.fill();

      // 앞코 은은한 광택
      ctx.fillStyle = '#2c2e34';
      ctx.beginPath();
      ctx.ellipse(-5, 48, 12, 24, -0.08, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    var drawSneaker = function (cx, cy, tilt) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      // 밑창 테두리
      ctx.fillStyle = '#c8cacf';
      ctx.beginPath();
      ctx.moveTo(-30, -46);
      ctx.bezierCurveTo(-33, -10, -34, 34, -26, 62);
      ctx.quadraticCurveTo(-18, 82, 0, 83);
      ctx.quadraticCurveTo(18, 82, 26, 62);
      ctx.bezierCurveTo(34, 34, 33, -10, 30, -46);
      ctx.quadraticCurveTo(26, -72, 0, -73);
      ctx.quadraticCurveTo(-26, -72, -30, -46);
      ctx.closePath();
      ctx.fill();

      // 회색 갑피
      ctx.fillStyle = '#868a91';
      ctx.beginPath();
      ctx.moveTo(-25, -44);
      ctx.bezierCurveTo(-28, -8, -28, 32, -21, 56);
      ctx.quadraticCurveTo(-14, 72, 0, 73);
      ctx.quadraticCurveTo(14, 72, 21, 56);
      ctx.bezierCurveTo(28, 32, 28, -8, 25, -44);
      ctx.quadraticCurveTo(22, -66, 0, -67);
      ctx.quadraticCurveTo(-22, -66, -25, -44);
      ctx.closePath();
      ctx.fill();

      // 앞코 밝은 부분
      ctx.fillStyle = '#c8cacf';
      ctx.beginPath();
      ctx.ellipse(0, 56, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // 발목 입구
      ctx.fillStyle = '#43464d';
      ctx.beginPath();
      ctx.ellipse(0, -32, 17, 25, 0, 0, Math.PI * 2);
      ctx.fill();

      // 끈 선
      ctx.strokeStyle = '#dfe1e6';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (var i = 0; i < 3; i++) {
        var ly = 4 + i * 13;
        ctx.beginPath();
        ctx.moveTo(-12, ly);
        ctx.lineTo(12, ly);
        ctx.stroke();
      }

      ctx.restore();
    };

    // 왼쪽: 큰 검은 구두 한 켤레
    drawLoafer(94, 138, -0.08);
    drawLoafer(184, 142, 0.06);

    // 오른쪽: 작은 회색 운동화 한 켤레
    drawSneaker(334, 152, -0.05);
    drawSneaker(420, 148, 0.09);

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
    var mainFloor = new THREE.Mesh(trackGeo(makeUvBox(ROOM_W, 0.08, 4.42)), mats.floor);
    mainFloor.position.set(0, -0.04, -0.39);
    mainFloor.receiveShadow = true;
    scene.add(mainFloor);

    var entryFloor = new THREE.Mesh(trackGeo(makeUvBox(ROOM_W, 0.08, 0.78)), mats.entryTile);
    entryFloor.position.set(0, -0.11, 2.21);
    entryFloor.receiveShadow = true;
    scene.add(entryFloor);

    var stepTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ROOM_W, 0.075, 0.04)), mats.woodDark);
    stepTrim.position.set(0, -0.037, 1.82);
    stepTrim.receiveShadow = true;
    scene.add(stepTrim);

    var ceiling = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ROOM_W + 0.1, 0.08, ROOM_D + 0.1)), mats.ceiling);
    ceiling.position.set(0, CEIL_H + 0.04, 0);
    scene.add(ceiling);

    // 북쪽 벽 (z = -2.6), 방문 개구부 x: 0.35 ~ 1.2, y: 0 ~ 2.0
    var northLeftW = 0.35 - (-HALF_W);
    var northLeft = new THREE.Mesh(trackGeo(makeUvBox(northLeftW, CEIL_H, 0.1)), mats.wall);
    northLeft.position.set(-HALF_W + northLeftW / 2, CEIL_H / 2, -HALF_D - 0.05);
    northLeft.receiveShadow = true;
    scene.add(northLeft);

    var northRightW = HALF_W - 1.2;
    var northRight = new THREE.Mesh(trackGeo(makeUvBox(northRightW, CEIL_H, 0.1)), mats.wall);
    northRight.position.set(1.2 + northRightW / 2, CEIL_H / 2, -HALF_D - 0.05);
    northRight.receiveShadow = true;
    scene.add(northRight);

    var northTop = new THREE.Mesh(trackGeo(makeUvBox(0.85, CEIL_H - 2.0, 0.1)), mats.wall);
    northTop.position.set(0.775, 2.0 + (CEIL_H - 2.0) / 2, -HALF_D - 0.05);
    northTop.receiveShadow = true;
    scene.add(northTop);

    // 서쪽 벽 (x = -1.7), 창문 개구부 z: 1.1 ~ 1.9, y: 1.0 ~ 1.9
    var westNorthL = 1.1 - (-HALF_D);
    var westNorth = new THREE.Mesh(trackGeo(makeUvBox(0.1, CEIL_H, westNorthL)), mats.wall);
    westNorth.position.set(-HALF_W - 0.05, CEIL_H / 2, -HALF_D + westNorthL / 2);
    westNorth.receiveShadow = true;
    scene.add(westNorth);

    var westSouthL = HALF_D - 1.9;
    var westSouth = new THREE.Mesh(trackGeo(makeUvBox(0.1, CEIL_H, westSouthL)), mats.wall);
    westSouth.position.set(-HALF_W - 0.05, CEIL_H / 2, 1.9 + westSouthL / 2);
    westSouth.receiveShadow = true;
    scene.add(westSouth);

    var westBottom = new THREE.Mesh(trackGeo(makeUvBox(0.1, 1.0, 0.8)), mats.wall);
    westBottom.position.set(-HALF_W - 0.05, 0.5, 1.5);
    westBottom.receiveShadow = true;
    scene.add(westBottom);

    var westTop = new THREE.Mesh(trackGeo(makeUvBox(0.1, CEIL_H - 1.9, 0.8)), mats.wall);
    westTop.position.set(-HALF_W - 0.05, 1.9 + (CEIL_H - 1.9) / 2, 1.5);
    westTop.receiveShadow = true;
    scene.add(westTop);

    // 동쪽 벽 (x = 1.7)
    var eastWall = new THREE.Mesh(trackGeo(makeUvBox(0.1, CEIL_H, ROOM_D)), mats.wall);
    eastWall.position.set(HALF_W + 0.05, CEIL_H / 2, 0);
    eastWall.receiveShadow = true;
    scene.add(eastWall);

    // 남쪽 벽 (z = 2.6)
    var southWall = new THREE.Mesh(trackGeo(makeUvBox(ROOM_W, CEIL_H + 0.08, 0.1)), mats.wall);
    southWall.position.set(0, (CEIL_H - 0.08) / 2, HALF_D + 0.05);
    southWall.receiveShadow = true;
    scene.add(southWall);

    // 걸레받이 및 천장 몰딩
    var trimH = 0.09;
    var mouldH = 0.06;
    var eastBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, trimH, ROOM_D)), mats.molding);
    eastBase.position.set(HALF_W - 0.012, trimH / 2, 0);
    scene.add(eastBase);

    var eastMould = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, mouldH, ROOM_D)), mats.molding);
    eastMould.position.set(HALF_W - 0.02, CEIL_H - mouldH / 2, 0);
    scene.add(eastMould);

    var westMould = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, mouldH, ROOM_D)), mats.molding);
    westMould.position.set(-HALF_W + 0.02, CEIL_H - mouldH / 2, 0);
    scene.add(westMould);

    var northMould = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ROOM_W, mouldH, 0.04)), mats.molding);
    northMould.position.set(0, CEIL_H - mouldH / 2, -HALF_D + 0.02);
    scene.add(northMould);

    var southMould = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ROOM_W, mouldH, 0.04)), mats.molding);
    southMould.position.set(0, CEIL_H - mouldH / 2, HALF_D - 0.02);
    scene.add(southMould);

    var northLeftBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(northLeftW, trimH, 0.025)), mats.molding);
    northLeftBase.position.set(-HALF_W + northLeftW / 2, trimH / 2, -HALF_D + 0.012);
    scene.add(northLeftBase);

    var northRightBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(northRightW, trimH, 0.025)), mats.molding);
    northRightBase.position.set(1.2 + northRightW / 2, trimH / 2, -HALF_D + 0.012);
    scene.add(northRightBase);

    // 방 안쪽 (z: -2.6 ~ -4.2)
    var backFloor = new THREE.Mesh(trackGeo(makeUvBox(2.6, 0.08, 1.65)), mats.floor);
    backFloor.position.set(0.75, -0.04, -3.42);
    backFloor.receiveShadow = true;
    scene.add(backFloor);

    var backCeil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.08, 1.65)), mats.ceiling);
    backCeil.position.set(0.75, CEIL_H + 0.04, -3.42);
    scene.add(backCeil);

    var backFar = new THREE.Mesh(trackGeo(makeUvBox(2.6, CEIL_H, 0.1)), mats.backWall);
    backFar.position.set(0.75, CEIL_H / 2, -4.25);
    backFar.receiveShadow = true;
    scene.add(backFar);

    bedroomPlane = addArtPlane('bedroom', 2.6, 2.35, 0.75, CEIL_H / 2, -4.195, 0, { lv: 1 });

    var backLeft = new THREE.Mesh(trackGeo(makeUvBox(0.1, CEIL_H, 1.54)), mats.backWall);
    backLeft.position.set(-0.55, CEIL_H / 2, -3.48);
    scene.add(backLeft);

    var backRight = new THREE.Mesh(trackGeo(makeUvBox(0.1, CEIL_H, 1.65)), mats.backWall);
    backRight.position.set(2.05, CEIL_H / 2, -3.42);
    scene.add(backRight);
  }

  function buildInnerDoorAndMan(mats) {
    // 문틀 x: 0.35 ~ 1.2, y: 0 ~ 2.0
    var frameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 2.06, 0.14)), mats.woodDark);
    frameL.position.set(0.35, 1.03, -HALF_D - 0.04);
    scene.add(frameL);

    var frameR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 2.06, 0.14)), mats.woodDark);
    frameR.position.set(1.2, 1.03, -HALF_D - 0.04);
    scene.add(frameR);

    var frameT = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.91, 0.06, 0.14)), mats.woodDark);
    frameT.position.set(0.775, 2.03, -HALF_D - 0.04);
    scene.add(frameT);

    // 방 안쪽으로 열리는 나무 문 (경첩 x = 0.38, z = -2.62)
    manDoorPivot = new THREE.Group();
    manDoorPivot.position.set(0.38, 0, -HALF_D - 0.02);
    manDoorPivot.rotation.y = DOOR_OPEN_BASE;
    scene.add(manDoorPivot);

    var doorLeaf = new THREE.Mesh(makeBevelBox(0.79, 1.98, 0.045, 0.008, 0.005), mats.woodMid);
    doorLeaf.position.set(0.395, 0.99, 0);
    doorLeaf.castShadow = true;
    doorLeaf.receiveShadow = true;
    manDoorPivot.add(doorLeaf);

    var panelInsetGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.72, 0.012));
    var panelTop = new THREE.Mesh(panelInsetGeo, mats.woodDark);
    panelTop.position.set(0.395, 1.38, 0.022);
    manDoorPivot.add(panelTop);
    var panelBot = new THREE.Mesh(panelInsetGeo, mats.woodDark);
    panelBot.position.set(0.395, 0.52, 0.022);
    manDoorPivot.add(panelBot);

    var knob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.075, 12)), mats.metal);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.69, 0.96, 0.02);
    manDoorPivot.add(knob);

    // 남자 위치·방향 계산용 그룹 (보이는 그림판과 그림자는 별도 빌보드로 관리)
    manPivot = new THREE.Group();
    manGroup = manPivot;
    manGroup.position.set(MAN_POS_ROOM.x, MAN_POS_ROOM.y, MAN_POS_ROOM.z);
    manGroup.rotation.y = -0.15;
    scene.add(manGroup);

    manMat = trackMat(new THREE.MeshBasicMaterial({
      map: null,
      transparent: true,
      alphaTest: 0.05,
      toneMapped: false,
      side: THREE.DoubleSide
    }));
    var manGeo = trackGeo(new THREE.PlaneGeometry(0.6473, 1.780));
    var manPlane = new THREE.Mesh(manGeo, manMat);
    manPlane.position.y = 0.880;
    manPlane.castShadow = true;
    manPlaneMesh = manPlane;

    manBill = new THREE.Group();
    manBill.add(manPlane);
    manBill.visible = false;
    scene.add(manBill);

    manBlob = addShadowBlob(MAN_POS_ROOM.x, 0.004, MAN_POS_ROOM.z + 0.03, 0.62, 0.34, 0.75);
    manBlob.visible = false;

    manHitMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.68, 1.80, 0.30)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    manHitMesh.position.set(MAN_POS_ROOM.x, 0.90, MAN_POS_ROOM.z);
    manHitMesh.userData.pickId = 'room';
    manHitMesh.userData.isManHit = true;
    scene.add(manHitMesh);
    pickables.push(manHitMesh);

    manSheets = {};
    resetManAct();

    var actData = (typeof STORY !== 'undefined' && STORY && STORY.manAct) || {};
    var sheetKeys = {};
    var motions = actData.motions || {};
    var motionNames = Object.keys(motions);
    for (var mi = 0; mi < motionNames.length; mi++) {
      var m = motions[motionNames[mi]];
      if (m && m.sheet) {
        sheetKeys[m.sheet] = true;
      }
    }
    Object.keys(sheetKeys).forEach(function (sheetKey) {
      loadArtTexture(sheetKey, {
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        repeatX: 1 / 5,
        repeatY: 1 / 2,
        onLoad: function (tex) {
          manSheets[sheetKey] = tex;
          if (renderer && typeof renderer.initTexture === 'function') {
            renderer.initTexture(tex);
          }
          applyManSheetCut();
          updateManBillboard(0);
        }
      });
    });

    addPickable('room', 0.96, 2.02, 0.45, 0.78, 1.05, -2.55, { x: 0.92, y: 1.32, z: -2.55 });
  }

  function resetManAct() {
    var actData = (typeof STORY !== 'undefined' && STORY && STORY.manAct) || {};
    manSheetName = null;
    manCutIndex = 0;
    manLoopCur = 'room';
    manLoopTarget = 'room';
    manSwap = null;
    if (manMat) {
      manMat.color.setScalar(1);
    }
    manAct = (typeof ManAct !== 'undefined' && ManAct && typeof ManAct.create === 'function')
      ? ManAct.create({
          data: actData,
          onCut: handleManCut,
          onAction: function () {}
        })
      : null;
    if (manAct) {
      manAct.setStill(reducedMotion);
      manAct.setLoop('room');
    }
    updateManBillboard(0);
    renderOnce();
  }

  function applyManSheetCut() {
    if (!manMat || !manSheetName) {
      return null;
    }
    var tex = manSheets[manSheetName] || null;
    if (!tex) {
      return null;
    }
    var c = clamp(Math.floor(manCutIndex) || 0, 0, 9);
    tex.offset.set((c % 5) / 5, 1 - (Math.floor(c / 5) + 1) / 2);
    if (manMat.map !== tex) {
      manMat.map = tex;
      manMat.needsUpdate = true;
    }
    return tex;
  }

  function handleManCut(sheet, cut) {
    manSheetName = sheet;
    manCutIndex = cut;
    applyManSheetCut();
    renderOnce();
  }

  function syncRoomTargets() {
    if (!manGroup) {
      return;
    }
    if (manHitMesh) {
      manHitMesh.position.set(manGroup.position.x, manGroup.position.y + 0.90, manGroup.position.z);
      if (manBill) {
        manHitMesh.rotation.y = manBill.rotation.y;
      }
    }
    if (manState === 'room' || manState === 'door') {
      if (anchors.room) {
        anchors.room.set(manGroup.position.x, 1.32, Math.max(-2.55, manGroup.position.z));
      }
      if (FOCUS_POSES.room) {
        FOCUS_POSES.room.look.x = manGroup.position.x;
        FOCUS_POSES.room.look.y = 1.34;
        FOCUS_POSES.room.look.z = manGroup.position.z;
      }
    }
  }

  function updateManBillboard(dt) {
    if (!manGroup || !manBill || !manBlob || !manMat) {
      return;
    }

    var brightness = 1;
    var step = Math.max(0, Number(dt) || 0);

    if (manSwap) {
      if (reducedMotion || !manGroup.visible) {
        manLoopCur = manLoopTarget;
        if (manAct) {
          manAct.setLoop(manLoopCur);
        }
        manSwap = null;
        brightness = 1;
      } else if (manSwap.phase === 'out') {
        manSwap.elapsed += step;
        if (manSwap.elapsed >= MAN_SWAP_OUT) {
          var overflow = manSwap.elapsed - MAN_SWAP_OUT;
          manLoopCur = manLoopTarget;
          if (manAct) {
            manAct.setLoop(manLoopCur);
          }
          if (overflow >= MAN_SWAP_IN) {
            manSwap = null;
            brightness = 1;
          } else {
            manSwap = { phase: 'in', elapsed: overflow };
            brightness = clamp(overflow / MAN_SWAP_IN, 0, 1);
          }
        } else {
          brightness = 1 - clamp(manSwap.elapsed / MAN_SWAP_OUT, 0, 1);
        }
      } else {
        manSwap.elapsed += step;
        if (manSwap.elapsed >= MAN_SWAP_IN) {
          manSwap = null;
          brightness = 1;
        } else {
          brightness = clamp(manSwap.elapsed / MAN_SWAP_IN, 0, 1);
        }
      }
    }

    manMat.color.setScalar(brightness);

    if (manAct && manGroup.visible && !manSwap && step > 0) {
      manAct.update(step);
    }

    var activeTex = applyManSheetCut();
    var visible = !!(manGroup.visible && activeTex);
    manBill.visible = visible;
    manBlob.visible = visible;
    manBill.position.copy(manGroup.position);
    manBlob.position.set(manGroup.position.x, 0.004, manGroup.position.z + 0.03);
    if (curPos) {
      manBill.rotation.y = Math.atan2(curPos.x - manBill.position.x, curPos.z - manBill.position.z);
    }
    syncRoomTargets();
  }

  function buildKitchenCounter(mats) {
    // 서쪽 벽 조리대: x: -1.7 ~ -1.1, z: -2.1 ~ 0.9, 높이 0.86
    var cabBody = new THREE.Mesh(makeBevelBox(0.56, 0.79, 2.98, 0.01, 0.006), mats.cabinet);
    cabBody.position.set(-1.42, 0.425, -0.60);
    cabBody.castShadow = true;
    cabBody.receiveShadow = true;
    scene.add(cabBody);

    var toeKick = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.50, 0.06, 2.96)), mats.woodDark);
    toeKick.position.set(-1.45, 0.03, -0.60);
    scene.add(toeKick);

    // 수납장 문짝 4개
    var doorGeo = makeBevelBox(0.025, 0.68, 0.68, 0.008, 0.004);
    for (var i = 0; i < 4; i++) {
      var dz = -1.71 + i * 0.74;
      var door = new THREE.Mesh(doorGeo, mats.cabinetDoor);
      door.position.set(-1.135, 0.43, dz);
      door.receiveShadow = true;
      scene.add(door);
    }

    addArtPlane('cab', 2.93, 0.70, -1.118, 0.43, -0.60, Math.PI / 2, { rough: 0.55, lv: 1.9 });
    addArtPlane('cab', 2.93, 0.62, -1.338, 1.825, -0.60, Math.PI / 2, { rough: 0.55, flipV: true, lv: 1.9 });

    // 상판 (베벨)
    var topPlate = new THREE.Mesh(makeBevelBox(0.62, 0.045, 3.02, 0.012, 0.006), mats.counterTop);
    topPlate.position.set(-1.39, 0.84, -0.60);
    topPlate.receiveShadow = true;
    scene.add(topPlate);

    // 싱크볼과 수도꼭지 (z 약 -1.05)
    var sinkRim = new THREE.Mesh(makeBevelBox(0.42, 0.018, 0.56, 0.02, 0.004), mats.metal);
    sinkRim.position.set(-1.39, 0.865, -1.05);
    scene.add(sinkRim);

    var sinkWell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.02, 0.50)), mats.sinkDark);
    sinkWell.position.set(-1.39, 0.866, -1.05);
    scene.add(sinkWell);

    var faucetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.58, 0.86, -1.05),
      new THREE.Vector3(-1.58, 1.07, -1.05),
      new THREE.Vector3(-1.51, 1.14, -1.05),
      new THREE.Vector3(-1.42, 1.10, -1.05),
      new THREE.Vector3(-1.41, 1.03, -1.05)
    ]);
    var faucet = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(faucetCurve, 16, 0.012, 8, false)), mats.metal);
    faucet.castShadow = true;
    scene.add(faucet);

    // 벽 타일 (조리대와 상부장 사이)
    var tilePanel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.0, 0.66)), mats.kitchenTile);
    tilePanel.rotation.y = Math.PI / 2;
    tilePanel.position.set(-HALF_W + 0.006, 1.18, -0.60);
    tilePanel.receiveShadow = true;
    scene.add(tilePanel);

    // 위 수납장 (y: 1.5 ~ 2.15)
    var upperCab = new THREE.Mesh(makeBevelBox(0.34, 0.65, 2.98, 0.01, 0.005), mats.cabinet);
    upperCab.position.set(-1.53, 1.825, -0.60);
    upperCab.castShadow = true;
    upperCab.receiveShadow = true;
    scene.add(upperCab);

    var upperDoorGeo = makeBevelBox(0.022, 0.60, 0.69, 0.007, 0.004);
    for (var u = 0; u < 4; u++) {
      var uz = -1.71 + u * 0.74;
      var uDoor = new THREE.Mesh(upperDoorGeo, mats.cabinetDoor);
      uDoor.position.set(-1.355, 1.825, uz);
      scene.add(uDoor);
    }

    var stripLight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.018, 0.9)), mats.underCabGlow);
    stripLight.position.set(-1.50, 1.495, -0.45);
    scene.add(stripLight);

    // 냄비 (z = -1.70)
    var potBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.105, 0.13, 18)), mats.pot);
    potBody.position.set(-1.39, 0.927, -1.70);
    potBody.castShadow = true;
    potBody.receiveShadow = true;
    scene.add(potBody);

    var potLid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.014, 18)), mats.metal);
    potLid.position.set(-1.39, 0.998, -1.70);
    scene.add(potLid);

    var potKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 10, 8)), mats.woodDark);
    potKnob.position.set(-1.39, 1.018, -1.70);
    scene.add(potKnob);

    var potHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.018, 0.15)), mats.woodDark);
    potHandle.position.set(-1.39, 0.95, -1.52);
    scene.add(potHandle);

    // 접힌 행주 (z = -0.52)
    var cloth1 = new THREE.Mesh(makeBevelBox(0.16, 0.018, 0.22, 0.01, 0.004), mats.cloth);
    cloth1.position.set(-1.34, 0.872, -0.52);
    cloth1.rotation.y = 0.22;
    scene.add(cloth1);

    // 머그컵 (Lathe + Torus 손잡이, z = 0.24)
    var mugPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.038, 0.0),
      new THREE.Vector2(0.041, 0.012),
      new THREE.Vector2(0.044, 0.095),
      new THREE.Vector2(0.039, 0.098),
      new THREE.Vector2(0.036, 0.090),
      new THREE.Vector2(0.034, 0.016),
      new THREE.Vector2(0.0, 0.016)
    ];
    var mugGeo = trackGeo(new THREE.LatheGeometry(mugPts, 20));
    var mugMesh = new THREE.Mesh(mugGeo, mats.mug);
    mugMesh.position.set(-1.32, 0.862, 0.24);
    mugMesh.castShadow = true;
    scene.add(mugMesh);

    var mugHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.024, 0.006, 8, 16, Math.PI * 1.15)), mats.mug);
    mugHandle.position.set(-1.28, 0.912, 0.24);
    mugHandle.rotation.z = -Math.PI * 0.56;
    scene.add(mugHandle);

    var coffee = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.034, 16)), mats.coffee);
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.set(-1.32, 0.912, 0.24);
    scene.add(coffee);

    addPickable('mug', 0.28, 0.26, 0.28, -1.32, 0.93, 0.24, { x: -1.32, y: 0.95, z: 0.24 });

    // 휴대폰 (z 약 -0.1)
    var phoneBody = new THREE.Mesh(makeBevelBox(0.082, 0.165, 0.012, 0.01, 0.003), mats.phoneBody);
    phoneBody.rotation.x = -Math.PI / 2;
    phoneBody.rotation.z = 0.28;
    phoneBody.position.set(-1.28, 0.87, -0.12);
    phoneBody.castShadow = true;
    scene.add(phoneBody);

    var phoneScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.072, 0.15)), mats.phoneScreen);
    phoneScreen.rotation.x = -Math.PI / 2;
    phoneScreen.rotation.z = 0.28;
    phoneScreen.position.set(-1.28, 0.8775, -0.12);
    scene.add(phoneScreen);

    addPickable('phone', 0.30, 0.22, 0.34, -1.28, 0.90, -0.12, { x: -1.28, y: 0.92, z: -0.12 });
  }

  function buildWindow(mats) {
    // 서쪽 벽 창문 z: 1.1 ~ 1.9, y: 1.0 ~ 1.9
    var sill = new THREE.Mesh(makeBevelBox(0.16, 0.036, 0.86, 0.008, 0.004), mats.molding);
    sill.position.set(-HALF_W - 0.02, 1.0, 1.5);
    scene.add(sill);

    var topF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.05, 0.84)), mats.molding);
    topF.position.set(-HALF_W - 0.04, 1.88, 1.5);
    scene.add(topF);

    var leftF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.9, 0.05)), mats.molding);
    leftF.position.set(-HALF_W - 0.04, 1.45, 1.12);
    scene.add(leftF);

    var rightF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.9, 0.05)), mats.molding);
    rightF.position.set(-HALF_W - 0.04, 1.45, 1.88);
    scene.add(rightF);

    var midBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.84, 0.035)), mats.molding);
    midBar.position.set(-HALF_W - 0.04, 1.45, 1.5);
    scene.add(midBar);

    var nightView = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.84, 0.92)), mats.nightWindow);
    nightView.rotation.y = Math.PI / 2;
    nightView.position.set(-HALF_W - 0.14, 1.45, 1.5);
    scene.add(nightView);

    windowGlowMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x7aa6d8,
      transparent: true,
      opacity: 0.14,
      depthWrite: false
    }));
    var frostGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.80, 0.86)), windowGlowMat);
    frostGlass.rotation.y = Math.PI / 2;
    frostGlass.position.set(-HALF_W - 0.055, 1.45, 1.5);
    scene.add(frostGlass);

    addPickable('window', 0.30, 0.95, 0.90, -HALF_W, 1.45, 1.5, { x: -HALF_W + 0.06, y: 1.45, z: 1.5 });
  }

  function buildEastSide(mats) {
    // 냉장고: z -1.5 ~ -0.8, 높이 1.75
    var fridgeBody = new THREE.Mesh(makeBevelBox(0.68, 1.75, 0.70, 0.018, 0.008), mats.fridge);
    fridgeBody.position.set(HALF_W - 0.35, 0.875, -1.15);
    fridgeBody.castShadow = true;
    fridgeBody.receiveShadow = true;
    scene.add(fridgeBody);

    var fDoorTop = new THREE.Mesh(makeBevelBox(0.032, 0.96, 0.67, 0.012, 0.005), mats.fridgeDoor);
    fDoorTop.position.set(HALF_W - 0.705, 1.24, -1.15);
    fDoorTop.receiveShadow = true;
    scene.add(fDoorTop);

    var fDoorBot = new THREE.Mesh(makeBevelBox(0.032, 0.72, 0.67, 0.012, 0.005), mats.fridgeDoor);
    fDoorBot.position.set(HALF_W - 0.705, 0.38, -1.15);
    fDoorBot.receiveShadow = true;
    scene.add(fDoorBot);

    addArtPlane('fridge', 0.665, 1.70, HALF_W - 0.7225, 0.875, -1.15, -Math.PI / 2, { rough: 0.45 });

    // 피자 전단지 (자석으로 붙음)
    var flyer = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.24, 0.32)), mats.flyer);
    flyer.rotation.y = -Math.PI / 2;
    flyer.rotation.z = 0.04;
    flyer.position.set(HALF_W - 0.728, 1.34, -1.16);
    scene.add(flyer);

    var magnet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.009, 12)), mats.magnet);
    magnet.rotation.z = Math.PI / 2;
    magnet.position.set(HALF_W - 0.734, 1.498, -1.16);
    scene.add(magnet);

    addPickable('flyer', 0.24, 0.42, 0.34, HALF_W - 0.74, 1.34, -1.16, { x: HALF_W - 0.76, y: 1.36, z: -1.16 });

    // 작은 2인 식탁 (z: 0.1 ~ 1.0)
    var tableTop = new THREE.Mesh(makeBevelBox(0.68, 0.038, 0.90, 0.014, 0.005), mats.woodMid);
    tableTop.position.set(1.34, 0.72, 0.55);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    scene.add(tableTop);

    var legGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.70, 0.045));
    var legs = [
      [1.06, 0.16], [1.62, 0.16], [1.06, 0.94], [1.62, 0.94]
    ];
    for (var l = 0; l < legs.length; l++) {
      var leg = new THREE.Mesh(legGeo, mats.woodDark);
      leg.position.set(legs[l][0], 0.35, legs[l][1]);
      leg.castShadow = true;
      scene.add(leg);
    }

    // 의자 하나
    var seat = new THREE.Mesh(makeBevelBox(0.38, 0.032, 0.38, 0.012, 0.004), mats.woodMid);
    seat.position.set(0.84, 0.44, 0.55);
    seat.castShadow = true;
    scene.add(seat);
    var cLegGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.42, 0.032));
    var cLegs = [
      [0.68, 0.39], [1.00, 0.39], [0.68, 0.71], [1.00, 0.71]
    ];
    for (var cl = 0; cl < cLegs.length; cl++) {
      var cLeg = new THREE.Mesh(cLegGeo, mats.woodDark);
      cLeg.position.set(cLegs[cl][0], 0.21, cLegs[cl][1]);
      cLeg.castShadow = true;
      scene.add(cLeg);
    }
    var backPostGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.44, 0.03));
    var bp1 = new THREE.Mesh(backPostGeo, mats.woodDark);
    bp1.position.set(0.67, 0.66, 0.39);
    scene.add(bp1);
    var bp2 = new THREE.Mesh(backPostGeo, mats.woodDark);
    bp2.position.set(0.67, 0.66, 0.71);
    scene.add(bp2);
    var backBar = new THREE.Mesh(makeBevelBox(0.028, 0.14, 0.35, 0.008, 0.003), mats.woodMid);
    backBar.position.set(0.67, 0.78, 0.55);
    scene.add(backBar);

    // 택배 상자 + 송장 (로컬 그룹으로 정렬해 옆면 돌출 제거)
    var boxGroup = new THREE.Group();
    boxGroup.position.set(1.38, 0.85, 0.54);
    boxGroup.rotation.y = -0.18;
    scene.add(boxGroup);

    var boxMesh = new THREE.Mesh(makeBevelBox(0.32, 0.22, 0.28, 0.008, 0.004), mats.cardboard);
    boxMesh.castShadow = true;
    boxMesh.receiveShadow = true;
    boxGroup.add(boxMesh);

    var tape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.312, 0.002, 0.044)), mats.tape);
    tape.position.set(0, 0.111, 0);
    boxGroup.add(tape);

    var labelTop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.19, 0.14)), mats.parcelLabel);
    labelTop.rotation.x = -Math.PI / 2;
    labelTop.rotation.z = -Math.PI / 2;
    labelTop.position.set(0, 0.1125, 0.02);
    boxGroup.add(labelTop);

    var labelSide = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.20, 0.14)), mats.parcelLabel);
    labelSide.rotation.y = -Math.PI / 2;
    labelSide.position.set(-0.1615, 0.005, 0);
    boxGroup.add(labelSide);

    addPickable('box', 0.44, 0.34, 0.42, 1.38, 0.87, 0.54, { x: 1.36, y: 0.92, z: 0.54 });

    // 벽 시계 (11시 40분 + 움직이는 초침)
    var clockGroup = new THREE.Group();
    clockGroup.position.set(HALF_W - 0.02, 1.72, -0.18);
    clockGroup.rotation.y = -Math.PI / 2;
    scene.add(clockGroup);

    var clockRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.155, 0.155, 0.04, 24)), mats.woodDark);
    clockRim.rotation.x = Math.PI / 2;
    clockGroup.add(clockRim);

    var clockFace = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.138, 24)), mats.clockFace);
    clockFace.position.z = 0.022;
    clockGroup.add(clockFace);

    // 11시 40분: 시침 = 약 350도 (11 + 40/60시간), 분침 = 240도 (40분)
    var hourPivot = new THREE.Group();
    hourPivot.position.z = 0.028;
    hourPivot.rotation.z = -((11 + 40 / 60) / 12) * Math.PI * 2;
    var hourHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.011, 0.068, 0.004)), mats.silhouette);
    hourHand.position.y = 0.026;
    hourPivot.add(hourHand);
    clockGroup.add(hourPivot);

    var minPivot = new THREE.Group();
    minPivot.position.z = 0.032;
    minPivot.rotation.z = -(40 / 60) * Math.PI * 2;
    var minHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.098, 0.004)), mats.silhouette);
    minHand.position.y = 0.038;
    minPivot.add(minHand);
    clockGroup.add(minPivot);

    clockSecondHand = new THREE.Group();
    clockSecondHand.position.z = 0.036;
    var secHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.004, 0.108, 0.003)), mats.magnet);
    secHand.position.y = 0.042;
    clockSecondHand.add(secHand);
    clockGroup.add(clockSecondHand);

    addPickable('clock', 0.24, 0.40, 0.40, HALF_W - 0.05, 1.72, -0.18, { x: HALF_W - 0.06, y: 1.72, z: -0.18 });

    // 달력 (12월)
    var calendar = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.28, 0.39)), mats.calendar);
    calendar.rotation.y = -Math.PI / 2;
    calendar.position.set(HALF_W - 0.012, 1.48, 0.46);
    scene.add(calendar);
  }

  function buildFrontEntry(mats) {
    // 남쪽 벽(z=2.6) 현관 철문 (폭 0.95, 높이 2.05)
    var frameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 2.15, 0.12)), mats.ironFrame);
    frameL.position.set(-0.35, 1.00, HALF_D - 0.02);
    scene.add(frameL);
    var frameR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 2.15, 0.12)), mats.ironFrame);
    frameR.position.set(0.66, 1.00, HALF_D - 0.02);
    scene.add(frameR);
    var frameT = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.07, 0.06, 0.12)), mats.ironFrame);
    frameT.position.set(0.155, 2.04, HALF_D - 0.02);
    scene.add(frameT);

    var steelDoor = new THREE.Mesh(makeBevelBox(0.95, 2.05, 0.06, 0.008, 0.005), mats.steelDoor);
    steelDoor.position.set(0.155, 0.96, HALF_D - 0.01);
    steelDoor.receiveShadow = true;
    scene.add(steelDoor);

    addArtPlane('door', 1.07, 2.14, 0.155, 1.0, HALF_D - 0.086, Math.PI, { rough: 0.55, metal: 0.1, lv: 1.25 });

    // 천장 센서등 등기구
    var sensorLamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.03, 16)), mats.mug);
    sensorLamp.position.set(0.15, CEIL_H - 0.02, 2.05);
    scene.add(sensorLamp);

    // 문 옆 세로 불투명 유리 (폭 0.25)
    var sideFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.31, 1.82, 0.08)), mats.ironFrame);
    sideFrame.position.set(-0.56, 1.04, HALF_D - 0.02);
    scene.add(sideFrame);

    doorGlassGlowMat = trackMat(new THREE.MeshBasicMaterial({
      map: makeReededGlassTexture(),
      color: 0x8fb0d8,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    }));
    var sideGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.25, 1.74)), doorGlassGlowMat);
    sideGlass.rotation.y = Math.PI;
    sideGlass.position.set(-0.56, 1.04, HALF_D - 0.065);
    scene.add(sideGlass);

    addPickable('door', 1.15, 2.08, 0.35, 0.12, 1.02, HALF_D - 0.05, { x: 0.08, y: 1.12, z: HALF_D - 0.12 });

    // 신발 두 켤레 그림판과 바닥 그림자
    var shoeFallbackTex = makeShoesFallbackTexture();
    var shoeMat = trackMat(new THREE.MeshStandardMaterial({
      map: shoeFallbackTex,
      transparent: true,
      alphaTest: 0.05,
      roughness: 0.7,
      color: 0xffffff
    }));
    var shoePlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.68 / SHOE_ASPECT)), shoeMat);
    shoePlane.rotation.order = 'YXZ';
    shoePlane.rotation.y = Math.PI;
    shoePlane.rotation.x = -Math.PI / 4;
    var shoeHalfH = (0.34 / SHOE_ASPECT) * Math.SQRT1_2;
    shoePlane.position.set(0.16, -0.066 + shoeHalfH, 2.06 + shoeHalfH);
    scene.add(shoePlane);

    var shoeBlobR = addShadowBlob(0.33, -0.065, 2.20, 0.40, 0.42, 0.55);
    var shoeBlobL = addShadowBlob(-0.02, -0.065, 2.20, 0.34, 0.36, 0.5);

    loadArtTexture('shoes', {
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      material: shoeMat,
      color: 0xffffff,
      onLoad: function () {
        shoePlane.visible = true;
        shoeBlobR.visible = true;
        shoeBlobL.visible = true;
      }
    });

    addPickable('shoes', 0.78, 0.28, 0.48, 0.16, 0.0, 2.21, { x: 0.16, y: 0.04, z: 2.21 });

    // 우산꽂이 + 우산
    var stand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.08, 0.46, 14, 1, true)), mats.ironFrame);
    stand.position.set(-0.78, 0.16, 2.30);
    scene.add(stand);

    var umbShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.78, 8)), mats.woodDark);
    umbShaft.position.set(-0.78, 0.34, 2.30);
    umbShaft.rotation.z = 0.12;
    scene.add(umbShaft);

    var umbBody = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.048, 0.56, 10)), mats.steelDoor);
    umbBody.position.set(-0.76, 0.28, 2.30);
    umbBody.rotation.z = 0.12;
    scene.add(umbBody);
  }

  function buildLights() {
    var hemi = new THREE.HemisphereLight(0x8c97a6, 0x52463a, 0.72);
    scene.add(hemi);

    // 그림자 #1: 창문 스포트라이트 (파란 채도 완화)
    var winSpot = new THREE.SpotLight(0xaec2dc, 4.2, 7.5, Math.PI / 3.0, 0.65, 1.4);
    winSpot.position.set(-1.60, 1.60, 1.50);
    winSpot.target.position.set(0.35, 0.65, 0.85);
    winSpot.castShadow = true;
    winSpot.shadow.mapSize.set(1024, 1024);
    winSpot.shadow.bias = -0.0005;
    winSpot.shadow.radius = 2.5;
    scene.add(winSpot);
    scene.add(winSpot.target);

    // 그림자 #2: 방문 틈 따뜻한 스포트라이트
    var doorSpot = new THREE.SpotLight(0xffb45e, 8.2, 8.5, Math.PI / 3.4, 0.52, 1.25);
    doorSpot.position.set(0.95, 1.92, -3.55);
    doorSpot.target.position.set(0.35, 0.65, -0.55);
    doorSpot.castShadow = true;
    doorSpot.shadow.mapSize.set(1024, 1024);
    doorSpot.shadow.bias = -0.0005;
    doorSpot.shadow.radius = 2.5;
    scene.add(doorSpot);
    scene.add(doorSpot.target);

    // 방 안쪽 보조등 (그림자 없음)
    roomBackLight = new THREE.PointLight(0xffb45e, ROOM_BACK_LIGHT_BASE, 4.2, 1.5);
    roomBackLight.position.set(0.92, 1.85, -3.65);
    scene.add(roomBackLight);

    // 방문 앞 은은한 반사빛 (문짝 나무색 보이게, 그림자 없음)
    var doorBounceLight = new THREE.PointLight(0xffbe76, 0.85, 3.0, 1.8);
    doorBounceLight.position.set(0.80, 1.45, -2.15);
    scene.add(doorBounceLight);

    // 조리대 상부장 아래 약한 따뜻한 등 (벽에서 떼고 세기 축소, 그림자 없음)
    var underCabLight = new THREE.PointLight(0xffd09a, 0.45, 2.6, 1.8);
    underCabLight.position.set(-1.05, 1.38, -0.45);
    scene.add(underCabLight);

    // 휴대폰 옅은 푸른 빛 (벽에서 떼고 세기 축소, 그림자 없음)
    var phoneLight = new THREE.PointLight(0x7cbaff, 0.22, 1.4, 1.8);
    phoneLight.position.set(-1.12, 1.00, -0.12);
    scene.add(phoneLight);

    // 식탁·택배 보조빛 (그림자 없음)
    var tableBounceLight = new THREE.PointLight(0xffe1be, 0.65, 3.8, 1.8);
    tableBounceLight.position.set(0.90, 1.55, 0.45);
    scene.add(tableBounceLight);

    // 현관 천장 센서등 (차가운 흰빛, 약하게, 그림자 없음)
    var entrySensorLight = new THREE.PointLight(0xcfe0f5, 1.5, 4.2, 1.6);
    entrySensorLight.position.set(0.15, 2.24, 2.02);
    scene.add(entrySensorLight);

    // 경찰 불빛 (기본 꺼짐, 짧은 반경으로 창/유리 근처에만 스미게, 그림자 없음)
    policeWindowLight = new THREE.PointLight(0x2970eb, 0, 2.7, 2.0);
    policeWindowLight.position.set(-1.46, 1.62, 1.50);
    scene.add(policeWindowLight);

    policeDoorLight = new THREE.PointLight(0x2970eb, 0, 2.4, 2.0);
    policeDoorLight.position.set(-0.56, 1.48, 2.42);
    scene.add(policeDoorLight);
  }

  function applyTensionOverlay() {
    if (tensionEl) {
      tensionEl.style.opacity = String(tensionCur);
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
    var baseFov = 58;
    if (aspect < 1) {
      var hfovRad = (58 * Math.PI) / 180;
      var vfovDeg = (2 * Math.atan(Math.tan(hfovRad / 2) / aspect) * 180) / Math.PI;
      baseFov = clamp(vfovDeg, 58, 102);
    }
    var narrow = (!reducedMotion && isFocused && focusedId === 'call') ? tensionCur * 5 : 0;
    camera.fov = Math.max(20, baseFov - narrow);
    camera.updateProjectionMatrix();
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
        if (reducedMotion) {
          tensionCur = tensionTarget;
          tensionAnim = null;
          applyTensionOverlay();
          if (roomBackLightAnim) {
            roomBackLightScale = roomBackLightAnim.endVal;
            roomBackLightAnim = null;
            if (roomBackLight) {
              roomBackLight.intensity = ROOM_BACK_LIGHT_BASE * roomBackLightScale;
            }
          }
          if (manAnim) {
            if (manGroup) {
              manGroup.position.copy(manAnim.endPos);
            }
            manAnim = null;
          }
          doorAngleCur = doorAngleTarget;
          doorAngleStart = doorAngleTarget;
          if (manDoorPivot) {
            manDoorPivot.rotation.y = doorAngleCur;
          }
          if (manSwap) {
            manLoopCur = manLoopTarget;
            if (manAct) {
              manAct.setLoop(manLoopCur);
            }
            manSwap = null;
            if (manMat) {
              manMat.color.setScalar(1);
            }
          }
        }
        updateManBillboard(0);
        applyFov();
        if (isFocused && focusedId === 'call') {
          updateCallCameraPitch(false);
        }
        renderOnce();
      };
      if (motionQuery.addEventListener) {
        motionQuery.addEventListener('change', handler);
      } else if (motionQuery.addListener) {
        motionQuery.addListener(handler);
      }
    }
  }

  function activeNowMs(nowMs) {
    var base = (typeof nowMs === 'number' && isFinite(nowMs)) ? nowMs : performance.now();
    if (hiddenPaused && hiddenAt > 0) {
      return hiddenAt - hiddenAccumMs;
    }
    return base - hiddenAccumMs;
  }

  function handleVisibility() {
    var nowMs = performance.now();
    var wasHidden = hiddenPaused;
    hiddenPaused = !!document.hidden;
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
        hiddenAccumMs += Math.max(0, nowMs - hiddenAt);
      }
      hiddenAt = 0;
      if (running && !rafId) {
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
    tensionEl = document.getElementById('tension-vignette');
    hiddenPaused = !!document.hidden;
    hiddenAt = hiddenPaused ? performance.now() : 0;
    hiddenAccumMs = 0;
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
    scene.background = new THREE.Color(0x090c10);
    scene.fog = new THREE.FogExp2(0x090c10, 0.068);

    camera = new THREE.PerspectiveCamera(68, 1, 0.08, 24);
    camera.rotation.order = 'YXZ';
    curPos = new THREE.Vector3(BASE_POS.x, BASE_POS.y, BASE_POS.z);
    camera.position.copy(curPos);
    camera.rotation.set(curPitch, curYaw, 0);

    raycaster = new THREE.Raycaster();
    pointerNdc = new THREE.Vector2();
    projVec = new THREE.Vector3();
    manState = 'room';
    callEvalCam = new THREE.PerspectiveCamera(68, 1, 0.08, 24);
    callEvalCam.rotation.order = 'YXZ';
    callEvalPts = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    callCamSpaceVec = new THREE.Vector3();
    callProjVec = new THREE.Vector3();
    tmpViewVec = new THREE.Vector3();
    tmpProjVec = new THREE.Vector3();
    lookTargetVec = new THREE.Vector3();
    lookMatrix = new THREE.Matrix4();
    lookEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    targetQuat = new THREE.Quaternion();
    upVec = new THREE.Vector3(0, 1, 0);
    policeBlue = new THREE.Color(0x2970eb);
    policeRed = new THREE.Color(0xd9383a);
    policeWinColor = new THREE.Color(0x2970eb);
    policeDoorColor = new THREE.Color(0x2970eb);

    var mats = {
      floor: trackMat(new THREE.MeshStandardMaterial({ color: 0x6f553c, roughness: 0.6, metalness: 0.05 })),
      entryTile: trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3e40, roughness: 0.80, metalness: 0.06 })),
      kitchenTile: trackMat(new THREE.MeshStandardMaterial({ color: 0x8b8e8a, roughness: 0.38, metalness: 0.04 })),
      wall: trackMat(new THREE.MeshStandardMaterial({ color: 0xa39e92, roughness: 0.92, metalness: 0.0 })),
      backWall: trackMat(new THREE.MeshStandardMaterial({ color: 0x6f5d47, roughness: 0.92 })),
      ceiling: trackMat(new THREE.MeshStandardMaterial({ color: 0x80807b, roughness: 0.95 })),
      molding: trackMat(new THREE.MeshStandardMaterial({ color: 0x564e44, roughness: 0.78 })),
      woodDark: trackMat(new THREE.MeshStandardMaterial({ color: 0x543c29, roughness: 0.68 })),
      woodMid: trackMat(new THREE.MeshStandardMaterial({ color: 0x85603f, roughness: 0.64 })),
      cabinet: trackMat(new THREE.MeshStandardMaterial({ color: 0x4c5955, roughness: 0.62 })),
      cabinetDoor: trackMat(new THREE.MeshStandardMaterial({ color: 0x565c59, roughness: 0.56 })),
      counterTop: trackMat(new THREE.MeshStandardMaterial({ color: 0x999892, roughness: 0.44, metalness: 0.06 })),
      metal: trackMat(new THREE.MeshStandardMaterial({ color: 0x9ea5aa, roughness: 0.28, metalness: 0.85 })),
      sinkDark: trackMat(new THREE.MeshStandardMaterial({ color: 0x464b4e, roughness: 0.35, metalness: 0.72 })),
      pot: trackMat(new THREE.MeshStandardMaterial({ color: 0x6b7278, roughness: 0.34, metalness: 0.78 })),
      cloth: trackMat(new THREE.MeshStandardMaterial({ color: 0x868c82, roughness: 0.96 })),
      mug: trackMat(new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.36 })),
      coffee: trackMat(new THREE.MeshStandardMaterial({ color: 0x261810, roughness: 0.18 })),
      phoneBody: trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1e22, roughness: 0.32, metalness: 0.65 })),
      phoneScreen: trackMat(new THREE.MeshStandardMaterial({
        map: makePhoneScreenTexture(),
        emissive: 0x5b9be8,
        emissiveMap: null,
        emissiveIntensity: 0.42,
        roughness: 0.18
      })),
      underCabGlow: trackMat(new THREE.MeshBasicMaterial({ color: 0xc9a57a })),
      nightWindow: trackMat(new THREE.MeshBasicMaterial({ color: 0x13243f, toneMapped: false })),
      fridge: trackMat(new THREE.MeshStandardMaterial({ color: 0xcfc6b6, roughness: 0.72, metalness: 0.08 })),
      fridgeDoor: trackMat(new THREE.MeshStandardMaterial({ color: 0xd0cec8, roughness: 0.68, metalness: 0.08 })),
      flyer: trackMat(new THREE.MeshStandardMaterial({ map: makePizzaFlyerTexture(), roughness: 0.78 })),
      magnet: trackMat(new THREE.MeshStandardMaterial({ color: 0xb04236, roughness: 0.42 })),
      cardboard: trackMat(new THREE.MeshStandardMaterial({ color: 0xb58d5e, roughness: 0.86 })),
      tape: trackMat(new THREE.MeshStandardMaterial({ color: 0xb8a37f, roughness: 0.64 })),
      parcelLabel: trackMat(new THREE.MeshStandardMaterial({ map: makeParcelLabelTexture(), roughness: 0.82 })),
      clockFace: trackMat(new THREE.MeshStandardMaterial({ map: makeClockFaceTexture(), roughness: 0.66 })),
      calendar: trackMat(new THREE.MeshStandardMaterial({ map: makeCalendarTexture(), roughness: 0.82 })),
      ironFrame: trackMat(new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.58, metalness: 0.38 })),
      steelDoor: trackMat(new THREE.MeshStandardMaterial({ color: 0x454d54, roughness: 0.52, metalness: 0.45 })),
      silhouette: trackMat(new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 1.0, metalness: 0.0 }))
    };
    mats.phoneScreen.emissiveMap = mats.phoneScreen.map;

    var hasSurface = typeof Surface !== 'undefined' && Surface;
    function reliefOnLoad(mat, opts) {
      return function (tex) {
        if (hasSurface && typeof Surface.relief === 'function') {
          Surface.relief(mat, tex, opts);
        }
      };
    }

    loadArtTexture('floor', { repeatX: 0.55, material: mats.floor, color: 0xffffff, onLoad: reliefOnLoad(mats.floor, { bump: 0.8, rough: 1.05 }) });
    loadArtTexture('entry', { repeatX: 0.9, material: mats.entryTile, color: 0xffffff, onLoad: reliefOnLoad(mats.entryTile, { bump: 3.5, rough: 1.5 }) });
    loadArtTexture('ktile', { repeatX: 1, material: mats.kitchenTile, color: 0xffffff, onLoad: reliefOnLoad(mats.kitchenTile, { bump: 2.5, rough: 0.5 }) });
    loadArtTexture('wall', { repeatX: 0.8, material: mats.wall, color: 0xffffff, onLoad: reliefOnLoad(mats.wall, { bump: 2.2 }) });
    loadArtTexture('wall', { repeatX: 0.8, material: mats.backWall, color: 0xc9a77c, onLoad: reliefOnLoad(mats.backWall, { bump: 2.2 }) });
    loadArtTexture('wood', { repeatX: 1.1, material: mats.woodDark, color: 0xa39a92, onLoad: reliefOnLoad(mats.woodDark, { bump: 0.9, rough: 1.3 }) });
    loadArtTexture('wood', { repeatX: 1.1, material: mats.woodMid, color: 0xffffff, onLoad: reliefOnLoad(mats.woodMid, { bump: 0.9, rough: 1.3 }) });
    loadArtTexture('alley', { repeatX: 1, material: mats.nightWindow, color: 0xd8d8d8 });
    loadArtTexture('card', { repeatX: 2.6, material: mats.cardboard, color: 0xffffff, onLoad: reliefOnLoad(mats.cardboard, { bump: 2 }) });

    var surface = (hasSurface && typeof Surface.create === 'function')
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

    if (surface) {
      surface.cover(mats.ceiling, { key: 'ceiling', repeat: 0.75, bump: 1.8, color: 0xa8a8a2 });
      surface.cover(mats.molding, { key: 'steel', repeat: 1.2, bump: 0.6, color: 0x70665a });
      surface.cover(mats.ironFrame, { key: 'steel', repeat: 1.6, bump: 1, rough: 0.9, color: 0x3a4045 });
      surface.cover(mats.cabinet, { key: 'steel', repeat: 1.2, bump: 0.7, color: 0x63736e });
      surface.cover(mats.fridge, { key: 'steel', repeat: 1.1, bump: 0.35, noMap: true });
      surface.cover(mats.counterTop, { key: 'curb', repeat: 1.6, bump: 0.6, rough: 0.8, color: 0xd8d6cf });
    }

    buildShell(mats);
    buildInnerDoorAndMan(mats);
    buildKitchenCounter(mats);
    buildWindow(mats);
    buildEastSide(mats);
    buildFrontEntry(mats);
    buildLights();
    if (surface && typeof surface.projectScene === 'function') {
      surface.projectScene(scene);
    }
    if (typeof BakeView !== 'undefined' && BakeView) {
      BakeView.apply({
        scene: scene,
        renderer: renderer,
        renderOnce: renderOnce,
        floor: mats.floor,
        alley: mats.nightWindow,
        bedroom: bedroomPlane,
        door: manDoorPivot,
        man: manPlaneMesh,
        manGroup: manGroup,
        back: roomBackLight,
        backBase: ROOM_BACK_LIGHT_BASE,
        polW: policeWindowLight,
        polD: policeDoorLight
      });
    }
    updateManBillboard(0);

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
    // 전화기에서 돌아보는 중에는 인물이 화면 옆에 있는 동안 각도를 유지한다.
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
        // 다음 프레임의 보간이 보정 전 각도를 되살리지 않도록 이동 중에도 적용한다.
        camAnim.checkCallPitch = true;
        curPitch = computeCallPitch(curPitch, curYaw, curPos);
        camera.rotation.set(curPitch, curYaw, 0);
      }
    } else if (!camAnim) {
      // 카드가 작아져 지금 구도가 안전해지면 이전 목표까지 계속 움직이지 않는다.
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
    // 창 너비만 바뀌면 카드 경계가 같아도 카메라 시야각이 달라질 수 있다.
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
    applyFov();
    velYaw = 0;
    velPitch = 0;

    // 화면 위쪽 60% 안에 물건이 크게 들어오도록 살짝 아래쪽을 겨냥
    var lookTarget = {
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
    applyFov();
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
    for (var i = 0; i < hits.length; i++) {
      var obj = hits[i].object;
      if (!obj || !obj.userData.pickId) {
        continue;
      }
      if (obj.userData.isManHit && (!manBill || !manBill.visible)) {
        continue;
      }
      return obj.userData.pickId;
    }
    return null;
  }

  function pickMan(clientX, clientY) {
    if (!canvas || !camera || !raycaster || !manHitMesh || !manBill || !manBill.visible) {
      return false;
    }
    var rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return false;
    }
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    var hits = raycaster.intersectObject(manHitMesh, false);
    return hits.length > 0;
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

  function setMan(state, instant) {
    if (!manGroup || !manDoorPivot) {
      return;
    }
    var wasGone = manState === 'gone' || !manGroup.visible;
    if (state === 'gone') {
      manState = 'gone';
      manGroup.visible = false;
      manAnim = null;
      manSwap = null;
      if (manMat) {
        manMat.color.setScalar(1);
      }
      updateManBillboard(0);
      return;
    }
    var nextState = state === 'door' ? 'door' : (state === 'near' ? 'near' : 'room');
    var nextLoop = nextState;
    manState = nextState;
    manGroup.visible = true;

    var swapImmediate = !!instant || reducedMotion || wasGone;
    if (swapImmediate) {
      manLoopCur = nextLoop;
      manLoopTarget = nextLoop;
      manSwap = null;
      if (manAct) {
        manAct.setLoop(nextLoop);
      }
      if (manMat) {
        manMat.color.setScalar(1);
      }
    } else if (!manSwap) {
      if (nextLoop !== manLoopCur) {
        manLoopTarget = nextLoop;
        manSwap = { phase: 'out', elapsed: 0 };
      }
    } else if (manSwap.phase === 'out') {
      manLoopTarget = nextLoop;
    } else {
      manLoopTarget = nextLoop;
      if (nextLoop !== manLoopCur) {
        var curB = clamp(manSwap.elapsed / MAN_SWAP_IN, 0, 1);
        manSwap = { phase: 'out', elapsed: (1 - curB) * MAN_SWAP_OUT };
      }
    }

    var targetPos;
    if (state === 'door') {
      targetPos = new THREE.Vector3(MAN_POS_DOOR.x, MAN_POS_DOOR.y, MAN_POS_DOOR.z);
      doorAngleTarget = DOOR_OPEN_WIDE;
    } else if (state === 'near') {
      // 플레이어 (0.25, 1.5, 0.5)로부터 약 1.5m
      targetPos = new THREE.Vector3(0.48, 0, -0.98);
      doorAngleTarget = DOOR_OPEN_WIDE;
    } else {
      targetPos = new THREE.Vector3(MAN_POS_ROOM.x, MAN_POS_ROOM.y, MAN_POS_ROOM.z);
      doorAngleTarget = DOOR_OPEN_BASE;
    }

    if (instant) {
      manGroup.position.copy(targetPos);
      doorAngleCur = doorAngleTarget;
      doorAngleStart = doorAngleTarget;
      manDoorPivot.rotation.y = doorAngleCur;
      manAnim = null;
      updateCallCameraPitch(false);
      updateManBillboard(0);
      return;
    }

    manAnim = {
      elapsed: 0,
      duration: reducedMotion ? 0.01 : 1.2,
      startPos: manGroup.position.clone(),
      endPos: targetPos
    };
    doorAngleStart = doorAngleCur;
    updateCallCameraPitch(true);
    updateManBillboard(0);
  }

  function setPolice(active) {
    policeActive = !!active;
    if (!policeActive) {
      policeTime = 0;
      if (policeWindowLight) {
        policeWindowLight.color.setHex(0x2970eb);
        policeWindowLight.intensity = 0;
      }
      if (policeDoorLight) {
        policeDoorLight.color.setHex(0x2970eb);
        policeDoorLight.intensity = 0;
      }
      if (windowGlowMat) {
        windowGlowMat.color.setHex(0x7aa6d8);
        windowGlowMat.opacity = 0.14;
      }
      if (doorGlassGlowMat) {
        doorGlassGlowMat.color.setHex(0x8fb0d8);
        doorGlassGlowMat.opacity = 0.55;
      }
    }
  }

  function setBlackout(val, instant) {
    blackoutValue = clamp(Number(val) || 0, 0, 1);
    if (canvas) {
      canvas.style.transition = instant ? 'filter 0.35s ease' : '';
      canvas.style.opacity = String(1 - blackoutValue);
    }
    if (renderer) {
      renderer.toneMappingExposure = BASE_EXPOSURE * (1 - blackoutValue * 0.85);
    }
  }

  function setTension(v, instant, duration) {
    var next = clamp(Number(v) || 0, 0, 1);
    tensionTarget = next;
    var isInstant = false;
    var dur = TENSION_DURATION;
    if (typeof instant === 'number' && isFinite(instant)) {
      if (instant <= 0) {
        isInstant = true;
      } else {
        dur = instant;
      }
    } else {
      isInstant = !!instant;
      if (typeof duration === 'number' && isFinite(duration)) {
        if (duration <= 0) {
          isInstant = true;
        } else {
          dur = duration;
        }
      }
    }
    if (reducedMotion || isInstant || !running) {
      tensionCur = next;
      tensionAnim = null;
      applyTensionOverlay();
      applyFov();
      if (isFocused && focusedId === 'call') {
        updateCallCameraPitch(false);
      }
      renderOnce();
      return;
    }
    if (Math.abs(tensionCur - next) < 0.001) {
      tensionCur = next;
      tensionAnim = null;
      applyTensionOverlay();
      applyFov();
      return;
    }
    tensionAnim = {
      startVal: tensionCur,
      endVal: next,
      startTime: activeNowMs(),
      duration: dur
    };
  }

  function setRoomBackLightScale(scale, sec) {
    var target = clamp(Number(scale), 0, 1);
    if (!isFinite(target)) {
      target = 1;
    }
    if (!roomBackLight) {
      roomBackLightScale = target;
      return;
    }
    var dur = Number(sec) || 0;
    if (reducedMotion || dur <= 0 || !running) {
      roomBackLightScale = target;
      roomBackLightAnim = null;
      roomBackLight.intensity = ROOM_BACK_LIGHT_BASE * roomBackLightScale;
      renderOnce();
      return;
    }
    roomBackLightAnim = {
      startVal: roomBackLightScale,
      endVal: target,
      elapsed: 0,
      duration: dur
    };
  }

  function setManCreep(ratio) {
    if (!manGroup || !manDoorPivot) {
      return;
    }
    var r = clamp(Number(ratio) || 0, 0, 1);
    doorAngleCur = DOOR_OPEN_BASE + (DOOR_OPEN_WIDE - DOOR_OPEN_BASE) * r;
    doorAngleStart = doorAngleCur;
    doorAngleTarget = doorAngleCur;
    manDoorPivot.rotation.y = doorAngleCur;
    manGroup.position.set(
      MAN_POS_ROOM.x + (MAN_POS_DOOR.x - MAN_POS_ROOM.x) * r,
      0,
      MAN_POS_ROOM.z + (MAN_POS_DOOR.z - MAN_POS_ROOM.z) * r
    );
    manAnim = null;
    updateManBillboard(0);
    renderOnce();
  }

  function isPointInView(x, y, z, margin) {
    if (!camera || !tmpViewVec || !tmpProjVec) {
      return false;
    }
    camera.updateMatrixWorld();
    tmpViewVec.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
    if (tmpViewVec.z >= -0.05) {
      return false;
    }
    tmpProjVec.set(x, y, z).project(camera);
    return (
      tmpProjVec.z > -1 && tmpProjVec.z < 1 &&
      Math.abs(tmpProjVec.x) <= margin &&
      Math.abs(tmpProjVec.y) <= margin
    );
  }

  function isManVisible() {
    if (!manGroup || !manGroup.visible || !manBill || !manBill.visible || !camera) {
      return false;
    }
    var mx = manGroup.position.x;
    var my = manGroup.position.y;
    var mz = manGroup.position.z;
    return (
      isPointInView(mx, my + 1.55, mz, 0.96) ||
      isPointInView(mx, my + 1.15, mz, 0.96) ||
      isPointInView(mx, my + 0.75, mz, 0.96)
    );
  }

  function isDoorAndManOffscreen() {
    if (!camera || !manGroup) {
      return false;
    }
    var margin = 1.15;
    var pts = [
      [0.35, 0.2, -2.6],
      [1.20, 0.2, -2.6],
      [0.35, 1.95, -2.6],
      [1.20, 1.95, -2.6],
      [0.38 + 0.79 * Math.cos(doorAngleCur), 1.0, -2.62 - 0.79 * Math.sin(doorAngleCur)],
      [manGroup.position.x - 0.34, 0.1, manGroup.position.z],
      [manGroup.position.x + 0.34, 0.1, manGroup.position.z],
      [manGroup.position.x - 0.34, 1.76, manGroup.position.z],
      [manGroup.position.x + 0.34, 1.76, manGroup.position.z],
      [MAN_POS_DOOR.x - 0.34, 0.9, MAN_POS_DOOR.z],
      [MAN_POS_DOOR.x + 0.34, 0.9, MAN_POS_DOOR.z]
    ];
    for (var i = 0; i < pts.length; i++) {
      if (isPointInView(pts[i][0], pts[i][1], pts[i][2], margin)) {
        return false;
      }
    }
    return true;
  }

  function getDoorPan() {
    if (!camera || !tmpViewVec) {
      return 0;
    }
    camera.updateMatrixWorld();
    tmpViewVec.set(0.85, 1.25, -2.60).applyMatrix4(camera.matrixWorldInverse);
    var dist = Math.max(0.001, Math.hypot(tmpViewVec.x, tmpViewVec.z));
    return clamp(tmpViewVec.x / dist, -0.9, 0.9);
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
      updateManBillboard(0);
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
    var realDt = Math.max(0, (now - lastTime) / 1000);
    var dt = Math.min(realDt, 0.05);
    lastTime = now;
    elapsed += dt;

    var tensionChanged = false;
    if (tensionAnim) {
      var tensionElapsed = Math.max(0, (activeNowMs(now) - tensionAnim.startTime) / 1000);
      var tt = tensionAnim.duration > 0 ? clamp(tensionElapsed / tensionAnim.duration, 0, 1) : 1;
      var tk = easeInOutCubic(tt);
      tensionCur = tensionAnim.startVal + (tensionAnim.endVal - tensionAnim.startVal) * tk;
      if (tt >= 1) {
        tensionCur = tensionAnim.endVal;
        tensionAnim = null;
      }
      applyTensionOverlay();
      if (isFocused && focusedId === 'call' && !reducedMotion) {
        applyFov();
      }
      tensionChanged = true;
    }

    if (roomBackLightAnim && roomBackLight) {
      roomBackLightAnim.elapsed += dt;
      var rt = roomBackLightAnim.duration > 0 ? clamp(roomBackLightAnim.elapsed / roomBackLightAnim.duration, 0, 1) : 1;
      var rk = easeInOutCubic(rt);
      roomBackLightScale = roomBackLightAnim.startVal + (roomBackLightAnim.endVal - roomBackLightAnim.startVal) * rk;
      roomBackLight.intensity = ROOM_BACK_LIGHT_BASE * roomBackLightScale;
      if (rt >= 1) {
        roomBackLightScale = roomBackLightAnim.endVal;
        roomBackLightAnim = null;
        roomBackLight.intensity = ROOM_BACK_LIGHT_BASE * roomBackLightScale;
      }
    }

    var manMoved = false;
    if (manAnim && manGroup) {
      manAnim.elapsed += dt;
      var mt = clamp(manAnim.elapsed / manAnim.duration, 0, 1);
      var mk = easeInOutCubic(mt);
      manGroup.position.lerpVectors(manAnim.startPos, manAnim.endPos, mk);
      doorAngleCur = doorAngleStart + (doorAngleTarget - doorAngleStart) * mk;
      manDoorPivot.rotation.y = doorAngleCur;
      manMoved = true;
      if (mt >= 1) {
        manAnim = null;
      }
    }

    if (camAnim && camAnim.kind === 'focus' && focusedId === 'call') {
      var callAnglesAnim = computeAngles(FOCUS_POSES.call.pos, FOCUS_POSES.call.look);
      var animAdjusted = computeCallPitch(camAnim.endPitch, callAnglesAnim.yaw);
      camAnim.endPitch = animAdjusted;
      targetPitch = animAdjusted;
    }

    if (camAnim) {
      var camElapsed = (performance.now() - camAnim.startTime) / 1000;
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
      curYaw = BASE_YAW + Math.sin(swayTime * 0.22) * 0.24;
      curPitch = BASE_PITCH + Math.sin(swayTime * 0.14) * 0.03;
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
          if (manMoved || tensionChanged) {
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
    updateManBillboard(dt);

    if (clockSecondHand) {
      var sec = Math.floor(elapsed) % 60;
      if (sec !== lastClockSec) {
        lastClockSec = sec;
        clockSecondHand.rotation.z = -(sec / 60) * Math.PI * 2;
      }
    }

    if (policeActive && policeWindowLight && policeDoorLight) {
      if (reducedMotion) {
        policeWindowLight.color.setHex(0x2970eb);
        policeWindowLight.intensity = 1.4;
        policeDoorLight.color.copy(policeBlue).lerp(policeRed, 0.35);
        policeDoorLight.intensity = 0.9;
        if (windowGlowMat) {
          windowGlowMat.color.setHex(0x2970eb);
          windowGlowMat.opacity = 0.42;
        }
        if (doorGlassGlowMat) {
          doorGlassGlowMat.color.copy(policeBlue).lerp(policeRed, 0.35);
          doorGlassGlowMat.opacity = 0.62;
        }
      } else {
        policeTime += dt;
        var p = (policeTime / 1.6) * Math.PI * 2;
        // 1.6초 주기 부드러운 보간 (파랑이 주, 빨강은 보조)
        var winRedRaw = (Math.sin(p - Math.PI * 0.5) + 1) * 0.5;
        var winRedMix = Math.pow(winRedRaw, 2.2) * 0.65;
        var winPulse = 0.5 + 0.5 * Math.cos(p * 2);

        var doorRedRaw = (Math.sin(p + Math.PI * 0.5) + 1) * 0.5;
        var doorRedMix = Math.pow(doorRedRaw, 2.2) * 0.65;
        var doorPulse = 0.5 + 0.5 * Math.cos(p * 2 + Math.PI);

        policeWinColor.lerpColors(policeBlue, policeRed, winRedMix);
        policeDoorColor.lerpColors(policeBlue, policeRed, doorRedMix);

        policeWindowLight.color.copy(policeWinColor);
        policeWindowLight.intensity = 0.7 + winPulse * 1.2;
        policeDoorLight.color.copy(policeDoorColor);
        policeDoorLight.intensity = 0.5 + doorPulse * 1.0;

        if (windowGlowMat) {
          windowGlowMat.color.copy(policeWinColor);
          windowGlowMat.opacity = 0.24 + winPulse * 0.26;
        }
        if (doorGlassGlowMat) {
          doorGlassGlowMat.color.copy(policeDoorColor);
          doorGlassGlowMat.opacity = 0.44 + doorPulse * 0.26;
        }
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

  function playMan(motionName) {
    if (!manAct || manSwap || !manGroup || !manGroup.visible) {
      return false;
    }
    var ok = manAct.play(motionName);
    if (ok) {
      updateManBillboard(0);
      renderOnce();
    }
    return ok;
  }

  function setManLoop(loopName) {
    if (!manAct) {
      return;
    }
    var loops = (typeof STORY !== 'undefined' && STORY && STORY.manAct && STORY.manAct.loops) || {};
    if (!Object.prototype.hasOwnProperty.call(loops, loopName)) {
      return;
    }
    manLoopCur = loopName;
    manLoopTarget = loopName;
    manSwap = null;
    if (manMat) {
      manMat.color.setScalar(1);
    }
    manAct.setLoop(loopName);
    updateManBillboard(0);
    renderOnce();
  }

  function manAction() {
    if (!manAct || !manGroup || !manGroup.visible || !manBill || !manBill.visible || manSwap) {
      return null;
    }
    return manAct.currentAction();
  }

  function getManState() {
    return manState;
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
    pickMan: pickMan,
    screenPosition: screenPosition,
    setMan: setMan,
    resetManAct: resetManAct,
    playMan: playMan,
    setManLoop: setManLoop,
    manAction: manAction,
    setManCreep: setManCreep,
    isManVisible: isManVisible,
    isDoorAndManOffscreen: isDoorAndManOffscreen,
    getDoorPan: getDoorPan,
    getManState: getManState,
    setTension: setTension,
    setRoomBackLightScale: setRoomBackLightScale,
    setPolice: setPolice,
    setBlackout: setBlackout,
    setIdleSway: setIdleSway,
    setOnFrame: setOnFrame,
    setCallSafeArea: setCallSafeArea
  };
})();

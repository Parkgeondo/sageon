var App = (function () {
  'use strict';

  var els = {};
  var hotspotButtons = {};
  var exploreBarTop = Infinity;
  var HOTSPOT_TAG_HALF_HEIGHT = 18;
  var phase = 'cover';
  var soundOn = true;
  var startedOnce = false;
  var hasDragged = false;
  var runToken = 0;
  var activeTimers = new Set();

  var cluesFound = [];
  var inspectedItems = [];
  var toastTimer = null;

  var typeState = {
    fullText: '',
    index: 0,
    timer: null,
    onDone: null
  };
  var dialogueQueue = [];
  var dialogueQueueIndex = 0;
  var dialogueOnFinish = null;
  var dialogueChoicesEnabled = false;
  var dialogueLockedAdvance = false;

  var pointerState = {
    active: false,
    id: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    dragged: false,
    hotspotId: null
  };
  var suppressHotspotClickUntil = 0;

  var audioCtx = null;
  var audioCtxOp = null;
  var audioCtxOpSeq = 0;
  var sfxBuffers = {};
  var sfxDecodeStarted = false;
  var ambientEntry = null;
  var activeSfxNodes = new Set();
  var voiceAudio = null;
  var voiceTimer = null;
  var voiceSession = null;
  var pendingVisibleAdvance = null;

  var waitAutoTimer = null;
  var roadAutoCloseTimer = null;
  var roadLineActive = false;
  var roadLineTypedDone = false;
  var roadLineTypedAt = 0;
  var waitActive = false;
  var pendingAutoLight = false;
  var policeLit = false;
  var policeArrived = false;
  var callManNearLocked = false;
  var callManPose = 'room';
  var gameOverState = null;
  var suppressChoiceClickUntil = 0;

  var endingIndex = 0;
  var endingTimer = null;
  var endingBlackoutTimer = null;

  var appHidden = !!document.hidden;
  var appHiddenAt = appHidden ? performance.now() : 0;
  var hiddenAccumMs = 0;

  var reducedMotion = false;
  var flashActive = false;
  var flashTimer = null;
  var menuSignals = MenuSignals.create(window);

  function cacheElements() {
    els.app = document.getElementById('app');
    els.viewport = document.getElementById('viewport-wrap');
    els.canvas = document.getElementById('room-canvas');
    els.sceneFlash = document.getElementById('scene-flash');
    els.hotspots = document.getElementById('hotspots');
    els.webglError = document.getElementById('webgl-error');
    els.webglErrorText = document.getElementById('webgl-error-text');
    els.btnErrorMenu = document.getElementById('btn-error-menu');
    els.topbar = document.getElementById('topbar');
    els.btnSound = document.getElementById('btn-sound');
    els.btnQuit = document.getElementById('btn-quit');
    els.toast = document.getElementById('toast');

    els.cover = document.getElementById('cover');
    els.coverKicker = document.getElementById('cover-kicker');
    els.coverTitle = document.getElementById('cover-title');
    els.coverLead = document.getElementById('cover-lead');
    els.btnStart = document.getElementById('btn-start');
    els.btnCoverMenu = document.getElementById('btn-cover-menu');
    els.coverFootnote = document.getElementById('cover-footnote');

    els.exploreBar = document.getElementById('explore-bar');
    els.exploreHint = document.getElementById('explore-hint');
    els.btnClues = document.getElementById('btn-clues');

    els.dialogue = document.getElementById('dialogue');
    els.dialogueBox = document.getElementById('dialogue-box');
    els.dialogueSpeaker = document.getElementById('dialogue-speaker');
    els.dialogueText = document.getElementById('dialogue-text');
    els.dialogueNext = document.getElementById('dialogue-next');
    els.choiceList = document.getElementById('choice-list');

    els.clueDrawer = document.getElementById('clue-drawer');
    els.clueDrawerTitle = document.getElementById('clue-drawer-title');
    els.clueDrawerList = document.getElementById('clue-drawer-list');
    els.btnCluesClose = document.getElementById('btn-clues-close');

    els.gameoverScreen = document.getElementById('gameover-screen');
    els.gameoverTitle = document.getElementById('gameover-title');
    els.gameoverReason = document.getElementById('gameover-reason');
    els.gameoverHint = document.getElementById('gameover-hint');
    els.gameoverNote = document.getElementById('gameover-note');
    els.btnGameoverRetry = document.getElementById('btn-gameover-retry');
    els.btnGameoverRestart = document.getElementById('btn-gameover-restart');

    els.endingScreen = document.getElementById('ending-screen');
    els.endingText = document.getElementById('ending-text');

    els.caseScreen = document.getElementById('case-screen');
    els.caseTitle = document.getElementById('case-title');
    els.caseLines = document.getElementById('case-lines');
    els.caseSource = document.getElementById('case-source');
    els.btnCaseNext = document.getElementById('btn-case-next');

    els.pointsScreen = document.getElementById('points-screen');
    els.pointsTitle = document.getElementById('points-title');
    els.pointsList = document.getElementById('points-list');
    els.btnPointsNext = document.getElementById('btn-points-next');

    els.finalScreen = document.getElementById('final-screen');
    els.finalLabel = document.getElementById('final-label');
    els.finalHeadline = document.getElementById('final-headline');
    els.finalLines = document.getElementById('final-lines');
    els.finalPhoto = document.getElementById('final-photo');
    els.finalPhotoImg = document.getElementById('final-photo-img');
    els.finalNoteRow = document.getElementById('final-note-row');
    els.finalLearnedNote = document.getElementById('final-learned-note');
    els.finalStamp = document.getElementById('final-stamp');
    els.btnRestart = document.getElementById('btn-restart');
    els.btnFinalMenu = document.getElementById('btn-final-menu');
  }

  function updateEmbeddedMenuUi() {
    var embedded = menuSignals.opened;
    if (els.btnCoverMenu) {
      els.btnCoverMenu.hidden = !embedded;
    }
    if (els.btnFinalMenu) {
      els.btnFinalMenu.hidden = !embedded;
    }
    if (els.btnErrorMenu) {
      els.btnErrorMenu.hidden = !embedded;
    }
    if (els.finalNoteRow) {
      els.finalNoteRow.hidden = !embedded;
    }
    if (els.finalLearnedNote) {
      els.finalLearnedNote.hidden = !embedded;
    }
    if (els.finalStamp) {
      els.finalStamp.hidden = !embedded;
    }
  }

  function clearSceneFlash() {
    if (flashTimer) {
      window.clearTimeout(flashTimer);
      flashTimer = null;
    }
    flashActive = false;
    if (els.sceneFlash) {
      els.sceneFlash.classList.remove('is-flashing');
    }
  }

  function flashScene() {
    if (reducedMotion || flashActive || !els.sceneFlash) {
      return;
    }
    flashActive = true;
    els.sceneFlash.classList.remove('is-flashing');
    void els.sceneFlash.offsetWidth;
    els.sceneFlash.classList.add('is-flashing');
    flashTimer = window.setTimeout(function () {
      flashTimer = null;
      flashActive = false;
      if (els.sceneFlash) {
        els.sceneFlash.classList.remove('is-flashing');
      }
    }, 450);
  }

  function renderClueBags() {
    if (!els.btnClues) {
      return;
    }
    els.btnClues.innerHTML = '';
    var foundTitles = [];
    for (var i = 0; i < STORY.clueOrder.length; i++) {
      var id = STORY.clueOrder[i];
      var clue = STORY.clues[id];
      var bag = document.createElement('span');
      bag.setAttribute('aria-hidden', 'true');
      if (hasClue(id) && clue) {
        bag.className = 'clue-bag';
        var img = document.createElement('img');
        img.className = 'clue-bag-img';
        img.src = 'assets/clue_' + id + '.jpg';
        img.alt = '';
        var title = document.createElement('span');
        title.className = 'clue-bag-title';
        title.textContent = clue.title;
        bag.appendChild(img);
        bag.appendChild(title);
        foundTitles.push(clue.title);
      } else {
        bag.className = 'clue-bag clue-bag--empty';
        var emptyText = document.createElement('span');
        emptyText.className = 'clue-bag-empty';
        emptyText.textContent = '비어 있음';
        bag.appendChild(emptyText);
      }
      els.btnClues.appendChild(bag);
    }
    var label = foundTitles.length > 0
      ? STORY.ui.cluesButton + ', ' + foundTitles.join(', ')
      : STORY.ui.cluesButton;
    els.btnClues.setAttribute('aria-label', label);
    if (els.exploreBar && !els.exploreBar.hidden) {
      updateExploreBarBounds();
    }
  }

  function setupFinalPhoto() {
    if (!els.finalPhoto || !els.finalPhotoImg) {
      return;
    }
    els.finalPhotoImg.addEventListener('error', function () {
      els.finalPhoto.hidden = true;
    });
    els.finalPhotoImg.src = 'cover.jpg';
  }

  function goToParentMenu() {
    if (!menuSignals.opened) {
      return;
    }
    clearSceneFlash();
    if (els.app) {
      els.app.classList.remove('is-deciding');
    }
    bumpToken();
    stopAllSound();
    Room.stop();
    menuSignals.back();
  }

  function updateCallSafeArea(immediate) {
    if (!els.canvas || typeof Room.setCallSafeArea !== 'function') {
      return;
    }
    var canvasRect = els.canvas.getBoundingClientRect();
    var h = canvasRect.height || window.innerHeight;
    var top = 16;
    if (els.topbar && !els.topbar.hidden) {
      var topRect = els.topbar.getBoundingClientRect();
      if (topRect.height > 0) {
        top = Math.max(0, topRect.bottom - canvasRect.top + 8);
      }
    }
    var bottom = h;
    if (els.dialogue && !els.dialogue.hidden) {
      var dlgRect = els.dialogue.getBoundingClientRect();
      if (dlgRect.height > 0) {
        bottom = Math.max(0, dlgRect.top - canvasRect.top - 8);
      }
    }
    Room.setCallSafeArea(top, bottom, immediate);
  }

  function applyStaticCopy() {
    els.coverKicker.textContent = STORY.cover.kicker;
    els.coverTitle.textContent = STORY.cover.title;
    els.coverLead.textContent = STORY.cover.lead;
    els.btnStart.textContent = STORY.cover.startButton;
    els.btnCoverMenu.textContent = STORY.ui.menuButton;
    els.coverFootnote.textContent = STORY.cover.footnote;
    els.webglErrorText.textContent = STORY.ui.webglError;
    els.btnErrorMenu.textContent = STORY.ui.menuButton;
    els.btnQuit.textContent = STORY.ui.quit;
    renderClueBags();
    els.clueDrawerTitle.textContent = STORY.ui.cluesTitle;
    els.btnCluesClose.textContent = STORY.ui.cluesClose;
    els.gameoverTitle.textContent = STORY.gameOver.title;
    els.gameoverHint.textContent = STORY.gameOver.hint;
    els.gameoverNote.textContent = STORY.gameOver.note;
    els.btnGameoverRetry.textContent = STORY.gameOver.retryButton;
    els.btnGameoverRestart.textContent = STORY.gameOver.restartButton;

    els.caseTitle.textContent = STORY.realCase.title;
    els.caseLines.innerHTML = '';
    for (var c = 0; c < STORY.realCase.lines.length; c++) {
      var cp = document.createElement('p');
      cp.textContent = STORY.realCase.lines[c];
      els.caseLines.appendChild(cp);
    }
    els.caseSource.textContent = STORY.realCase.source;
    els.btnCaseNext.textContent = STORY.realCase.nextButton;

    els.pointsTitle.textContent = STORY.keyPoints.title;
    els.pointsList.innerHTML = '';
    for (var p = 0; p < STORY.keyPoints.points.length; p++) {
      var pt = STORY.keyPoints.points[p];
      var pli = document.createElement('li');
      pli.className = 'point-item';

      var numSpan = document.createElement('span');
      numSpan.className = 'point-num';
      numSpan.setAttribute('aria-hidden', 'true');
      numSpan.textContent = String(p + 1);

      var bodyDiv = document.createElement('div');
      bodyDiv.className = 'point-body';

      var ptTitle = document.createElement('p');
      ptTitle.className = 'point-title';
      ptTitle.textContent = pt.title;

      var ptText = document.createElement('p');
      ptText.className = 'point-text';
      ptText.textContent = pt.text;

      bodyDiv.appendChild(ptTitle);
      bodyDiv.appendChild(ptText);
      pli.appendChild(numSpan);
      pli.appendChild(bodyDiv);
      els.pointsList.appendChild(pli);
    }
    els.btnPointsNext.textContent = STORY.keyPoints.nextButton;

    els.finalLabel.textContent = STORY.finalCard.label;
    els.finalHeadline.textContent = STORY.finalCard.headline;
    els.finalLearnedNote.textContent = STORY.finalCard.learnedNote;
    els.btnRestart.textContent = STORY.finalCard.restartButton;
    els.btnFinalMenu.textContent = STORY.ui.menuButton;

    els.finalLines.innerHTML = '';
    for (var i = 0; i < STORY.finalCard.lines.length; i++) {
      var li = document.createElement('li');
      li.textContent = STORY.finalCard.lines[i];
      els.finalLines.appendChild(li);
    }
    updateSoundButton();
    updateEmbeddedMenuUi();
  }

  function readReducedMotion() {
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotion = !!mq.matches;
      var onChange = function (e) {
        reducedMotion = !!e.matches;
        if (reducedMotion) {
          clearSceneFlash();
        }
      };
      if (mq.addEventListener) {
        mq.addEventListener('change', onChange);
      } else if (mq.addListener) {
        mq.addListener(onChange);
      }
    }
  }

  function armTimerEntry(entry) {
    entry.paused = false;
    entry.dueAt = performance.now() + entry.remaining;
    entry.id = window.setTimeout(function () {
      entry.id = 0;
      activeTimers.delete(entry);
      if (entry.cancelled || entry.token !== runToken) {
        return;
      }
      entry.fn();
    }, entry.remaining);
  }

  function cancelTimer(entry) {
    if (!entry) {
      return null;
    }
    entry.cancelled = true;
    if (entry.id) {
      window.clearTimeout(entry.id);
      entry.id = 0;
    }
    activeTimers.delete(entry);
    return null;
  }

  function safeTimeout(fn, ms, token) {
    var expected = token === undefined ? runToken : token;
    var entry = {
      id: 0,
      fn: fn,
      token: expected,
      remaining: Math.max(0, Number(ms) || 0),
      dueAt: 0,
      paused: false,
      cancelled: false
    };
    activeTimers.add(entry);
    if (document.hidden) {
      entry.paused = true;
    } else {
      armTimerEntry(entry);
    }
    return entry;
  }

  function activeNow() {
    var base = (appHidden && appHiddenAt > 0) ? appHiddenAt : performance.now();
    return base - hiddenAccumMs;
  }

  function pauseAllTimers(nowMs) {
    activeTimers.forEach(function (entry) {
      if (entry.cancelled || entry.paused) {
        return;
      }
      if (entry.id) {
        window.clearTimeout(entry.id);
        entry.id = 0;
      }
      entry.remaining = Math.max(0, entry.dueAt - nowMs);
      entry.paused = true;
    });
  }

  function resumeAllTimers() {
    var entries = Array.from(activeTimers);
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      if (entry.cancelled || !entry.paused) {
        continue;
      }
      if (entry.token !== runToken) {
        entry.cancelled = true;
        activeTimers.delete(entry);
        continue;
      }
      armTimerEntry(entry);
    }
  }

  function clearAllTimers() {
    activeTimers.forEach(function (entry) {
      entry.cancelled = true;
      if (entry.id) {
        window.clearTimeout(entry.id);
        entry.id = 0;
      }
    });
    activeTimers.clear();
    stopTypewriter();
    toastTimer = null;
    waitAutoTimer = null;
    roadAutoCloseTimer = null;
    voiceTimer = null;
    endingTimer = null;
    endingBlackoutTimer = null;
  }

  function bumpToken() {
    runToken += 1;
    pendingVisibleAdvance = null;
    clearAllTimers();
    stopVoice(false);
    stopAllSfx(false);
    return runToken;
  }

  // ---- 오디오 ----
  function wantsAudioContextRunning() {
    return !!(soundOn && startedOnce && !document.hidden && phase !== 'cover' && phase !== 'final');
  }

  function syncAudioContext(fromGesture) {
    if (!audioCtx || audioCtx.state === 'closed') {
      return;
    }
    var wantRunning = wantsAudioContextRunning();
    var state = audioCtx.state;
    var targetOp = null;
    if (wantRunning) {
      if (state === 'suspended' || state === 'interrupted') {
        targetOp = 'resume';
      }
    } else if (state === 'running') {
      targetOp = 'suspend';
    }

    if (audioCtxOp) {
      if (audioCtxOp.kind === 'suspend') {
        return;
      }
      if (audioCtxOp.kind === 'resume' && wantRunning && !fromGesture) {
        return;
      }
      if (audioCtxOp.kind === 'resume' && !wantRunning && !targetOp) {
        return;
      }
    }

    if (!targetOp) {
      return;
    }

    var opId = ++audioCtxOpSeq;
    audioCtxOp = { kind: targetOp, id: opId };

    var settled = false;
    var onSettled = function () {
      if (settled) {
        return;
      }
      settled = true;
      if (audioCtxOp && audioCtxOp.id === opId) {
        audioCtxOp = null;
      }
      if (!audioCtx || audioCtx.state === 'closed') {
        return;
      }
      var wantNow = wantsAudioContextRunning();
      var curState = audioCtx.state;
      var needsResume = wantNow && (curState === 'suspended' || curState === 'interrupted');
      var needsSuspend = !wantNow && curState === 'running';
      if ((needsResume && targetOp !== 'resume') || (needsSuspend && targetOp !== 'suspend')) {
        syncAudioContext();
      }
    };

    try {
      var p = targetOp === 'resume' ? audioCtx.resume() : audioCtx.suspend();
      if (p && typeof p.then === 'function') {
        p.then(onSettled, onSettled);
      } else {
        onSettled();
      }
    } catch (err) {
      onSettled();
    }
  }

  function ensureAudioContext(fromGesture) {
    if (!startedOnce) {
      return null;
    }
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        try {
          audioCtx = new Ctx();
        } catch (err) {
          audioCtx = null;
        }
      }
    }
    syncAudioContext(fromGesture);
    return audioCtx;
  }

  function base64DataUrlToArrayBuffer(dataUrl) {
    if (typeof dataUrl !== 'string') {
      return null;
    }
    var commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) {
      return null;
    }
    var bin = window.atob(dataUrl.slice(commaIdx + 1));
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes.buffer;
  }

  function decodeAudioBuffer(ctx, arrayBuffer) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      var done = function (buf) {
        if (!settled) {
          settled = true;
          resolve(buf);
        }
      };
      var fail = function (err) {
        if (!settled) {
          settled = true;
          reject(err);
        }
      };
      try {
        var res = ctx.decodeAudioData(arrayBuffer, done, fail);
        if (res && typeof res.then === 'function') {
          res.then(done, fail);
        }
      } catch (err) {
        fail(err);
      }
    });
  }

  function ensureSfxDecoded() {
    if (sfxDecodeStarted || !startedOnce) {
      return;
    }
    if (typeof SFX === 'undefined' || !SFX) {
      sfxDecodeStarted = true;
      return;
    }
    var ctx = ensureAudioContext();
    if (!ctx || !ctx.decodeAudioData) {
      return;
    }
    sfxDecodeStarted = true;
    var keys = ['night', 'steps', 'car', 'tension'];
    for (var i = 0; i < keys.length; i++) {
      (function (key) {
        var src = SFX[key];
        if (!src) {
          return;
        }
        var ab = null;
        try {
          ab = base64DataUrlToArrayBuffer(src);
        } catch (err) {
          ab = null;
        }
        if (!ab) {
          return;
        }
        decodeAudioBuffer(ctx, ab).then(function (buf) {
          if (!buf) {
            return;
          }
          sfxBuffers[key] = buf;
          if (key === 'night' && !ambientEntry && wantsAudioContextRunning()) {
            startAmbient();
          }
        }).catch(function () {});
      })(keys[i]);
    }
  }

  function registerSfxNode(srcNode, gainNode, isAmbient) {
    var entry = { src: srcNode, gain: gainNode, ambient: !!isAmbient };
    activeSfxNodes.add(entry);
    srcNode.onended = function () {
      activeSfxNodes.delete(entry);
      if (ambientEntry === entry) {
        ambientEntry = null;
      }
      try {
        srcNode.disconnect();
      } catch (err) {}
      try {
        gainNode.disconnect();
      } catch (err) {}
    };
    return entry;
  }

  function stopAmbient() {
    if (!ambientEntry) {
      return;
    }
    var entry = ambientEntry;
    ambientEntry = null;
    activeSfxNodes.delete(entry);
    try {
      entry.src.onended = null;
      entry.src.stop();
    } catch (err) {}
    try {
      entry.src.disconnect();
    } catch (err) {}
    try {
      entry.gain.disconnect();
    } catch (err) {}
  }

  function startAmbient() {
    stopAmbient();
    if (!wantsAudioContextRunning()) {
      return;
    }
    var buf = sfxBuffers.night;
    if (!buf) {
      ensureSfxDecoded();
      return;
    }
    var ctx = ensureAudioContext();
    if (!ctx) {
      return;
    }
    try {
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      var hasMargin = buf.duration > 0.2;
      if (hasMargin) {
        src.loopStart = 0.05;
        src.loopEnd = buf.duration - 0.05;
      }
      var gain = ctx.createGain();
      var now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.8, now + 1.2);
      src.connect(gain);
      gain.connect(ctx.destination);
      ambientEntry = registerSfxNode(src, gain, true);
      src.start(now, hasMargin ? 0.05 : 0);
    } catch (err) {
      stopAmbient();
    }
  }

  function stopAllSfx(includeAmbient) {
    var entries = Array.from(activeSfxNodes);
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      if (!includeAmbient && entry.ambient) {
        continue;
      }
      activeSfxNodes.delete(entry);
      if (ambientEntry === entry) {
        ambientEntry = null;
      }
      try {
        entry.src.onended = null;
        entry.src.stop();
      } catch (err) {}
      try {
        entry.src.disconnect();
      } catch (err) {}
      try {
        entry.gain.disconnect();
      } catch (err) {}
    }
  }

  function playSfx(key, gainVal) {
    if (!soundOn || !startedOnce || document.hidden) {
      return;
    }
    var buf = sfxBuffers[key];
    if (!buf) {
      return;
    }
    var ctx = ensureAudioContext();
    if (!ctx) {
      return;
    }
    try {
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var gain = ctx.createGain();
      gain.gain.value = typeof gainVal === 'number' ? gainVal : 1;
      src.connect(gain);
      gain.connect(ctx.destination);
      registerSfxNode(src, gain, false);
      src.start();
    } catch (err) {}
  }

  function playDialTonePair(token) {
    if (!soundOn || !startedOnce || document.hidden) {
      return Promise.resolve();
    }
    var ctx = ensureAudioContext();
    if (!ctx) {
      return new Promise(function (resolve) {
        safeTimeout(resolve, 650, token);
      });
    }
    try {
      var now = ctx.currentTime;
      [0, 0.72].forEach(function (offset) {
        [440, 480].forEach(function (freq) {
          var osc = ctx.createOscillator();
          var g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + offset);
          g.gain.setValueAtTime(0.0001, now + offset);
          g.gain.linearRampToValueAtTime(0.035, now + offset + 0.03);
          g.gain.setValueAtTime(0.035, now + offset + 0.36);
          g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.42);
          osc.connect(g);
          g.connect(ctx.destination);
          registerSfxNode(osc, g, false);
          osc.start(now + offset);
          osc.stop(now + offset + 0.44);
        });
      });
    } catch (err) {}
    return new Promise(function (resolve) {
      safeTimeout(resolve, 1250, token);
    });
  }

  function playCallDisconnectTone() {
    if (!soundOn || !startedOnce || document.hidden) {
      return;
    }
    var ctx = ensureAudioContext();
    if (!ctx) {
      return;
    }
    try {
      var now = ctx.currentTime;
      var offsets = [0, 0.5, 1.0];
      for (var i = 0; i < offsets.length; i++) {
        var t = now + offsets[i];
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(480, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.035, t + 0.015);
        g.gain.setValueAtTime(0.035, t + 0.22);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        osc.connect(g);
        g.connect(ctx.destination);
        registerSfxNode(osc, g, false);
        osc.start(t);
        osc.stop(t + 0.26);
      }
    } catch (err) {}
  }

  // 짧은 차 문 닫는 소리 (Web Audio 합성)
  function playCarDoorClose() {
    if (!soundOn || !startedOnce || document.hidden) {
      return;
    }
    var ctx = ensureAudioContext();
    if (!ctx) {
      return;
    }
    try {
      var now = ctx.currentTime;

      // 저음 묵직한 충격
      var thud = ctx.createOscillator();
      var thudGain = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(118, now);
      thud.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      thudGain.gain.setValueAtTime(0.0001, now);
      thudGain.gain.linearRampToValueAtTime(0.24, now + 0.01);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      thud.connect(thudGain);
      thudGain.connect(ctx.destination);
      registerSfxNode(thud, thudGain, false);
      thud.start(now);
      thud.stop(now + 0.24);

      // 감쇠 노이즈 (문틀 밀폐음)
      var nLen = Math.floor(ctx.sampleRate * 0.14);
      var nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      var nData = nBuf.getChannelData(0);
      for (var i = 0; i < nLen; i++) {
        nData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.04));
      }
      var nSrc = ctx.createBufferSource();
      nSrc.buffer = nBuf;
      var nFilter = ctx.createBiquadFilter();
      nFilter.type = 'lowpass';
      nFilter.frequency.setValueAtTime(420, now);
      var nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.16, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      nSrc.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(ctx.destination);
      registerSfxNode(nSrc, nGain, false);
      nSrc.start(now);

      // 작은 걸쇠 딸깍
      var latch = ctx.createOscillator();
      var latchGain = ctx.createGain();
      latch.type = 'triangle';
      latch.frequency.setValueAtTime(860, now + 0.04);
      latch.frequency.exponentialRampToValueAtTime(340, now + 0.075);
      latchGain.gain.setValueAtTime(0.0001, now + 0.04);
      latchGain.gain.linearRampToValueAtTime(0.045, now + 0.046);
      latchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      latch.connect(latchGain);
      latchGain.connect(ctx.destination);
      registerSfxNode(latch, latchGain, false);
      latch.start(now + 0.04);
      latch.stop(now + 0.09);
    } catch (err) {}
  }

  function releaseVoiceAudio(audio) {
    if (!audio) {
      return;
    }
    try {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    } catch (err) {}
  }

  function stopVoice(notifyDone) {
    var session = voiceSession;
    voiceSession = null;
    voiceTimer = cancelTimer(voiceTimer);
    if (voiceAudio) {
      releaseVoiceAudio(voiceAudio);
      voiceAudio = null;
    }
    if (session && session.audio) {
      releaseVoiceAudio(session.audio);
      session.audio = null;
    }
    if (notifyDone && session && !session.done && session.token === runToken) {
      session.done = true;
      if (session.onDone) {
        session.onDone();
      }
    }
  }

  function getTextFallbackMs(text) {
    var len = text ? String(text).length : 0;
    return Math.max(1800, len * 90);
  }

  function requestVoicePlay(session) {
    if (!session || !session.audio || session.done || session.muted || session.audioFailed || session.token !== runToken || voiceSession !== session) {
      return;
    }
    var audio = session.audio;
    var reqId = (session.playId || 0) + 1;
    session.playId = reqId;
    try {
      var p = audio.play();
      if (p && p.catch) {
        p.catch(function () {
          if (
            session.playId !== reqId ||
            session.done ||
            session.muted ||
            session.audioPausedByHide ||
            document.hidden ||
            !soundOn ||
            session.token !== runToken ||
            voiceSession !== session ||
            session.audio !== audio
          ) {
            return;
          }
          session.audioFailed = true;
          session.fallbackWithRemaining();
        });
      }
    } catch (err) {
      if (
        session.playId !== reqId ||
        session.done ||
        session.muted ||
        session.audioPausedByHide ||
        document.hidden ||
        !soundOn ||
        session.token !== runToken ||
        voiceSession !== session ||
        session.audio !== audio
      ) {
        return;
      }
      session.audioFailed = true;
      session.fallbackWithRemaining();
    }
  }

  function startVoiceAudio(session) {
    if (session.done || session.muted || session.audioFailed || session.token !== runToken || voiceSession !== session) {
      return;
    }
    if (!soundOn || !startedOnce || document.hidden || !session.src) {
      return;
    }
    try {
      var audio = new Audio(session.src);
      audio.preload = 'auto';
      session.audio = audio;
      session.audioPausedByHide = false;
      voiceAudio = audio;

      session.armTimer(Math.max(7000, session.fallbackMs + 1500));
      audio.addEventListener('loadedmetadata', function () {
        if (session.done || session.muted || session.audioFailed || session.token !== runToken || voiceSession !== session) {
          return;
        }
        if (isFinite(audio.duration) && audio.duration > 0) {
          session.armTimer(Math.ceil((audio.duration + 1.5) * 1000));
        }
      }, { once: true });
      audio.addEventListener('ended', session.finish, { once: true });
      audio.addEventListener('error', function () {
        if (session.done || session.muted || session.token !== runToken || voiceSession !== session) {
          return;
        }
        session.audioFailed = true;
        session.audioPausedByHide = false;
        if (session.audio === audio) {
          session.audio = null;
        }
        if (voiceAudio === audio) {
          voiceAudio = null;
        }
        releaseVoiceAudio(audio);
        session.fallbackWithRemaining();
      }, { once: true });

      requestVoicePlay(session);
    } catch (err) {
      session.audio = null;
      session.audioFailed = true;
      session.fallbackWithRemaining();
    }
  }

  function playVoice(src, token, onDone, text) {
    stopVoice(false);
    var startedAt = activeNow();
    var fallbackMs = getTextFallbackMs(text);
    var session = {
      token: token,
      src: src || '',
      onDone: onDone || null,
      done: false,
      muted: false,
      audio: null,
      playId: 0,
      audioPausedByHide: false,
      audioFailed: false,
      startedAt: startedAt,
      fallbackMs: fallbackMs,
      armTimer: null,
      finish: null,
      fallbackWithRemaining: null
    };
    voiceSession = session;
    session.finish = function () {
      if (session.done || token !== runToken || voiceSession !== session) {
        return;
      }
      session.done = true;
      stopVoice(false);
      if (session.onDone) {
        session.onDone();
      }
    };
    session.armTimer = function (ms) {
      voiceTimer = cancelTimer(voiceTimer);
      voiceTimer = safeTimeout(session.finish, ms, token);
    };
    session.fallbackWithRemaining = function () {
      if (session.done || token !== runToken || voiceSession !== session) {
        return;
      }
      var remaining = Math.max(0, session.fallbackMs - (activeNow() - session.startedAt));
      session.armTimer(remaining);
    };

    if (!soundOn || !startedOnce || !session.src) {
      session.muted = true;
      session.armTimer(fallbackMs);
      return session.finish;
    }

    if (document.hidden) {
      session.armTimer(fallbackMs);
      return session.finish;
    }

    startVoiceAudio(session);
    return session.finish;
  }

  function muteActiveVoice() {
    var session = voiceSession;
    if (!session || session.done || session.token !== runToken) {
      return;
    }
    session.muted = true;
    session.audioPausedByHide = false;
    if (session.audio) {
      releaseVoiceAudio(session.audio);
      session.audio = null;
    }
    if (voiceAudio) {
      releaseVoiceAudio(voiceAudio);
      voiceAudio = null;
    }
    session.fallbackWithRemaining();
  }

  function pauseSoundForHide() {
    var session = voiceSession;
    if (session && !session.done && session.audio && !session.muted) {
      session.audioPausedByHide = true;
      session.playId = (session.playId || 0) + 1;
      try {
        session.audio.pause();
      } catch (err) {}
    }
    syncAudioContext();
  }

  function resumeSoundAfterHide() {
    if (!wantsAudioContextRunning()) {
      syncAudioContext();
      return;
    }
    ensureAudioContext();
    ensureSfxDecoded();
    if (!ambientEntry) {
      startAmbient();
    }
    var session = voiceSession;
    if (!session || session.done || session.token !== runToken || session.muted || session.audioFailed) {
      return;
    }
    if (session.audio && session.audioPausedByHide) {
      var audio = session.audio;
      session.audioPausedByHide = false;
      if (audio.ended) {
        session.finish();
        return;
      }
      if (isFinite(audio.duration) && audio.duration > 0) {
        var remainMs = Math.max(1000, Math.ceil((audio.duration - audio.currentTime + 1.5) * 1000));
        session.armTimer(remainMs);
      }
      requestVoicePlay(session);
    } else if (!session.audio && session.src) {
      startVoiceAudio(session);
    }
  }

  function playDialogueWithVoice(speaker, text, audioSrc, token, opts) {
    var options = opts || {};
    var typedDone = false;
    var voiceDone = false;
    var typedAt = 0;
    var advanced = false;
    var tryAdvance = function () {
      if (advanced || !typedDone || !voiceDone || token !== runToken) {
        return;
      }
      if (!options.onAdvance) {
        return;
      }
      advanced = true;
      var elapsedSinceTyped = activeNow() - typedAt;
      var delay = Math.max(options.afterVoiceMs || 300, 1200 - elapsedSinceTyped);
      safeTimeout(function () {
        if (token !== runToken) {
          return;
        }
        if (document.hidden) {
          pendingVisibleAdvance = { token: token, fn: options.onAdvance };
          return;
        }
        options.onAdvance();
      }, delay, token);
    };
    showDialogueSingle(speaker, text, {
      showNext: !!options.showNext,
      lockAdvance: options.lockAdvance !== false,
      onTyped: function () {
        typedDone = true;
        typedAt = activeNow();
        tryAdvance();
      }
    });
    playVoice(audioSrc, token, function () {
      voiceDone = true;
      tryAdvance();
    }, text);
  }

  function stopAllSound() {
    stopVoice(false);
    stopAllSfx(true);
    stopAmbient();
    syncAudioContext();
  }

  function updateSoundButton() {
    els.btnSound.textContent = soundOn ? STORY.ui.soundOn : STORY.ui.soundOff;
    els.btnSound.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
  }

  function toggleSound() {
    soundOn = !soundOn;
    updateSoundButton();
    if (!soundOn) {
      muteActiveVoice();
      stopAllSfx(true);
      stopAmbient();
      syncAudioContext();
    } else if (wantsAudioContextRunning()) {
      ensureAudioContext(true);
      ensureSfxDecoded();
      if (!ambientEntry) {
        startAmbient();
      }
    } else {
      syncAudioContext();
    }
  }

  // ---- UI 유틸 ----
  function setStageClass(name) {
    els.app.className = 'stage stage--' + name;
  }

  function setDrawerBackgroundInert(isInert) {
    var targets = [els.topbar, els.hotspots, els.exploreBar, els.canvas, els.viewport];
    for (var i = 0; i < targets.length; i++) {
      var el = targets[i];
      if (!el) {
        continue;
      }
      el.inert = !!isInert;
      if (isInert) {
        el.setAttribute('inert', '');
      } else {
        el.removeAttribute('inert');
      }
    }
  }

  function hideAllScreens() {
    resetPointerState();
    hideToast();
    if (els.app) {
      els.app.classList.remove('is-deciding');
    }
    setDrawerBackgroundInert(false);
    els.cover.hidden = true;
    els.exploreBar.hidden = true;
    exploreBarTop = Infinity;
    els.dialogue.hidden = true;
    els.choiceList.hidden = true;
    els.choiceList.innerHTML = '';
    els.clueDrawer.hidden = true;
    els.gameoverScreen.hidden = true;
    els.endingScreen.hidden = true;
    els.caseScreen.hidden = true;
    els.pointsScreen.hidden = true;
    els.finalScreen.hidden = true;
    els.hotspots.hidden = true;
  }

  function showToast(text, duration) {
    toastTimer = cancelTimer(toastTimer);
    els.toast.textContent = text;
    els.toast.hidden = false;
    toastTimer = safeTimeout(function () {
      els.toast.hidden = true;
      toastTimer = null;
    }, duration || 2000);
  }

  function hideToast() {
    toastTimer = cancelTimer(toastTimer);
    els.toast.hidden = true;
  }

  function hasClue(id) {
    return cluesFound.indexOf(id) !== -1;
  }

  function addClue(id) {
    if (!id || !STORY.clues[id] || hasClue(id)) {
      return false;
    }
    cluesFound.push(id);
    renderClueBags();
    flashScene();
    showToast(STORY.ui.clueToastPrefix + STORY.clues[id].title, 2000);
    return true;
  }

  function markInspected(id) {
    if (inspectedItems.indexOf(id) === -1) {
      inspectedItems.push(id);
    }
  }

  function allCluesFound() {
    for (var i = 0; i < STORY.clueOrder.length; i++) {
      if (!hasClue(STORY.clueOrder[i])) {
        return false;
      }
    }
    return true;
  }

  // ---- 핫스팟 ----
  function updateExploreBarBounds() {
    if (!els.exploreBar || els.exploreBar.hidden || !els.app) {
      exploreBarTop = Infinity;
      return;
    }
    var appRect = els.app.getBoundingClientRect();
    var barRect = els.exploreBar.getBoundingClientRect();
    if (barRect.height > 0) {
      exploreBarTop = barRect.top - appRect.top;
    } else {
      exploreBarTop = Infinity;
    }
  }

  function setHotspotVisible(btn, visible) {
    if (visible) {
      btn.hidden = false;
      btn.removeAttribute('tabindex');
      btn.removeAttribute('aria-hidden');
    } else {
      btn.hidden = true;
      btn.tabIndex = -1;
      btn.setAttribute('aria-hidden', 'true');
    }
  }

  function moveFocusFromHiddenHotspot(visibleList) {
    if (els.clueDrawer && !els.clueDrawer.hidden) {
      return;
    }
    if (visibleList && visibleList.length > 0) {
      for (var i = 0; i < visibleList.length; i++) {
        var candidate = hotspotButtons[visibleList[i].id];
        if (candidate && !candidate.hidden) {
          candidate.focus();
          return;
        }
      }
    }
    if (els.exploreBar && !els.exploreBar.hidden && els.btnClues) {
      els.btnClues.focus();
      return;
    }
    if (els.topbar && !els.topbar.hidden && els.btnSound) {
      els.btnSound.focus();
    }
  }

  function makeHotspotButton(id, label, num) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hotspot';
    btn.dataset.itemId = id;
    btn.setAttribute('aria-label', label);
    setHotspotVisible(btn, false);
    var dot = document.createElement('span');
    dot.className = 'hotspot-dot';
    dot.setAttribute('aria-hidden', 'true');
    dot.textContent = String(num);
    btn.appendChild(dot);
    btn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (ev.detail !== 0 && (pointerState.active || performance.now() < suppressHotspotClickUntil)) {
        return;
      }
      onItemSelected(id);
    });
    els.hotspots.appendChild(btn);
    hotspotButtons[id] = btn;
  }

  function buildHotspots() {
    els.hotspots.innerHTML = '';
    hotspotButtons = {};
    for (var i = 0; i < STORY.itemOrder.length; i++) {
      var id = STORY.itemOrder[i];
      makeHotspotButton(id, STORY.items[id].name, i + 1);
    }
    makeHotspotButton('police', STORY.wait.policeName, STORY.itemOrder.length + 1);
  }

  function updateHotspots() {
    var active = (phase === 'explore' || phase === 'wait') && !Room.isUnfocusing();
    if (!active) {
      var activeInHotspots = els.hotspots && !els.hotspots.hidden &&
        document.activeElement && els.hotspots.contains(document.activeElement);
      els.hotspots.hidden = true;
      if (activeInHotspots) {
        moveFocusFromHiddenHotspot(null);
      }
      return;
    }
    els.hotspots.hidden = false;

    var ids = STORY.itemOrder.slice();
    if (phase === 'wait' && policeArrived) {
      var roadIdx = ids.indexOf('road');
      if (roadIdx !== -1) {
        ids.splice(roadIdx, 1);
      }
      ids.push('police');
    }

    var maxHotspotY = isFinite(exploreBarTop) ? (exploreBarTop - HOTSPOT_TAG_HALF_HEIGHT) : Infinity;
    var projected = [];
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var pos = Room.screenPosition(id);
      if (pos.visible && pos.y <= maxHotspotY) {
        projected.push({ id: id, x: pos.x, y: pos.y, distance: pos.distance });
      }
    }
    projected.sort(function (a, b) {
      return a.distance - b.distance;
    });

    var kept = [];
    var showMap = {};
    for (var j = 0; j < projected.length; j++) {
      var p = projected[j];
      var overlaps = false;
      for (var k = 0; k < kept.length; k++) {
        var dx = p.x - kept[k].x;
        var dy = p.y - kept[k].y;
        if (dx * dx + dy * dy < 48 * 48) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) {
        kept.push(p);
        showMap[p.id] = p;
      }
    }

    var phoneReady = phase === 'explore' && allCluesFound();
    var allIds = Object.keys(hotspotButtons);
    var activeEl = document.activeElement;
    var focusedHidden = false;
    for (var m = 0; m < allIds.length; m++) {
      var itemId = allIds[m];
      var btn = hotspotButtons[itemId];
      var info = showMap[itemId];
      if (!info) {
        if (activeEl === btn) {
          focusedHidden = true;
        }
        setHotspotVisible(btn, false);
        continue;
      }
      setHotspotVisible(btn, true);
      btn.style.left = info.x + 'px';
      btn.style.top = info.y + 'px';
      var isSeen = phase === 'explore' && inspectedItems.indexOf(itemId) !== -1;
      var isAccent =
        (phoneReady && itemId === 'phone') ||
        (phase === 'wait' && !policeLit && itemId === 'road') ||
        (phase === 'wait' && policeArrived && itemId === 'police');
      btn.className = 'hotspot' + (isSeen ? ' hotspot--seen' : '') + (isAccent ? ' hotspot--accent' : '');
    }
    if (focusedHidden) {
      moveFocusFromHiddenHotspot(kept);
    }
  }

  // ---- 대사 출력 (타자기 28ms/글자) ----
  function stopTypewriter() {
    typeState.timer = cancelTimer(typeState.timer);
  }

  function scheduleTypewriterStep(token) {
    stopTypewriter();
    var expected = token === undefined ? runToken : token;
    typeState.timer = safeTimeout(function () {
      typeState.timer = null;
      if (expected !== runToken) {
        return;
      }
      typeState.index += 1;
      els.dialogueText.textContent = typeState.fullText.slice(0, typeState.index);
      if (typeState.index < typeState.fullText.length) {
        scheduleTypewriterStep(expected);
      } else if (typeState.onDone) {
        var cb = typeState.onDone;
        typeState.onDone = null;
        cb();
      }
    }, 28, expected);
  }

  function startTypewriter(text, onDone) {
    stopTypewriter();
    typeState.fullText = text;
    typeState.index = 0;
    typeState.onDone = onDone || null;

    if (reducedMotion || !text) {
      els.dialogueText.textContent = text;
      typeState.index = text.length;
      if (typeState.onDone) {
        var doneNow = typeState.onDone;
        typeState.onDone = null;
        doneNow();
      }
      return;
    }

    els.dialogueText.textContent = '';
    scheduleTypewriterStep(runToken);
  }

  function finishTypewriterInstant() {
    if (typeState.index < typeState.fullText.length) {
      stopTypewriter();
      typeState.index = typeState.fullText.length;
      els.dialogueText.textContent = typeState.fullText;
      if (phase === 'call') {
        updateCallSafeArea();
      }
      if (typeState.onDone) {
        var cb = typeState.onDone;
        typeState.onDone = null;
        cb();
      }
      return true;
    }
    return false;
  }

  function showDialogueSingle(speaker, text, opts) {
    var options = opts || {};
    els.dialogue.hidden = false;
    els.dialogue.scrollTop = 0;
    els.choiceList.hidden = true;
    els.choiceList.innerHTML = '';
    if (els.app) {
      els.app.classList.remove('is-deciding');
    }
    dialogueChoicesEnabled = false;
    dialogueLockedAdvance = !!options.lockAdvance;

    if (speaker) {
      els.dialogueSpeaker.textContent = speaker;
      els.dialogueSpeaker.hidden = false;
    } else {
      els.dialogueSpeaker.textContent = '';
      els.dialogueSpeaker.hidden = true;
    }
    els.dialogueNext.hidden = true;
    startTypewriter(text, function () {
      if (options.showNext && !dialogueChoicesEnabled) {
        els.dialogueNext.hidden = false;
      }
      if (phase === 'call') {
        updateCallSafeArea();
      }
      if (options.onTyped) {
        options.onTyped();
      }
    });
    if (phase === 'call') {
      updateCallSafeArea();
    }
  }

  function showDialogueSequence(entries, onFinish) {
    dialogueQueue = entries.slice();
    dialogueQueueIndex = 0;
    dialogueOnFinish = onFinish || null;
    dialogueChoicesEnabled = false;
    dialogueLockedAdvance = false;
    renderCurrentQueueEntry();
  }

  function renderCurrentQueueEntry() {
    var entry = dialogueQueue[dialogueQueueIndex];
    if (!entry) {
      var done = dialogueOnFinish;
      dialogueQueue = [];
      dialogueOnFinish = null;
      if (done) {
        done();
      }
      return;
    }
    var speaker = typeof entry === 'string' ? '' : (entry.speaker || '');
    var text = typeof entry === 'string' ? entry : (entry.text || '');
    var hasMore = dialogueQueueIndex < dialogueQueue.length - 1 || !!dialogueOnFinish;
    showDialogueSingle(speaker, text, { showNext: hasMore });
  }

  function onDialogueBoxActivate() {
    if (els.dialogue.hidden) {
      return;
    }
    if (finishTypewriterInstant()) {
      return;
    }
    if (dialogueChoicesEnabled || dialogueLockedAdvance) {
      return;
    }
    if (dialogueQueue.length > 0) {
      dialogueQueueIndex += 1;
      if (dialogueQueueIndex < dialogueQueue.length) {
        renderCurrentQueueEntry();
      } else {
        var done = dialogueOnFinish;
        dialogueQueue = [];
        dialogueOnFinish = null;
        if (done) {
          done();
        }
      }
    }
  }

  function setChoices(choices) {
    els.choiceList.innerHTML = '';
    if (!choices || choices.length === 0) {
      els.choiceList.hidden = true;
      dialogueChoicesEnabled = false;
      if (els.app) {
        els.app.classList.remove('is-deciding');
      }
      if (phase === 'call') {
        updateCallSafeArea();
      }
      return;
    }
    dialogueChoicesEnabled = true;
    els.dialogueNext.hidden = true;
    if (els.app) {
      els.app.classList.toggle('is-deciding', phase === 'call' && choices.length >= 2);
    }
    for (var i = 0; i < choices.length; i++) {
      (function (ch) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn' + (ch.primary ? ' choice-btn--primary' : '') + (ch.selected ? ' choice-btn--selected' : '');
        var labelSpan = document.createElement('span');
        labelSpan.textContent = ch.label;
        btn.appendChild(labelSpan);
        if (ch.sub) {
          var subSpan = document.createElement('span');
          subSpan.className = 'choice-btn-sub';
          subSpan.textContent = ch.sub;
          btn.appendChild(subSpan);
        }
        btn.addEventListener('click', function () {
          if (performance.now() < suppressChoiceClickUntil) {
            return;
          }
          if (btn.parentNode !== els.choiceList) {
            return;
          }
          if (els.app) {
            els.app.classList.remove('is-deciding');
          }
          stopVoice(false);
          if (ch.onClick) {
            ch.onClick();
          }
        });
        els.choiceList.appendChild(btn);
      })(choices[i]);
    }
    els.choiceList.hidden = false;
    if (phase === 'call') {
      updateCallSafeArea();
    }
  }

  // ---- 단서 서랍 ----
  function resetPointerState() {
    if (pointerState.id !== null && els.viewport && els.viewport.releasePointerCapture) {
      try {
        if (!els.viewport.hasPointerCapture || els.viewport.hasPointerCapture(pointerState.id)) {
          els.viewport.releasePointerCapture(pointerState.id);
        }
      } catch (err) {}
    }
    pointerState.active = false;
    pointerState.id = null;
    pointerState.startX = 0;
    pointerState.startY = 0;
    pointerState.lastX = 0;
    pointerState.lastY = 0;
    pointerState.dragged = false;
    pointerState.hotspotId = null;
  }

  function openClueDrawer() {
    if (pointerState.active) {
      suppressHotspotClickUntil = performance.now() + 350;
    }
    resetPointerState();
    els.clueDrawerList.innerHTML = '';
    if (cluesFound.length === 0) {
      var empty = document.createElement('p');
      empty.className = 'clue-empty';
      empty.textContent = STORY.ui.cluesEmpty;
      els.clueDrawerList.appendChild(empty);
    } else {
      for (var i = 0; i < STORY.clueOrder.length; i++) {
        var id = STORY.clueOrder[i];
        if (!hasClue(id)) {
          continue;
        }
        var clue = STORY.clues[id];
        var card = document.createElement('div');
        card.className = 'clue-card';
        var img = document.createElement('img');
        img.className = 'clue-card-img';
        img.src = 'assets/clue_' + id + '.jpg';
        img.alt = '';
        var body = document.createElement('div');
        body.className = 'clue-card-body';
        var title = document.createElement('p');
        title.className = 'clue-card-title';
        title.textContent = clue.title;
        var summary = document.createElement('p');
        summary.className = 'clue-card-summary';
        summary.textContent = clue.summary;
        body.appendChild(title);
        body.appendChild(summary);
        card.appendChild(img);
        card.appendChild(body);
        els.clueDrawerList.appendChild(card);
      }
    }
    els.clueDrawer.hidden = false;
    setDrawerBackgroundInert(true);
    els.btnCluesClose.focus();
  }

  function closeClueDrawer() {
    if (els.clueDrawer.hidden) {
      return;
    }
    els.clueDrawer.hidden = true;
    setDrawerBackgroundInert(false);
    if (phase === 'wait' && waitActive && pendingAutoLight && !policeLit) {
      pendingAutoLight = false;
      triggerPoliceLight(true);
      return;
    }
    els.btnClues.focus();
  }

  // ---- 단계 진입 ----
  function resetRunData() {
    cluesFound = [];
    inspectedItems = [];
    hasDragged = false;
    waitActive = false;
    roadLineActive = false;
    roadLineTypedDone = false;
    roadLineTypedAt = 0;
    pendingAutoLight = false;
    policeLit = false;
    policeArrived = false;
    callManNearLocked = false;
    callManPose = 'room';
    gameOverState = null;
    suppressChoiceClickUntil = 0;
    endingIndex = 0;
    dialogueQueue = [];
    dialogueOnFinish = null;
    dialogueChoicesEnabled = false;
    dialogueLockedAdvance = false;
    menuSignals.reset();
    renderClueBags();
    stopTypewriter();
    hideToast();
  }

  function enterCover() {
    clearSceneFlash();
    if (els.app) {
      els.app.classList.remove('is-deciding');
    }
    bumpToken();
    phase = 'cover';
    stopAllSound();
    resetRunData();
    hideAllScreens();
    setStageClass('cover');
    els.topbar.hidden = true;
    els.cover.hidden = false;
    updateEmbeddedMenuUi();
    Room.setBlackout(0);
    Room.setPolice(false);
    Room.setMan('room', true);
    Room.setIdleSway(true);
  }

  function startGame() {
    startedOnce = true;
    clearSceneFlash();
    bumpToken();
    resetRunData();
    phase = 'intro';
    ensureAudioContext(true);
    ensureSfxDecoded();
    hideAllScreens();
    setStageClass('intro');
    els.topbar.hidden = false;
    Room.setBlackout(0);
    Room.setPolice(false);
    Room.setMan('room');
    Room.setIdleSway(false);
    Room.unfocus(false);
    startAmbient();
    flashScene();

    showDialogueSequence(STORY.intro.lines, function () {
      enterExplore();
    });
  }

  function updateExploreHint() {
    var prevText = els.exploreHint.textContent;
    var nextText = prevText;
    if (phase === 'explore') {
      if (allCluesFound()) {
        nextText = STORY.ui.hintPhoneReady;
      } else if (hasDragged) {
        nextText = STORY.ui.hintSearch;
      } else {
        nextText = STORY.ui.hintDrag;
      }
    } else if (phase === 'wait') {
      nextText = policeArrived ? STORY.ui.hintWaitPolice : STORY.ui.hintWaitRoad;
    }
    if (nextText !== prevText) {
      els.exploreHint.textContent = nextText;
      if (typeof ResizeObserver === 'undefined' && els.exploreBar && !els.exploreBar.hidden) {
        updateExploreBarBounds();
      }
    }
  }

  function enterExplore() {
    phase = 'explore';
    hideAllScreens();
    setStageClass('explore');
    els.topbar.hidden = false;
    els.exploreBar.hidden = false;
    renderClueBags();
    updateExploreHint();
    updateExploreBarBounds();
    Room.unfocus(true);
    updateHotspots();
  }

  function onItemSelected(id) {
    if (Room.isUnfocusing()) {
      return;
    }
    if (phase === 'explore') {
      inspectItem(id);
    } else if (phase === 'wait') {
      inspectWaitItem(id);
    }
  }

  function inspectItem(id) {
    var item = STORY.items[id];
    if (!item) {
      return;
    }
    phase = 'inspect';
    hideAllScreens();
    setStageClass('inspect');
    els.topbar.hidden = false;
    markInspected(id);
    Room.focus(id);

    if (id === 'phone') {
      var ready = allCluesFound();
      var lines = ready ? item.linesReady : item.linesIncomplete;
      showDialogueSingle('', lines[0], {
        showNext: false,
        lockAdvance: true
      });
      if (ready) {
        setChoices([
          {
            label: item.choicesReady.call,
            primary: true,
            onClick: function () {
              startCallSequence();
            }
          },
          {
            label: item.choicesReady.more,
            onClick: function () {
              enterExplore();
            }
          }
        ]);
      } else {
        setChoices([
          {
            label: item.choicesIncomplete.more,
            onClick: function () {
              enterExplore();
            }
          },
          {
            label: item.choicesIncomplete.callAnyway,
            primary: true,
            onClick: function () {
              for (var i = 0; i < STORY.clueOrder.length; i++) {
                var cid = STORY.clueOrder[i];
                if (!hasClue(cid)) {
                  cluesFound.push(cid);
                }
              }
              renderClueBags();
              startCallSequence();
            }
          }
        ]);
      }
      return;
    }

    if (item.clueId && !hasClue(item.clueId)) {
      addClue(item.clueId);
    }
    showDialogueSequence(item.lines, function () {
      enterExplore();
    });
  }

  // ---- 2. 전화 ----
  function startCallSequence() {
    var token = bumpToken();
    phase = 'call';
    callManNearLocked = false;
    callManPose = 'room';
    gameOverState = null;
    hideAllScreens();
    setStageClass('call');
    els.topbar.hidden = false;
    Room.setMan('room');
    Room.focus('phone');

    safeTimeout(function () {
      updateCallSafeArea();
      Room.focus('call');
      playDialTonePair(token).then(function () {
        if (token !== runToken) {
          return;
        }
        var opening = STORY.call.opening;
        var advanced = false;
        var goCombine = function () {
          if (advanced || token !== runToken) {
            return;
          }
          advanced = true;
          showCombinePrompt(token);
        };
        playDialogueWithVoice(opening.speaker, opening.text, opening.audio, token, {
          showNext: false,
          lockAdvance: true,
          afterVoiceMs: 350,
          onAdvance: goCombine
        });
      });
    }, 800, token);
  }

  function hasAllRequiredClues(selected, required) {
    for (var i = 0; i < required.length; i++) {
      if (selected.indexOf(required[i]) === -1) {
        return false;
      }
    }
    return true;
  }

  function showCombinePrompt(token) {
    var combine = STORY.call.combine;
    var selected = [];
    var renderCombine = function (messageText, focusId) {
      var prevScrollTop = focusId ? els.dialogue.scrollTop : 0;
      showDialogueSingle('', messageText || combine.prompt, {
        showNext: false,
        lockAdvance: true
      });
      var opts = STORY.clueOrder.map(function (cid) {
        var clue = STORY.clues[cid];
        var isSel = selected.indexOf(cid) !== -1;
        return {
          label: clue.title,
          sub: clue.summary,
          selected: isSel,
          onClick: function () {
            if (token !== runToken) {
              return;
            }
            if (cid === combine.wrongClueId) {
              renderCombine(combine.wrongMessage, cid);
              return;
            }
            var idx = selected.indexOf(cid);
            if (idx === -1) {
              selected.push(cid);
            } else {
              selected.splice(idx, 1);
            }
            if (hasAllRequiredClues(selected, combine.requiredClues)) {
              playFirstLine(token);
            } else {
              renderCombine(combine.prompt, cid);
            }
          }
        };
      });
      setChoices(opts);
      if (focusId) {
        var isWrong = focusId === combine.wrongClueId;
        if (!isWrong) {
          els.dialogue.scrollTop = prevScrollTop;
        }
        var focusIdx = STORY.clueOrder.indexOf(focusId);
        var focusBtn = focusIdx !== -1 ? els.choiceList.children[focusIdx] : null;
        if (focusBtn) {
          focusBtn.focus({ preventScroll: true });
        }
        if (isWrong) {
          els.dialogue.scrollTop = 0;
        }
      }
    };
    renderCombine(combine.prompt);
  }

  function playFirstLine(token) {
    var w1 = STORY.call.firstLine;
    playDialogueWithVoice(w1.speaker, w1.text, w1.audio, token, {
      showNext: false,
      lockAdvance: true,
      afterVoiceMs: 300,
      onAdvance: function () {
        playManInterrupt(token);
      }
    });
  }

  function playManInterrupt(token) {
    if (token !== runToken) {
      return;
    }
    dialogueLockedAdvance = true;
    els.dialogueNext.hidden = true;
    callManPose = 'door';
    Room.setMan('door');
    playSfx('steps', 0.9);
    playSfx('tension', 0.4);
    safeTimeout(function () {
      if (token !== runToken) {
        return;
      }
      var n1 = STORY.call.manInterrupt;
      playDialogueWithVoice(n1.speaker, n1.text, n1.audio, token, {
        showNext: false,
        lockAdvance: true,
        afterVoiceMs: 300,
        onAdvance: function () {
          if (token !== runToken) {
            return;
          }
          showDialogueSequence(STORY.call.afterInterruptLines, function () {
            if (token !== runToken) {
              return;
            }
            askCallQuestion(0, token);
          });
        }
      });
    }, 1100, token);
  }

  function askCallQuestion(index, token) {
    if (token !== runToken) {
      return;
    }
    var q = STORY.call.questions[index];
    if (!q) {
      playCallClosing(token);
      return;
    }
    var showPrompt = function () {
      if (token !== runToken) {
        return;
      }
      showDialogueSingle(q.speaker, q.text, {
        showNext: false,
        lockAdvance: true
      });
      var answered = false;
      setChoices(q.choices.map(function (c) {
        return {
          label: c.label,
          onClick: function () {
            if (answered || token !== runToken) {
              return;
            }
            answered = true;
            if (c.reaction) {
              var restoreState = {
                callManNearLocked: callManNearLocked,
                callManPose: callManPose
              };
              setChoices([]);
              if (c.reaction.manPose) {
                var wasNear = callManPose === 'near';
                if (c.reaction.manPose === 'near') {
                  callManNearLocked = true;
                  if (!wasNear) {
                    playSfx('steps', 0.9);
                  }
                }
                callManPose = c.reaction.manPose;
                Room.setMan(c.reaction.manPose);
              }
              var reactionDone = false;
              showDialogueSequence(c.reaction.lines, function () {
                if (reactionDone || token !== runToken) {
                  return;
                }
                reactionDone = true;
                if (c.reaction.gameOver) {
                  enterGameOver(index, c.reaction.gameOver, restoreState);
                } else {
                  askCallQuestion(index + 1, token);
                }
              });
            } else {
              askCallQuestion(index + 1, token);
            }
          }
        };
      }));
      playVoice(q.audio, token, null, q.text);
    };
    var targetPose = callManNearLocked ? 'near' : (q.manPose || 'door');
    if (targetPose === 'near' && callManPose !== 'near') {
      setChoices([]);
      dialogueLockedAdvance = true;
      els.dialogueNext.hidden = true;
      callManPose = 'near';
      Room.setMan('near');
      playSfx('steps', 0.9);
      safeTimeout(function () {
        if (token !== runToken) {
          return;
        }
        showPrompt();
      }, 900, token);
      return;
    }
    callManPose = targetPose;
    Room.setMan(targetPose);
    showPrompt();
  }

  function enterGameOver(index, reason, restoreState) {
    bumpToken();
    phase = 'gameover';
    gameOverState = {
      index: index,
      callManNearLocked: !!(restoreState && restoreState.callManNearLocked),
      callManPose: (restoreState && restoreState.callManPose) || 'door'
    };
    dialogueQueue = [];
    dialogueQueueIndex = 0;
    dialogueOnFinish = null;
    dialogueChoicesEnabled = false;
    dialogueLockedAdvance = false;
    hideAllScreens();
    setStageClass('gameover');
    els.topbar.hidden = false;
    els.gameoverReason.textContent = reason || '';
    els.gameoverScreen.hidden = false;
    els.gameoverScreen.scrollTop = 0;
    Room.setBlackout(1);
    playCallDisconnectTone();
    els.gameoverTitle.focus();
  }

  function retryFromGameOver() {
    if (phase !== 'gameover' || !gameOverState) {
      return;
    }
    var saved = gameOverState;
    gameOverState = null;
    var token = bumpToken();
    phase = 'call';
    callManNearLocked = saved.callManNearLocked;
    callManPose = saved.callManPose;
    hideAllScreens();
    setStageClass('call');
    els.topbar.hidden = false;
    els.dialogue.hidden = false;
    Room.setMan(callManPose, true);
    Room.setBlackout(0);
    Room.focus('call');
    updateCallSafeArea(true);
    askCallQuestion(saved.index, token);
    updateCallSafeArea(true);
    suppressChoiceClickUntil = performance.now() + 500;
  }

  function playCallClosing(token) {
    if (token !== runToken) {
      return;
    }
    callManPose = callManNearLocked ? 'near' : 'room';
    Room.setMan(callManPose);
    var closing = STORY.call.closing;
    var advanced = false;
    var goWait = function () {
      if (advanced || token !== runToken) {
        return;
      }
      advanced = true;
      enterWait();
    };
    playDialogueWithVoice(closing.speaker, closing.text, closing.audio, token, {
      showNext: true,
      lockAdvance: false,
      afterVoiceMs: 700,
      onAdvance: goWait
    });
    dialogueQueue = [{ speaker: closing.speaker, text: closing.text }];
    dialogueQueueIndex = 0;
    dialogueOnFinish = goWait;
  }

  // ---- 3. 기다리기 ----
  function enterWait() {
    var token = bumpToken();
    phase = 'wait';
    callManNearLocked = false;
    callManPose = 'room';
    gameOverState = null;
    waitActive = true;
    pendingAutoLight = false;
    policeLit = false;
    policeArrived = false;
    hideAllScreens();
    setStageClass('wait');
    els.topbar.hidden = false;
    els.exploreBar.hidden = false;
    Room.setMan('room');
    Room.unfocus(true);
    renderClueBags();
    updateExploreHint();
    updateExploreBarBounds();
    updateHotspots();

    waitAutoTimer = cancelTimer(waitAutoTimer);
    waitAutoTimer = safeTimeout(function () {
      waitAutoTimer = null;
      if (token !== runToken || !waitActive) {
        return;
      }
      if (phase === 'wait') {
        if (!els.clueDrawer.hidden) {
          pendingAutoLight = true;
        } else {
          triggerPoliceLight(true);
        }
      } else if (phase === 'inspect') {
        pendingAutoLight = true;
      }
    }, 25000, token);
  }

  function returnToWait(shouldUnfocus, token, resetLookToFront) {
    if (!waitActive || (token !== undefined && token !== runToken)) {
      return;
    }
    if (pendingAutoLight && !policeLit) {
      pendingAutoLight = false;
      triggerPoliceLight(true);
      return;
    }
    phase = 'wait';
    hideAllScreens();
    setStageClass('wait');
    els.topbar.hidden = false;
    els.exploreBar.hidden = false;
    if (shouldUnfocus) {
      Room.unfocus(resetLookToFront ? false : true);
    }
    updateExploreHint();
    updateExploreBarBounds();
    updateHotspots();
  }

  function finishRoadSeen(token) {
    if (!roadLineActive || token !== runToken) {
      return;
    }
    roadLineActive = false;
    roadLineTypedDone = false;
    roadLineTypedAt = 0;
    roadAutoCloseTimer = cancelTimer(roadAutoCloseTimer);
    dialogueQueue = [];
    dialogueOnFinish = null;
    returnToWait(true, token, true);
  }

  function scheduleRoadAutoClose(token) {
    if (!roadLineActive || !policeArrived || !roadLineTypedDone || token !== runToken) {
      return;
    }
    roadAutoCloseTimer = cancelTimer(roadAutoCloseTimer);
    var remain = Math.max(0, 3000 - (activeNow() - roadLineTypedAt));
    roadAutoCloseTimer = safeTimeout(function () {
      roadAutoCloseTimer = null;
      if (roadLineActive && token === runToken) {
        finishRoadSeen(token);
      }
    }, remain, token);
  }

  function onPoliceCarArrived(token) {
    if (token !== runToken || !waitActive || policeArrived) {
      return;
    }
    policeArrived = true;
    playCarDoorClose();
    if (phase === 'wait') {
      updateExploreHint();
      updateHotspots();
    } else if (roadLineActive) {
      scheduleRoadAutoClose(token);
    }
  }

  function triggerPoliceLight() {
    if (policeLit) {
      return;
    }
    policeLit = true;
    pendingAutoLight = false;
    waitAutoTimer = cancelTimer(waitAutoTimer);
    var token = runToken;
    roadLineActive = true;
    roadLineTypedDone = false;
    roadLineTypedAt = 0;
    phase = 'inspect';
    hideAllScreens();
    setStageClass('inspect');
    els.topbar.hidden = false;
    Room.focus('road');
    dialogueQueue = [STORY.wait.roadSeen];
    dialogueQueueIndex = 0;
    dialogueOnFinish = function () {
      finishRoadSeen(token);
    };
    showDialogueSingle('', STORY.wait.roadSeen, {
      showNext: true,
      onTyped: function () {
        if (token !== runToken || !roadLineActive) {
          return;
        }
        roadLineTypedDone = true;
        roadLineTypedAt = activeNow();
        scheduleRoadAutoClose(token);
      }
    });
    Room.setPolice(true, function () {
      onPoliceCarArrived(token);
    });
    playSfx('car', 0.75);
  }

  function inspectWaitItem(id) {
    if (id === 'road' && !policeLit) {
      triggerPoliceLight(false);
      return;
    }
    if (id === 'police' && policeArrived) {
      phase = 'inspect';
      hideAllScreens();
      setStageClass('inspect');
      els.topbar.hidden = false;
      Room.focus('police');
      showDialogueSingle('', STORY.wait.policeConfirm, {
        showNext: false,
        lockAdvance: true
      });
      setChoices([
        {
          label: STORY.wait.showScarfButton,
          primary: true,
          onClick: function () {
            enterEnding();
          }
        }
      ]);
      return;
    }
    var token = runToken;
    phase = 'inspect';
    hideAllScreens();
    setStageClass('inspect');
    els.topbar.hidden = false;
    showDialogueSequence([STORY.ui.waitOtherItem], function () {
      returnToWait(false, token);
    });
  }

  function enterEnding() {
    var token = bumpToken();
    waitActive = false;
    pendingAutoLight = false;
    phase = 'ending';
    endingIndex = 0;
    hideAllScreens();
    setStageClass('ending');
    els.topbar.hidden = false;
    els.endingScreen.hidden = false;
    Room.setMan('gone');

    var blackout = 0;
    var stepBlackout = function () {
      endingBlackoutTimer = null;
      if (token !== runToken) {
        return;
      }
      blackout = Math.min(1, blackout + 0.04);
      Room.setBlackout(blackout);
      if (blackout < 1) {
        endingBlackoutTimer = safeTimeout(stepBlackout, 60, token);
      }
    };
    endingBlackoutTimer = safeTimeout(stepBlackout, 60, token);

    showEndingLine(token);
  }

  function showEndingLine(token) {
    endingTimer = cancelTimer(endingTimer);
    var lines = STORY.wait.endingLines;
    if (endingIndex >= lines.length) {
      enterRealCase();
      return;
    }
    els.endingText.textContent = lines[endingIndex];
    endingTimer = safeTimeout(function () {
      endingTimer = null;
      if (token !== runToken || phase !== 'ending') {
        return;
      }
      endingIndex += 1;
      showEndingLine(token);
    }, 3000, token);
  }

  function advanceEndingByClick() {
    if (phase !== 'ending') {
      return;
    }
    endingIndex += 1;
    showEndingLine(runToken);
  }

  // ---- 4. 실제 사건 및 기억할 점 ----
  function enterRealCase() {
    bumpToken();
    phase = 'case';
    hideAllScreens();
    setStageClass('case');
    els.topbar.hidden = false;
    els.caseScreen.hidden = false;
    els.caseScreen.scrollTop = 0;
    Room.setBlackout(1);
    els.caseTitle.focus();
  }

  function enterKeyPoints() {
    bumpToken();
    phase = 'points';
    hideAllScreens();
    setStageClass('points');
    els.topbar.hidden = false;
    els.pointsScreen.hidden = false;
    els.pointsScreen.scrollTop = 0;
    Room.setBlackout(1);
    els.pointsTitle.focus();
  }

  // ---- 5. 마지막 카드 ----
  function enterFinalCard() {
    bumpToken();
    phase = 'final';
    stopAllSound();
    hideAllScreens();
    setStageClass('final');
    els.topbar.hidden = true;
    els.finalScreen.hidden = false;
    els.finalScreen.scrollTop = 0;
    updateEmbeddedMenuUi();
    Room.setPolice(false);
    Room.setBlackout(1);
    menuSignals.learned();
  }

  // ---- 포인터 & 키보드 조작 ----
  function bindControls() {
    els.btnStart.addEventListener('click', startGame);
    els.btnSound.addEventListener('click', toggleSound);
    els.btnQuit.addEventListener('click', enterCover);
    els.btnClues.addEventListener('click', openClueDrawer);
    els.btnCluesClose.addEventListener('click', closeClueDrawer);
    els.clueDrawer.addEventListener('click', function (ev) {
      if (ev.target === els.clueDrawer) {
        closeClueDrawer();
      }
    });

    els.dialogueBox.addEventListener('click', onDialogueBoxActivate);
    els.dialogueBox.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        onDialogueBoxActivate();
      }
    });
    els.dialogue.addEventListener('focusin', function (ev) {
      if (els.dialogue.scrollHeight <= els.dialogue.clientHeight) {
        return;
      }
      var target = ev.target;
      if (!target || !target.getBoundingClientRect) {
        return;
      }
      var wrapRect = els.dialogue.getBoundingClientRect();
      var targetRect = target.getBoundingClientRect();
      var padTop = 8;
      var padBottom = 18;
      if (targetRect.top < wrapRect.top + padTop) {
        els.dialogue.scrollTop += targetRect.top - (wrapRect.top + padTop);
      } else if (targetRect.bottom > wrapRect.bottom - padBottom) {
        els.dialogue.scrollTop += targetRect.bottom - (wrapRect.bottom - padBottom);
      }
    });

    els.btnGameoverRetry.addEventListener('click', retryFromGameOver);
    els.btnGameoverRestart.addEventListener('click', enterCover);

    els.endingScreen.addEventListener('click', advanceEndingByClick);
    els.endingScreen.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        advanceEndingByClick();
      }
    });

    els.btnCaseNext.addEventListener('click', enterKeyPoints);
    els.btnPointsNext.addEventListener('click', enterFinalCard);
    els.btnRestart.addEventListener('click', enterCover);
    els.btnCoverMenu.addEventListener('click', goToParentMenu);
    els.btnFinalMenu.addEventListener('click', goToParentMenu);
    els.btnErrorMenu.addEventListener('click', goToParentMenu);

    els.viewport.addEventListener('pointerdown', function (ev) {
      if (phase !== 'explore' && phase !== 'wait') {
        return;
      }
      if (!els.clueDrawer.hidden) {
        return;
      }
      if (Room.isUnfocusing()) {
        return;
      }
      if (pointerState.active) {
        suppressHotspotClickUntil = performance.now() + 350;
        return;
      }
      var hsBtn = ev.target && ev.target.closest ? ev.target.closest('.hotspot') : null;
      pointerState.active = true;
      pointerState.id = ev.pointerId;
      pointerState.startX = ev.clientX;
      pointerState.startY = ev.clientY;
      pointerState.lastX = ev.clientX;
      pointerState.lastY = ev.clientY;
      pointerState.dragged = false;
      pointerState.hotspotId = hsBtn && hsBtn.dataset ? hsBtn.dataset.itemId || null : null;
      try {
        els.viewport.setPointerCapture(ev.pointerId);
      } catch (err) {}
    });

    els.viewport.addEventListener('pointermove', function (ev) {
      if (!els.clueDrawer.hidden) {
        resetPointerState();
        return;
      }
      if (!pointerState.active || ev.pointerId !== pointerState.id) {
        return;
      }
      var dx = ev.clientX - pointerState.lastX;
      var dy = ev.clientY - pointerState.lastY;
      pointerState.lastX = ev.clientX;
      pointerState.lastY = ev.clientY;

      var totalDx = ev.clientX - pointerState.startX;
      var totalDy = ev.clientY - pointerState.startY;
      if (!pointerState.dragged && Math.hypot(totalDx, totalDy) > 8) {
        pointerState.dragged = true;
        if (!hasDragged) {
          hasDragged = true;
          updateExploreHint();
        }
      }
      if (pointerState.dragged) {
        Room.addLook(dx, dy);
      }
    });

    var endPointer = function (ev) {
      if (!els.clueDrawer.hidden) {
        if (pointerState.active && ev.pointerId === pointerState.id) {
          resetPointerState();
        }
        suppressHotspotClickUntil = performance.now() + 350;
        return;
      }
      if (!pointerState.active || ev.pointerId !== pointerState.id) {
        if (pointerState.active && ev.pointerId !== pointerState.id) {
          suppressHotspotClickUntil = performance.now() + 350;
        }
        return;
      }
      var totalDx = ev.clientX - pointerState.startX;
      var totalDy = ev.clientY - pointerState.startY;
      var movedFar = Math.hypot(totalDx, totalDy) > 8;
      var wasDrag = pointerState.dragged || movedFar;
      var hsId = pointerState.hotspotId;
      var alreadyDragged = pointerState.dragged;
      resetPointerState();
      if (ev.type === 'pointercancel') {
        suppressHotspotClickUntil = performance.now() + 350;
        return;
      }
      if (wasDrag) {
        if (!alreadyDragged && (totalDx !== 0 || totalDy !== 0)) {
          Room.addLook(totalDx, totalDy);
        }
        if (!hasDragged) {
          hasDragged = true;
          updateExploreHint();
        }
        suppressHotspotClickUntil = performance.now() + 350;
        return;
      }
      if (phase === 'explore' || phase === 'wait') {
        if (hsId) {
          suppressHotspotClickUntil = performance.now() + 350;
          onItemSelected(hsId);
          return;
        }
        var hitId = Room.pick(ev.clientX, ev.clientY);
        if (hitId) {
          onItemSelected(hitId);
        }
      }
    };
    els.viewport.addEventListener('pointerup', endPointer);
    els.viewport.addEventListener('pointercancel', endPointer);

    window.addEventListener('keydown', function (ev) {
      if ((ev.key === 'Escape' || ev.key === 'Esc') && !els.clueDrawer.hidden) {
        ev.preventDefault();
        closeClueDrawer();
        return;
      }
      if (phase !== 'explore' && phase !== 'wait') {
        return;
      }
      if (!els.clueDrawer.hidden) {
        return;
      }
      var step = 28;
      if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        hasDragged = true;
        updateExploreHint();
        Room.addLook(-step, 0);
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        hasDragged = true;
        updateExploreHint();
        Room.addLook(step, 0);
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        Room.addLook(0, -step);
      } else if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        Room.addLook(0, step);
      }
    });

    window.addEventListener('resize', function () {
      Room.resize();
      updateExploreBarBounds();
      if (phase === 'call') {
        updateCallSafeArea(true);
      }
      updateHotspots();
    });

    document.addEventListener('visibilitychange', function () {
      var nowMs = performance.now();
      var wasHidden = appHidden;
      appHidden = !!document.hidden;
      if (appHidden) {
        if (!wasHidden) {
          appHiddenAt = nowMs;
        }
        resetPointerState();
        pauseAllTimers(nowMs);
        pauseSoundForHide();
      } else {
        if (wasHidden && appHiddenAt > 0) {
          hiddenAccumMs += Math.max(0, nowMs - appHiddenAt);
        }
        appHiddenAt = 0;
        resumeAllTimers();
        resumeSoundAfterHide();
        if (pendingVisibleAdvance) {
          var pending = pendingVisibleAdvance;
          pendingVisibleAdvance = null;
          if (pending.token === runToken) {
            pending.fn();
          }
        }
      }
    });
  }

  function state() {
    return {
      phase: phase,
      clues: cluesFound.slice(),
      inspected: inspectedItems.slice()
    };
  }

  function init() {
    cacheElements();
    readReducedMotion();
    applyStaticCopy();
    setupFinalPhoto();
    buildHotspots();
    bindControls();

    var ok = Room.init(els.canvas);
    if (!ok) {
      updateEmbeddedMenuUi();
      els.webglError.hidden = false;
      els.cover.hidden = true;
      els.topbar.hidden = true;
      return;
    }

    Room.setOnFrame(updateHotspots);
    if (window.ResizeObserver) {
      var safeAreaObserver = new ResizeObserver(function () {
        if (phase === 'call') {
          updateCallSafeArea();
        }
        if ((phase === 'explore' || phase === 'wait') && els.exploreBar && !els.exploreBar.hidden) {
          updateExploreBarBounds();
        }
      });
      if (els.dialogue) {
        safeAreaObserver.observe(els.dialogue);
      }
      if (els.topbar) {
        safeAreaObserver.observe(els.topbar);
      }
      if (els.exploreBar) {
        safeAreaObserver.observe(els.exploreBar);
      }
      if (els.app) {
        safeAreaObserver.observe(els.app);
      }
    }
    Room.setIdleSway(true);
    Room.start();

    var params = new URLSearchParams(window.location.search);
    if (params.get('debug') === '1') {
      window.__room = { Room: Room, App: App };
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    state: state
  };
})();

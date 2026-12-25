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
  var unlockedChoiceItems = [];
  var revealedNeedsChoices = [];
  var pendingClueSettleIds = [];
  var toastTimer = null;

  var callOnHold = false;
  var callActive = false;
  var callStartedAt = 0;
  var callTimerEntry = null;
  var coverStarting = false;
  var coverExitTimer = null;
  var clueFlyTimer = null;
  var clueSettleTimer = null;
  var choiceSelecting = false;
  var choiceSelectTimer = null;
  var dialogueUnfoldTimer = null;
  var lastDialogueSpeaker = null;
  var pointsHighlightTimer = null;

  var LOCK_SVG_HTML = '<svg class="choice-lock-svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>';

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
    hotspotId: null,
    downAction: null,
    downAt: 0
  };
  var hotspotDownState = null;
  var hotspotKeyDownState = null;
  var suppressHotspotClickUntil = 0;

  var AMBIENT_BASE_GAIN = 0.5;
  var audioCtx = null;
  var audioCtxOp = null;
  var audioCtxOpSeq = 0;
  var sfxBuffers = {};
  var sfxDecodeStarted = false;
  var ambientEntry = null;
  var hushLevel = 1;
  var pendingIntroStepsToken = 0;
  var activeSfxNodes = new Set();
  var voiceAudio = null;
  var voiceTimer = null;
  var voiceSession = null;
  var pendingVisibleAdvance = null;

  var waitAutoTimer = null;
  var waitCarFarTimer = null;
  var waitRubTimer = null;
  var waitLookTimer = null;
  var roadAutoCloseTimer = null;
  var roadLineActive = false;
  var roadLineTypedDone = false;
  var roadLineTypedAt = 0;
  var waitActive = false;
  var pendingAutoLight = false;
  var pendingManBackCaption = false;
  var policeLit = false;
  var policeArrived = false;
  var callManNearLocked = false;
  var callManPose = 'room';
  var gameOverState = null;
  var suppressChoiceClickUntil = 0;

  var hasSeenManAction = false;
  var manApproachTarget = 0;
  var manApproachDone = 0;
  var manOffScreenSince = 0;
  var manCloserPendingToast = false;
  var manCloserToastShown = false;
  var flickerPending = false;
  var flickerDone = false;
  var flickerTimer = null;
  var flickerHushTimer = null;
  var introWaiting = false;
  var introWaitTimer = null;
  var introFadeTimer = null;
  var callHesitateTimer = null;
  var callHesitateHushTimer = null;
  var callReliefTimer = null;
  var callTapState = {
    active: false,
    id: null,
    startX: 0,
    startY: 0,
    moved: false,
    downAction: null,
    downAt: 0
  };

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
    els.callStatus = document.getElementById('call-status');
    els.callTimer = document.getElementById('call-timer');
    els.callWave = document.getElementById('call-wave');
    els.btnQuit = document.getElementById('btn-quit');
    els.clueFly = document.getElementById('clue-fly');
    els.clueFlyImg = document.getElementById('clue-fly-img');
    els.srAnnounce = document.getElementById('sr-announce');
    els.toast = document.getElementById('toast');

    els.cover = document.getElementById('cover');
    els.coverLabel = document.getElementById('cover-label');
    els.coverTitle = document.getElementById('cover-title');
    els.coverLead = document.getElementById('cover-lead');
    els.btnStart = document.getElementById('btn-start');
    els.btnCoverMenu = document.getElementById('btn-cover-menu');
    els.coverFootnote = document.getElementById('cover-footnote');

    els.exploreBar = document.getElementById('explore-bar');
    els.exploreBarInner = document.getElementById('explore-bar-inner');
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

  function setStyleVar(el, name, value) {
    if (el && el.style && typeof el.style.setProperty === 'function') {
      el.style.setProperty(name, value);
    }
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
      bag.dataset.clueId = id;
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
      }
      els.btnClues.appendChild(bag);
    }
    var hasAny = foundTitles.length > 0;
    els.btnClues.disabled = !hasAny;
    if (hasAny) {
      els.btnClues.removeAttribute('aria-disabled');
      els.btnClues.classList.remove('clues-btn--empty');
    } else {
      els.btnClues.setAttribute('aria-disabled', 'true');
      els.btnClues.classList.add('clues-btn--empty');
    }
    var label = hasAny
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
    hideClueFly();
    callOnHold = false;
    coverStarting = false;
    if (els.coverLabel) {
      els.coverLabel.classList.remove('is-leaving');
    }
    stopCallTimer();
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
    els.coverTitle.textContent = STORY.cover.title;
    els.coverLead.textContent = STORY.cover.lead;
    els.btnCoverMenu.textContent = STORY.ui.menuButton;
    els.coverFootnote.textContent = STORY.cover.footnote;
    els.webglErrorText.textContent = STORY.ui.webglError;
    els.btnErrorMenu.textContent = STORY.ui.menuButton;
    els.btnQuit.setAttribute('aria-label', STORY.ui.quit);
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
      var ptMark = document.createElement('span');
      ptMark.className = 'point-title-mark';
      ptMark.textContent = pt.title;
      setStyleVar(ptMark, '--hl-delay', (120 + p * 380) + 'ms');
      ptTitle.appendChild(ptMark);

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
          if (introFadeTimer) {
            introFadeTimer = cancelTimer(introFadeTimer);
            if (phase === 'intro') {
              Room.setBlackout(0, true);
            }
          }
          if (endingBlackoutTimer) {
            endingBlackoutTimer = cancelTimer(endingBlackoutTimer);
            if (phase === 'ending') {
              Room.setBlackout(1, true);
            }
          }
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
    waitCarFarTimer = null;
    waitRubTimer = null;
    waitLookTimer = null;
    roadAutoCloseTimer = null;
    voiceTimer = null;
    endingTimer = null;
    endingBlackoutTimer = null;
    introWaitTimer = null;
    introFadeTimer = null;
    flickerTimer = null;
    flickerHushTimer = null;
    callHesitateTimer = null;
    callHesitateHushTimer = null;
    callReliefTimer = null;
    callTimerEntry = null;
    coverExitTimer = null;
    clueFlyTimer = null;
    clueSettleTimer = null;
    choiceSelectTimer = null;
    dialogueUnfoldTimer = null;
    pointsHighlightTimer = null;
    pendingIntroStepsToken = 0;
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
    var keys = ['night', 'steps', 'step1', 'flicker', 'car', 'carFar'];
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
          if (key === 'steps') {
            tryPlayPendingIntroSteps();
          }
        }).catch(function () {});
      })(keys[i]);
    }
  }

  function registerSfxNode(srcNode, gainNode, isAmbient, panNode) {
    var entry = { src: srcNode, gain: gainNode, pan: panNode || null, ambient: !!isAmbient };
    activeSfxNodes.add(entry);
    srcNode.onended = function () {
      activeSfxNodes.delete(entry);
      if (ambientEntry === entry) {
        ambientEntry = null;
      }
      try {
        srcNode.disconnect();
      } catch (err) {}
      if (entry.pan) {
        try {
          entry.pan.disconnect();
        } catch (err) {}
      }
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
    if (entry.pan) {
      try {
        entry.pan.disconnect();
      } catch (err) {}
    }
    try {
      entry.gain.disconnect();
    } catch (err) {}
  }

  function setHush(level, sec) {
    var clamped = Math.max(0, Math.min(1, Number(level)));
    hushLevel = isFinite(clamped) ? clamped : 1;
    if (!ambientEntry || !audioCtx || audioCtx.state === 'closed') {
      return;
    }
    try {
      var param = ambientEntry.gain.gain;
      var now = audioCtx.currentTime;
      var target = AMBIENT_BASE_GAIN * hushLevel;
      var dur = Number(sec);
      if (typeof param.cancelAndHoldAtTime === 'function') {
        param.cancelAndHoldAtTime(now);
      } else {
        var cur = param.value;
        param.cancelScheduledValues(now);
        param.setValueAtTime(cur, now);
      }
      if (!isFinite(dur) || dur <= 0) {
        param.setValueAtTime(target, now);
      } else {
        param.linearRampToValueAtTime(target, now + dur);
      }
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
      var gain = ctx.createGain();
      var now = ctx.currentTime;
      var target = AMBIENT_BASE_GAIN * hushLevel;
      if (target <= 0.0001) {
        gain.gain.setValueAtTime(0, now);
      } else {
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(target, now + 1.2);
      }
      src.connect(gain);
      gain.connect(ctx.destination);
      ambientEntry = registerSfxNode(src, gain, true);
      src.start(now, 0);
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
      if (entry.pan) {
        try {
          entry.pan.disconnect();
        } catch (err) {}
      }
      try {
        entry.gain.disconnect();
      } catch (err) {}
    }
  }

  function tryPlayPendingIntroSteps() {
    if (!pendingIntroStepsToken) {
      return;
    }
    if (pendingIntroStepsToken !== runToken || phase !== 'intro') {
      pendingIntroStepsToken = 0;
      return;
    }
    if (!soundOn || !startedOnce || document.hidden || !sfxBuffers.steps) {
      return;
    }
    pendingIntroStepsToken = 0;
    playSfx('steps', 0.7);
  }

  function playSfx(key, gainVal, panVal, offsetSec, fadeInSec) {
    if (!soundOn || !startedOnce || document.hidden) {
      return;
    }
    var buf = sfxBuffers[key];
    if (!buf) {
      return;
    }
    var offset = (typeof offsetSec === 'number' && isFinite(offsetSec) && offsetSec > 0) ? offsetSec : 0;
    if (offset > 0 && isFinite(buf.duration) && offset >= buf.duration) {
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
      var targetGain = typeof gainVal === 'number' ? gainVal : 1;
      var fadeIn = (typeof fadeInSec === 'number' && isFinite(fadeInSec) && fadeInSec > 0)
        ? fadeInSec
        : (offset > 0 ? 0.25 : 0);
      var now = ctx.currentTime;
      if (fadeIn > 0 && targetGain > 0) {
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(targetGain, now + fadeIn);
      } else {
        gain.gain.setValueAtTime(targetGain, now);
      }
      var panNode = null;
      if (typeof panVal === 'number' && isFinite(panVal) && typeof ctx.createStereoPanner === 'function') {
        panNode = ctx.createStereoPanner();
        panNode.pan.value = Math.max(-1, Math.min(1, panVal));
        src.connect(gain);
        gain.connect(panNode);
        panNode.connect(ctx.destination);
      } else {
        src.connect(gain);
        gain.connect(ctx.destination);
      }
      registerSfxNode(src, gain, false, panNode);
      src.start(now, offset);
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

  function formatCallTime(ms) {
    var totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    var min = Math.floor(totalSec / 60);
    var sec = totalSec % 60;
    return min + ':' + (sec < 10 ? '0' : '') + sec;
  }

  function setCallWaveActive(active) {
    if (els.callWave) {
      els.callWave.classList.toggle('is-speaking', !!active);
    }
  }

  function renderCallTimer() {
    if (!els.callTimer) {
      return;
    }
    var elapsed = callActive ? Math.max(0, activeNow() - callStartedAt) : 0;
    els.callTimer.textContent = formatCallTime(elapsed);
  }

  function scheduleCallTimerTick() {
    callTimerEntry = cancelTimer(callTimerEntry);
    if (!callActive) {
      return;
    }
    var elapsed = Math.max(0, activeNow() - callStartedAt);
    var remain = 1000 - (elapsed % 1000);
    var token = runToken;
    callTimerEntry = safeTimeout(function () {
      callTimerEntry = null;
      if (!callActive || token !== runToken) {
        return;
      }
      renderCallTimer();
      scheduleCallTimerTick();
    }, remain > 0 ? remain : 1000, token);
  }

  function syncCallTimer() {
    if (!callActive) {
      if (els.callStatus) {
        els.callStatus.hidden = true;
      }
      setCallWaveActive(false);
      callTimerEntry = cancelTimer(callTimerEntry);
      return;
    }
    if (els.callStatus) {
      els.callStatus.hidden = false;
    }
    renderCallTimer();
    scheduleCallTimerTick();
  }

  function startCallTimer() {
    callActive = true;
    callStartedAt = activeNow();
    syncCallTimer();
  }

  function resumeCallTimerFrom(elapsedMs) {
    callActive = true;
    callStartedAt = activeNow() - Math.max(0, Number(elapsedMs) || 0);
    syncCallTimer();
  }

  function stopCallTimer() {
    callActive = false;
    callStartedAt = 0;
    callTimerEntry = cancelTimer(callTimerEntry);
    setCallWaveActive(false);
    if (els.callStatus) {
      els.callStatus.hidden = true;
    }
    if (els.callTimer) {
      els.callTimer.textContent = '0:00';
    }
  }

  function stopVoice(notifyDone) {
    var session = voiceSession;
    voiceSession = null;
    voiceTimer = cancelTimer(voiceTimer);
    setCallWaveActive(false);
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

  function isVoiceSessionPlayingTarget(session, audio) {
    return !!(
      session &&
      !session.done &&
      !session.muted &&
      !session.audioFailed &&
      !session.audioPausedByHide &&
      !document.hidden &&
      soundOn &&
      session.token === runToken &&
      voiceSession === session &&
      session.audio === audio
    );
  }

  function requestVoicePlay(session) {
    if (!session || !session.audio || session.done || session.muted || session.audioFailed || session.token !== runToken || voiceSession !== session) {
      return;
    }
    var audio = session.audio;
    var reqId = (session.playId || 0) + 1;
    session.playId = reqId;
    var onReject = function () {
      if (session.playId !== reqId || !isVoiceSessionPlayingTarget(session, audio)) {
        return;
      }
      session.audioFailed = true;
      setCallWaveActive(false);
      session.fallbackWithRemaining();
    };
    try {
      session.audioWaiting = false;
      var p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          if (session.playId !== reqId || !isVoiceSessionPlayingTarget(session, audio) || audio.paused || audio.ended || session.audioWaiting) {
            return;
          }
          if (session.isPolice) {
            setCallWaveActive(true);
          }
        }, onReject);
      }
    } catch (err) {
      onReject();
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
      audio.addEventListener('playing', function () {
        if (session.token !== runToken || voiceSession !== session || session.audio !== audio) {
          return;
        }
        session.audioWaiting = false;
        if (!isVoiceSessionPlayingTarget(session, audio)) {
          return;
        }
        if (session.isPolice) {
          setCallWaveActive(true);
        }
      });
      audio.addEventListener('waiting', function () {
        if (session.token !== runToken || voiceSession !== session || session.audio !== audio) {
          return;
        }
        session.audioWaiting = true;
        setCallWaveActive(false);
      });
      audio.addEventListener('pause', function () {
        if (session.token !== runToken || voiceSession !== session || session.audio !== audio) {
          return;
        }
        session.audioWaiting = false;
        setCallWaveActive(false);
      });
      audio.addEventListener('ended', session.finish, { once: true });
      audio.addEventListener('error', function () {
        if (session.done || session.muted || session.token !== runToken || voiceSession !== session) {
          return;
        }
        session.audioFailed = true;
        session.audioPausedByHide = false;
        setCallWaveActive(false);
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
      setCallWaveActive(false);
      session.fallbackWithRemaining();
    }
  }

  function playVoice(src, token, onDone, text, isPolice) {
    stopVoice(false);
    var startedAt = activeNow();
    var fallbackMs = getTextFallbackMs(text);
    var session = {
      token: token,
      src: src || '',
      onDone: onDone || null,
      isPolice: !!isPolice,
      done: false,
      muted: false,
      audio: null,
      playId: 0,
      audioPausedByHide: false,
      audioWaiting: false,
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
    setCallWaveActive(false);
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
    setCallWaveActive(false);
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
    } else {
      setHush(hushLevel, 0);
    }
    tryPlayPendingIntroSteps();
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
    }, text, speaker === '경찰');
  }

  function stopAllSound() {
    stopVoice(false);
    stopAllSfx(true);
    stopAmbient();
    syncAudioContext();
  }

  function updateSoundButton() {
    els.btnSound.setAttribute('aria-label', soundOn ? STORY.ui.soundOn : STORY.ui.soundOff);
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
      tryPlayPendingIntroSteps();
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
    choiceSelecting = false;
    choiceSelectTimer = cancelTimer(choiceSelectTimer);
    dialogueUnfoldTimer = cancelTimer(dialogueUnfoldTimer);
    pointsHighlightTimer = cancelTimer(pointsHighlightTimer);
    lastDialogueSpeaker = null;
    if (els.dialogueBox) {
      els.dialogueBox.classList.remove('dialogue-box--unfold');
    }
    if (els.pointsScreen) {
      els.pointsScreen.classList.remove('is-highlighting');
      els.pointsScreen.classList.remove('is-highlighted');
    }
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

  function resetToastPosition() {
    if (!els.toast) {
      return;
    }
    els.toast.classList.remove('toast--above-dialogue');
    els.toast.style.top = '';
    els.toast.style.bottom = '';
  }

  function getDialogueTopRect() {
    if (!els.dialogue || els.dialogue.hidden) {
      return null;
    }
    var wrapRect = els.dialogue.getBoundingClientRect();
    var boxRect = els.dialogueBox ? els.dialogueBox.getBoundingClientRect() : null;
    if (wrapRect && wrapRect.height > 0) {
      if (boxRect && boxRect.height > 0) {
        return { top: Math.max(wrapRect.top, boxRect.top) };
      }
      return { top: wrapRect.top };
    }
    if (boxRect && boxRect.height > 0) {
      return { top: boxRect.top };
    }
    return null;
  }

  function updateActionCaptionPosition() {
    if (!els.toast || els.toast.hidden || !els.toast.classList.contains('toast--action') || phase !== 'call') {
      resetToastPosition();
      return;
    }
    var appRect = els.app ? els.app.getBoundingClientRect() : null;
    var screenH = (appRect && appRect.height > 0) ? appRect.height : window.innerHeight;
    if (!(screenH < 640)) {
      resetToastPosition();
      return;
    }
    var dlgTopInfo = getDialogueTopRect();
    if (!dlgTopInfo) {
      resetToastPosition();
      return;
    }
    var containerBottom = (appRect && appRect.height > 0) ? appRect.bottom : screenH;
    var bottomPx = Math.max(8, containerBottom - dlgTopInfo.top + 8);
    els.toast.classList.add('toast--above-dialogue');
    els.toast.style.top = 'auto';
    els.toast.style.bottom = bottomPx + 'px';
  }

  function showToast(text, duration) {
    toastTimer = cancelTimer(toastTimer);
    els.toast.classList.remove('toast--action');
    resetToastPosition();
    els.toast.textContent = text;
    els.toast.hidden = false;
    toastTimer = safeTimeout(function () {
      els.toast.hidden = true;
      els.toast.classList.remove('toast--action');
      resetToastPosition();
      toastTimer = null;
    }, duration || 2000);
  }

  function showActionCaption(text, duration) {
    toastTimer = cancelTimer(toastTimer);
    els.toast.classList.add('toast--action');
    els.toast.textContent = text;
    els.toast.hidden = false;
    updateActionCaptionPosition();
    toastTimer = safeTimeout(function () {
      els.toast.hidden = true;
      els.toast.classList.remove('toast--action');
      resetToastPosition();
      toastTimer = null;
    }, duration || 2600);
  }

  function hideToast() {
    toastTimer = cancelTimer(toastTimer);
    els.toast.classList.remove('toast--action');
    resetToastPosition();
    els.toast.hidden = true;
  }

  function hasClue(id) {
    return cluesFound.indexOf(id) !== -1;
  }

  function hasRequiredCombineClues() {
    var required = (STORY.call && STORY.call.combine && STORY.call.combine.requiredClues) || [];
    for (var i = 0; i < required.length; i++) {
      if (!hasClue(required[i])) {
        return false;
      }
    }
    return true;
  }

  function itemUnlocksChoice(itemId) {
    var questions = (STORY.call && STORY.call.questions) || [];
    for (var i = 0; i < questions.length; i++) {
      var choices = questions[i].choices || [];
      for (var j = 0; j < choices.length; j++) {
        if (choices[j] && choices[j].needs === itemId) {
          return true;
        }
      }
    }
    return false;
  }

  function announceForScreenReader(text) {
    if (!els.srAnnounce) {
      return;
    }
    els.srAnnounce.textContent = text || '';
  }

  function hideClueFly() {
    clueFlyTimer = cancelTimer(clueFlyTimer);
    if (els.clueFly) {
      els.clueFly.hidden = true;
      els.clueFly.classList.remove('is-flying');
    }
  }

  function playClueFly(id) {
    if (reducedMotion || !els.clueFly || !els.clueFlyImg) {
      return;
    }
    hideClueFly();
    els.clueFlyImg.src = 'assets/clue_' + id + '.jpg';
    var appRect = els.app ? els.app.getBoundingClientRect() : null;
    var w = (appRect && appRect.width > 0) ? appRect.width : (window.innerWidth || 390);
    var h = (appRect && appRect.height > 0) ? appRect.height : (window.innerHeight || 844);
    var slotIdx = STORY.clueOrder.indexOf(id);
    var flyX = 0;
    var flyY = h * 0.42;
    if (slotIdx !== -1 && els.btnClues && els.exploreBar && !els.exploreBar.hidden) {
      var targetBag = els.btnClues.children[slotIdx];
      if (targetBag && targetBag.getBoundingClientRect) {
        var bagRect = targetBag.getBoundingClientRect();
        if (bagRect.width > 0 && bagRect.height > 0 && appRect) {
          flyX = (bagRect.left + bagRect.width / 2) - (appRect.left + w / 2);
          flyY = (bagRect.top + bagRect.height / 2) - (appRect.top + h * 0.44);
        }
      }
    } else if (slotIdx !== -1) {
      var innerW = Math.min(w - 28, 520);
      var colW = innerW / 3;
      flyX = (slotIdx - 1) * colW;
      flyY = h * 0.48;
    }
    setStyleVar(els.clueFly, '--fly-x', Math.round(flyX) + 'px');
    setStyleVar(els.clueFly, '--fly-y', Math.round(flyY) + 'px');
    els.clueFly.hidden = false;
    void els.clueFly.offsetWidth;
    els.clueFly.classList.add('is-flying');
    clueFlyTimer = safeTimeout(function () {
      clueFlyTimer = null;
      hideClueFly();
    }, 840, runToken);
  }

  function addClue(id) {
    if (!id || !STORY.clues[id] || hasClue(id)) {
      return false;
    }
    cluesFound.push(id);
    if (cluesFound.length === 1 || cluesFound.length === 2) {
      manApproachTarget = Math.min(2, Math.max(manApproachTarget, cluesFound.length));
    }
    if (cluesFound.length === 2 && !flickerDone) {
      flickerPending = true;
    }
    renderClueBags();
    flashScene();
    announceForScreenReader(STORY.ui.clueToastPrefix + STORY.clues[id].title);
    pendingClueSettleIds.push(id);
    playClueFly(id);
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
    var innerRect = (els.exploreBarInner && els.exploreBarInner.getBoundingClientRect)
      ? els.exploreBarInner.getBoundingClientRect()
      : null;
    if (innerRect && innerRect.height > 0) {
      exploreBarTop = innerRect.top - appRect.top;
      return;
    }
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
    if (els.exploreBar && !els.exploreBar.hidden && els.btnClues && !els.btnClues.disabled) {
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
    btn.addEventListener('pointerdown', function () {
      if ((phase !== 'explore' && phase !== 'wait') || !els.clueDrawer.hidden || Room.isUnfocusing()) {
        return;
      }
      hotspotDownState = {
        id: id,
        action: typeof Room.manAction === 'function' ? Room.manAction() : null,
        at: performance.now()
      };
    });
    btn.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') {
        return;
      }
      if (ev.altKey || ev.ctrlKey || ev.metaKey) {
        return;
      }
      hotspotDownState = null;
      if ((phase !== 'explore' && phase !== 'wait') || !els.clueDrawer.hidden || Room.isUnfocusing()) {
        hotspotKeyDownState = null;
        return;
      }
      if (ev.repeat) {
        return;
      }
      hotspotKeyDownState = {
        id: id,
        action: typeof Room.manAction === 'function' ? Room.manAction() : null,
        at: performance.now()
      };
    });
    btn.addEventListener('blur', function () {
      if (hotspotKeyDownState && hotspotKeyDownState.id === id) {
        hotspotKeyDownState = null;
      }
    });
    btn.addEventListener('focus', function () {
      if (hotspotKeyDownState && hotspotKeyDownState.id !== id) {
        hotspotKeyDownState = null;
      }
    });
    btn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (ev.detail !== 0 && (pointerState.active || performance.now() < suppressHotspotClickUntil)) {
        return;
      }
      var savedAction = undefined;
      if (ev.detail === 0) {
        if (hotspotKeyDownState && hotspotKeyDownState.id === id) {
          savedAction = hotspotKeyDownState.action;
        }
        hotspotKeyDownState = null;
        hotspotDownState = null;
      } else if (hotspotDownState && hotspotDownState.id === id) {
        savedAction = hotspotDownState.action;
        resetPointerState();
      }
      onItemSelected(id, savedAction);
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

    var phoneReady = phase === 'explore' && (callOnHold ? hasRequiredCombineClues() : allCluesFound());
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
      if (phase === 'call' && els.toast && !els.toast.hidden && els.toast.classList.contains('toast--action')) {
        updateActionCaptionPosition();
      }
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
        updateActionCaptionPosition();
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
    var speakerKey = speaker || '';
    var shouldUnfold = !reducedMotion && speakerKey !== lastDialogueSpeaker;
    lastDialogueSpeaker = speakerKey;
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
    if (els.dialogueBox) {
      dialogueUnfoldTimer = cancelTimer(dialogueUnfoldTimer);
      els.dialogueBox.classList.remove('dialogue-box--unfold');
      if (shouldUnfold) {
        void els.dialogueBox.offsetWidth;
        els.dialogueBox.classList.add('dialogue-box--unfold');
        dialogueUnfoldTimer = safeTimeout(function () {
          dialogueUnfoldTimer = null;
          if (els.dialogueBox) {
            els.dialogueBox.classList.remove('dialogue-box--unfold');
          }
        }, 170, runToken);
      }
    }
    els.dialogueNext.hidden = true;
    startTypewriter(text, function () {
      if (options.showNext && !dialogueChoicesEnabled) {
        els.dialogueNext.hidden = false;
      }
      if (phase === 'call') {
        updateCallSafeArea();
        updateActionCaptionPosition();
      }
      if (options.onTyped) {
        options.onTyped();
      }
    });
    if (phase === 'call') {
      updateCallSafeArea();
      updateActionCaptionPosition();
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
    if (phase === 'intro' && introFadeTimer) {
      introFadeTimer = cancelTimer(introFadeTimer);
      Room.setBlackout(0, true);
    }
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

  function setChoices(choices, opts) {
    choiceSelecting = false;
    choiceSelectTimer = cancelTimer(choiceSelectTimer);
    var prevChildren = els.choiceList.children;
    for (var prevIdx = 0; prevIdx < prevChildren.length; prevIdx++) {
      if (prevChildren[prevIdx]._shakeTimer) {
        prevChildren[prevIdx]._shakeTimer = cancelTimer(prevChildren[prevIdx]._shakeTimer);
      }
    }
    els.choiceList.innerHTML = '';
    if (!choices || choices.length === 0) {
      els.choiceList.hidden = true;
      dialogueChoicesEnabled = false;
      if (els.app) {
        els.app.classList.remove('is-deciding');
      }
      if (phase === 'call') {
        updateCallSafeArea();
        updateActionCaptionPosition();
      }
      return;
    }
    var animate = !(opts && opts.animate === false) && !reducedMotion;
    dialogueChoicesEnabled = true;
    els.dialogueNext.hidden = true;
    if (els.app) {
      els.app.classList.toggle('is-deciding', phase === 'call' && choices.length >= 2);
    }
    for (var i = 0; i < choices.length; i++) {
      (function (ch, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        if (ch.locked) {
          btn.className = 'choice-btn choice-btn--locked' + (animate ? ' choice-btn--enter' : '');
          btn.setAttribute('aria-disabled', 'true');
          btn.setAttribute('aria-label', ch.lockedLabel || STORY.ui.lockedChoiceLabel);
          if (animate) {
            setStyleVar(btn, '--choice-delay', (idx * 60) + 'ms');
          }
          var redact = document.createElement('span');
          redact.className = 'choice-redact';
          redact.setAttribute('aria-hidden', 'true');
          var bar1 = document.createElement('span');
          bar1.className = 'choice-redact-bar choice-redact-bar--1';
          var bar2 = document.createElement('span');
          bar2.className = 'choice-redact-bar choice-redact-bar--2';
          redact.appendChild(bar1);
          redact.appendChild(bar2);
          var lockIcon = document.createElement('span');
          lockIcon.className = 'choice-lock-icon';
          lockIcon.setAttribute('aria-hidden', 'true');
          lockIcon.innerHTML = LOCK_SVG_HTML;
          btn.appendChild(redact);
          btn.appendChild(lockIcon);
          btn.addEventListener('click', function () {
            if (choiceSelecting || reducedMotion) {
              return;
            }
            btn._shakeTimer = cancelTimer(btn._shakeTimer);
            btn.classList.remove('choice-btn--enter');
            btn.classList.remove('is-shaking');
            void btn.offsetWidth;
            btn.classList.add('is-shaking');
            btn._shakeTimer = safeTimeout(function () {
              btn._shakeTimer = null;
              btn.classList.remove('choice-btn--enter');
              btn.classList.remove('is-shaking');
            }, 300, runToken);
          });
          els.choiceList.appendChild(btn);
          return;
        }
        btn.className = 'choice-btn' + (ch.primary ? ' choice-btn--primary' : '') + (ch.selected ? ' choice-btn--selected' : '') + (animate ? ' choice-btn--enter' : '');
        if (animate) {
          setStyleVar(btn, '--choice-delay', (idx * 60) + 'ms');
        }
        var labelSpan = document.createElement('span');
        labelSpan.textContent = ch.label;
        btn.appendChild(labelSpan);
        if (ch.sub) {
          var subSpan = document.createElement('span');
          subSpan.className = 'choice-btn-sub';
          subSpan.textContent = ch.sub;
          btn.appendChild(subSpan);
        }
        if (ch.reveal && !reducedMotion) {
          var mask = document.createElement('span');
          mask.className = 'choice-reveal-mask';
          mask.setAttribute('aria-hidden', 'true');
          setStyleVar(mask, '--reveal-delay', (idx * 60 + 120) + 'ms');
          btn.appendChild(mask);
          safeTimeout(function () {
            if (mask.parentNode === btn && typeof btn.removeChild === 'function') {
              btn.removeChild(mask);
            } else {
              mask.hidden = true;
            }
          }, idx * 60 + 500, runToken);
        }
        btn.addEventListener('click', function () {
          if (choiceSelecting || performance.now() < suppressChoiceClickUntil) {
            return;
          }
          if (btn.parentNode !== els.choiceList) {
            return;
          }
          if (els.app) {
            els.app.classList.remove('is-deciding');
          }
          stopVoice(false);
          if (ch.immediate || reducedMotion) {
            if (ch.onClick) {
              ch.onClick();
            }
            return;
          }
          choiceSelecting = true;
          var selectToken = runToken;
          var siblings = els.choiceList.children;
          for (var s = 0; s < siblings.length; s++) {
            var sib = siblings[s];
            if (sib._shakeTimer) {
              sib._shakeTimer = cancelTimer(sib._shakeTimer);
            }
            sib.classList.remove('choice-btn--enter');
            sib.classList.remove('is-shaking');
            if (sib === btn) {
              sib.classList.add('choice-btn--picked');
            } else {
              sib.classList.add('choice-btn--dismiss');
            }
          }
          choiceSelectTimer = safeTimeout(function () {
            choiceSelectTimer = null;
            choiceSelecting = false;
            if (selectToken !== runToken) {
              return;
            }
            if (ch.onClick) {
              ch.onClick();
            }
          }, 180, selectToken);
        });
        els.choiceList.appendChild(btn);
      })(choices[i], i);
    }
    els.choiceList.hidden = false;
    if (phase === 'call') {
      updateCallSafeArea();
      updateActionCaptionPosition();
    }
  }

  // ---- 단서 서랍 ----
  function resetCallTapState() {
    if (callTapState.id !== null && els.viewport && els.viewport.releasePointerCapture) {
      try {
        if (!els.viewport.hasPointerCapture || els.viewport.hasPointerCapture(callTapState.id)) {
          els.viewport.releasePointerCapture(callTapState.id);
        }
      } catch (err) {}
    }
    callTapState.active = false;
    callTapState.id = null;
    callTapState.startX = 0;
    callTapState.startY = 0;
    callTapState.moved = false;
    callTapState.downAction = null;
    callTapState.downAt = 0;
  }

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
    pointerState.downAction = null;
    pointerState.downAt = 0;
    hotspotDownState = null;
    hotspotKeyDownState = null;
    resetCallTapState();
  }

  function openClueDrawer() {
    if (cluesFound.length === 0) {
      return;
    }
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
    if (phase === 'wait') {
      showPendingManBackCaption();
    }
    if (phase === 'explore') {
      scheduleShelterFlickerIfPending();
    }
    els.btnClues.focus();
  }

  function scheduleShelterFlickerIfPending() {
    if (!flickerPending || flickerDone || phase !== 'explore' || !els.clueDrawer.hidden) {
      return;
    }
    flickerPending = false;
    flickerDone = true;
    var fToken = runToken;
    flickerTimer = cancelTimer(flickerTimer);
    flickerTimer = safeTimeout(function () {
      flickerTimer = null;
      if (fToken !== runToken) {
        return;
      }
      if (phase !== 'explore' || !els.clueDrawer.hidden) {
        flickerPending = true;
        flickerDone = false;
        return;
      }
      if (typeof Room.flickerShelterLight === 'function') {
        Room.flickerShelterLight();
      }
      playSfx('flicker', 0.5);
      setHush(0.3, 0.35);
      if (typeof Room.playMan === 'function') {
        Room.playMan('listen');
      }
      flickerHushTimer = cancelTimer(flickerHushTimer);
      flickerHushTimer = safeTimeout(function () {
        flickerHushTimer = null;
        if (fToken === runToken && (phase === 'explore' || phase === 'inspect')) {
          setHush(1, 0.7);
        }
      }, 2500, fToken);
    }, 1200, fToken);
  }

  function onRoomFrame() {
    updateHotspots();
    if (phase === 'explore' && !Room.isUnfocusing() && els.clueDrawer.hidden) {
      var nextApproachFrac = manApproachDone < manApproachTarget
        ? (manApproachDone === 0 ? 0.35 : 0.7)
        : null;
      var info = typeof Room.getManScreenInfo === 'function'
        ? Room.getManScreenInfo(nextApproachFrac)
        : { onScreen: false, fullyOffScreen: false, pan: 0 };
      if (manApproachDone < manApproachTarget) {
        if (info.fullyOffScreen) {
          if (manOffScreenSince === 0) {
            manOffScreenSince = activeNow();
          } else if (activeNow() - manOffScreenSince > 700) {
            manApproachDone += 1;
            if (typeof Room.setManApproach === 'function') {
              Room.setManApproach(manApproachDone === 1 ? 0.35 : 0.7);
            }
            playSfx('step1', 0.85, info.pan);
            manCloserPendingToast = true;
            manOffScreenSince = activeNow();
          }
        } else {
          manOffScreenSince = 0;
        }
      } else {
        manOffScreenSince = 0;
      }
      if (manCloserPendingToast && !manCloserToastShown && info.onScreen) {
        manCloserPendingToast = false;
        manCloserToastShown = true;
        if (STORY.manAct && STORY.manAct.closerLine) {
          showToast(STORY.manAct.closerLine, 2600);
        }
      }
      updateExploreHint(info.onScreen);
    } else {
      manOffScreenSince = 0;
    }
  }

  // ---- 단계 진입 ----
  function resetRunData() {
    cluesFound = [];
    inspectedItems = [];
    unlockedChoiceItems = [];
    revealedNeedsChoices = [];
    pendingClueSettleIds = [];
    hasDragged = false;
    callOnHold = false;
    coverStarting = false;
    if (els.coverLabel) {
      els.coverLabel.classList.remove('is-leaving');
    }
    stopCallTimer();
    hideClueFly();
    announceForScreenReader('');
    waitActive = false;
    roadLineActive = false;
    roadLineTypedDone = false;
    roadLineTypedAt = 0;
    pendingAutoLight = false;
    pendingManBackCaption = false;
    policeLit = false;
    policeArrived = false;
    callManNearLocked = false;
    callManPose = 'room';
    gameOverState = null;
    suppressChoiceClickUntil = 0;
    endingIndex = 0;
    hasSeenManAction = false;
    manApproachTarget = 0;
    manApproachDone = 0;
    manOffScreenSince = 0;
    manCloserPendingToast = false;
    manCloserToastShown = false;
    flickerPending = false;
    flickerDone = false;
    introWaiting = false;
    lastDialogueSpeaker = null;
    setHush(1, 0);
    dialogueQueue = [];
    dialogueOnFinish = null;
    dialogueChoicesEnabled = false;
    dialogueLockedAdvance = false;
    menuSignals.reset();
    renderClueBags();
    if (els.clueDrawerList) {
      els.clueDrawerList.innerHTML = '';
    }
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
    Room.setTension(0);
    Room.resetShelterLight();
    Room.setBlackout(0, true);
    Room.setPolice(false);
    Room.resetMan();
    Room.setIdleSway(true);
  }

  function beginIntroReveal(token, instant) {
    if (!introWaiting || token !== runToken) {
      return;
    }
    introWaiting = false;
    introWaitTimer = cancelTimer(introWaitTimer);
    if (instant || reducedMotion) {
      introFadeTimer = cancelTimer(introFadeTimer);
      Room.setBlackout(0, true);
    } else {
      var fadeMs = 1600;
      var fadeStart = activeNow();
      var stepFade = function () {
        introFadeTimer = null;
        if (token !== runToken) {
          return;
        }
        var progress = Math.min(1, Math.max(0, (activeNow() - fadeStart) / fadeMs));
        var eased = progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        Room.setBlackout(1 - eased, true);
        if (progress < 1) {
          introFadeTimer = safeTimeout(stepFade, 30, token);
        }
      };
      introFadeTimer = safeTimeout(stepFade, 30, token);
    }
    showDialogueSequence(STORY.intro.lines, function () {
      enterExplore();
    });
  }

  function onStartClick() {
    if (phase !== 'cover' || coverStarting) {
      return;
    }
    coverStarting = true;
    startedOnce = true;
    ensureAudioContext(true);
    ensureSfxDecoded();
    if (reducedMotion || !els.coverLabel) {
      startGame();
      return;
    }
    els.coverLabel.classList.add('is-leaving');
    coverExitTimer = safeTimeout(function () {
      coverExitTimer = null;
      startGame();
    }, 280, runToken);
  }

  function startGame() {
    startedOnce = true;
    clearSceneFlash();
    var token = bumpToken();
    resetRunData();
    phase = 'intro';
    ensureAudioContext(true);
    ensureSfxDecoded();
    hideAllScreens();
    setStageClass('intro');
    els.topbar.hidden = false;
    Room.setTension(0);
    Room.resetShelterLight();
    Room.setPolice(false);
    Room.resetMan();
    Room.setIdleSway(false);
    Room.unfocus(false);
    Room.setBlackout(1, true);
    startAmbient();
    pendingIntroStepsToken = token;
    tryPlayPendingIntroSteps();
    introWaiting = true;
    introWaitTimer = safeTimeout(function () {
      beginIntroReveal(token, false);
    }, 1300, token);
  }

  function updateExploreHint(manOnScreen) {
    var prevText = els.exploreHint.textContent;
    var nextText = prevText;
    if (phase === 'explore') {
      var manVisible = typeof manOnScreen === 'boolean'
        ? manOnScreen
        : (typeof Room.getManScreenInfo === 'function' ? Room.getManScreenInfo().onScreen : false);
      if (callOnHold) {
        nextText = hasRequiredCombineClues() ? STORY.ui.hintCallReturn : STORY.ui.hintCallHold;
      } else if (allCluesFound()) {
        nextText = STORY.ui.hintPhoneReady;
      } else if (hasDragged && !hasSeenManAction && manVisible && STORY.manAct && STORY.manAct.hint) {
        nextText = STORY.manAct.hint;
      } else if (hasDragged) {
        nextText = '';
      } else {
        nextText = STORY.ui.hintDrag;
      }
    } else if (phase === 'wait') {
      nextText = policeArrived ? STORY.ui.hintWaitPolice : STORY.ui.hintWaitRoad;
    }
    if (nextText !== prevText || els.exploreHint.hidden !== !nextText) {
      els.exploreHint.textContent = nextText;
      els.exploreHint.hidden = !nextText;
      if (els.exploreBar && !els.exploreBar.hidden) {
        updateExploreBarBounds();
      }
    }
  }

  function enterExplore() {
    pendingIntroStepsToken = 0;
    introWaiting = false;
    introWaitTimer = cancelTimer(introWaitTimer);
    introFadeTimer = cancelTimer(introFadeTimer);
    Room.setBlackout(0, true);
    phase = 'explore';
    hideAllScreens();
    setStageClass('explore');
    els.topbar.hidden = false;
    els.exploreBar.hidden = false;
    syncCallTimer();
    renderClueBags();
    if (pendingClueSettleIds.length > 0) {
      var settleIds = pendingClueSettleIds.slice();
      pendingClueSettleIds = [];
      if (!reducedMotion && els.btnClues) {
        var settledEls = [];
        for (var si = 0; si < els.btnClues.children.length; si++) {
          var bagEl = els.btnClues.children[si];
          if (bagEl && bagEl.dataset && settleIds.indexOf(bagEl.dataset.clueId) !== -1) {
            bagEl.classList.add('clue-bag--settle');
            settledEls.push(bagEl);
          }
        }
        if (settledEls.length > 0) {
          clueSettleTimer = cancelTimer(clueSettleTimer);
          clueSettleTimer = safeTimeout(function () {
            clueSettleTimer = null;
            for (var sj = 0; sj < settledEls.length; sj++) {
              settledEls[sj].classList.remove('clue-bag--settle');
            }
          }, 380, runToken);
        }
      }
    }
    updateExploreHint();
    updateExploreBarBounds();
    Room.unfocus(true);
    updateHotspots();
    scheduleShelterFlickerIfPending();
  }

  function onItemSelected(id, capturedAction) {
    if (Room.isUnfocusing()) {
      return;
    }
    if (phase === 'explore') {
      inspectItem(id, capturedAction);
    } else if (phase === 'wait') {
      inspectWaitItem(id, capturedAction);
    }
  }

  function inspectItem(id, capturedAction) {
    var item = STORY.items[id];
    if (!item) {
      return;
    }
    var actionAtPress = id === 'man'
      ? (capturedAction !== undefined
        ? capturedAction
        : (typeof Room.manAction === 'function' ? Room.manAction() : null))
      : null;
    phase = 'inspect';
    hideAllScreens();
    setStageClass('inspect');
    els.topbar.hidden = false;
    markInspected(id);
    if (id !== 'phone' && itemUnlocksChoice(id) && unlockedChoiceItems.indexOf(id) === -1) {
      unlockedChoiceItems.push(id);
      showToast(STORY.ui.newChoiceToast, 2200);
    }
    Room.focus(id);

    if (id === 'phone') {
      if (callOnHold) {
        resumeCallCombine();
        return;
      }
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
              startCallSequence();
            }
          }
        ]);
      }
      return;
    }

    if (id === 'man' && STORY.manAct) {
      var alreadyHadClue = item.clueId ? hasClue(item.clueId) : true;
      var actObj = actionAtPress && STORY.manAct.actions ? STORY.manAct.actions[actionAtPress] : null;
      if (actObj && actObj.text) {
        hasSeenManAction = true;
        if (!alreadyHadClue) {
          addClue(item.clueId);
          showDialogueSequence([actObj.text].concat(item.lines), function () {
            enterExplore();
          });
        } else {
          showDialogueSequence([actObj.text], function () {
            enterExplore();
          });
        }
      } else if (alreadyHadClue) {
        showDialogueSequence([STORY.manAct.idleLine], function () {
          enterExplore();
        });
      } else {
        addClue(item.clueId);
        showDialogueSequence(item.lines, function () {
          enterExplore();
        });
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
  function getCallQuestionMood(index) {
    if (index === 2) {
      return { tension: 0.85, hush: 0.15 };
    }
    return { tension: 0.45, hush: 1 };
  }

  function startCallSequence() {
    var token = bumpToken();
    callOnHold = false;
    stopCallTimer();
    phase = 'call';
    callManNearLocked = false;
    callManPose = 'room';
    pendingManBackCaption = false;
    gameOverState = null;
    hideAllScreens();
    setStageClass('call');
    els.topbar.hidden = false;
    Room.resetShelterLight();
    Room.setTension(0);
    setHush(1, 0.3);
    if (manApproachDone === 0) {
      Room.setMan('room');
    }
    Room.focus('phone');

    safeTimeout(function () {
      updateCallSafeArea();
      Room.focus('call');
      playDialTonePair(token).then(function () {
        if (token !== runToken) {
          return;
        }
        startCallTimer();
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

  function resumeCallCombine() {
    callOnHold = false;
    var token = bumpToken();
    phase = 'call';
    hideAllScreens();
    setStageClass('call');
    els.topbar.hidden = false;
    syncCallTimer();
    Room.resetShelterLight();
    Room.focus('call');
    updateCallSafeArea(true);
    showCombinePrompt(token);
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
    Room.setTension(0.25);
    setHush(1, 0.3);
    var combine = STORY.call.combine;
    var selected = [];
    var hasAnimatedList = false;
    var canLookAround = !hasRequiredCombineClues();
    var renderCombine = function (messageText, focusId) {
      var prevScrollTop = focusId ? els.dialogue.scrollTop : 0;
      showDialogueSingle('', messageText || combine.prompt, {
        showNext: false,
        lockAdvance: true
      });
      var opts = STORY.clueOrder.map(function (cid) {
        if (!hasClue(cid)) {
          return {
            locked: true,
            lockedLabel: STORY.ui.lockedClueLabel
          };
        }
        var clue = STORY.clues[cid];
        var isSel = selected.indexOf(cid) !== -1;
        var wouldComplete = false;
        if (cid !== combine.wrongClueId && !isSel) {
          wouldComplete = hasAllRequiredClues(selected.concat([cid]), combine.requiredClues);
        }
        return {
          label: clue.title,
          sub: clue.summary,
          selected: isSel,
          immediate: !wouldComplete,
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
      if (canLookAround) {
        opts.push({
          label: combine.lookAroundButton,
          onClick: function () {
            if (token !== runToken) {
              return;
            }
            callOnHold = true;
            enterExplore();
          }
        });
      }
      setChoices(opts, { animate: !hasAnimatedList });
      hasAnimatedList = true;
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
    callOnHold = false;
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
    setHush(0.25, 0.4);
    Room.setTension(0.6);
    playSfx('steps', 0.9);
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
    var mood = getCallQuestionMood(index);
    Room.setTension(mood.tension);
    setHush(mood.hush, 0.45);
    var showPrompt = function () {
      if (token !== runToken) {
        return;
      }
      showDialogueSingle(q.speaker, q.text, {
        showNext: false,
        lockAdvance: true
      });
      var answered = false;
      callHesitateTimer = cancelTimer(callHesitateTimer);
      callHesitateHushTimer = cancelTimer(callHesitateHushTimer);
      callHesitateTimer = safeTimeout(function () {
        callHesitateTimer = null;
        if (answered || token !== runToken || phase !== 'call') {
          return;
        }
        var loopArr = STORY.manAct && STORY.manAct.loops && STORY.manAct.loops[callManPose];
        var motionName = (loopArr && loopArr.indexOf('listen') !== -1) ? 'listen' : 'look';
        if (typeof Room.playMan === 'function') {
          Room.playMan(motionName);
        }
        setHush(0.1, 0.3);
        callHesitateHushTimer = cancelTimer(callHesitateHushTimer);
        callHesitateHushTimer = safeTimeout(function () {
          callHesitateHushTimer = null;
          if (!answered && token === runToken && phase === 'call') {
            setHush(mood.hush, 0.5);
          }
        }, 2500, token);
      }, 7000, token);
      setChoices(q.choices.map(function (c) {
        if (c.needs && inspectedItems.indexOf(c.needs) === -1) {
          return {
            locked: true,
            lockedLabel: STORY.ui.lockedChoiceLabel
          };
        }
        var shouldReveal = false;
        if (c.needs && revealedNeedsChoices.indexOf(c.needs) === -1) {
          revealedNeedsChoices.push(c.needs);
          shouldReveal = true;
        }
        return {
          label: c.label,
          reveal: shouldReveal,
          onClick: function () {
            if (answered || token !== runToken) {
              return;
            }
            answered = true;
            callHesitateTimer = cancelTimer(callHesitateTimer);
            callHesitateHushTimer = cancelTimer(callHesitateHushTimer);
            if (c.reaction) {
              var restoreState = {
                callManNearLocked: callManNearLocked,
                callManPose: callManPose
              };
              setChoices([]);
              if (c.reaction.gameOver) {
                setHush(0, 0.15);
                Room.setTension(1);
              } else {
                setHush(0, 0.25);
                Room.setTension(0.8);
                if (typeof Room.playMan === 'function') {
                  Room.playMan('look');
                }
              }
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
              setChoices([]);
              dialogueLockedAdvance = true;
              els.dialogueNext.hidden = true;
              Room.setTension(Math.max(0, mood.tension - 0.2));
              callReliefTimer = cancelTimer(callReliefTimer);
              callReliefTimer = safeTimeout(function () {
                callReliefTimer = null;
                if (token === runToken) {
                  askCallQuestion(index + 1, token);
                }
              }, 600, token);
            }
          }
        };
      }));
      playVoice(q.audio, token, null, q.text, q.speaker === '경찰');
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
    var savedElapsedMs = callActive ? Math.max(0, activeNow() - callStartedAt) : 0;
    stopCallTimer();
    bumpToken();
    phase = 'gameover';
    pendingManBackCaption = false;
    gameOverState = {
      index: index,
      callManNearLocked: !!(restoreState && restoreState.callManNearLocked),
      callManPose: (restoreState && restoreState.callManPose) || 'door',
      callElapsedMs: savedElapsedMs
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
    Room.setBlackout(1, true);
    Room.setTension(0);
    playCallDisconnectTone();
    els.gameoverTitle.focus();
  }

  function retryFromGameOver() {
    if (phase !== 'gameover' || !gameOverState) {
      return;
    }
    var saved = gameOverState;
    var mood = getCallQuestionMood(saved.index);
    gameOverState = null;
    var token = bumpToken();
    phase = 'call';
    pendingManBackCaption = false;
    callManNearLocked = saved.callManNearLocked;
    callManPose = saved.callManPose;
    hideAllScreens();
    setStageClass('call');
    els.topbar.hidden = false;
    els.dialogue.hidden = false;
    Room.setMan(callManPose, true);
    Room.setBlackout(0, true);
    Room.focus('call');
    resumeCallTimerFrom(saved.callElapsedMs);
    setHush(mood.hush, 0.25);
    Room.setTension(mood.tension);
    updateCallSafeArea(true);
    askCallQuestion(saved.index, token);
    updateCallSafeArea(true);
    suppressChoiceClickUntil = performance.now() + 500;
  }

  function playCallClosing(token) {
    if (token !== runToken) {
      return;
    }
    Room.setTension(0.5);
    setHush(0.4, 0.6);
    if (callManPose !== 'near') {
      callManPose = 'near';
      Room.setMan('near');
    }
    var closing = STORY.call.closing;
    var advanced = false;
    var goStay = function () {
      if (advanced || token !== runToken) {
        return;
      }
      advanced = true;
      stopVoice(false);
      showDialogueSequence(STORY.call.stayLines, function () {
        if (token !== runToken) {
          return;
        }
        enterWait();
      });
    };
    playDialogueWithVoice(closing.speaker, closing.text, closing.audio, token, {
      showNext: true,
      lockAdvance: false,
      afterVoiceMs: 700,
      onAdvance: goStay
    });
    dialogueQueue = [{ speaker: closing.speaker, text: closing.text }];
    dialogueQueueIndex = 0;
    dialogueOnFinish = goStay;
  }

  // ---- 3. 기다리기 ----
  function showPendingManBackCaption() {
    if (!pendingManBackCaption || !waitActive || phase !== 'wait' || !els.clueDrawer.hidden) {
      return;
    }
    pendingManBackCaption = false;
    if (STORY.wait && STORY.wait.manBack) {
      showActionCaption(STORY.wait.manBack, 2600);
    }
  }

  function enterWait() {
    var wasNear = callManPose === 'near';
    var token = bumpToken();
    phase = 'wait';
    callManNearLocked = false;
    callManPose = 'near';
    gameOverState = null;
    waitActive = true;
    pendingAutoLight = false;
    pendingManBackCaption = false;
    policeLit = false;
    policeArrived = false;
    hideAllScreens();
    setStageClass('wait');
    els.topbar.hidden = false;
    els.exploreBar.hidden = false;
    syncCallTimer();
    Room.unfocus(true);
    Room.setTension(0.4);
    setHush(0.5, 0.4);
    if (!wasNear) {
      Room.setMan('near');
    }
    renderClueBags();
    updateExploreHint();
    updateExploreBarBounds();
    updateHotspots();

    waitRubTimer = cancelTimer(waitRubTimer);
    waitRubTimer = safeTimeout(function () {
      waitRubTimer = null;
      if (token !== runToken || !waitActive || policeLit || phase !== 'wait' || !els.clueDrawer.hidden) {
        return;
      }
      playSfx('step1', 0.6);
      if (typeof Room.playMan === 'function') {
        Room.playMan('rub');
      }
    }, 6000, token);

    waitLookTimer = cancelTimer(waitLookTimer);
    waitLookTimer = safeTimeout(function () {
      waitLookTimer = null;
      if (token !== runToken || !waitActive || policeLit || phase !== 'wait' || !els.clueDrawer.hidden) {
        return;
      }
      if (typeof Room.playMan === 'function') {
        Room.playMan('look');
      }
    }, 13000, token);

    waitCarFarTimer = cancelTimer(waitCarFarTimer);
    waitCarFarTimer = safeTimeout(function () {
      waitCarFarTimer = null;
      if (token !== runToken || !waitActive || policeLit || phase !== 'wait' || !els.clueDrawer.hidden) {
        return;
      }
      playSfx('carFar', 0.5);
      if (typeof Room.playMan === 'function') {
        Room.playMan('look');
      }
    }, 20000, token);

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
    showPendingManBackCaption();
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
    callManPose = 'room';
    Room.setMan('room');
    Room.setTension(0.1);
    setHush(1, 0.8);
    pendingManBackCaption = true;
    var stepsDelay = reducedMotion ? 1500 : 900;
    safeTimeout(function () {
      if (token !== runToken || !waitActive) {
        return;
      }
      playSfx('steps', 0.5);
    }, stepsDelay, token);
    if (phase === 'wait') {
      updateExploreHint();
      updateHotspots();
      showPendingManBackCaption();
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
    waitCarFarTimer = cancelTimer(waitCarFarTimer);
    waitRubTimer = cancelTimer(waitRubTimer);
    waitLookTimer = cancelTimer(waitLookTimer);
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
    var driveSec = typeof Room.policeDriveDuration === 'function' ? Room.policeDriveDuration() : 1.9;
    var carOffset = reducedMotion ? 7.0 : Math.max(0, 7.7 - driveSec);
    playSfx('car', 0.75, null, carOffset, 0.25);
    Room.setPolice(true, function () {
      onPoliceCarArrived(token);
    });
  }

  function inspectWaitItem(id, capturedAction) {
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
    if (id === 'man' && STORY.manAct) {
      var actionAtPress = capturedAction !== undefined
        ? capturedAction
        : (typeof Room.manAction === 'function' ? Room.manAction() : null);
      var actObj = actionAtPress && STORY.manAct.actions ? STORY.manAct.actions[actionAtPress] : null;
      if (actObj && actObj.text) {
        hasSeenManAction = true;
        showActionCaption(actObj.text, 2600);
      } else {
        var stayLine = policeArrived
          ? STORY.manAct.idleLine
          : (STORY.wait && STORY.wait.manStay ? STORY.wait.manStay : STORY.manAct.idleLine);
        showActionCaption(stayLine, 2600);
      }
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
    stopCallTimer();
    waitActive = false;
    pendingAutoLight = false;
    pendingManBackCaption = false;
    phase = 'ending';
    endingIndex = 0;
    hideAllScreens();
    setStageClass('ending');
    els.topbar.hidden = false;
    els.endingScreen.hidden = false;
    Room.setTension(0);
    setHush(1, 0);
    Room.setMan('gone');

    if (reducedMotion) {
      endingBlackoutTimer = cancelTimer(endingBlackoutTimer);
      Room.setBlackout(1, true);
    } else {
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
    }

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
    var token = bumpToken();
    phase = 'points';
    hideAllScreens();
    setStageClass('points');
    els.topbar.hidden = false;
    els.pointsScreen.hidden = false;
    els.pointsScreen.scrollTop = 0;
    if (reducedMotion) {
      els.pointsScreen.classList.add('is-highlighted');
    } else {
      void els.pointsScreen.offsetWidth;
      els.pointsScreen.classList.add('is-highlighting');
      pointsHighlightTimer = safeTimeout(function () {
        pointsHighlightTimer = null;
        if (token !== runToken || phase !== 'points') {
          return;
        }
        els.pointsScreen.classList.remove('is-highlighting');
        els.pointsScreen.classList.add('is-highlighted');
      }, STORY.keyPoints.points.length * 380 + 160, token);
    }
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
    Room.setTension(0);
    setHush(1, 0);
    Room.setPolice(false);
    Room.setBlackout(1);
    menuSignals.learned();
  }

  // ---- 포인터 & 키보드 조작 ----
  function bindControls() {
    els.btnStart.addEventListener('click', onStartClick);
    els.btnStart.textContent = STORY.cover.startButton;
    els.btnStart.disabled = false;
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

    els.app.addEventListener('pointerdown', function (ev) {
      if (phase !== 'intro') {
        return;
      }
      if (ev.target && ev.target.closest && ev.target.closest('#topbar')) {
        return;
      }
      if (introWaiting) {
        ev.preventDefault();
        beginIntroReveal(runToken, true);
      } else if (introFadeTimer) {
        introFadeTimer = cancelTimer(introFadeTimer);
        Room.setBlackout(0, true);
      }
    });

    els.viewport.addEventListener('pointerdown', function (ev) {
      if (phase === 'call') {
        ev.preventDefault();
        if (callTapState.active) {
          return;
        }
        callTapState.active = true;
        callTapState.id = ev.pointerId;
        callTapState.startX = ev.clientX;
        callTapState.startY = ev.clientY;
        callTapState.moved = false;
        callTapState.downAction = typeof Room.manAction === 'function' ? Room.manAction() : null;
        callTapState.downAt = performance.now();
        try {
          els.viewport.setPointerCapture(ev.pointerId);
        } catch (err) {}
        return;
      }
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
      var hsId = hsBtn && hsBtn.dataset ? hsBtn.dataset.itemId || null : null;
      pointerState.active = true;
      pointerState.id = ev.pointerId;
      pointerState.startX = ev.clientX;
      pointerState.startY = ev.clientY;
      pointerState.lastX = ev.clientX;
      pointerState.lastY = ev.clientY;
      pointerState.dragged = false;
      pointerState.hotspotId = hsId;
      if (hsId && hotspotDownState && hotspotDownState.id === hsId) {
        pointerState.downAction = hotspotDownState.action;
        pointerState.downAt = hotspotDownState.at;
      } else {
        pointerState.downAction = typeof Room.manAction === 'function' ? Room.manAction() : null;
        pointerState.downAt = performance.now();
      }
      try {
        els.viewport.setPointerCapture(ev.pointerId);
      } catch (err) {}
    });

    els.viewport.addEventListener('pointermove', function (ev) {
      if (callTapState.active) {
        if (ev.pointerId !== callTapState.id) {
          return;
        }
        if (!callTapState.moved && Math.hypot(ev.clientX - callTapState.startX, ev.clientY - callTapState.startY) > 8) {
          callTapState.moved = true;
        }
        return;
      }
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
        Room.addLook(-dx, -dy);
      }
    });

    var endPointer = function (ev) {
      if (callTapState.active) {
        if (ev.pointerId !== callTapState.id) {
          return;
        }
        var tapMoved = callTapState.moved || Math.hypot(ev.clientX - callTapState.startX, ev.clientY - callTapState.startY) > 8;
        var tapDur = performance.now() - callTapState.downAt;
        var actId = callTapState.downAction;
        resetCallTapState();
        if (ev.type === 'pointerup' && !tapMoved && tapDur <= 600 && phase === 'call') {
          if (Room.pick(ev.clientX, ev.clientY) === 'man') {
            var actInfo = actId && STORY.manAct && STORY.manAct.actions ? STORY.manAct.actions[actId] : null;
            if (actInfo && actInfo.text) {
              hasSeenManAction = true;
              showActionCaption(actInfo.text, 2600);
            }
          }
        }
        return;
      }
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
      var downAction = pointerState.downAction;
      var alreadyDragged = pointerState.dragged;
      resetPointerState();
      if (ev.type === 'pointercancel') {
        suppressHotspotClickUntil = performance.now() + 350;
        return;
      }
      if (wasDrag) {
        if (!alreadyDragged && (totalDx !== 0 || totalDy !== 0)) {
          Room.addLook(-totalDx, -totalDy);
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
          onItemSelected(hsId, downAction);
          return;
        }
        var hitId = Room.pick(ev.clientX, ev.clientY);
        if (hitId) {
          onItemSelected(hitId, downAction);
        }
      }
    };
    els.viewport.addEventListener('pointerup', endPointer);
    els.viewport.addEventListener('pointercancel', endPointer);
    els.viewport.addEventListener('lostpointercapture', function (ev) {
      if (callTapState.active && ev.pointerId === callTapState.id) {
        resetCallTapState();
      }
      if (pointerState.active && ev.pointerId === pointerState.id) {
        resetPointerState();
      }
    });

    window.addEventListener('keydown', function (ev) {
      if (phase === 'intro' && (ev.key === 'Enter' || ev.key === ' ')) {
        if (!(ev.target && ev.target.closest && ev.target.closest('#topbar'))) {
          if (introWaiting) {
            ev.preventDefault();
            beginIntroReveal(runToken, true);
            return;
          }
          if (introFadeTimer) {
            introFadeTimer = cancelTimer(introFadeTimer);
            Room.setBlackout(0, true);
          }
        }
        return;
      }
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
        updateActionCaptionPosition();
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

    Room.setOnFrame(onRoomFrame);
    if (window.ResizeObserver) {
      var lastCanvasW = els.canvas ? els.canvas.clientWidth : 0;
      var lastCanvasH = els.canvas ? els.canvas.clientHeight : 0;
      var safeAreaObserver = new ResizeObserver(function () {
        var cw = els.canvas ? els.canvas.clientWidth : 0;
        var ch = els.canvas ? els.canvas.clientHeight : 0;
        if (cw !== lastCanvasW || ch !== lastCanvasH) {
          lastCanvasW = cw;
          lastCanvasH = ch;
          Room.resize();
        }
        if (phase === 'call') {
          updateCallSafeArea();
          updateActionCaptionPosition();
        }
        if ((phase === 'explore' || phase === 'wait') && els.exploreBar && !els.exploreBar.hidden) {
          updateExploreBarBounds();
        }
      });
      if (els.dialogue) {
        safeAreaObserver.observe(els.dialogue);
      }
      if (els.dialogueBox) {
        safeAreaObserver.observe(els.dialogueBox);
      }
      if (els.topbar) {
        safeAreaObserver.observe(els.topbar);
      }
      if (els.exploreBar) {
        safeAreaObserver.observe(els.exploreBar);
      }
      if (els.exploreBarInner) {
        safeAreaObserver.observe(els.exploreBarInner);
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

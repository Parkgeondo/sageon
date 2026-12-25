var App = (function () {
  'use strict';

  var SND = {
    room: 'room',
    clock: 'clock',
    floor: 'floor',
    creak: 'creak',
    doorOpen: 'doorOpen',
    knock: 'knock'
  };
  var AMBIENT_KEYS = [SND.room, SND.clock];
  var MAX_SFX_VISIBLE_FAILS = 2;

  var els = {};
  var hotspotButtons = {};
  var exploreBarTop = Infinity;
  var HOTSPOT_RADIUS = 24;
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
    manAction: undefined
  };
  var hotspotDownAction = { id: null, action: undefined };
  var suppressHotspotClickUntil = 0;

  var audioCtx = null;
  var audioCtxOp = null;
  var audioCtxOpSeq = 0;
  var audioCtxResumeRejected = false;
  var audioInterruptSeq = 0;
  var ambientHushGain = null;
  var roomTrackGain = null;
  var clockTrackGain = null;
  var ambientNodes = [];
  var ambientTrackState = {};
  var ambientTrackNodes = {};
  function resetAmbientTrackMaps() {
    ambientTrackState = {};
    ambientTrackNodes = {};
    for (var i = 0; i < AMBIENT_KEYS.length; i++) {
      ambientTrackState[AMBIENT_KEYS[i]] = 'idle';
      ambientTrackNodes[AMBIENT_KEYS[i]] = null;
    }
  }
  resetAmbientTrackMaps();
  var ambientActive = false;
  var ambientGen = 0;
  var hushLevel = 1;
  var roomAmbientLevel = 1;
  var sfxBuffers = {};
  var sfxDecoding = {};
  var sfxFailed = {};
  var sfxFailCount = {};
  var sfxLastHiddenTainted = {};
  var sfxLastAudioStoppedTainted = {};
  var activeSfxNodes = new Set();
  var voiceAudio = null;
  var voiceTimer = null;
  var voiceSession = null;
  var pendingVisibleAdvance = null;
  var appHidden = !!document.hidden;
  var hideSeq = appHidden ? 1 : 0;
  var appHiddenAt = appHidden ? performance.now() : 0;
  var hiddenAccumMs = 0;
  var visibleSeq = 0;
  var lastVisibleAt = 0;
  var lastVisibleCtxTime = null;

  var waitAutoTimer = null;
  var waitBeckonTimer = null;
  var waitListenTimer = null;
  var doorbellTimer = null;
  var waitActive = false;
  var pendingAutoLight = false;
  var pendingWaitManBack = false;
  var policeLit = false;
  var doorbellRung = false;
  var callManNearLocked = false;
  var callNearApproached = false;
  var callIdleTimer = null;
  var callIdleHushTimer = null;
  var gameOverState = null;
  var suppressChoiceClickUntil = 0;

  var hasSeenAction = false;
  var actionCaptionTimer = null;
  var callPointer = {
    active: false,
    id: null,
    startX: 0,
    startY: 0,
    downAt: 0,
    dragged: false,
    hitMan: false,
    action: null
  };

  var introWaiting = false;
  var introWaitTimer = null;
  var introFadeTimer = null;

  var creepTargetStage = 0;
  var creepAppliedStage = 0;
  var creepOffscreenSince = null;
  var creepCloserToastPending = false;
  var creepCloserToastShown = false;

  var quietEventDone = false;
  var quietEventDeferred = false;
  var quietStartTimer = null;
  var quietRestoreTimer = null;
  var quietActive = false;

  var endingIndex = 0;
  var endingTimer = null;
  var endingBlackoutTimer = null;

  var keypadCount = 0;
  var callKeypadActive = false;
  var callKeypadLocked = false;
  var callKeypadToken = 0;
  var suppressKeypadUntil = 0;
  var callKeypadDoneTimer = null;
  var keypadIgnoreClickKey = null;
  var suppressDialogueClickFromKeypad = false;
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
    els.actionCaption = document.getElementById('action-caption');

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

    els.callKeypad = document.getElementById('call-keypad');
    els.keypadFeedback = document.getElementById('keypad-feedback');
    els.keypadGrid = document.getElementById('keypad-grid');
    els.keypadNote = document.getElementById('keypad-note');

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
    phase = 'cover';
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
    setHush(1, 0);
    rampRoomAmbient(1, 0);
    Room.setTension(0, true);
    Room.setRoomBackLightScale(1, 0);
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
    if (els.actionCaption && !els.actionCaption.hidden) {
      positionActionCaption();
    }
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
      var caseP = document.createElement('p');
      caseP.textContent = STORY.realCase.lines[c];
      els.caseLines.appendChild(caseP);
    }
    els.caseSource.textContent = STORY.realCase.source;
    els.btnCaseNext.textContent = STORY.realCase.nextButton;

    els.pointsTitle.textContent = STORY.keyPoints.title;
    els.pointsList.innerHTML = '';
    for (var j = 0; j < STORY.keyPoints.points.length; j++) {
      var pt = STORY.keyPoints.points[j];
      var ptLi = document.createElement('li');
      ptLi.className = 'point-item';
      var ptNum = document.createElement('span');
      ptNum.className = 'point-num';
      ptNum.setAttribute('aria-hidden', 'true');
      ptNum.textContent = String(j + 1);
      var ptBody = document.createElement('div');
      ptBody.className = 'point-body';
      var ptTitle = document.createElement('p');
      ptTitle.className = 'point-title';
      var ptMark = document.createElement('span');
      ptMark.className = 'point-title-mark';
      ptMark.textContent = pt.title;
      setStyleVar(ptMark, '--hl-delay', (120 + j * 380) + 'ms');
      ptTitle.appendChild(ptMark);
      var ptText = document.createElement('p');
      ptText.className = 'point-text';
      ptText.textContent = pt.text;
      ptBody.appendChild(ptTitle);
      ptBody.appendChild(ptText);
      ptLi.appendChild(ptNum);
      ptLi.appendChild(ptBody);
      els.pointsList.appendChild(ptLi);
    }
    els.btnPointsNext.textContent = STORY.keyPoints.nextButton;

    els.keypadNote.textContent = STORY.call.keys.note;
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
          hideClueFly();
          if (introFadeTimer) {
            introFadeTimer = cancelTimer(introFadeTimer);
            if (phase === 'intro') {
              rampRoomAmbient(1, 0);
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
    actionCaptionTimer = null;
    introWaitTimer = null;
    introFadeTimer = null;
    quietStartTimer = null;
    quietRestoreTimer = null;
    callIdleTimer = null;
    callIdleHushTimer = null;
    callKeypadDoneTimer = null;
    waitAutoTimer = null;
    waitBeckonTimer = null;
    waitListenTimer = null;
    doorbellTimer = null;
    voiceTimer = null;
    endingTimer = null;
    endingBlackoutTimer = null;
    callTimerEntry = null;
    coverExitTimer = null;
    clueFlyTimer = null;
    clueSettleTimer = null;
    choiceSelectTimer = null;
    dialogueUnfoldTimer = null;
    pointsHighlightTimer = null;
    clearKeypadDoneGuard();
  }

  function clearKeypadDoneGuard() {
    suppressDialogueClickFromKeypad = false;
  }

  function bumpToken() {
    runToken += 1;
    pendingVisibleAdvance = null;
    clearAllTimers();
    stopVoice(false);
    stopAllSfx();
    return runToken;
  }

  function clearCallIdleTimers() {
    callIdleTimer = cancelTimer(callIdleTimer);
    callIdleHushTimer = cancelTimer(callIdleHushTimer);
  }

  function clamp01(v) {
    var n = Number(v);
    if (!isFinite(n)) {
      return 1;
    }
    return Math.max(0, Math.min(1, n));
  }

  // ---- 오디오 ----
  function wantsAudioContextRunning() {
    return !!(soundOn && startedOnce && !document.hidden && phase !== 'cover' && phase !== 'final');
  }

  function wantsAudioContextReady() {
    return !!(
      soundOn &&
      startedOnce &&
      !document.hidden &&
      ((phase !== 'cover' && phase !== 'final') || (phase === 'cover' && coverStarting))
    );
  }

  function syncAudioContext(fromGesture) {
    if (!audioCtx || audioCtx.state === 'closed') {
      return;
    }
    if (audioCtx.state === 'running' || fromGesture) {
      audioCtxResumeRejected = false;
    }
    var wantRunning = wantsAudioContextReady();
    var state = audioCtx.state;
    var targetOp = null;
    if (wantRunning) {
      if ((state === 'suspended' || state === 'interrupted') && !audioCtxResumeRejected) {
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
      var wantNow = wantsAudioContextReady();
      var curState = audioCtx.state;
      var needsResume = wantNow && (curState === 'suspended' || curState === 'interrupted') && !audioCtxResumeRejected;
      var needsSuspend = !wantNow && curState === 'running';
      if ((needsResume && targetOp !== 'resume') || (needsSuspend && targetOp !== 'suspend')) {
        syncAudioContext();
      }
    };

    var onResolved = function () {
      if (targetOp === 'resume') {
        audioCtxResumeRejected = false;
      }
      onSettled();
      if (targetOp === 'resume' && hasAmbient() && wantsAudioContextRunning() && audioCtx && audioCtx.state === 'running') {
        ensureAmbientTracks();
      }
    };
    var onRejected = function () {
      if (targetOp === 'resume') {
        audioCtxResumeRejected = true;
      }
      onSettled();
    };

    try {
      var p = targetOp === 'resume' ? audioCtx.resume() : audioCtx.suspend();
      if (p && typeof p.then === 'function') {
        p.then(onResolved, onRejected);
      } else {
        onResolved();
      }
    } catch (err) {
      onRejected();
    }
  }

  function handleAudioCtxStateChange(ctx) {
    if (!audioCtx || ctx !== audioCtx || ctx.state === 'closed') {
      return;
    }
    if (ctx.state === 'running') {
      audioCtxResumeRejected = false;
      if (wantsAudioContextRunning()) {
        if (!hasAmbient()) {
          startAmbient();
        } else {
          ensureAmbientTracks();
        }
      } else {
        syncAudioContext();
      }
    } else {
      audioInterruptSeq += 1;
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
          var createdCtx = new Ctx();
          audioCtx = createdCtx;
          var onStateChange = function () {
            handleAudioCtxStateChange(createdCtx);
          };
          if (typeof createdCtx.addEventListener === 'function') {
            createdCtx.addEventListener('statechange', onStateChange);
          } else {
            createdCtx.onstatechange = onStateChange;
          }
        } catch (err) {
          audioCtx = null;
        }
      }
    }
    syncAudioContext(fromGesture);
    return audioCtx;
  }

  function hasAmbient() {
    return ambientActive;
  }

  function isClockMutedPhase() {
    return (
      phase === 'case' ||
      phase === 'points' ||
      phase === 'gameover' ||
      phase === 'cover' ||
      phase === 'final'
    );
  }

  function syncClockAudible() {
    if (!clockTrackGain || !audioCtx || audioCtx.state === 'closed') {
      return;
    }
    var target = isClockMutedPhase() ? 0 : 0.22;
    try {
      var now = audioCtx.currentTime;
      clockTrackGain.gain.cancelScheduledValues(now);
      clockTrackGain.gain.setValueAtTime(target, now);
    } catch (err) {}
  }

  function setHush(level, sec) {
    hushLevel = clamp01(level);
    if (!ambientHushGain || !audioCtx || audioCtx.state === 'closed') {
      return;
    }
    var dur = Math.max(0, Number(sec) || 0);
    try {
      var now = audioCtx.currentTime;
      var g = ambientHushGain.gain;
      var cur = isFinite(g.value) ? g.value : hushLevel;
      g.cancelScheduledValues(now);
      g.setValueAtTime(cur, now);
      if (dur > 0) {
        g.linearRampToValueAtTime(hushLevel, now + dur);
      } else {
        g.setValueAtTime(hushLevel, now);
      }
    } catch (err) {}
  }

  function rampRoomAmbient(level, sec) {
    roomAmbientLevel = clamp01(level);
    if (!roomTrackGain || !audioCtx || audioCtx.state === 'closed') {
      return;
    }
    var target = 0.35 * roomAmbientLevel;
    var dur = Math.max(0, Number(sec) || 0);
    try {
      var now = audioCtx.currentTime;
      var g = roomTrackGain.gain;
      var cur = isFinite(g.value) ? g.value : target;
      g.cancelScheduledValues(now);
      g.setValueAtTime(cur, now);
      if (dur > 0) {
        g.linearRampToValueAtTime(target, now + dur);
      } else {
        g.setValueAtTime(target, now);
      }
    } catch (err) {}
  }

  function decodeDataUriToArrayBuffer(uri) {
    if (typeof uri !== 'string') {
      return null;
    }
    var comma = uri.indexOf(',');
    if (comma === -1) {
      return null;
    }
    var b64 = uri.slice(comma + 1);
    var bin = window.atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes.buffer;
  }

  function loadSfxBuffer(key) {
    if (sfxBuffers[key]) {
      return Promise.resolve(sfxBuffers[key]);
    }
    if (sfxFailed[key]) {
      return Promise.resolve(null);
    }
    if (sfxDecoding[key]) {
      return sfxDecoding[key];
    }
    var src = (typeof SFX !== 'undefined' && SFX && typeof SFX[key] === 'string') ? SFX[key] : '';
    if (!src) {
      sfxFailed[key] = true;
      return Promise.resolve(null);
    }
    var ctx = ensureAudioContext();
    if (!ctx || typeof ctx.decodeAudioData !== 'function') {
      return Promise.resolve(null);
    }
    var raw = null;
    try {
      raw = decodeDataUriToArrayBuffer(src);
    } catch (err) {
      sfxFailed[key] = true;
      return Promise.resolve(null);
    }
    if (!raw) {
      sfxFailed[key] = true;
      return Promise.resolve(null);
    }
    var startedHidden = !!document.hidden;
    var startedHideSeq = hideSeq;
    var startedAudioStopped = !ctx || ctx.state !== 'running';
    var startedAudioInterruptSeq = audioInterruptSeq;
    var resolveDecode;
    var p = new Promise(function (resolve) {
      resolveDecode = resolve;
    });
    sfxDecoding[key] = p;
    var settled = false;
    var done = function (buf) {
      if (settled) {
        return;
      }
      settled = true;
      if (sfxDecoding[key] === p) {
        delete sfxDecoding[key];
      }
      if (buf) {
        sfxBuffers[key] = buf;
        delete sfxFailCount[key];
        delete sfxFailed[key];
        delete sfxLastHiddenTainted[key];
        delete sfxLastAudioStoppedTainted[key];
        resolveDecode(buf);
      } else {
        var hiddenTainted = !!(document.hidden || startedHidden || startedHideSeq !== hideSeq);
        var audioStopped = !audioCtx || ctx !== audioCtx || audioCtx.state !== 'running' || startedAudioStopped || startedAudioInterruptSeq !== audioInterruptSeq;
        sfxLastHiddenTainted[key] = hiddenTainted;
        sfxLastAudioStoppedTainted[key] = audioStopped;
        if (!hiddenTainted && !audioStopped) {
          sfxFailCount[key] = (sfxFailCount[key] || 0) + 1;
          if (sfxFailCount[key] >= MAX_SFX_VISIBLE_FAILS) {
            sfxFailed[key] = true;
          }
        }
        resolveDecode(null);
      }
    };
    try {
      var res = ctx.decodeAudioData(raw, done, function () { done(null); });
      if (res && typeof res.then === 'function') {
        res.then(done, function () { done(null); });
      }
    } catch (err) {
      Promise.resolve().then(function () {
        done(null);
      });
    }
    return p;
  }

  function preloadAllSfx() {
    var keys = [SND.room, SND.clock, SND.floor, SND.creak, SND.doorOpen, SND.knock];
    for (var i = 0; i < keys.length; i++) {
      loadSfxBuffer(keys[i]);
    }
  }

  function playSfx(key, opts) {
    opts = opts || {};
    if (!soundOn || !startedOnce || document.hidden) {
      return;
    }
    var expectedToken = opts.token !== undefined ? opts.token : runToken;
    if (expectedToken !== runToken) {
      return;
    }
    var ctx = ensureAudioContext();
    if (!ctx || ctx.state === 'closed') {
      return;
    }
    var vol = opts.volume !== undefined ? opts.volume : 0.7;
    var panVal = opts.pan;
    loadSfxBuffer(key).then(function (buf) {
      if (!buf || !soundOn || !startedOnce || document.hidden) {
        return;
      }
      if (expectedToken !== runToken) {
        return;
      }
      if (!audioCtx || audioCtx.state === 'closed') {
        return;
      }
      try {
        var src = audioCtx.createBufferSource();
        src.buffer = buf;
        var g = audioCtx.createGain();
        g.gain.setValueAtTime(Math.max(0, vol), audioCtx.currentTime);
        var panner = null;
        src.connect(g);
        if (panVal !== undefined && isFinite(panVal) && typeof audioCtx.createStereoPanner === 'function') {
          panner = audioCtx.createStereoPanner();
          panner.pan.setValueAtTime(Math.max(-1, Math.min(1, panVal)), audioCtx.currentTime);
          g.connect(panner);
          panner.connect(audioCtx.destination);
        } else {
          g.connect(audioCtx.destination);
        }
        registerSfxNode(src, g, panner);
        src.start(0);
      } catch (err) {}
    });
  }

  function stopAmbient() {
    ambientGen += 1;
    ambientActive = false;
    for (var i = 0; i < ambientNodes.length; i++) {
      try {
        if (ambientNodes[i].stop) {
          ambientNodes[i].stop();
        }
        if (ambientNodes[i].disconnect) {
          ambientNodes[i].disconnect();
        }
      } catch (err) {}
    }
    ambientNodes = [];
    resetAmbientTrackMaps();
    if (roomTrackGain) {
      try {
        roomTrackGain.disconnect();
      } catch (err) {}
      roomTrackGain = null;
    }
    if (clockTrackGain) {
      try {
        clockTrackGain.disconnect();
      } catch (err) {}
      clockTrackGain = null;
    }
    if (ambientHushGain) {
      try {
        ambientHushGain.disconnect();
      } catch (err) {}
      ambientHushGain = null;
    }
  }

  function attachAmbientLoop(key, targetGain, gen) {
    if (ambientTrackState[key] !== 'idle') {
      return;
    }
    ambientTrackState[key] = 'loading';
    loadSfxBuffer(key).then(function (buf) {
      if (gen !== ambientGen) {
        return;
      }
      if (!buf || !ambientActive || !wantsAudioContextRunning() || !audioCtx || audioCtx.state === 'closed' || !targetGain) {
        ambientTrackState[key] = 'idle';
        if (
          !buf &&
          !sfxFailed[key] &&
          (sfxLastHiddenTainted[key] || sfxLastAudioStoppedTainted[key]) &&
          ambientActive &&
          wantsAudioContextRunning() &&
          audioCtx &&
          audioCtx.state === 'running'
        ) {
          delete sfxLastHiddenTainted[key];
          delete sfxLastAudioStoppedTainted[key];
          ensureAmbientTracks();
        }
        return;
      }
      if (ambientTrackNodes[key]) {
        ambientTrackState[key] = 'started';
        return;
      }
      try {
        var src = audioCtx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(targetGain);
        src.start(0);
        ambientNodes.push(src);
        ambientTrackNodes[key] = src;
        ambientTrackState[key] = 'started';
      } catch (err) {
        ambientTrackState[key] = 'idle';
      }
    });
  }

  function ensureAmbientTracks() {
    if (!ambientActive || !wantsAudioContextRunning() || !audioCtx || audioCtx.state !== 'running') {
      return;
    }
    if (ambientTrackState[SND.room] === 'idle' && !sfxFailed[SND.room] && roomTrackGain) {
      attachAmbientLoop(SND.room, roomTrackGain, ambientGen);
    }
    if (ambientTrackState[SND.clock] === 'idle' && !sfxFailed[SND.clock] && clockTrackGain) {
      attachAmbientLoop(SND.clock, clockTrackGain, ambientGen);
    }
  }

  function startAmbient() {
    if (!wantsAudioContextRunning()) {
      return;
    }
    if (hasAmbient()) {
      ensureAmbientTracks();
      return;
    }
    var ctx = ensureAudioContext();
    if (!ctx || ctx.state === 'closed') {
      return;
    }
    try {
      ambientGen += 1;
      ambientActive = true;
      resetAmbientTrackMaps();

      ambientHushGain = ctx.createGain();
      ambientHushGain.gain.setValueAtTime(hushLevel, ctx.currentTime);
      ambientHushGain.connect(ctx.destination);

      roomTrackGain = ctx.createGain();
      roomTrackGain.gain.setValueAtTime(0.35 * roomAmbientLevel, ctx.currentTime);
      roomTrackGain.connect(ambientHushGain);

      clockTrackGain = ctx.createGain();
      clockTrackGain.gain.setValueAtTime(isClockMutedPhase() ? 0 : 0.22, ctx.currentTime);
      clockTrackGain.connect(ambientHushGain);

      ensureAmbientTracks();
    } catch (err) {
      stopAmbient();
    }
  }

  function registerSfxNode(node, gainNode, pannerNode) {
    var entry = { osc: node, gain: gainNode, panner: pannerNode || null };
    activeSfxNodes.add(entry);
    node.onended = function () {
      activeSfxNodes.delete(entry);
      try {
        node.disconnect();
      } catch (err) {}
      try {
        gainNode.disconnect();
      } catch (err) {}
      if (pannerNode) {
        try {
          pannerNode.disconnect();
        } catch (err) {}
      }
    };
    return entry;
  }

  function cancelSfxEntry(entry) {
    if (!entry) {
      return;
    }
    activeSfxNodes.delete(entry);
    try {
      entry.gain.gain.cancelScheduledValues(0);
      entry.gain.gain.value = 0;
    } catch (err) {}
    try {
      entry.osc.onended = null;
      entry.osc.stop();
    } catch (err) {}
    try {
      entry.osc.disconnect();
    } catch (err) {}
    try {
      entry.gain.disconnect();
    } catch (err) {}
    if (entry.panner) {
      try {
        entry.panner.disconnect();
      } catch (err) {}
    }
  }

  function stopAllSfx() {
    Array.from(activeSfxNodes).forEach(cancelSfxEntry);
    activeSfxNodes.clear();
  }

  function playDialTonePair(token) {
    if (!soundOn || !startedOnce) {
      return new Promise(function (resolve) {
        safeTimeout(resolve, 0, token);
      });
    }
    if (document.hidden) {
      return new Promise(function (resolve) {
        safeTimeout(function () {
          playDialTonePair(token).then(resolve);
        }, 0, token);
      });
    }
    var ctx = ensureAudioContext();
    if (!ctx) {
      return new Promise(function (resolve) {
        safeTimeout(resolve, 650, token);
      });
    }
    var startCtxTime = -1;
    var endCtxTime = 0;
    var dialEntries = [];
    try {
      var now = ctx.currentTime;
      startCtxTime = now;
      endCtxTime = now + 1.25;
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
          dialEntries.push(registerSfxNode(osc, g));
          osc.start(now + offset);
          osc.stop(now + offset + 0.44);
        });
      });
    } catch (err) {
      endCtxTime = 0;
    }
    var cancelDialTones = function () {
      for (var i = 0; i < dialEntries.length; i++) {
        cancelSfxEntry(dialEntries[i]);
      }
      dialEntries.length = 0;
    };
    return new Promise(function (resolve) {
      var resolved = false;
      var seenVisibleSeq = visibleSeq;
      var waitSince = activeNow();
      var lastCtxTime = startCtxTime;
      var finish = function (shouldCancel) {
        if (resolved) {
          return;
        }
        resolved = true;
        if (shouldCancel) {
          cancelDialTones();
        }
        resolve();
      };
      var checkDone = function () {
        if (resolved || token !== runToken) {
          return;
        }
        if (endCtxTime <= 0 || !soundOn || !ctx || ctx.state === 'closed') {
          finish(true);
          return;
        }
        var nowActive = activeNow();
        if (seenVisibleSeq !== visibleSeq) {
          seenVisibleSeq = visibleSeq;
          waitSince = lastVisibleAt;
          lastCtxTime = (ctx === audioCtx && lastVisibleCtxTime !== null) ? lastVisibleCtxTime : ctx.currentTime;
        }
        var curTime = ctx.currentTime;
        if (curTime >= endCtxTime) {
          finish(false);
          return;
        }
        if (ctx.state !== 'running' && audioCtxResumeRejected) {
          finish(true);
          return;
        }
        if (curTime > lastCtxTime) {
          lastCtxTime = curTime;
          waitSince = nowActive;
        } else if (nowActive - waitSince >= 3000) {
          finish(true);
          return;
        }
        if (ctx.state !== 'running' && !audioCtxOp && wantsAudioContextRunning()) {
          syncAudioContext();
        }
        var toneRemainMs = Math.max(1, Math.ceil((endCtxTime - curTime) * 1000));
        var waitRemainMs = Math.max(1, Math.ceil(3000 - (nowActive - waitSince)));
        safeTimeout(checkDone, Math.min(150, toneRemainMs, waitRemainMs), token);
      };
      if (endCtxTime <= 0) {
        safeTimeout(function () {
          finish(true);
        }, 650, token);
      } else {
        safeTimeout(checkDone, Math.min(150, Math.max(1, Math.ceil((endCtxTime - startCtxTime) * 1000)), 3000), token);
      }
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
        registerSfxNode(osc, g);
        osc.start(t);
        osc.stop(t + 0.26);
      }
    } catch (err) {}
  }

  function playDoorbell() {
    playSfx(SND.knock, { volume: 0.85 });
  }

  function playDtmf(key, scale) {
    if (!soundOn || !startedOnce || document.hidden) {
      return;
    }
    var volScale = (typeof scale === 'number' && isFinite(scale)) ? Math.max(0, scale) : 1;
    var peak = 0.045 * volScale;
    if (peak <= 0.0001) {
      return;
    }
    var ctx = ensureAudioContext();
    if (!ctx) {
      return;
    }
    var map = {
      '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
      '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
      '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
      '*': [941, 1209], '0': [941, 1336], '#': [941, 1477]
    };
    var pair = map[key] || [697, 1209];
    try {
      var now = ctx.currentTime;
      pair.forEach(function (freq) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.01);
        g.gain.setValueAtTime(peak, now + 0.11);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        osc.connect(g);
        g.connect(ctx.destination);
        registerSfxNode(osc, g);
        osc.start(now);
        osc.stop(now + 0.15);
      });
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
    if (session && session.audio) {
      detachSessionAudio(session, session.audio);
    }
    if (voiceAudio) {
      releaseVoiceAudio(voiceAudio);
      voiceAudio = null;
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

  function getVoiceRemainMs(audio) {
    if (audio && isFinite(audio.duration) && audio.duration > 0) {
      var cur = Number(audio.currentTime) || 0;
      return Math.max(1000, Math.ceil((Math.max(0, audio.duration - cur) + 1.5) * 1000));
    }
    return 0;
  }

  function isVoiceSessionLive(session, audio) {
    if (!session || session.done || session.token !== runToken || voiceSession !== session) {
      return false;
    }
    if (audio !== undefined && session.audio !== audio) {
      return false;
    }
    return true;
  }

  function canVoiceAudioRun(session, audio) {
    return !!(
      isVoiceSessionLive(session, audio) &&
      !session.muted &&
      !session.audioFailed &&
      !session.audioPausedByHide &&
      !document.hidden &&
      soundOn
    );
  }

  function detachSessionAudio(session, audio) {
    var target = audio || (session && session.audio) || null;
    if (session && (!audio || session.audio === audio)) {
      session.audio = null;
    }
    if (target && voiceAudio === target) {
      voiceAudio = null;
    }
    if (target) {
      releaseVoiceAudio(target);
    }
  }

  function failVoiceSession(session, audio) {
    if (!isVoiceSessionLive(session, audio) || session.muted || session.audioFailed) {
      return;
    }
    session.audioFailed = true;
    session.audioPausedByHide = false;
    setCallWaveActive(false);
    detachSessionAudio(session, audio);
    session.fallbackWithRemaining();
  }

  function requestVoicePlay(session) {
    if (!canVoiceAudioRun(session) || !session.audio) {
      return;
    }
    var audio = session.audio;
    var reqId = (session.playId || 0) + 1;
    session.playId = reqId;
    var onPlayFail = function () {
      if (session.playId !== reqId || !canVoiceAudioRun(session, audio)) {
        return;
      }
      failVoiceSession(session, audio);
    };
    try {
      session.audioWaiting = false;
      var p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          if (session.playId !== reqId || !canVoiceAudioRun(session, audio) || audio.paused || audio.ended || session.audioWaiting) {
            return;
          }
          if (session.isPolice) {
            setCallWaveActive(true);
          }
        }, onPlayFail);
      }
    } catch (err) {
      onPlayFail();
    }
  }

  function startVoiceAudio(session) {
    if (!canVoiceAudioRun(session) || !startedOnce || !session.src) {
      return;
    }
    try {
      var audio = new Audio(session.src);
      audio.preload = 'auto';
      session.audio = audio;
      session.audioPausedByHide = false;
      session.audioWaiting = false;
      session.lastCheckedTime = 0;
      session.hasPlayed = false;
      voiceAudio = audio;

      session.armTimer(Math.max(7000, session.fallbackMs + 1500));
      audio.addEventListener('loadedmetadata', function () {
        if (!canVoiceAudioRun(session, audio)) {
          return;
        }
        var remainMs = getVoiceRemainMs(audio);
        if (remainMs > 0) {
          session.armTimer(session.hasPlayed ? remainMs : Math.max(7000, remainMs));
        }
      }, { once: true });
      audio.addEventListener('playing', function () {
        if (!isVoiceSessionLive(session, audio)) {
          return;
        }
        session.audioWaiting = false;
        if (!canVoiceAudioRun(session, audio)) {
          return;
        }
        session.hasPlayed = true;
        session.lastCheckedTime = Number(audio.currentTime) || 0;
        if (session.isPolice) {
          setCallWaveActive(true);
        }
        var remainMs = getVoiceRemainMs(audio);
        session.armTimer(remainMs > 0 ? remainMs : Math.max(7000, session.fallbackMs + 1500));
      });
      audio.addEventListener('waiting', function () {
        if (!isVoiceSessionLive(session, audio)) {
          return;
        }
        session.audioWaiting = true;
        setCallWaveActive(false);
      });
      audio.addEventListener('pause', function () {
        if (!isVoiceSessionLive(session, audio)) {
          return;
        }
        session.audioWaiting = false;
        setCallWaveActive(false);
      });
      audio.addEventListener('ended', function () {
        if (!canVoiceAudioRun(session, audio)) {
          return;
        }
        session.finish();
      }, { once: true });
      audio.addEventListener('error', function () {
        if (!canVoiceAudioRun(session, audio)) {
          return;
        }
        failVoiceSession(session, audio);
      }, { once: true });

      requestVoicePlay(session);
    } catch (err) {
      failVoiceSession(session);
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
      lastCheckedTime: 0,
      hasPlayed: false,
      startedAt: startedAt,
      fallbackMs: fallbackMs,
      armTimer: null,
      onTimer: null,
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
    session.onTimer = function () {
      if (!isVoiceSessionLive(session)) {
        return;
      }
      if (!session.muted && (document.hidden || session.audioPausedByHide)) {
        return;
      }
      if (canVoiceAudioRun(session, session.audio) && session.audio) {
        var audio = session.audio;
        if (audio.error) {
          failVoiceSession(session, audio);
          return;
        }
        var curTime = Number(audio.currentTime) || 0;
        if (!audio.ended && curTime > session.lastCheckedTime) {
          session.lastCheckedTime = curTime;
          var remainMs = getVoiceRemainMs(audio);
          session.armTimer(remainMs > 0 ? remainMs : Math.max(2000, session.fallbackMs));
          return;
        }
      }
      session.finish();
    };
    session.armTimer = function (ms) {
      voiceTimer = cancelTimer(voiceTimer);
      voiceTimer = safeTimeout(session.onTimer, ms, token);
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
    if (!isVoiceSessionLive(session)) {
      return;
    }
    session.muted = true;
    setCallWaveActive(false);
    session.audioPausedByHide = false;
    detachSessionAudio(session);
    if (voiceAudio) {
      releaseVoiceAudio(voiceAudio);
      voiceAudio = null;
    }
    session.fallbackWithRemaining();
  }

  function pauseSoundForHide() {
    setCallWaveActive(false);
    var session = voiceSession;
    if (isVoiceSessionLive(session) && !session.muted && !session.audioFailed && session.audio) {
      session.audioPausedByHide = true;
      session.playId = (session.playId || 0) + 1;
      try {
        session.audio.pause();
      } catch (err) {}
    }
    audioCtxResumeRejected = false;
    syncAudioContext();
  }

  function resumeSoundAfterHide() {
    var session = voiceSession;
    var wasPausedByHide = !!(session && session.audioPausedByHide);
    if (session) {
      session.audioPausedByHide = false;
    }
    if (!wantsAudioContextRunning()) {
      if (wasPausedByHide && isVoiceSessionLive(session) && !session.muted) {
        muteActiveVoice();
      }
      syncAudioContext();
      return;
    }
    audioCtxResumeRejected = false;
    ensureAudioContext();
    if (!hasAmbient()) {
      startAmbient();
    } else {
      ensureAmbientTracks();
      setHush(hushLevel, 0);
      if (!introFadeTimer) {
        rampRoomAmbient(roomAmbientLevel, 0);
      }
      syncClockAudible();
    }
    if (!isVoiceSessionLive(session) || session.muted || session.audioFailed) {
      return;
    }
    if (session.audio) {
      var audio = session.audio;
      if (audio.ended) {
        session.finish();
        return;
      }
      if (audio.error) {
        failVoiceSession(session, audio);
        return;
      }
      if (wasPausedByHide) {
        session.lastCheckedTime = Number(audio.currentTime) || 0;
        var remainMs = getVoiceRemainMs(audio);
        session.armTimer(remainMs > 0 ? Math.max(5000, remainMs) : Math.max(7000, session.fallbackMs + 1500));
        requestVoicePlay(session);
      }
    } else if (session.src) {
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
    stopAllSfx();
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
      stopAllSfx();
      stopAmbient();
      syncAudioContext();
    } else if (wantsAudioContextRunning()) {
      ensureAudioContext(true);
      if (!hasAmbient()) {
        startAmbient();
      } else {
        ensureAmbientTracks();
        setHush(hushLevel, 0);
        if (!introFadeTimer) {
          rampRoomAmbient(roomAmbientLevel, 0);
        }
        syncClockAudible();
      }
    } else {
      syncAudioContext();
    }
  }

  // ---- UI 유틸 ----
  function setStageClass(name) {
    els.app.className = 'stage stage--' + name;
    syncClockAudible();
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
    hideActionCaption();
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
    hideCallKeypad();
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
      toastTimer = null;
      els.toast.hidden = true;
    }, duration || 2000);
  }

  function hideToast() {
    toastTimer = cancelTimer(toastTimer);
    els.toast.hidden = true;
  }

  function positionActionCaption() {
    if (!els.actionCaption || !els.app) {
      return;
    }
    var appRect = els.app.getBoundingClientRect();
    var h = appRect.height || window.innerHeight;
    if (h < 640 && els.dialogue && !els.dialogue.hidden) {
      var dlgRect = els.dialogue.getBoundingClientRect();
      if (dlgRect.height > 0) {
        var bottomPx = Math.max(8, Math.round(appRect.bottom - dlgRect.top + 8));
        els.actionCaption.style.top = 'auto';
        els.actionCaption.style.bottom = bottomPx + 'px';
        return;
      }
    }
    els.actionCaption.style.top = '';
    els.actionCaption.style.bottom = '';
  }

  function showActionCaption(text) {
    if (!els.actionCaption || !text) {
      return;
    }
    actionCaptionTimer = cancelTimer(actionCaptionTimer);
    els.actionCaption.textContent = text;
    els.actionCaption.hidden = false;
    positionActionCaption();
    actionCaptionTimer = safeTimeout(function () {
      actionCaptionTimer = null;
      if (els.actionCaption) {
        els.actionCaption.hidden = true;
      }
    }, 2600);
  }

  function hideActionCaption() {
    actionCaptionTimer = cancelTimer(actionCaptionTimer);
    if (els.actionCaption) {
      els.actionCaption.hidden = true;
      els.actionCaption.style.top = '';
      els.actionCaption.style.bottom = '';
    }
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
    if (cluesFound.length === 1) {
      creepTargetStage = Math.max(creepTargetStage, 1);
    } else if (cluesFound.length === 2) {
      creepTargetStage = Math.max(creepTargetStage, 2);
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

  function buildHotspots() {
    els.hotspots.innerHTML = '';
    hotspotButtons = {};
    for (var i = 0; i < STORY.itemOrder.length; i++) {
      (function (id, num) {
        var item = STORY.items[id];
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hotspot';
        btn.dataset.itemId = id;
        btn.setAttribute('aria-label', item.name);
        setHotspotVisible(btn, false);
        var dot = document.createElement('span');
        dot.className = 'hotspot-dot';
        dot.setAttribute('aria-hidden', 'true');
        dot.textContent = String(num);
        btn.appendChild(dot);
        btn.addEventListener('pointerdown', function () {
          if (phase === 'explore' || phase === 'wait') {
            hotspotDownAction = { id: id, action: Room.manAction() };
          } else {
            hotspotDownAction = { id: null, action: undefined };
          }
        });
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (ev.detail !== 0 && (pointerState.active || performance.now() < suppressHotspotClickUntil)) {
            return;
          }
          var captured = undefined;
          if (ev.detail !== 0 && hotspotDownAction.id === id) {
            captured = hotspotDownAction.action;
          }
          hotspotDownAction = { id: null, action: undefined };
          onItemSelected(id, captured);
        });
        els.hotspots.appendChild(btn);
        hotspotButtons[id] = btn;
      })(STORY.itemOrder[i], i + 1);
    }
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

    var appRect = els.app && els.app.getBoundingClientRect ? els.app.getBoundingClientRect() : null;
    var stageTop = appRect ? appRect.top : 0;
    var stageW = (appRect && appRect.width > 0)
      ? appRect.width
      : ((els.canvas && els.canvas.clientWidth) || window.innerWidth || 0);
    var minHotspotX = stageW >= HOTSPOT_RADIUS * 2 ? HOTSPOT_RADIUS : (stageW > 0 ? stageW / 2 : HOTSPOT_RADIUS);
    var maxHotspotX = stageW >= HOTSPOT_RADIUS * 2
      ? (Math.floor(stageW) - HOTSPOT_RADIUS)
      : (stageW > 0 ? stageW / 2 : Infinity);

    var topOverlayBottom = 0;
    if (els.topbar && !els.topbar.hidden && els.topbar.getBoundingClientRect) {
      var topbarRect = els.topbar.getBoundingClientRect();
      if (topbarRect.height > 0) {
        topOverlayBottom = Math.max(topOverlayBottom, topbarRect.bottom - stageTop);
      }
    }
    if (els.callStatus && !els.callStatus.hidden && els.callStatus.getBoundingClientRect) {
      var callStatusRect = els.callStatus.getBoundingClientRect();
      if (callStatusRect.height > 0) {
        topOverlayBottom = Math.max(topOverlayBottom, callStatusRect.bottom - stageTop);
      }
    }
    var minHotspotY = Math.ceil(Math.max(0, topOverlayBottom)) + HOTSPOT_RADIUS;
    var maxHotspotY = isFinite(exploreBarTop) ? (exploreBarTop - HOTSPOT_RADIUS) : Infinity;
    var projected = [];
    for (var i = 0; i < STORY.itemOrder.length; i++) {
      var id = STORY.itemOrder[i];
      var pos = Room.screenPosition(id);
      if (!pos.visible) {
        continue;
      }
      var x = isFinite(maxHotspotX)
        ? Math.max(minHotspotX, Math.min(maxHotspotX, pos.x))
        : Math.max(minHotspotX, pos.x);
      var y = Math.max(minHotspotY, pos.y);
      if (y <= maxHotspotY) {
        projected.push({ id: id, x: x, y: y, distance: pos.distance });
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
    var activeEl = document.activeElement;
    var focusedHidden = false;
    for (var m = 0; m < STORY.itemOrder.length; m++) {
      var itemId = STORY.itemOrder[m];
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
        (phase === 'wait' && !policeLit && itemId === 'window') ||
        (phase === 'wait' && doorbellRung && itemId === 'door');
      btn.className = 'hotspot' + (isSeen ? ' hotspot--seen' : '') + (isAccent ? ' hotspot--accent' : '');
    }
    if (focusedHidden) {
      moveFocusFromHiddenHotspot(kept);
    }

    if (phase === 'explore' && !Room.isUnfocusing() && els.clueDrawer.hidden) {
      updateExploreHint();
      if (creepAppliedStage < creepTargetStage && Room.isDoorAndManOffscreen()) {
        if (creepOffscreenSince === null) {
          creepOffscreenSince = activeNow();
        } else if (activeNow() - creepOffscreenSince >= 700) {
          creepAppliedStage += 1;
          creepOffscreenSince = null;
          var creepRatio = creepAppliedStage === 1 ? 0.35 : 0.7;
          Room.setManCreep(creepRatio);
          var doorPan = Room.getDoorPan();
          playSfx(creepAppliedStage === 1 ? SND.doorOpen : SND.floor, { volume: 0.78, pan: doorPan });
          if (!creepCloserToastShown) {
            creepCloserToastPending = true;
          }
        }
      } else {
        creepOffscreenSince = null;
      }
      if (creepCloserToastPending && !creepCloserToastShown && Room.isManVisible()) {
        creepCloserToastPending = false;
        creepCloserToastShown = true;
        if (STORY.manAct && STORY.manAct.closerLine) {
          showToast(STORY.manAct.closerLine, 2600);
        }
      }
    } else {
      creepOffscreenSince = null;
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
    var speakerKey = speaker || '';
    var shouldUnfold = !reducedMotion && speakerKey !== lastDialogueSpeaker;
    lastDialogueSpeaker = speakerKey;
    els.dialogue.hidden = false;
    els.dialogue.scrollTop = 0;
    els.choiceList.hidden = true;
    els.choiceList.innerHTML = '';
    hideCallKeypad();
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
    if (phase === 'intro') {
      if (introWaiting) {
        beginIntroWake(true);
        return;
      }
      if (introFadeTimer) {
        finishIntroWakeImmediate();
      }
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
          resetCallPointer();
          hideActionCaption();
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
    }
  }

  // ---- 단서 서랍 ----
  function resetCallPointer() {
    callPointer.active = false;
    callPointer.id = null;
    callPointer.startX = 0;
    callPointer.startY = 0;
    callPointer.downAt = 0;
    callPointer.dragged = false;
    callPointer.hitMan = false;
    callPointer.action = null;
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
    pointerState.manAction = undefined;
    hotspotDownAction = { id: null, action: undefined };
    resetCallPointer();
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
    els.btnClues.focus();
    maybeShowWaitManBack();
  }

  // ---- 단계 진입 ----
  function resetRunData() {
    cluesFound = [];
    inspectedItems = [];
    unlockedChoiceItems = [];
    revealedNeedsChoices = [];
    pendingClueSettleIds = [];
    hasDragged = false;
    hasSeenAction = false;
    callOnHold = false;
    coverStarting = false;
    if (els.coverLabel) {
      els.coverLabel.classList.remove('is-leaving');
    }
    stopCallTimer();
    hideClueFly();
    announceForScreenReader('');
    introWaiting = false;
    lastDialogueSpeaker = null;
    creepTargetStage = 0;
    creepAppliedStage = 0;
    creepOffscreenSince = null;
    creepCloserToastPending = false;
    creepCloserToastShown = false;
    quietEventDone = false;
    quietEventDeferred = false;
    quietActive = false;
    waitActive = false;
    pendingAutoLight = false;
    pendingWaitManBack = false;
    policeLit = false;
    doorbellRung = false;
    callManNearLocked = false;
    callNearApproached = false;
    resetCallPointer();
    gameOverState = null;
    suppressChoiceClickUntil = 0;
    endingIndex = 0;
    keypadCount = 0;
    callKeypadActive = false;
    callKeypadLocked = false;
    callKeypadToken = 0;
    suppressKeypadUntil = 0;
    keypadIgnoreClickKey = null;
    clearKeypadDoneGuard();
    dialogueQueue = [];
    dialogueOnFinish = null;
    dialogueChoicesEnabled = false;
    dialogueLockedAdvance = false;
    setHush(1, 0);
    rampRoomAmbient(1, 0);
    menuSignals.reset();
    renderClueBags();
    if (els.clueDrawerList) {
      els.clueDrawerList.innerHTML = '';
    }
    stopTypewriter();
    hideToast();
    hideActionCaption();
  }

  function enterCover() {
    phase = 'cover';
    coverStarting = false;
    clearSceneFlash();
    if (els.app) {
      els.app.classList.remove('is-deciding');
    }
    bumpToken();
    stopAllSound();
    resetRunData();
    hideAllScreens();
    setStageClass('cover');
    els.topbar.hidden = true;
    els.cover.hidden = false;
    updateEmbeddedMenuUi();
    Room.setTension(0, true);
    Room.setRoomBackLightScale(1, 0);
    Room.setBlackout(0, true);
    Room.setPolice(false);
    Room.setMan('room', true);
    Room.resetManAct();
    Room.setIdleSway(true);
  }

  function finishIntroWakeImmediate() {
    introWaiting = false;
    introWaitTimer = cancelTimer(introWaitTimer);
    introFadeTimer = cancelTimer(introFadeTimer);
    rampRoomAmbient(1, 0);
    Room.setBlackout(0, true);
  }

  function beginIntroWake(immediate) {
    if (!introWaiting || phase !== 'intro') {
      return;
    }
    introWaiting = false;
    introWaitTimer = cancelTimer(introWaitTimer);
    introFadeTimer = cancelTimer(introFadeTimer);
    if (immediate || reducedMotion) {
      rampRoomAmbient(1, 0);
      Room.setBlackout(0, true);
    } else {
      var token = runToken;
      var wakeMs = 1600;
      var wakeStart = activeNow();
      rampRoomAmbient(1, wakeMs / 1000);

      var stepWake = function () {
        introFadeTimer = null;
        if (token !== runToken || phase !== 'intro') {
          return;
        }
        var t = Math.min(1, Math.max(0, (activeNow() - wakeStart) / wakeMs));
        var smooth = t * t * (3 - 2 * t);
        if (t >= 1) {
          Room.setBlackout(0, false);
          return;
        }
        Room.setBlackout(1 - smooth, true);
        introFadeTimer = safeTimeout(stepWake, 40, token);
      };
      Room.setBlackout(1, true);
      introFadeTimer = safeTimeout(stepWake, 40, token);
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
    hideAllScreens();
    setStageClass('intro');
    els.topbar.hidden = false;
    setHush(1, 0);
    roomAmbientLevel = 0;
    ensureAudioContext(true);
    Room.setTension(0, true);
    Room.setRoomBackLightScale(1, 0);
    Room.setBlackout(1, true);
    Room.setPolice(false);
    Room.setMan('room', true);
    Room.resetManAct();
    Room.setIdleSway(false);
    Room.unfocus(false);
    startAmbient();
    preloadAllSfx();
    playSfx(SND.creak, { volume: 0.7, token: token });

    introWaiting = true;
    introWaitTimer = safeTimeout(function () {
      beginIntroWake(false);
    }, 1300, token);
  }

  function updateExploreHint() {
    var prevText = els.exploreHint.textContent;
    var nextText = prevText;
    if (phase === 'explore') {
      if (callOnHold) {
        nextText = hasRequiredCombineClues() ? STORY.ui.hintCallReturn : STORY.ui.hintCallHold;
      } else if (allCluesFound()) {
        nextText = STORY.ui.hintPhoneReady;
      } else if (hasDragged && !hasSeenAction && Room.isManVisible() && STORY.manAct && STORY.manAct.hint) {
        nextText = STORY.manAct.hint;
      } else if (hasDragged) {
        nextText = '';
      } else {
        nextText = STORY.ui.hintDrag;
      }
    } else if (phase === 'wait') {
      nextText = doorbellRung ? STORY.ui.hintWaitDoor : STORY.ui.hintWaitWindow;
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
    phase = 'explore';
    introWaiting = false;
    introWaitTimer = cancelTimer(introWaitTimer);
    introFadeTimer = cancelTimer(introFadeTimer);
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
    Room.setBlackout(0, false);
    Room.unfocus(true);
    updateHotspots();

    if (!quietEventDone && cluesFound.length >= 2) {
      var token = runToken;
      var quietDelay = quietEventDeferred ? 400 : 1200;
      quietStartTimer = cancelTimer(quietStartTimer);
      quietStartTimer = safeTimeout(function () {
        quietStartTimer = null;
        if (token !== runToken || phase !== 'explore' || quietEventDone) {
          return;
        }
        quietEventDone = true;
        quietEventDeferred = false;
        quietActive = true;
        rampRoomAmbient(0, 1.0);
        Room.playMan('listen');
        Room.setRoomBackLightScale(0.7, 1.0);
        quietRestoreTimer = cancelTimer(quietRestoreTimer);
        quietRestoreTimer = safeTimeout(function () {
          quietRestoreTimer = null;
          if (token !== runToken) {
            return;
          }
          quietActive = false;
          rampRoomAmbient(1, 1.0);
          Room.setRoomBackLightScale(1.0, 1.0);
        }, 4500, token);
      }, quietDelay, token);
    }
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

  function inspectItem(id, capturedActionArg) {
    var item = STORY.items[id];
    if (!item) {
      return;
    }
    var capturedAction = (id === 'room')
      ? (capturedActionArg !== undefined ? capturedActionArg : Room.manAction())
      : null;
    if (quietStartTimer) {
      quietEventDeferred = true;
      quietStartTimer = cancelTimer(quietStartTimer);
    }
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

    if (id === 'room') {
      var alreadyHad = hasClue(item.clueId);
      var actInfo = (capturedAction && STORY.manAct && STORY.manAct.actions && STORY.manAct.actions[capturedAction]) || null;
      if (actInfo) {
        hasSeenAction = true;
      }
      if (item.clueId && !alreadyHad) {
        addClue(item.clueId);
      }
      var roomLines;
      if (actInfo && !alreadyHad) {
        roomLines = [actInfo.text].concat(item.lines);
      } else if (actInfo && alreadyHad) {
        roomLines = [actInfo.text];
      } else if (!actInfo && alreadyHad && STORY.manAct && STORY.manAct.idleLine) {
        roomLines = [STORY.manAct.idleLine];
      } else {
        roomLines = item.lines;
      }
      showDialogueSequence(roomLines, function () {
        enterExplore();
      });
      return;
    }

    if (item.clueId && !hasClue(item.clueId)) {
      addClue(item.clueId);
    }
    showDialogueSequence(item.lines, function () {
      enterExplore();
    });
  }

  function getQuestionAtmosphere(index) {
    var q = STORY.call.questions[index];
    var isNear = callManNearLocked || (q && q.manPose === 'near') || index === 2;
    return isNear ? { tension: 0.85, hush: 0.15 } : { tension: 0.45, hush: 1 };
  }

  // ---- 2. 전화 ----
  function startCallSequence() {
    var token = bumpToken();
    callOnHold = false;
    stopCallTimer();
    phase = 'call';
    callManNearLocked = false;
    callNearApproached = false;
    quietEventDeferred = false;
    gameOverState = null;
    if (quietActive) {
      quietActive = false;
      rampRoomAmbient(1, 0.3);
      Room.setRoomBackLightScale(1.0, 0.3);
    }
    hideAllScreens();
    setStageClass('call');
    els.topbar.hidden = false;
    Room.focus('phone');

    safeTimeout(function () {
      // 방문이 화면 한쪽에 보이는 각도로 전환 (통화 내내 남자가 보임)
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
        var startOpening = function () {
          if (token !== runToken) {
            return;
          }
          startCallTimer();
          playDialogueWithVoice(opening.speaker, opening.text, opening.audio, token, {
            showNext: false,
            lockAdvance: true,
            afterVoiceMs: 350,
            onAdvance: goCombine
          });
        };
        if (document.hidden) {
          pendingVisibleAdvance = { token: token, fn: startOpening };
          return;
        }
        startOpening();
      });
    }, 800, token);
  }

  function resumeCallCombine() {
    callOnHold = false;
    var token = bumpToken();
    phase = 'call';
    quietEventDeferred = false;
    if (quietActive) {
      quietActive = false;
      rampRoomAmbient(1, 0.3);
      Room.setRoomBackLightScale(1.0, 0.3);
    }
    hideAllScreens();
    setStageClass('call');
    els.topbar.hidden = false;
    syncCallTimer();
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
              playFirstOrder(token);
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

  function playFirstOrder(token) {
    callOnHold = false;
    var w1 = STORY.call.firstOrder;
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
    Room.setMan('door');
    setHush(0.25, 0.5);
    Room.setTension(0.6);
    playSfx(SND.floor, { volume: 0.78, token: token });
    var n1 = STORY.call.manInterrupt;
    playDialogueWithVoice(n1.speaker, n1.text, n1.audio, token, {
      showNext: false,
      lockAdvance: true,
      afterVoiceMs: 300,
      onAdvance: function () {
        showDialogueSequence(STORY.call.afterInterruptLines, function () {
          if (token !== runToken) {
            return;
          }
          askCallQuestion(0, token);
        });
      }
    });
  }

  function askCallQuestion(index, token, opts) {
    if (token !== runToken) {
      return;
    }
    resetCallPointer();
    hideActionCaption();
    clearCallIdleTimers();
    var q = STORY.call.questions[index];
    if (!q) {
      playCallKeys(token);
      return;
    }
    var targetPose = callManNearLocked ? 'near' : (q.manPose || 'door');
    var atm = getQuestionAtmosphere(index);
    if (targetPose === 'near' && !callNearApproached && !(opts && opts.skipNearDelay)) {
      callNearApproached = true;
      if (Room.getManState() !== 'near') {
        Room.setMan('near');
      }
      Room.setTension(0.85);
      setHush(0.15, 0.5);
      playSfx(SND.floor, { volume: 0.82, token: token });
      els.dialogue.hidden = true;
      els.choiceList.hidden = true;
      safeTimeout(function () {
        if (token !== runToken) {
          return;
        }
        askCallQuestion(index, token, { skipNearDelay: true, skipSetup: true });
      }, 900, token);
      return;
    }
    if (!(opts && opts.skipSetup)) {
      if (Room.getManState() !== targetPose) {
        Room.setMan(targetPose);
      }
      Room.setTension(atm.tension);
      setHush(atm.hush, 0.5);
    }
    showDialogueSingle(q.speaker, q.text, {
      showNext: false,
      lockAdvance: true
    });
    var answered = false;
    callIdleTimer = safeTimeout(function () {
      callIdleTimer = null;
      if (answered || token !== runToken) {
        return;
      }
      Room.playMan(targetPose === 'near' ? 'beckon' : 'listen');
      setHush(0.1, 0.4);
      callIdleHushTimer = safeTimeout(function () {
        callIdleHushTimer = null;
        if (answered || token !== runToken) {
          return;
        }
        setHush(atm.hush, 0.6);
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
          clearCallIdleTimers();
          if (c.reaction) {
            var restoreState = {
              callManNearLocked: callManNearLocked
            };
            setChoices([]);
            if (c.reaction.gameOver) {
              setHush(0, 0.15);
              Room.setTension(1);
              if (c.reaction.manPose === 'near') {
                if (targetPose !== 'near') {
                  playSfx(SND.floor, { volume: 0.85, token: token });
                }
                callManNearLocked = true;
              }
              if (c.reaction.manPose && Room.getManState() !== c.reaction.manPose) {
                Room.setMan(c.reaction.manPose);
              }
            } else {
              setHush(0, 0.35);
              Room.setTension(0.8);
              Room.playMan('listen');
              if (c.reaction.manPose && Room.getManState() !== c.reaction.manPose) {
                Room.setMan(c.reaction.manPose);
              }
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
            Room.setTension(Math.max(0, atm.tension - 0.2), false, 0.4);
            setHush(1, 0.4);
            safeTimeout(function () {
              if (token !== runToken) {
                return;
              }
              askCallQuestion(index + 1, token);
            }, 600, token);
          }
        }
      };
    }));
    playVoice(q.audio, token, null, q.text, q.speaker === '경찰');
  }

  function enterGameOver(index, reason, restoreState) {
    var savedElapsedMs = callActive ? Math.max(0, activeNow() - callStartedAt) : 0;
    stopCallTimer();
    bumpToken();
    phase = 'gameover';
    gameOverState = {
      index: index,
      callManNearLocked: !!(restoreState && restoreState.callManNearLocked),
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
    Room.setTension(0, true);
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
    hideAllScreens();
    setStageClass('call');
    els.topbar.hidden = false;
    els.dialogue.hidden = false;
    var q = STORY.call.questions[saved.index];
    var atm = getQuestionAtmosphere(saved.index);
    setHush(atm.hush, 0.2);
    Room.setMan(callManNearLocked ? 'near' : ((q && q.manPose) || 'door'), true);
    Room.setTension(atm.tension, true);
    Room.setBlackout(0);
    Room.focus('call');
    resumeCallTimerFrom(saved.callElapsedMs);
    updateCallSafeArea(true);
    askCallQuestion(saved.index, token, { skipNearDelay: true, skipSetup: true });
    updateCallSafeArea(true);
    suppressChoiceClickUntil = performance.now() + 500;
  }

  function setKeypadDisabled(disabled) {
    if (!els.keypadGrid || !els.keypadGrid.children) {
      return;
    }
    var children = els.keypadGrid.children;
    for (var i = 0; i < children.length; i++) {
      children[i].disabled = !!disabled;
    }
  }

  function hideCallKeypad() {
    var wasActive = callKeypadActive;
    callKeypadActive = false;
    callKeypadLocked = false;
    callKeypadToken = 0;
    keypadCount = 0;
    suppressKeypadUntil = 0;
    keypadIgnoreClickKey = null;
    callKeypadDoneTimer = cancelTimer(callKeypadDoneTimer);
    setKeypadDisabled(false);
    if (els.callKeypad) {
      els.callKeypad.classList.remove('call-keypad--enter');
      els.callKeypad.hidden = true;
    }
    if (els.dialogue) {
      els.dialogue.classList.remove('dialogue-wrap--keypad');
    }
    if (els.keypadFeedback) {
      els.keypadFeedback.textContent = '';
    }
    if (wasActive && phase === 'call' && Room.getManState() === 'near') {
      Room.setManLoop('near');
    }
  }

  function playCallKeys(token) {
    if (token !== runToken) {
      return;
    }
    resetCallPointer();
    hideActionCaption();
    clearCallIdleTimers();
    hideCallKeypad();
    if (Room.getManState() !== 'near') {
      Room.setMan('near');
    }
    Room.setTension(0.85);
    setHush(0.15, 0.5);
    showDialogueSequence(STORY.call.keys.lines, function () {
      if (token !== runToken) {
        return;
      }
      showCallKeypadScene(token);
    });
  }

  function showCallKeypadScene(token) {
    if (token !== runToken) {
      return;
    }
    var keysData = STORY.call.keys;
    resetCallPointer();
    hideActionCaption();
    clearCallIdleTimers();
    showDialogueSingle(keysData.police.speaker, keysData.police.text, {
      showNext: false,
      lockAdvance: true
    });
    callKeypadActive = true;
    callKeypadLocked = false;
    callKeypadToken = token;
    keypadCount = 0;
    keypadIgnoreClickKey = null;
    clearKeypadDoneGuard();
    suppressKeypadUntil = activeNow() + 400;
    setKeypadDisabled(false);
    els.keypadFeedback.textContent = keysData.guide;
    els.keypadNote.textContent = keysData.note;
    Room.setMan('near', true);
    Room.setManLoop('room');
    els.dialogue.classList.add('dialogue-wrap--keypad');
    els.callKeypad.classList.remove('call-keypad--enter');
    els.callKeypad.hidden = false;
    if (!reducedMotion) {
      void els.callKeypad.offsetWidth;
      els.callKeypad.classList.add('call-keypad--enter');
    }
    updateCallSafeArea();
    callIdleTimer = safeTimeout(function () {
      callIdleTimer = null;
      if (!callKeypadActive || callKeypadLocked || keypadCount > 0 || token !== runToken) {
        return;
      }
      Room.playMan('beckon');
      els.keypadFeedback.textContent = keysData.idleGuide;
      setHush(0.1, 0.4);
      callIdleHushTimer = safeTimeout(function () {
        callIdleHushTimer = null;
        if (!callKeypadActive || callKeypadLocked || token !== runToken) {
          return;
        }
        setHush(0.15, 0.6);
      }, 2500, token);
    }, 7000, token);
    playVoice(keysData.police.audio, token, null, keysData.police.text, true);
  }

  function playCallClosing(token) {
    if (token !== runToken) {
      return;
    }
    resetCallPointer();
    hideActionCaption();
    clearCallIdleTimers();
    Room.setTension(0.5);
    setHush(0.4, 0.6);
    if (Room.getManState() !== 'near') {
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
      resetCallPointer();
      hideActionCaption();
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
  function maybeShowWaitManBack() {
    if (!pendingWaitManBack || !waitActive || phase !== 'wait' || !els.clueDrawer.hidden) {
      return;
    }
    pendingWaitManBack = false;
    if (STORY.wait && STORY.wait.manBack) {
      showActionCaption(STORY.wait.manBack);
    }
  }

  function enterWait() {
    var token = bumpToken();
    phase = 'wait';
    callManNearLocked = false;
    gameOverState = null;
    waitActive = true;
    pendingAutoLight = false;
    pendingWaitManBack = false;
    policeLit = false;
    doorbellRung = false;
    hideAllScreens();
    setStageClass('wait');
    els.topbar.hidden = false;
    els.exploreBar.hidden = false;
    syncCallTimer();
    Room.setTension(0.4);
    setHush(0.5, 0.4);
    if (Room.getManState() !== 'near') {
      Room.setMan('near');
    }
    Room.unfocus(true);
    renderClueBags();
    updateExploreHint();
    updateExploreBarBounds();
    updateHotspots();

    waitBeckonTimer = safeTimeout(function () {
      waitBeckonTimer = null;
      if (token !== runToken || !waitActive || policeLit || phase !== 'wait' || !els.clueDrawer.hidden) {
        return;
      }
      playSfx(SND.floor, { volume: 0.7, token: token });
      Room.playMan('beckon');
    }, 6000, token);

    waitListenTimer = safeTimeout(function () {
      waitListenTimer = null;
      if (token !== runToken || !waitActive || policeLit || phase !== 'wait' || !els.clueDrawer.hidden) {
        return;
      }
      Room.playMan('listen');
    }, 14000, token);

    waitAutoTimer = safeTimeout(function () {
      waitAutoTimer = null;
      if (token !== runToken || !waitActive) {
        return;
      }
      if (phase === 'wait') {
        triggerPoliceLight(false);
      } else if (phase === 'inspect') {
        pendingAutoLight = true;
      }
    }, 25000, token);
  }

  function returnToWait(shouldUnfocus, token) {
    if (!waitActive || (token !== undefined && token !== runToken)) {
      return;
    }
    phase = 'wait';
    hideAllScreens();
    setStageClass('wait');
    els.topbar.hidden = false;
    els.exploreBar.hidden = false;
    if (shouldUnfocus) {
      Room.unfocus(true);
    }
    if (pendingAutoLight && !policeLit) {
      pendingAutoLight = false;
      triggerPoliceLight(false);
    }
    updateExploreHint();
    updateExploreBarBounds();
    updateHotspots();
    maybeShowWaitManBack();
  }

  function triggerPoliceLight(showLine) {
    if (policeLit) {
      return;
    }
    policeLit = true;
    pendingAutoLight = false;
    waitAutoTimer = cancelTimer(waitAutoTimer);
    waitBeckonTimer = cancelTimer(waitBeckonTimer);
    waitListenTimer = cancelTimer(waitListenTimer);
    Room.setPolice(true);
    var token = runToken;

    // 불빛이 켜진 순간부터 2초 뒤 초인종 예약 (글을 읽는 중이어도 소리는 울리고, 안내와 점은 닫힌 뒤 바뀜)
    doorbellTimer = cancelTimer(doorbellTimer);
    doorbellTimer = safeTimeout(function () {
      doorbellTimer = null;
      if (!waitActive || token !== runToken) {
        return;
      }
      doorbellRung = true;
      pendingWaitManBack = true;
      playDoorbell();
      if (reducedMotion) {
        Room.setMan('room');
        Room.playMan('listen');
      } else {
        Room.setManLoop('room');
        Room.setMan('room');
        Room.playMan('listen');
      }
      Room.setTension(0.1);
      setHush(1, 0.8);
      if (phase === 'wait') {
        updateExploreHint();
        updateHotspots();
        maybeShowWaitManBack();
      }
    }, 2000, token);

    if (showLine) {
      phase = 'inspect';
      hideAllScreens();
      setStageClass('inspect');
      els.topbar.hidden = false;
      Room.focus('window');
      showDialogueSequence([STORY.wait.windowSeen], function () {
        returnToWait(true, token);
      });
    }
  }

  function inspectWaitItem(id, capturedActionArg) {
    if (id === 'room') {
      var capturedAction = capturedActionArg !== undefined ? capturedActionArg : Room.manAction();
      var actInfo = (capturedAction && STORY.manAct && STORY.manAct.actions && STORY.manAct.actions[capturedAction]) || null;
      if (actInfo) {
        hasSeenAction = true;
        showActionCaption(actInfo.text);
      } else if (STORY.wait && STORY.wait.manStay) {
        showActionCaption(STORY.wait.manStay);
      }
      return;
    }
    if (id === 'window' && !policeLit) {
      triggerPoliceLight(true);
      return;
    }
    if (id === 'door' && doorbellRung) {
      phase = 'inspect';
      hideAllScreens();
      setStageClass('inspect');
      els.topbar.hidden = false;
      Room.focus('door');
      showDialogueSingle('', STORY.wait.doorConfirm, {
        showNext: false,
        lockAdvance: true
      });
      setChoices([
        {
          label: STORY.wait.openDoorButton,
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
    stopCallTimer();
    waitActive = false;
    pendingAutoLight = false;
    pendingWaitManBack = false;
    phase = 'ending';
    endingIndex = 0;
    hideAllScreens();
    setStageClass('ending');
    els.topbar.hidden = false;
    els.endingScreen.hidden = false;
    Room.setMan('gone');

    if (reducedMotion) {
      endingBlackoutTimer = cancelTimer(endingBlackoutTimer);
      Room.setBlackout(1, true);
    } else {
      var blackout = 0;
      var stepBlackout = function () {
        endingBlackoutTimer = null;
        if (token !== runToken || phase !== 'ending') {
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
      enterCase();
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

  // ---- 실제 사건 및 기억할 점 ----
  function enterCase() {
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

  function enterPoints() {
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

  // ---- 4. 숫자 버튼 연습 ----
  function buildKeypad() {
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    els.keypadGrid.innerHTML = '';
    for (var i = 0; i < keys.length; i++) {
      (function (k, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'keypad-key';
        setStyleVar(btn, '--key-delay', (Math.floor(idx / 3) * 40 + (idx % 3) * 15) + 'ms');
        btn.textContent = k;
        var label = k === '*' ? '별표' : (k === '#' ? '우물 정' : '숫자 ' + k);
        btn.setAttribute('aria-label', label);
        btn.addEventListener('pointerdown', function (ev) {
          if (ev && (ev.isPrimary === false || (typeof ev.button === 'number' && ev.button !== 0))) {
            return;
          }
          var wasLocked = callKeypadLocked;
          keypadIgnoreClickKey = k;
          onKeypadPress(k);
          if (!wasLocked && callKeypadLocked) {
            suppressDialogueClickFromKeypad = true;
          }
        });
        btn.addEventListener('pointercancel', clearKeypadDoneGuard);
        btn.addEventListener('keydown', function (ev) {
          if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') {
            return;
          }
          ev.preventDefault();
          if (ev.repeat) {
            return;
          }
          onKeypadPress(k);
        });
        btn.addEventListener('click', function (ev) {
          if (keypadIgnoreClickKey === k) {
            keypadIgnoreClickKey = null;
            clearKeypadDoneGuard();
            if (ev && ev.stopPropagation) {
              ev.stopPropagation();
            }
            return;
          }
          onKeypadPress(k);
        });
        els.keypadGrid.appendChild(btn);
      })(keys[i], i);
    }
  }

  function onKeypadPress(key) {
    if (phase !== 'call' || !callKeypadActive || callKeypadLocked || callKeypadToken !== runToken) {
      return;
    }
    if (activeNow() < suppressKeypadUntil) {
      return;
    }
    callIdleTimer = cancelTimer(callIdleTimer);
    playDtmf(key, 0.4);
    if (!/^[0-9]$/.test(key)) {
      return;
    }
    keypadCount += 1;
    var keysData = STORY.call.keys;
    if (keypadCount === 1) {
      els.keypadFeedback.textContent = keysData.tapOne;
    } else if (keypadCount >= 2) {
      callKeypadLocked = true;
      setKeypadDisabled(true);
      clearCallIdleTimers();
      els.keypadFeedback.textContent = keysData.tapTwo;
      var token = callKeypadToken;
      callKeypadDoneTimer = cancelTimer(callKeypadDoneTimer);
      callKeypadDoneTimer = safeTimeout(function () {
        callKeypadDoneTimer = null;
        if (token !== runToken || phase !== 'call') {
          return;
        }
        stopVoice(false);
        resetCallPointer();
        hideActionCaption();
        hideCallKeypad();
        updateCallSafeArea();
        Room.setTension(0.5);
        showDialogueSequence(keysData.heardLines, function () {
          if (token !== runToken) {
            return;
          }
          playCallClosing(token);
        });
      }, 700, token);
    }
  }

  // ---- 5. 마지막 카드 ----
  function enterFinalCard() {
    phase = 'final';
    bumpToken();
    stopAllSound();
    hideAllScreens();
    setStageClass('final');
    els.topbar.hidden = true;
    els.finalScreen.hidden = false;
    els.finalScreen.scrollTop = 0;
    updateEmbeddedMenuUi();
    Room.setTension(0, true);
    Room.setRoomBackLightScale(1, 0);
    setHush(1, 0);
    rampRoomAmbient(1, 0);
    Room.setPolice(false);
    Room.setBlackout(1);
    menuSignals.learned();
  }

  function isInteractiveTarget(target) {
    var el = target;
    if (el && el.nodeType === 3) {
      el = el.parentElement || el.parentNode;
    }
    if (!el || (el.nodeType !== undefined && el.nodeType !== 1)) {
      return false;
    }
    if (typeof el.closest === 'function') {
      if (el.closest('button, a, input, select, textarea, summary, [role="button"], [role="link"], [contenteditable=""], [contenteditable="true"]')) {
        return true;
      }
    }
    var tag = el.tagName ? String(el.tagName).toUpperCase() : '';
    if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'SUMMARY') {
      return true;
    }
    var role = typeof el.getAttribute === 'function' ? el.getAttribute('role') : null;
    if (role === 'button' || role === 'link') {
      return true;
    }
    return false;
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

    els.dialogue.addEventListener('pointerdown', function () {
      if (phase === 'intro') {
        if (introWaiting) {
          beginIntroWake(true);
        } else if (introFadeTimer) {
          finishIntroWakeImmediate();
        }
      }
    });
    els.dialogueBox.addEventListener('pointerdown', function () {
      clearKeypadDoneGuard();
    });
    els.dialogueBox.addEventListener('click', function () {
      if (suppressDialogueClickFromKeypad) {
        clearKeypadDoneGuard();
        return;
      }
      onDialogueBoxActivate();
    });
    els.dialogueBox.addEventListener('keydown', function (ev) {
      clearKeypadDoneGuard();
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

    els.btnCaseNext.addEventListener('click', enterPoints);
    els.btnPointsNext.addEventListener('click', enterFinalCard);
    els.btnRestart.addEventListener('click', enterCover);
    els.btnCoverMenu.addEventListener('click', goToParentMenu);
    els.btnFinalMenu.addEventListener('click', goToParentMenu);
    els.btnErrorMenu.addEventListener('click', goToParentMenu);

    els.viewport.addEventListener('pointerdown', function (ev) {
      clearKeypadDoneGuard();
      if (phase === 'intro') {
        if (introWaiting) {
          beginIntroWake(true);
        } else if (introFadeTimer) {
          finishIntroWakeImmediate();
        }
        return;
      }
      if (phase === 'call') {
        var inUi = ev.target && ev.target.closest && ev.target.closest('#dialogue, #choice-list, button, #topbar');
        if (!inUi) {
          ev.preventDefault();
          if (!callPointer.active) {
            var hitMan = Room.pickMan(ev.clientX, ev.clientY);
            callPointer.active = true;
            callPointer.id = ev.pointerId;
            callPointer.startX = ev.clientX;
            callPointer.startY = ev.clientY;
            callPointer.downAt = performance.now();
            callPointer.dragged = false;
            callPointer.hitMan = hitMan;
            callPointer.action = hitMan ? Room.manAction() : null;
          }
        }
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
      pointerState.manAction = (phase === 'explore' || phase === 'wait')
        ? ((hsId && hotspotDownAction.id === hsId) ? hotspotDownAction.action : Room.manAction())
        : undefined;
      try {
        els.viewport.setPointerCapture(ev.pointerId);
      } catch (err) {}
    });

    els.viewport.addEventListener('pointermove', function (ev) {
      if (phase === 'call') {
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
      if (phase === 'call') {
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
      var downAction = pointerState.manAction;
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
        if (!hitId && phase === 'wait' && Room.pickMan(ev.clientX, ev.clientY)) {
          hitId = 'room';
        }
        if (hitId) {
          onItemSelected(hitId, downAction);
        }
      }
    };
    els.viewport.addEventListener('pointerup', endPointer);
    els.viewport.addEventListener('pointercancel', endPointer);

    window.addEventListener('pointermove', function (ev) {
      if (callPointer.active && ev.pointerId === callPointer.id) {
        if (Math.hypot(ev.clientX - callPointer.startX, ev.clientY - callPointer.startY) > 8) {
          callPointer.dragged = true;
        }
      }
    });

    var endCallPointer = function (ev) {
      if (!callPointer.active || ev.pointerId !== callPointer.id) {
        return;
      }
      var startX = callPointer.startX;
      var startY = callPointer.startY;
      var downAt = callPointer.downAt;
      var dragged = callPointer.dragged;
      var hitMan = callPointer.hitMan;
      var savedAction = callPointer.action;
      resetCallPointer();
      if (phase !== 'call' || ev.type !== 'pointerup') {
        return;
      }
      var moved = dragged || Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8;
      if (moved || performance.now() - downAt > 600) {
        return;
      }
      var target = ev.target;
      if (target && target.closest && target.closest('#dialogue, #choice-list, button, #topbar')) {
        return;
      }
      if (hitMan && savedAction) {
        var callAct = (STORY.manAct && STORY.manAct.actions && STORY.manAct.actions[savedAction]) || null;
        if (callAct) {
          hasSeenAction = true;
          showActionCaption(callAct.text);
        }
      }
    };
    window.addEventListener('pointerdown', clearKeypadDoneGuard, true);
    window.addEventListener('keydown', clearKeypadDoneGuard, true);
    window.addEventListener('pointercancel', clearKeypadDoneGuard);
    window.addEventListener('pointerup', endCallPointer);
    window.addEventListener('pointercancel', endCallPointer);
    window.addEventListener('blur', function () {
      resetCallPointer();
      clearKeypadDoneGuard();
    });

    window.addEventListener('keydown', function (ev) {
      if (phase === 'intro' && (ev.key === 'Enter' || ev.key === ' ') && !isInteractiveTarget(ev.target)) {
        if (introWaiting) {
          ev.preventDefault();
          beginIntroWake(true);
          return;
        }
        if (introFadeTimer) {
          finishIntroWakeImmediate();
        }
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
      }
      if (els.actionCaption && !els.actionCaption.hidden) {
        positionActionCaption();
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
          hideSeq += 1;
        }
        resetPointerState();
        clearKeypadDoneGuard();
        pauseAllTimers(nowMs);
        pauseSoundForHide();
      } else {
        if (wasHidden && appHiddenAt > 0) {
          hiddenAccumMs += Math.max(0, nowMs - appHiddenAt);
        }
        appHiddenAt = 0;
        if (wasHidden) {
          visibleSeq += 1;
          lastVisibleAt = activeNow();
          lastVisibleCtxTime = (audioCtx && audioCtx.state !== 'closed') ? audioCtx.currentTime : null;
        }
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
    buildKeypad();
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
        if (els.actionCaption && !els.actionCaption.hidden) {
          positionActionCaption();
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
    state: state,
    setHush: setHush
  };
})();

var App = (function () {
  'use strict';

  var els = {};
  var hotspotButtons = {};
  var exploreBarTop = Infinity;
  var HOTSPOT_HALF = 24;
  var SFX_KEYS = typeof SFX !== 'undefined' ? Object.keys(SFX) : [];
  var AMBIENT_KEY = (STORY.sound && STORY.sound.ambient) || '';
  var INTRO_KEY = (STORY.sound && STORY.sound.intro) || '';

  var phase = 'cover';
  var soundOn = true;
  var startedOnce = false;
  var runToken = 0;
  var activeTimers = new Set();

  var cluesFound = [];
  var inspectedItems = [];
  var revealedNeedsChoices = [];
  var pendingClueSettleIds = [];
  var triedChoices = [];
  var pendingWatchToast = '';

  var reported = false;
  var currentQuestionIndex = 0;
  var currentManPose = 'gone';
  var currentTension = 0;
  var currentPolice = false;
  var watchReturnTo = null;
  var returnPhaseAfterInspect = 'explore';
  var policeArrived = false;
  var policeLinesDone = false;
  var gameOverState = null;

  var toastTimer = null;
  var callActive = false;
  var callStartedAt = 0;
  var callTimerEntry = null;
  var coverStarting = false;
  var clueFlyTimer = null;
  var clueSettleTimer = null;
  var choiceSelecting = false;
  var choiceSelectTimer = null;
  var dialogueUnfoldTimer = null;
  var lastDialogueSpeaker = null;
  var pointsHighlightTimer = null;
  var suppressChoiceClickUntil = 0;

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
    downAction: null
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
  var pendingIntroSfx = null;
  var ambientEntry = null;
  var hushLevel = 1;
  var activeSfxNodes = new Set();
  var voiceTimer = null;
  var voiceSession = null;
  var pendingVisibleAdvance = null;

  var introWaiting = false;
  var introWaitTimer = null;
  var introFadeTimer = null;
  var endingIndex = 0;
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
    els.callStatusLabel = document.getElementById('call-status-label');
    els.callTimer = document.getElementById('call-timer');
    els.callWave = document.getElementById('call-wave');
    els.btnQuit = document.getElementById('btn-quit');
    els.clueFly = document.getElementById('clue-fly');
    els.clueFlyImg = document.getElementById('clue-fly-img');
    els.srAnnounce = document.getElementById('sr-announce');
    els.toast = document.getElementById('toast');
    els.tip = document.getElementById('tip');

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
    els.btnTalk = document.getElementById('btn-talk');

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
    els.revealPhotoWrap = document.getElementById('reveal-photo-wrap');
    els.revealPhoto = document.getElementById('reveal-photo');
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
    flashTimer = cancelTimer(flashTimer);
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
    flashTimer = safeTimeout(function () {
      flashTimer = null;
      flashActive = false;
      if (els.sceneFlash) {
        els.sceneFlash.classList.remove('is-flashing');
      }
    }, 450, runToken);
  }

  function setStyleVar(el, name, value) {
    if (el && el.style && typeof el.style.setProperty === 'function') {
      el.style.setProperty(name, value);
    }
  }

  function setTension(v) {
    var num = Number(v);
    currentTension = isFinite(num) ? Math.max(0, Math.min(1, num)) : 0;
    Room.setTension(currentTension);
  }

  function setPoliceState(active, onArrive) {
    currentPolice = !!active;
    Room.setPolice(currentPolice, onArrive);
  }

  function getPoliceSpeaker() {
    var say = STORY.police && STORY.police.say;
    if (!say) {
      return '';
    }
    if (Array.isArray(say)) {
      for (var i = 0; i < say.length; i++) {
        if (say[i] && typeof say[i] === 'object' && say[i].speaker) {
          return say[i].speaker;
        }
      }
      return '';
    }
    return say.speaker || '';
  }

  function getCluePhoto(id) {
    var clue = STORY.clues && STORY.clues[id];
    return (clue && clue.photo) || '';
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
        img.src = getCluePhoto(id);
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
    hideClueFly();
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

  function usesSafeArea() {
    return ['guest', 'call', 'after', 'inspect', 'police', 'watch', 'intro'].indexOf(phase) !== -1;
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
    if (els.tip && !els.tip.hidden) {
      var tipRect = els.tip.getBoundingClientRect();
      if (tipRect.height > 0) {
        top = Math.max(top, tipRect.bottom - canvasRect.top + 8);
      }
    }
    var bottom = h;
    if (els.dialogue && !els.dialogue.hidden) {
      var dlgRect = els.dialogue.getBoundingClientRect();
      if (dlgRect.height > 0) {
        bottom = Math.max(0, dlgRect.top - canvasRect.top - 8);
      }
    } else if (els.exploreBar && !els.exploreBar.hidden) {
      var barRect = els.exploreBarInner.getBoundingClientRect();
      if (barRect.height > 0) {
        bottom = Math.max(0, barRect.top - canvasRect.top - 8);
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
    if (els.callStatusLabel && STORY.ui.callStatus) {
      els.callStatusLabel.textContent = STORY.ui.callStatus;
    }
    if (els.btnTalk && STORY.ui.talkButton) {
      els.btnTalk.textContent = STORY.ui.talkButton;
    }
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
              Room.setBlackout(0);
            }
          }
          if (endingBlackoutTimer) {
            endingBlackoutTimer = cancelTimer(endingBlackoutTimer);
            if (phase === 'ending') {
              Room.setBlackout(1);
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
    voiceTimer = null;
    endingBlackoutTimer = null;
    introWaitTimer = null;
    introFadeTimer = null;
    callTimerEntry = null;
    clueFlyTimer = null;
    clueSettleTimer = null;
    choiceSelectTimer = null;
    dialogueUnfoldTimer = null;
    pointsHighlightTimer = null;
    flashTimer = null;
    flashActive = false;
    if (els.sceneFlash) {
      els.sceneFlash.classList.remove('is-flashing');
    }
  }

  function bumpToken() {
    runToken += 1;
    pendingVisibleAdvance = null;
    pendingIntroSfx = null;
    clearSceneFlash();
    clearAllTimers();
    stopVoice();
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

  function flushPendingIntroSfx() {
    if (!INTRO_KEY || !pendingIntroSfx) {
      pendingIntroSfx = null;
      return;
    }
    if (phase !== 'intro' || pendingIntroSfx.token !== runToken) {
      pendingIntroSfx = null;
      return;
    }
    if (!sfxBuffers[INTRO_KEY]) {
      return;
    }
    if (!soundOn || !startedOnce) {
      pendingIntroSfx = null;
      return;
    }
    if (document.hidden || !wantsAudioContextRunning()) {
      return;
    }
    var pending = pendingIntroSfx;
    pendingIntroSfx = null;
    playSfx(INTRO_KEY, pending.gain);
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
    for (var i = 0; i < SFX_KEYS.length; i++) {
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
          if (AMBIENT_KEY && key === AMBIENT_KEY && !ambientEntry && wantsAudioContextRunning()) {
            startAmbient();
          }
          if (INTRO_KEY && key === INTRO_KEY) {
            flushPendingIntroSfx();
          }
        }).catch(function () {});
      })(SFX_KEYS[i]);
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
    if (!AMBIENT_KEY || !wantsAudioContextRunning()) {
      return;
    }
    var buf = sfxBuffers[AMBIENT_KEY];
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

  function playSfx(key, gainVal, panVal) {
    if (!soundOn || !startedOnce || document.hidden || !key) {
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
      var targetGain = typeof gainVal === 'number' ? gainVal : 1;
      var now = ctx.currentTime;
      gain.gain.setValueAtTime(targetGain, now);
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
      src.start(now, 0);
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

  function stopVoice() {
    var session = voiceSession;
    voiceSession = null;
    voiceTimer = cancelTimer(voiceTimer);
    setCallWaveActive(false);
    if (session && session.audio) {
      var audio = session.audio;
      session.audio = null;
      releaseVoiceAudio(audio);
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
          if (callActive && session.isPolice) {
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
        if (callActive && session.isPolice) {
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
    stopVoice();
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
      stopVoice();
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
      var audio = session.audio;
      session.audio = null;
      releaseVoiceAudio(audio);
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
      flushPendingIntroSfx();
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
    flushPendingIntroSfx();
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
    var policeSpeaker = getPoliceSpeaker();
    playVoice(audioSrc, token, function () {
      voiceDone = true;
      tryAdvance();
    }, text, !!policeSpeaker && speaker === policeSpeaker);
  }

  function stopAllSound() {
    stopVoice();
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
      pendingIntroSfx = null;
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
    setTip('');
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
    if (els.btnTalk) {
      els.btnTalk.hidden = true;
    }
    exploreBarTop = Infinity;
    els.dialogue.hidden = true;
    els.choiceList.hidden = true;
    els.choiceList.innerHTML = '';
    els.clueDrawer.hidden = true;
    els.gameoverScreen.hidden = true;
    els.endingScreen.hidden = true;
    if (els.revealPhotoWrap) {
      els.revealPhotoWrap.hidden = true;
    }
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

  // 꼭 필요한 순간에만 지금 해야 할 일을 한 줄로 알린다. 빈 글이면 숨긴다.
  function setTip(text) {
    if (!els.tip) {
      return;
    }
    if (!text) {
      els.tip.hidden = true;
      els.tip.textContent = '';
      return;
    }
    if (!els.tip.hidden && els.tip.textContent === text) {
      return;
    }
    els.tip.textContent = text;
    els.tip.hidden = false;
  }

  function hasClue(id) {
    return cluesFound.indexOf(id) !== -1;
  }

  function itemUnlocksReturnChoice(itemId, returnTo) {
    return !!returnTo && getNode(returnTo.kind, returnTo.index).choices.some(function (c) {
      return c.needs === itemId;
    });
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
    var photo = getCluePhoto(id);
    if (!photo) {
      return;
    }
    hideClueFly();
    els.clueFlyImg.src = photo;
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
    } else if (slotIdx !== -1 && STORY.clueOrder.length > 0) {
      var innerW = Math.min(w - 28, 520);
      var colW = innerW / STORY.clueOrder.length;
      flyX = (slotIdx - (STORY.clueOrder.length - 1) / 2) * colW;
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
    renderClueBags();
    flashScene();
    announceForScreenReader(STORY.ui.clueToastPrefix + STORY.clues[id].title);
    pendingClueSettleIds.push(id);
    playClueFly(id);
    return true;
  }

  function settlePendingClueBags() {
    if (pendingClueSettleIds.length === 0) {
      return;
    }
    var settleIds = pendingClueSettleIds.slice();
    pendingClueSettleIds = [];
    if (reducedMotion || !els.btnClues) {
      return;
    }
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

  function markInspected(id) {
    if (inspectedItems.indexOf(id) === -1) {
      inspectedItems.push(id);
    }
  }

  function setManPose(pose, instant) {
    currentManPose = pose;
    Room.setMan(pose, instant);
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
    if (els.exploreBar && !els.exploreBar.hidden && els.btnTalk && !els.btnTalk.hidden) {
      els.btnTalk.focus();
      return;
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
      if ((phase !== 'explore' && phase !== 'watch') || !els.clueDrawer.hidden || Room.isUnfocusing()) {
        return;
      }
      hotspotDownState = {
        id: id,
        action: typeof Room.manAction === 'function' ? Room.manAction() : null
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
      if ((phase !== 'explore' && phase !== 'watch') || !els.clueDrawer.hidden || Room.isUnfocusing()) {
        hotspotKeyDownState = null;
        return;
      }
      if (ev.repeat) {
        return;
      }
      hotspotKeyDownState = {
        id: id,
        action: typeof Room.manAction === 'function' ? Room.manAction() : null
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
    makeHotspotButton('man', STORY.manAct.name, STORY.itemOrder.length + 1);
  }

  function updateHotspots() {
    var active = (phase === 'explore' || phase === 'watch') && !Room.isUnfocusing();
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

    var ids = [];
    for (var i = 0; i < STORY.itemOrder.length; i++) {
      var candidateId = STORY.itemOrder[i];
      if (!itemAvailable(candidateId) || (phase === 'watch' && watchReturnTo && watchReturnTo.view)) {
        continue;
      }
      ids.push(candidateId);
    }
    if (phase === 'watch' && currentManPose !== 'gone') {
      ids.push('man');
    }

    var appRect = els.app ? els.app.getBoundingClientRect() : null;
    var appW = (appRect && appRect.width > 0) ? appRect.width : (window.innerWidth || 0);
    var appH = (appRect && appRect.height > 0) ? appRect.height : (window.innerHeight || 0);
    var appTop = appRect ? appRect.top : 0;

    var topbarBottom = 0;
    if (els.topbar && !els.topbar.hidden) {
      var topRect = els.topbar.getBoundingClientRect();
      if (topRect.height > 0) {
        topbarBottom = Math.max(topbarBottom, topRect.bottom - appTop);
      }
    }
    if (els.callStatus && !els.callStatus.hidden) {
      var callRect = els.callStatus.getBoundingClientRect();
      if (callRect.height > 0) {
        topbarBottom = Math.max(topbarBottom, callRect.bottom - appTop);
      }
    }

    var minX = HOTSPOT_HALF;
    var maxX = appW > 0 ? appW - HOTSPOT_HALF : Infinity;
    var minY = topbarBottom > 0 ? topbarBottom + HOTSPOT_HALF : HOTSPOT_HALF;
    var maxY = isFinite(exploreBarTop)
      ? (exploreBarTop - HOTSPOT_HALF)
      : (appH > 0 ? appH - HOTSPOT_HALF : Infinity);

    var projected = [];
    for (var pIdx = 0; pIdx < ids.length; pIdx++) {
      var id = ids[pIdx];
      var pos = Room.screenPosition(id);
      if (pos.visible && pos.x >= minX && pos.x <= maxX && pos.y >= minY && pos.y <= maxY) {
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

    var phoneReady = phase === 'explore' && inspectedItems.length >= 2;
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
      var isSeen = itemId !== 'man' && inspectedItems.indexOf(itemId) !== -1;
      var isAccent = phoneReady && itemId === 'phone';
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
      if (usesSafeArea()) {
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
      if (usesSafeArea()) {
        updateCallSafeArea();
      }
      if (options.onTyped) {
        options.onTyped();
      }
    });
    if (usesSafeArea()) {
      updateCallSafeArea();
    }
  }

  function showDialogueSequence(entries, onFinish) {
    var list = Array.isArray(entries) ? entries.filter(Boolean) : [];
    if (list.length === 0) {
      if (onFinish) {
        onFinish();
      }
      return;
    }
    dialogueQueue = list.slice();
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
      Room.setBlackout(0);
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
      if (usesSafeArea()) {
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
        var cls = 'choice-btn';
        if (ch.primary) {
          cls += ' choice-btn--primary';
        }
        if (ch.tried) {
          cls += ' choice-btn--tried';
        }
        if (ch.isLookAround) {
          cls += ' choice-btn--look';
        }
        if (animate) {
          cls += ' choice-btn--enter';
        }
        btn.className = cls;
        if (animate) {
          setStyleVar(btn, '--choice-delay', (idx * 60) + 'ms');
        }
        if (ch.tried) {
          btn.disabled = true;
          btn.setAttribute('aria-disabled', 'true');
        }
        var labelSpan = document.createElement('span');
        labelSpan.textContent = ch.label;
        btn.appendChild(labelSpan);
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
          if (btn.disabled || ch.tried || choiceSelecting || performance.now() < suppressChoiceClickUntil) {
            return;
          }
          if (btn.parentNode !== els.choiceList) {
            return;
          }
          if (els.app) {
            els.app.classList.remove('is-deciding');
          }
          var restoreState = ch.restoreKind
            ? captureRestoreState(ch.restoreKind, ch.restoreIndex || 0)
            : null;
          stopVoice();
          if (ch.immediate || reducedMotion) {
            if (ch.onClick) {
              ch.onClick(restoreState);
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
              ch.onClick(restoreState);
            }
          }, 180, selectToken);
        });
        els.choiceList.appendChild(btn);
      })(choices[i], i);
    }
    els.choiceList.hidden = false;
    if (usesSafeArea()) {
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
    pointerState.downAction = null;
    hotspotDownState = null;
    hotspotKeyDownState = null;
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
      img.src = getCluePhoto(id);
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
  }

  function onRoomFrame() {
    updateHotspots();
  }

  // ---- 상태 초기화 및 표지 ----
  function resetRunData() {
    cluesFound = [];
    inspectedItems = [];
    revealedNeedsChoices = [];
    pendingClueSettleIds = [];
    triedChoices = [];
    pendingWatchToast = '';
    pendingIntroSfx = null;
    reported = false;
    currentQuestionIndex = 0;
    currentManPose = 'gone';
    currentTension = 0;
    currentPolice = false;
    watchReturnTo = null;
    returnPhaseAfterInspect = 'explore';
    policeArrived = false;
    policeLinesDone = false;
    gameOverState = null;
    suppressChoiceClickUntil = 0;
    suppressHotspotClickUntil = 0;
    coverStarting = false;
    if (els.coverLabel) {
      els.coverLabel.classList.remove('is-leaving');
    }
    stopCallTimer();
    hideClueFly();
    announceForScreenReader('');
    endingIndex = 0;
    introWaiting = false;
    lastDialogueSpeaker = null;
    setHush(1, 0);
    dialogueQueue = [];
    dialogueQueueIndex = 0;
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

  function resetRoomToInitial() {
    if (typeof Room.resetScene === 'function') {
      Room.resetScene();
    } else {
      Room.setPolice(false);
    }
    setTension(0);
    currentPolice = false;
    Room.setBlackout(0);
    currentManPose = 'gone';
  }

  function enterCover() {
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
    resetRoomToInitial();
    Room.setIdleSway(true);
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
    safeTimeout(function () {
      startGame();
    }, 280, runToken);
  }

  // ---- 1. 인트로 ----
  function beginIntroReveal(token, instant) {
    if (!introWaiting || token !== runToken) {
      return;
    }
    introWaiting = false;
    introWaitTimer = cancelTimer(introWaitTimer);
    if (instant || reducedMotion) {
      introFadeTimer = cancelTimer(introFadeTimer);
      Room.setBlackout(0);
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
        Room.setBlackout(1 - eased);
        if (progress < 1) {
          introFadeTimer = safeTimeout(stepFade, 30, token);
        }
      };
      introFadeTimer = safeTimeout(stepFade, 30, token);
    }
    showDialogueSequence(STORY.intro.lines, function () {
      enterNode('guest', 0, token);
    });
  }

  function startGame() {
    startedOnce = true;
    var token = bumpToken();
    resetRunData();
    phase = 'intro';
    ensureAudioContext(true);
    ensureSfxDecoded();
    hideAllScreens();
    setStageClass('intro');
    els.topbar.hidden = false;
    resetRoomToInitial();
    Room.setIdleSway(false);
    Room.unfocus(false);
    Room.setBlackout(1);
    startAmbient();
    if (INTRO_KEY) {
      if (sfxBuffers[INTRO_KEY] && !document.hidden) {
        pendingIntroSfx = null;
        playSfx(INTRO_KEY, 0.7);
      } else if (soundOn) {
        pendingIntroSfx = { token: token, gain: 0.7 };
      } else {
        pendingIntroSfx = null;
      }
    } else {
      pendingIntroSfx = null;
    }
    introWaiting = true;
    introWaitTimer = safeTimeout(function () {
      beginIntroReveal(token, false);
    }, 1300, token);
  }

  // ---- 장면 지시(fx)와 대본: story.js의 내용을 차례대로 보여 준다 ----
  function setView(view, instant) {
    if (view) {
      Room.focus(view, instant);
    } else {
      Room.unfocus(false);
    }
  }

  function runFx(fx) {
    if (!fx) {
      return;
    }
    if (fx.call === true) {
      startCallTimer();
    } else if (fx.call === false && callActive) {
      stopCallTimer();
      playCallDisconnectTone();
    }
    if (fx.view !== undefined) {
      setView(fx.view, fx.instant);
    }
    if (fx.man !== undefined) {
      setManPose(fx.man, fx.instant);
    }
    if (fx.prop) {
      var names = Object.keys(fx.prop);
      for (var i = 0; i < names.length; i++) {
        Room.setProp(names[i], fx.prop[names[i]]);
      }
    }
    if (fx.tension !== undefined) {
      setTension(fx.tension);
    }
    if (fx.hush !== undefined) {
      setHush(fx.hush, 0.35);
    }
    if (fx.tip !== undefined) {
      setTip(fx.tip);
    }
    if (fx.flicker) {
      Room.flickerLight();
    }
    var sounds = fx.sound || [];
    for (var j = 0; j < sounds.length; j++) {
      playSfxLater(sounds[j]);
    }
  }

  // [이름, 크기, 늦게 낼 시간(ms), 왼쪽 오른쪽]
  function playSfxLater(snd) {
    if (!snd[2]) {
      playSfx(snd[0], snd[1], snd[3]);
      return;
    }
    safeTimeout(function () {
      playSfx(snd[0], snd[1], snd[3]);
    }, snd[2], runToken);
  }

  // 대본 한 줄은 글자열이거나 { speaker, text, audio, fx }. holdLast면 마지막 줄을 띄운 채로 끝낸다.
  function playScript(list, token, onDone, holdLast) {
    var items = (list || []).filter(Boolean);
    var idx = 0;
    var step = function () {
      if (token !== runToken) {
        return;
      }
      if (idx >= items.length) {
        if (onDone) {
          onDone();
        }
        return;
      }
      var entry = items[idx++];
      if (typeof entry === 'string') {
        entry = { text: entry };
      }
      runFx(entry.fx);
      if (entry.audio || entry.auto) {
        playDialogueWithVoice(entry.speaker || '', entry.text, entry.audio || '', token, {
          showNext: false,
          lockAdvance: true,
          afterVoiceMs: 280,
          onAdvance: step
        });
      } else if (holdLast && idx === items.length) {
        showDialogueSingle(entry.speaker || '', entry.text, {
          showNext: false,
          lockAdvance: true,
          onTyped: function () {
            if (token === runToken) {
              step();
            }
          }
        });
      } else {
        showDialogueSequence([entry], step);
      }
    };
    step();
  }

  // ---- 말을 고르는 장면: 첫 만남(guest), 물음(question), 그 뒤(after) ----
  function getNode(kind, index) {
    if (kind === 'guest') {
      return STORY.guest;
    }
    return kind === 'after' ? STORY.after : STORY.questions[index];
  }

  function enterNodePhase(kind) {
    phase = kind === 'question' ? 'call' : kind;
    hideAllScreens();
    setStageClass(phase);
    els.topbar.hidden = false;
    syncCallTimer();
  }

  function enterNode(kind, index, token) {
    if (token !== runToken) {
      return;
    }
    if (kind === 'question' && !STORY.questions[index]) {
      enterNode('after', 0, token);
      return;
    }
    currentQuestionIndex = index;
    enterNodePhase(kind);
    var node = getNode(kind, index);
    runFx(node.fx);
    updateCallSafeArea();
    var lines = node.prompt ? (node.say || []).concat([node.prompt]) : (node.say || []);
    playScript(lines, token, function () {
      showNodeChoices(kind, index, token, false);
    }, true);
  }

  function getPromptEntry(node) {
    var last = node.prompt || (node.say && node.say[node.say.length - 1]) || '';
    return typeof last === 'string' ? { speaker: '', text: last } : last;
  }

  function leaveNode(kind, index, token) {
    if (kind === 'guest') {
      playScript(STORY.guest.then, token, function () {
        enterExploreFirst(token);
      });
    } else if (kind === 'question') {
      enterNode('question', index + 1, token);
    } else {
      enterPolice(token);
    }
  }

  function showNodeChoices(kind, index, token, restorePrompt, skipView) {
    if (token !== runToken) {
      return;
    }
    var node = getNode(kind, index);
    setTip(node.tip);
    if (restorePrompt) {
      if (!skipView && node.fx && node.fx.view !== undefined) {
        setView(node.fx.view);
      }
      var prompt = getPromptEntry(node);
      showDialogueSingle(prompt.speaker || '', prompt.text, { showNext: false, lockAdvance: true });
    }
    var items = node.choices.map(function (c, i) {
      return makeNodeChoice(kind, index, token, c, i);
    });
    var looks = kind === 'guest' ? [] : (STORY.watch || []);
    looks.forEach(function (w) {
      if (w.needsMan && currentManPose !== w.needsMan) {
        return;
      }
      items.push({
        label: w.label,
        isLookAround: true,
        immediate: true,
        onClick: function () {
          if (token === runToken) {
            enterWatch({ kind: kind, index: index, view: w.view || null, marks: w.marks || null });
          }
        }
      });
    });
    setChoices(items);
  }

  function makeNodeChoice(kind, index, token, c, i) {
    if (c.needs && inspectedItems.indexOf(c.needs) === -1) {
      return { locked: true, lockedLabel: STORY.ui.lockedChoiceLabel };
    }
    var reveal = false;
    if (c.needs && revealedNeedsChoices.indexOf(c.needs) === -1) {
      revealedNeedsChoices.push(c.needs);
      reveal = true;
    }
    var key = kind + index + '/' + i;
    var tried = triedChoices.indexOf(key) !== -1;
    return {
      label: c.label,
      tried: tried,
      reveal: reveal && !tried,
      restoreKind: kind,
      restoreIndex: index,
      onClick: function (restoreState) {
        if (token !== runToken || tried) {
          return;
        }
        setTip('');
        setChoices([]);
        var react = function () {
          if (token !== runToken) {
            return;
          }
          if (c.gameOver) {
            setHush(0, 0.15);
            setTension(1);
          }
          runFx(c.fx);
          playScript(c.lines, token, function () {
            if (c.gameOver) {
              enterGameOver(restoreState, c.gameOver);
            } else if (c.next) {
              leaveNode(kind, index, token);
            } else {
              triedChoices.push(key);
              showNodeChoices(kind, index, token, true);
            }
          });
        };
        runFx(c.sayFx);
        if (c.audio) {
          playDialogueWithVoice(STORY.me, c.say || c.label, c.audio, token, {
            showNext: false,
            lockAdvance: true,
            afterVoiceMs: 220,
            onAdvance: react
          });
        } else {
          react();
        }
      }
    };
  }

  // ---- 2. 둘러보기 ----
  function updateExploreHint() {
    var nextText = '';
    if (phase === 'explore') {
      if (inspectedItems.length === 0) {
        nextText = STORY.ui.hintDrag;
      } else if (inspectedItems.length < 2) {
        nextText = STORY.ui.hintSearch;
      } else {
        nextText = STORY.ui.hintPhone;
      }
    } else if (phase === 'watch') {
      nextText = watchReturnTo && watchReturnTo.view ? STORY.ui.hintWatch : STORY.ui.hintSearch;
    }
    if (els.exploreHint.textContent !== nextText || els.exploreHint.hidden !== !nextText) {
      els.exploreHint.textContent = nextText;
      els.exploreHint.hidden = !nextText;
      if (els.exploreBar && !els.exploreBar.hidden) {
        updateExploreBarBounds();
      }
    }
  }

  function enterExploreFirst(token) {
    if (token !== runToken) {
      return;
    }
    phase = 'inspect';
    returnPhaseAfterInspect = 'explore';
    hideAllScreens();
    setStageClass('inspect');
    els.topbar.hidden = false;
    runFx(STORY.explore.fx);
    playScript(STORY.explore.lines, token, function () {
      enterExplore(false);
    });
  }

  function showExploreBar(canTalk) {
    els.topbar.hidden = false;
    els.exploreBar.hidden = false;
    els.btnTalk.hidden = !canTalk;
    syncCallTimer();
    renderClueBags();
    settlePendingClueBags();
    updateExploreHint();
    updateExploreBarBounds();
  }

  function enterExplore(keepAngles) {
    phase = 'explore';
    returnPhaseAfterInspect = 'explore';
    hideAllScreens();
    setStageClass('explore');
    showExploreBar(false);
    Room.unfocus(keepAngles !== false);
    updateHotspots();
  }

  // 지켜보기: view가 있으면 그 시점에 머물고, 없으면 자유롭게 둘러본다
  function enterWatch(returnTo) {
    watchReturnTo = returnTo;
    phase = 'watch';
    returnPhaseAfterInspect = 'watch';
    hideAllScreens();
    setStageClass('watch');
    showExploreBar(true);
    if (returnTo.view) {
      updateCallSafeArea();
      Room.focus(returnTo.view);
    } else {
      Room.unfocus(true);
    }
    if (returnTo.marks && inspectedItems.indexOf(returnTo.marks) === -1) {
      learnItem(returnTo.marks, returnTo);
    }
    updateHotspots();
    if (pendingWatchToast) {
      var watchToastText = pendingWatchToast;
      pendingWatchToast = '';
      showToast(watchToastText, 2200);
    }
  }

  function returnAfterInspect() {
    if (returnPhaseAfterInspect === 'watch' && watchReturnTo) {
      enterWatch(watchReturnTo);
    } else {
      enterExplore(true);
    }
  }

  function onItemSelected(id, capturedAction) {
    if (Room.isUnfocusing()) {
      return;
    }
    if (phase === 'explore' || phase === 'watch') {
      inspectItem(id, capturedAction);
    }
  }

  function itemAvailable(id) {
    var item = STORY.items[id];
    if (!item) {
      return false;
    }
    return !(item.onlyBeforeCall && (phase === 'watch' || reported));
  }

  function getItemLines(item) {
    if (item.linesMan && item.linesMan[currentManPose]) {
      return item.linesMan[currentManPose];
    }
    return reported && item.linesLater ? item.linesLater : item.lines;
  }

  // 물건을 본 것으로 적고, 돌아갈 장면에 새로 열리는 말이 있으면 알릴 준비를 한다
  function learnItem(id, returnTo) {
    if (returnTo && inspectedItems.indexOf(id) === -1 && itemUnlocksReturnChoice(id, returnTo)) {
      pendingWatchToast = STORY.ui.newChoiceToast;
    }
    markInspected(id);
    if (STORY.items[id]) {
      addClue(STORY.items[id].clueId);
    }
  }

  function inspectItem(id, capturedAction) {
    if (id === 'man') {
      if (phase === 'watch' && currentManPose !== 'gone') {
        inspectMan(capturedAction);
      }
      return;
    }
    if (!itemAvailable(id)) {
      return;
    }
    var item = STORY.items[id];
    var token = runToken;
    var cameFrom = phase;
    var wasInspected = inspectedItems.indexOf(id) !== -1;
    returnPhaseAfterInspect = cameFrom === 'watch' ? 'watch' : 'explore';
    phase = 'inspect';
    hideAllScreens();
    setStageClass('inspect');
    els.topbar.hidden = false;
    syncCallTimer();
    Room.focus(id);

    var finish = function () {
      if (token === runToken) {
        returnAfterInspect();
      }
    };
    var learn = function () {
      learnItem(id, cameFrom === 'watch' ? watchReturnTo : null);
    };

    if (item.ask && !(item.askOnce && wasInspected)) {
      showDialogueSingle('', item.lines.join(' '), { showNext: false, lockAdvance: true });
      setChoices([
        {
          label: item.ask.yes,
          primary: true,
          onClick: function () {
            if (token !== runToken) {
              return;
            }
            setChoices([]);
            if (id === 'phone') {
              markInspected(id);
              startCallSequence();
              return;
            }
            playScript(item.ask.lines, token, function () {
              learn();
              finish();
            });
          }
        },
        { label: item.ask.no, onClick: finish }
      ]);
      return;
    }
    runFx(item.fx);
    learn();
    playScript(item.askOnce && item.linesLater ? item.linesLater : getItemLines(item), token, finish);
  }

  function inspectMan(capturedAction) {
    var token = runToken;
    var action = capturedAction !== undefined ? capturedAction : Room.manAction();
    var act = action && STORY.manAct && STORY.manAct.actions ? STORY.manAct.actions[action] : null;
    var idle = STORY.manAct && STORY.manAct.idleLine;
    var idleText = typeof idle === 'string' ? idle : (idle && idle[currentManPose]) || '';
    returnPhaseAfterInspect = 'watch';
    phase = 'inspect';
    hideAllScreens();
    setStageClass('inspect');
    els.topbar.hidden = false;
    syncCallTimer();
    var entry = act ? { speaker: act.title, text: act.text } : idleText;
    showDialogueSequence([entry], function () {
      if (token === runToken) {
        enterWatch(watchReturnTo);
      }
    });
    updateCallSafeArea();
  }

  function returnFromWatch() {
    if (phase !== 'watch' || !watchReturnTo) {
      return;
    }
    var target = watchReturnTo;
    watchReturnTo = null;
    pendingWatchToast = '';
    enterNodePhase(target.kind);
    updateCallSafeArea();
    showNodeChoices(target.kind, target.index, runToken, true);
  }

  // ---- 3. 신고 ----
  function startCallSequence() {
    var token = bumpToken();
    phase = 'call';
    gameOverState = null;
    hideAllScreens();
    setStageClass('call');
    els.topbar.hidden = false;
    setTension(0.15);
    setHush(1, 0.3);
    Room.focus('phone');
    var afterLines = function () {
      if (token !== runToken) {
        return;
      }
      if (callActive) {
        runFx({ call: false });
      }
      reported = true;
      runFx(STORY.call.fx);
      updateCallSafeArea();
      playScript(STORY.call.then, token, function () {
        enterNode('question', 0, token);
      });
    };
    safeTimeout(function () {
      if (STORY.call.mode === 'text') {
        playScript(STORY.call.lines, token, afterLines);
        return;
      }
      playDialTonePair(token).then(function () {
        if (token !== runToken) {
          return;
        }
        startCallTimer();
        playScript(STORY.call.lines, token, afterLines);
      });
    }, 700, token);
  }

  // ---- 게임 오버 ----
  function captureRestoreState(kind, index) {
    return {
      kind: kind,
      index: index,
      reported: reported,
      tension: currentTension,
      hush: hushLevel,
      police: currentPolice,
      callActive: callActive,
      callElapsedMs: callActive ? Math.max(0, activeNow() - callStartedAt) : 0,
      room: Room.snapshot(),
      inspectedItems: inspectedItems.slice(),
      cluesFound: cluesFound.slice(),
      revealedNeedsChoices: revealedNeedsChoices.slice(),
      triedChoices: triedChoices.slice()
    };
  }

  function enterGameOver(restoreState, reason) {
    var wasCallActive = callActive;
    stopCallTimer();
    bumpToken();
    phase = 'gameover';
    gameOverState = restoreState;
    pendingClueSettleIds = [];
    pendingWatchToast = '';
    watchReturnTo = null;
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
    setPoliceState(false);
    Room.setBlackout(1);
    setTension(0);
    if (wasCallActive) {
      playCallDisconnectTone();
    }
    els.gameoverTitle.focus();
  }

  function retryFromGameOver() {
    if (phase !== 'gameover' || !gameOverState) {
      return;
    }
    var saved = gameOverState;
    gameOverState = null;
    var token = bumpToken();
    reported = !!saved.reported;
    inspectedItems = saved.inspectedItems.slice();
    cluesFound = saved.cluesFound.slice();
    revealedNeedsChoices = saved.revealedNeedsChoices.slice();
    triedChoices = saved.triedChoices.slice();
    currentQuestionIndex = saved.index;
    renderClueBags();
    enterNodePhase(saved.kind);
    if (saved.callActive) {
      resumeCallTimerFrom(saved.callElapsedMs);
    }
    currentManPose = (saved.room && saved.room.man) || 'gone';
    Room.restore(saved.room);
    Room.setBlackout(0);
    var savedFx = getNode(saved.kind, saved.index).fx;
    setTension(saved.tension !== undefined ? saved.tension : ((savedFx && savedFx.tension) || 0));
    setHush(saved.hush !== undefined ? saved.hush : (savedFx && savedFx.hush !== undefined ? savedFx.hush : 1), 0.25);
    if (saved.room && saved.room.police !== undefined) {
      currentPolice = !!saved.room.police;
    } else {
      setPoliceState(!!saved.police);
    }
    showNodeChoices(saved.kind, saved.index, token, true, true);
    updateCallSafeArea(true);
    suppressChoiceClickUntil = performance.now() + 500;
  }

  // ---- 6. 경찰 ----
  function startPoliceSay(token) {
    if (token !== runToken) {
      return;
    }
    stopCallTimer();
    setTension(0);
    setHush(1, 0.5);
    playScript(STORY.police.say, token, enterReveal);
  }

  function enterPolice(token) {
    if (token !== runToken) {
      return;
    }
    policeArrived = false;
    policeLinesDone = false;
    enterNodePhase('police');
    runFx(STORY.police.fx);
    setPoliceState(true, function () {
      if (token !== runToken || policeArrived) {
        return;
      }
      policeArrived = true;
      runFx(STORY.police.arriveFx);
      if (policeLinesDone) {
        startPoliceSay(token);
      }
    });
    playScript(STORY.police.lines, token, function () {
      policeLinesDone = true;
      if (policeArrived) {
        startPoliceSay(token);
      } else {
        dialogueLockedAdvance = true;
        els.dialogueNext.hidden = true;
      }
    });
  }

  // ---- 7. reveal -> 실제 사건 -> 기억할 점 -> 마지막 카드 ----
  function enterReveal() {
    var token = bumpToken();
    stopCallTimer();
    phase = 'ending';
    endingIndex = 0;
    hideAllScreens();
    setStageClass('ending');
    els.topbar.hidden = false;
    els.endingScreen.hidden = false;
    if (els.revealPhoto && els.revealPhotoWrap) {
      els.revealPhoto.src = STORY.reveal.photo || '';
      els.revealPhoto.alt = STORY.reveal.photoAlt || '';
      els.revealPhotoWrap.hidden = !STORY.reveal.photo;
    }
    setTension(0);
    setHush(1, 0);

    if (reducedMotion) {
      endingBlackoutTimer = cancelTimer(endingBlackoutTimer);
      Room.setBlackout(1);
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

    showEndingLine();
  }

  function showEndingLine() {
    var lines = STORY.reveal.lines || [];
    if (endingIndex >= lines.length) {
      enterRealCase();
      return;
    }
    els.endingText.textContent = lines[endingIndex];
  }

  function advanceEndingByClick() {
    if (phase !== 'ending') {
      return;
    }
    endingIndex += 1;
    showEndingLine();
  }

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
    setTension(0);
    setHush(1, 0);
    setPoliceState(false);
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
    if (els.btnTalk) {
      els.btnTalk.addEventListener('click', returnFromWatch);
    }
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
        Room.setBlackout(0);
      }
    });

    els.viewport.addEventListener('pointerdown', function (ev) {
      if (phase !== 'explore' && phase !== 'watch') {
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
      } else {
        pointerState.downAction = typeof Room.manAction === 'function' ? Room.manAction() : null;
      }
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
      }
      if (pointerState.dragged) {
        Room.addLook(-dx, -dy);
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
        suppressHotspotClickUntil = performance.now() + 350;
        return;
      }
      if (phase === 'explore' || phase === 'watch') {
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
            Room.setBlackout(0);
          }
        }
        return;
      }
      if ((ev.key === 'Escape' || ev.key === 'Esc') && !els.clueDrawer.hidden) {
        ev.preventDefault();
        closeClueDrawer();
        return;
      }
      if (phase !== 'explore' && phase !== 'watch') {
        return;
      }
      if (!els.clueDrawer.hidden) {
        return;
      }
      var step = 28;
      if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        Room.addLook(-step, 0);
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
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
      if (usesSafeArea()) {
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
      inspected: inspectedItems.slice(),
      reported: reported,
      man: currentManPose,
      tension: currentTension,
      police: currentPolice,
      questionIndex: currentQuestionIndex,
      callActive: callActive,
      callElapsedMs: callActive ? Math.max(0, activeNow() - callStartedAt) : 0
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
        if (usesSafeArea()) {
          updateCallSafeArea();
        }
        if ((phase === 'explore' || phase === 'watch') && els.exploreBar && !els.exploreBar.hidden) {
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

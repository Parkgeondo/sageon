var App = (function () {
  'use strict';

  var els = {};
  var hotspotButtons = {};
  var exploreBarTop = Infinity;
  var hotspotMinY = 24;
  var stageWidth = 0;
  var HOTSPOT_HALF_SIZE = 24;
  var phase = 'cover';
  var currentQuestionId = null;
  var nextTalkQuestionIndex = 0;
  var soundOn = true;
  var startedOnce = false;
  var hasDragged = false;
  var runToken = 0;
  var activeTimers = new Set();

  var cluesFound = [];
  var actionsFound = [];
  var inspectedItems = [];
  var unlockedChoiceItems = [];
  var revealedNeedsChoices = [];
  var pendingClueSettleIds = [];
  var smsOnHold = false;
  var smsHistory = [];
  var smsTypingEl = null;
  var toastTimer = null;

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
    hotspotId: null
  };
  var suppressHotspotClickUntil = 0;

  var audioCtx = null;
  var audioCtxOp = null;
  var audioCtxOpSeq = 0;
  var audioCtxResumeRejected = false;
  var ambientGain = null;
  var ambientNodes = [];
  var ambientSeq = 0;
  var ambientLoading = false;
  var ambientBufferCacheCtx = null;
  var ambientBufferCache = {};
  var ambientDecodePromises = {};
  var AMBIENT_LAYERS = [
    { key: 'room', volume: 0.35 },
    { key: 'clock', volume: 0.22 }
  ];
  var activeSfxNodes = new Set();
  var activeSfxAudios = new Set();
  var sfxAudioKeys = new Map();
  var sfxFadeTimers = new Map();
  var voiceAudio = null;
  var voiceTimer = null;
  var voiceSession = null;
  var pendingVisibleAdvance = null;
  var appHidden = !!document.hidden;
  var appHiddenAt = appHidden ? performance.now() : 0;
  var hiddenAccumMs = 0;
  var visibleSeq = 0;
  var lastVisibleAt = 0;
  var lastVisibleCtxTime = null;

  var intercomOpenedOnce = false;
  var gapInspected = false;
  var quietExploring = false;
  var quietGapHintShown = false;
  var quietGapTimer = null;

  var gameOverState = null;
  var suppressChoiceClickUntil = 0;

  var endingIndex = 0;
  var endingTimer = null;
  var endingBlackoutTimer = null;
  var endingWaitingClick = false;
  var suppressEndingClickUntil = 0;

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

    els.topPanel = document.getElementById('top-panel');
    els.intercomView = document.getElementById('intercom-view');
    els.intercomScreen = document.getElementById('intercom-screen');
    els.intercomPic = document.getElementById('intercom-pic');
    els.intercomClock = document.getElementById('intercom-clock');
    els.intercomLabel = document.getElementById('intercom-label');
    els.intercomCaption = document.getElementById('intercom-caption');

    els.smsView = document.getElementById('sms-view');
    els.smsTo = document.getElementById('sms-to');
    els.smsPlaceholder = document.getElementById('sms-placeholder');
    els.smsMessages = document.getElementById('sms-messages');

    els.mismatchNote = document.getElementById('mismatch-note');
    els.mismatchQuote = document.getElementById('mismatch-quote');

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
    els.endingFigure = document.getElementById('ending-figure');
    els.endingImage = document.getElementById('ending-image');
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
    phase = 'cover';
    currentQuestionId = null;
    clearSceneFlash();
    hideClueFly();
    if (els.app) {
      els.app.classList.remove('is-deciding');
    }
    bumpToken();
    Intercom.stop();
    stopAllSound();
    resetRunData();
    Room.stop();
    menuSignals.back();
  }

  function applyStaticCopy() {
    els.coverTitle.textContent = STORY.cover.title;
    els.coverLead.textContent = STORY.cover.lead;
    els.btnCoverMenu.textContent = STORY.ui.menuButton;
    els.coverFootnote.textContent = STORY.cover.footnote;
    els.webglErrorText.textContent = STORY.ui.webglError;
    els.btnErrorMenu.textContent = STORY.ui.menuButton;
    els.btnQuit.setAttribute('aria-label', STORY.ui.quit);

    els.intercomClock.textContent = STORY.intercom.clock;
    els.intercomLabel.textContent = STORY.intercom.label;
    els.intercomScreen.setAttribute('aria-label', STORY.intercom.label);
    els.intercomView.setAttribute('aria-label', STORY.intercom.label);
    els.smsTo.textContent = STORY.sms.to;
    if (els.smsPlaceholder) {
      els.smsPlaceholder.textContent = STORY.sms.placeholder;
    }
    els.smsView.setAttribute('aria-label', STORY.sms.placeholder);
    els.mismatchQuote.textContent = STORY.mismatch.quote;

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

  function removeSmsTyping() {
    if (smsTypingEl && smsTypingEl.parentNode) {
      smsTypingEl.parentNode.removeChild(smsTypingEl);
    }
    smsTypingEl = null;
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
    sfxFadeTimers.clear();
    stopTypewriter();
    removeSmsTyping();
    toastTimer = null;
    voiceTimer = null;
    quietGapTimer = null;
    endingTimer = null;
    endingBlackoutTimer = null;
    coverExitTimer = null;
    clueFlyTimer = null;
    clueSettleTimer = null;
    choiceSelectTimer = null;
    dialogueUnfoldTimer = null;
    pointsHighlightTimer = null;
  }

  function bumpToken(keepSfx) {
    runToken += 1;
    pendingVisibleAdvance = null;
    clearAllTimers();
    stopVoice(false);
    if (!keepSfx) {
      stopAllSfx();
    }
    return runToken;
  }

  // ---- 오디오 ----
  function wantsAudioContextRunning() {
    return !!(soundOn && startedOnce && !document.hidden && phase !== 'cover' && phase !== 'final');
  }

  function wantsAmbientRunning() {
    return !!(
      wantsAudioContextRunning() &&
      phase !== 'quiet' &&
      phase !== 'gameover' &&
      phase !== 'ending' &&
      phase !== 'case' &&
      phase !== 'points'
    );
  }

  function syncAudioContext(fromGesture) {
    if (!audioCtx || audioCtx.state === 'closed') {
      return;
    }
    if (audioCtx.state === 'running' || fromGesture) {
      audioCtxResumeRejected = false;
    }
    var wantRunning = wantsAudioContextRunning();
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
      var wantNow = wantsAudioContextRunning();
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

  function dataUrlToArrayBuffer(dataUrl) {
    if (typeof dataUrl !== 'string') {
      return null;
    }
    var commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) {
      return null;
    }
    var base64 = dataUrl.slice(commaIdx + 1);
    var atobFn = typeof atob === 'function' ? atob : (window && typeof window.atob === 'function' ? window.atob : null);
    if (!atobFn) {
      return null;
    }
    try {
      var bin = atobFn(base64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      return bytes.buffer;
    } catch (err) {
      return null;
    }
  }

  function decodeSfxBuffer(ctx, key) {
    if (!ctx || typeof ctx.decodeAudioData !== 'function') {
      return Promise.resolve(null);
    }
    if (ambientBufferCacheCtx !== ctx) {
      ambientBufferCacheCtx = ctx;
      ambientBufferCache = {};
      ambientDecodePromises = {};
    }
    if (ambientBufferCache[key]) {
      return Promise.resolve(ambientBufferCache[key]);
    }
    if (ambientDecodePromises[key]) {
      return ambientDecodePromises[key];
    }
    if (typeof SFX === 'undefined' || !SFX || !SFX[key]) {
      return Promise.resolve(null);
    }
    var raw = dataUrlToArrayBuffer(SFX[key]);
    if (!raw) {
      return Promise.resolve(null);
    }
    var p = new Promise(function (resolve) {
      var done = false;
      var finish = function (buf) {
        if (done) {
          return;
        }
        done = true;
        if (ambientBufferCacheCtx === ctx) {
          delete ambientDecodePromises[key];
          if (buf) {
            ambientBufferCache[key] = buf;
          }
        }
        resolve(buf || null);
      };
      try {
        var ret = ctx.decodeAudioData(raw, function (decoded) {
          finish(decoded);
        }, function () {
          finish(null);
        });
        if (ret && typeof ret.then === 'function') {
          ret.then(function (decoded) {
            finish(decoded);
          }, function () {
            finish(null);
          });
        }
      } catch (err) {
        finish(null);
      }
    });
    ambientDecodePromises[key] = p;
    return p;
  }

  function hasAmbient() {
    return !!(ambientGain && (ambientNodes.length > 0 || ambientLoading));
  }

  function stopAmbient() {
    // 풀기가 끝나기 전에 끄거나 재시작하면 늦게 켜지지 않게 순번을 올린다.
    ambientSeq += 1;
    ambientLoading = false;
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
    if (ambientGain) {
      try {
        ambientGain.gain.cancelScheduledValues(0);
      } catch (err) {}
      try {
        ambientGain.disconnect();
      } catch (err) {}
      ambientGain = null;
    }
  }

  function startAmbient() {
    if (!wantsAmbientRunning() || hasAmbient()) {
      return;
    }
    var ctx = ensureAudioContext();
    if (!ctx) {
      return;
    }
    var seq = ++ambientSeq;
    var gain = null;
    try {
      ambientLoading = true;
      gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ctx.destination);
      ambientGain = gain;

      var startLayers = function (buffers) {
        if (
          seq !== ambientSeq ||
          ambientGain !== gain ||
          !wantsAmbientRunning() ||
          !audioCtx ||
          audioCtx !== ctx ||
          ctx.state === 'closed'
        ) {
          if (seq === ambientSeq) {
            stopAmbient();
          }
          return;
        }
        ambientLoading = false;
        try {
          var now = ctx.currentTime;
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(0, now);
          // 시작할 때 1초 정도 서서히 커지게 한다.
          gain.gain.linearRampToValueAtTime(1, now + 1);

          var startedAny = false;
          for (var i = 0; i < AMBIENT_LAYERS.length; i++) {
            var buf = buffers && buffers[i];
            if (!buf) {
              continue;
            }
            var src = ctx.createBufferSource();
            src.buffer = buf;
            src.loop = true;
            var layerGain = ctx.createGain();
            layerGain.gain.value = AMBIENT_LAYERS[i].volume;
            src.connect(layerGain);
            layerGain.connect(gain);
            src.start(now);
            ambientNodes.push(src, layerGain);
            startedAny = true;
          }
          if (!startedAny) {
            stopAmbient();
          }
        } catch (err) {
          stopAmbient();
        }
      };

      var cached = null;
      if (ambientBufferCacheCtx === ctx) {
        cached = [];
        for (var i = 0; i < AMBIENT_LAYERS.length; i++) {
          var cachedBuf = ambientBufferCache[AMBIENT_LAYERS[i].key];
          if (!cachedBuf) {
            cached = null;
            break;
          }
          cached.push(cachedBuf);
        }
      }
      if (cached) {
        startLayers(cached);
        return;
      }

      Promise.all(AMBIENT_LAYERS.map(function (layer) {
        return decodeSfxBuffer(ctx, layer.key);
      })).then(startLayers, function () {
        if (seq === ambientSeq) {
          stopAmbient();
        }
      });
    } catch (err) {
      stopAmbient();
    }
  }

  function registerSfxNode(osc, gainNode) {
    var entry = { osc: osc, gain: gainNode };
    activeSfxNodes.add(entry);
    osc.onended = function () {
      activeSfxNodes.delete(entry);
      try {
        osc.disconnect();
      } catch (err) {}
      try {
        gainNode.disconnect();
      } catch (err) {}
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
  }

  function clearSfxFadeTimer(audio) {
    var timer = sfxFadeTimers.get(audio);
    if (timer) {
      sfxFadeTimers.delete(audio);
      cancelTimer(timer);
    }
  }

  function stopSfxAudio(audio) {
    if (!audio) {
      return;
    }
    clearSfxFadeTimer(audio);
    activeSfxAudios.delete(audio);
    sfxAudioKeys.delete(audio);
    try {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    } catch (err) {}
  }

  function fadeOutSfxAudio(audio, durationMs, token) {
    if (!audio || !activeSfxAudios.has(audio)) {
      return;
    }
    clearSfxFadeTimer(audio);
    var totalMs = Math.max(50, Number(durationMs) || 600);
    var stepMs = 50;
    var steps = Math.max(1, Math.round(totalMs / stepMs));
    var startVol = Number(audio.volume);
    if (!isFinite(startVol) || startVol <= 0) {
      stopSfxAudio(audio);
      return;
    }
    var step = 0;
    var tickFade = function () {
      sfxFadeTimers.delete(audio);
      if (!activeSfxAudios.has(audio)) {
        return;
      }
      if (token !== runToken || !soundOn || document.hidden || audio.ended) {
        stopSfxAudio(audio);
        return;
      }
      step += 1;
      if (step >= steps) {
        try {
          audio.volume = 0;
        } catch (err) {}
        stopSfxAudio(audio);
        return;
      }
      try {
        audio.volume = Math.max(0, startVol * (1 - step / steps));
      } catch (err) {}
      sfxFadeTimers.set(audio, safeTimeout(tickFade, stepMs, token));
    };
    sfxFadeTimers.set(audio, safeTimeout(tickFade, stepMs, token));
  }

  function fadeOutSfxOnly(key, durationMs, token) {
    Array.from(activeSfxNodes).forEach(cancelSfxEntry);
    activeSfxNodes.clear();
    Array.from(activeSfxAudios).forEach(function (audio) {
      if (sfxAudioKeys.get(audio) === key) {
        fadeOutSfxAudio(audio, durationMs, token);
      } else {
        stopSfxAudio(audio);
      }
    });
  }

  function stopAllSfx() {
    Array.from(activeSfxNodes).forEach(cancelSfxEntry);
    activeSfxNodes.clear();
    Array.from(activeSfxAudios).forEach(stopSfxAudio);
    activeSfxAudios.clear();
  }

  function playSfx(key, volume) {
    if (!soundOn || !startedOnce || document.hidden || !key) {
      return;
    }
    if (key === 'doorbell') {
      playDoorbell();
      return;
    }
    if (typeof SFX === 'undefined' || !SFX || !SFX[key]) {
      return;
    }
    try {
      var audio = new Audio(SFX[key]);
      audio.preload = 'auto';
      var vol = (typeof volume === 'number' && isFinite(volume)) ? volume : 0.85;
      audio.volume = Math.max(0, Math.min(1, vol));
      activeSfxAudios.add(audio);
      sfxAudioKeys.set(audio, key);
      var cleanup = function () {
        clearSfxFadeTimer(audio);
        activeSfxAudios.delete(audio);
        sfxAudioKeys.delete(audio);
      };
      audio.addEventListener('ended', cleanup, { once: true });
      audio.addEventListener('error', cleanup, { once: true });
      var p = audio.play();
      if (p && p.catch) {
        p.catch(cleanup);
      }
    } catch (err) {}
  }

  function triggerSfxAndRoom(key) {
    if (!key) {
      return;
    }
    if (key === 'doorbell') {
      playDoorbell();
      return;
    }
    playSfx(key);
    if (key === 'yank') {
      hideTopViews();
      Room.focus('door');
      Room.rattle(1);
    } else if (key === 'handle') {
      Room.rattle(0.35);
    }
  }

  function playDoorbell() {
    if (!soundOn || !startedOnce || document.hidden) {
      return;
    }
    var ctx = ensureAudioContext();
    if (!ctx) {
      return;
    }
    try {
      var now = ctx.currentTime;
      var notes = [
        { f: 659.25, t: 0, d: 0.48 },
        { f: 523.25, t: 0.46, d: 0.65 }
      ];
      notes.forEach(function (n) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.f, now + n.t);
        g.gain.setValueAtTime(0.0001, now + n.t);
        g.gain.linearRampToValueAtTime(0.09, now + n.t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
        osc.connect(g);
        g.connect(ctx.destination);
        registerSfxNode(osc, g);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.04);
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

  function stopVoice(notifyDone) {
    var session = voiceSession;
    voiceSession = null;
    voiceTimer = cancelTimer(voiceTimer);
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
      var p = audio.play();
      if (p && p.catch) {
        p.catch(onPlayFail);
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
        if (!canVoiceAudioRun(session, audio)) {
          return;
        }
        session.hasPlayed = true;
        session.lastCheckedTime = Number(audio.currentTime) || 0;
        var remainMs = getVoiceRemainMs(audio);
        session.armTimer(remainMs > 0 ? remainMs : Math.max(7000, session.fallbackMs + 1500));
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
    session.audioPausedByHide = false;
    detachSessionAudio(session);
    if (voiceAudio) {
      releaseVoiceAudio(voiceAudio);
      voiceAudio = null;
    }
    session.fallbackWithRemaining();
  }

  function pauseSoundForHide() {
    var session = voiceSession;
    if (isVoiceSessionLive(session) && !session.muted && !session.audioFailed && session.audio) {
      session.audioPausedByHide = true;
      session.playId = (session.playId || 0) + 1;
      try {
        session.audio.pause();
      } catch (err) {}
    }
    stopAllSfx();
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
    if (wantsAmbientRunning() && !hasAmbient()) {
      startAmbient();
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
    }, text);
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
      if (wantsAmbientRunning() && !hasAmbient()) {
        startAmbient();
      }
    } else {
      syncAudioContext();
    }
  }

  // ---- 상단 판 (인터폰 보기 / 문자 보기 / 어긋난 말) ----
  function clearDialogueMaxHeight() {
    if (els.dialogue && els.dialogue.classList) {
      els.dialogue.classList.remove('dialogue-wrap--scroll');
    }
    if (els.app && els.app.style && typeof els.app.style.removeProperty === 'function') {
      els.app.style.removeProperty('--dialogue-max-h');
    }
  }

  function measureDialogueNaturalHeight() {
    if (!els.dialogue || els.dialogue.hidden) {
      return 0;
    }
    var measured = 0;
    if (typeof window.getComputedStyle === 'function') {
      var ds = window.getComputedStyle(els.dialogue);
      var padTop = parseFloat(ds.paddingTop) || 0;
      var padBottom = parseFloat(ds.paddingBottom) || 0;
      var gap = parseFloat(ds.rowGap || ds.gap) || 0;
      var childHeights = [];
      if (els.dialogueBox && !els.dialogueBox.hidden) {
        var boxH = els.dialogueBox.getBoundingClientRect().height || 0;
        if (boxH > 0) {
          childHeights.push(boxH);
        }
      }
      if (els.choiceList && !els.choiceList.hidden) {
        var listH = els.choiceList.getBoundingClientRect().height || 0;
        if (listH > 0) {
          childHeights.push(listH);
        }
      }
      measured = padTop + padBottom;
      for (var i = 0; i < childHeights.length; i++) {
        measured += childHeights[i];
        if (i > 0) {
          measured += gap;
        }
      }
    }
    return Math.ceil(Math.max(measured, els.dialogue.scrollHeight || 0));
  }

  function hideTopViews() {
    clearDialogueMaxHeight();
    if (els.topPanel) {
      els.topPanel.hidden = true;
    }
    if (els.intercomView) {
      els.intercomView.hidden = true;
    }
    if (els.smsView) {
      els.smsView.hidden = true;
    }
    if (els.mismatchNote) {
      els.mismatchNote.hidden = true;
    }
  }

  function focusSafe(el) {
    if (!el || typeof el.focus !== 'function') {
      return;
    }
    try {
      el.focus({ preventScroll: true });
    } catch (err) {
      try {
        el.focus();
      } catch (err2) {}
    }
  }

  function isIntercomFocused() {
    return !!(
      els.intercomScreen &&
      els.intercomView &&
      !els.intercomView.hidden &&
      document.activeElement === els.intercomScreen
    );
  }

  function canMoveDialogueFocus() {
    return !(els.clueDrawer && !els.clueDrawer.hidden) && !isIntercomFocused();
  }

  function updateTopPanelBounds() {
    if (!els.app || !els.topPanel || els.topPanel.hidden) {
      clearDialogueMaxHeight();
      return;
    }
    if (!els.app.style || typeof els.app.style.setProperty !== 'function') {
      return;
    }
    var appRect = els.app.getBoundingClientRect();
    var panelRect = els.topPanel.getBoundingClientRect();
    if (!appRect || !appRect.height) {
      return;
    }
    var topY = Math.ceil(panelRect.top - appRect.top);
    var intercomVisible = !!(els.intercomView && !els.intercomView.hidden);
    var smsVisible = !!(els.smsView && !els.smsView.hidden);
    var chromeH = 0;

    if (intercomVisible) {
      var frameExtra = 26;
      var capH = 0;
      var frameEl = els.intercomView.querySelector ? els.intercomView.querySelector('.intercom-frame') : null;
      if (typeof window.getComputedStyle === 'function') {
        if (frameEl) {
          var fs = window.getComputedStyle(frameEl);
          frameExtra =
            (parseFloat(fs.paddingTop) || 0) +
            (parseFloat(fs.paddingBottom) || 0) +
            (parseFloat(fs.borderTopWidth) || 0) +
            (parseFloat(fs.borderBottomWidth) || 0);
        }
        if (els.intercomCaption) {
          var cs = window.getComputedStyle(els.intercomCaption);
          frameExtra += (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
        }
      }
      if (els.intercomCaption) {
        capH = els.intercomCaption.getBoundingClientRect().height || 0;
      }
      chromeH = Math.ceil(frameExtra + capH);
    }

    var bottomLimit = appRect.height - 12;
    var spaceLimit = appRect.height - 8;
    if (els.exploreBar && !els.exploreBar.hidden) {
      var barRect = els.exploreBar.getBoundingClientRect();
      if (barRect.height > 0) {
        bottomLimit = Math.min(bottomLimit, barRect.top - appRect.top - 8);
        spaceLimit = Math.min(spaceLimit, barRect.top - appRect.top - 8);
      }
    }

    var availH;
    if (els.dialogue && !els.dialogue.hidden) {
      var totalSpace = Math.floor(spaceLimit - topY);
      var hardMinTopH = intercomVisible ? (chromeH + 44) : (smsVisible ? 104 : 88);
      var preferredMinTopH = intercomVisible ? (chromeH + 72) : hardMinTopH;
      var minTopH = Math.max(hardMinTopH, Math.min(preferredMinTopH, totalSpace - 150));
      var naturalDlgH = measureDialogueNaturalHeight();
      var freeForTop = totalSpace - naturalDlgH;

      if (naturalDlgH > 0 && freeForTop < minTopH) {
        var dlgMaxH = Math.max(96, totalSpace - minTopH);
        els.app.style.setProperty('--dialogue-max-h', dlgMaxH + 'px');
        els.dialogue.classList.add('dialogue-wrap--scroll');
        availH = Math.max(hardMinTopH, totalSpace - dlgMaxH);
      } else {
        clearDialogueMaxHeight();
        var dlgRect = els.dialogue.getBoundingClientRect();
        if (dlgRect.height > 0) {
          bottomLimit = Math.min(bottomLimit, dlgRect.top - appRect.top - 8);
        }
        availH = Math.max(88, Math.floor(bottomLimit - topY));
      }
    } else {
      clearDialogueMaxHeight();
      availH = Math.max(88, Math.floor(bottomLimit - topY));
    }

    els.app.style.setProperty('--top-panel-max-h', availH + 'px');

    if (intercomVisible) {
      var screenMaxH = Math.max(44, availH - chromeH);
      els.app.style.setProperty('--intercom-screen-max-h', screenMaxH + 'px');
      if (els.intercomScreen && els.intercomLabel) {
        var screenW = els.intercomScreen.getBoundingClientRect().width;
        els.intercomLabel.hidden = screenW > 0 && screenW < 200;
      }
    }
  }

  function updateSmsPlaceholder() {
    if (els.smsPlaceholder) {
      els.smsPlaceholder.hidden = smsHistory.length > 0 || !!smsTypingEl;
    }
  }

  function showIntercomView() {
    if (els.mismatchNote) {
      els.mismatchNote.hidden = true;
    }
    if (els.smsView) {
      els.smsView.hidden = true;
    }
    if (els.topPanel) {
      els.topPanel.hidden = false;
    }
    if (els.intercomView) {
      els.intercomView.hidden = false;
    }
    updateTopPanelBounds();
  }

  function showSmsView() {
    if (els.mismatchNote) {
      els.mismatchNote.hidden = true;
    }
    if (els.intercomView) {
      els.intercomView.hidden = true;
    }
    if (els.topPanel) {
      els.topPanel.hidden = false;
    }
    if (els.smsView) {
      els.smsView.hidden = false;
    }
    updateSmsPlaceholder();
    updateTopPanelBounds();
    if (els.smsMessages) {
      els.smsMessages.scrollTop = els.smsMessages.scrollHeight;
    }
  }

  function showMismatchNote() {
    if (els.topPanel) {
      els.topPanel.hidden = true;
    }
    if (els.intercomView) {
      els.intercomView.hidden = true;
    }
    if (els.smsView) {
      els.smsView.hidden = true;
    }
    if (els.mismatchNote) {
      els.mismatchNote.hidden = false;
    }
  }

  function onIntercomAction(actionId) {
    if (!actionId || !STORY.intercom.actions[actionId]) {
      return;
    }
    if (actionsFound.indexOf(actionId) === -1) {
      actionsFound.push(actionId);
      showToast(STORY.ui.actionToastPrefix + STORY.intercom.actions[actionId].title, 2200);
    }
  }

  function appendSmsBubble(side, text) {
    smsHistory.push({ side: side, text: text });
    if (!els.smsMessages) {
      return;
    }
    var bubble = document.createElement('div');
    bubble.className = 'sms-bubble ' + (side === 'sent' ? 'sms-bubble--sent' : 'sms-bubble--received');
    bubble.textContent = text;
    if (side === 'sent' && !reducedMotion) {
      bubble.classList.add('sms-bubble--enter');
      safeTimeout(function () {
        bubble.classList.remove('sms-bubble--enter');
      }, 240, runToken);
    }
    els.smsMessages.appendChild(bubble);
    updateSmsPlaceholder();
    els.smsMessages.scrollTop = els.smsMessages.scrollHeight;
  }

  function clearSmsDom() {
    smsHistory = [];
    removeSmsTyping();
    if (els.smsMessages) {
      els.smsMessages.innerHTML = '';
    }
    updateSmsPlaceholder();
  }

  function sendSmsExchange(sentText, replyText, token, onDone) {
    removeSmsTyping();
    appendSmsBubble('sent', sentText);
    if (reducedMotion) {
      appendSmsBubble('received', replyText);
      playSfx('message', 0.8);
      if (onDone) {
        onDone();
      }
      return;
    }
    if (els.smsMessages) {
      var typing = document.createElement('div');
      typing.className = 'sms-bubble sms-bubble--received sms-bubble--typing';
      typing.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 3; i++) {
        var dot = document.createElement('span');
        dot.className = 'sms-dot';
        typing.appendChild(dot);
      }
      els.smsMessages.appendChild(typing);
      els.smsMessages.scrollTop = els.smsMessages.scrollHeight;
      smsTypingEl = typing;
    }
    updateSmsPlaceholder();
    safeTimeout(function () {
      if (token !== runToken) {
        return;
      }
      removeSmsTyping();
      updateSmsPlaceholder();
      appendSmsBubble('received', replyText);
      playSfx('message', 0.8);
      if (onDone) {
        onDone();
      }
    }, 600, token);
  }

  // ---- UI 유틸 ----
  function setStageClass(name) {
    els.app.className = 'stage stage--' + name;
  }

  function setDrawerBackgroundInert(isInert) {
    var targets = [els.topbar, els.topPanel, els.mismatchNote, els.dialogue, els.hotspots, els.exploreBar, els.canvas, els.viewport];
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
    hideTopViews();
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
    els.dialogueBox.hidden = false;
    els.dialogueText.classList.remove('dialogue-text--recall');
    els.choiceList.hidden = true;
    els.choiceList.innerHTML = '';
    els.clueDrawer.hidden = true;
    els.gameoverScreen.hidden = true;
    els.endingScreen.hidden = true;
    els.endingScreen.classList.remove('ending-screen--photo');
    els.endingFigure.hidden = true;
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

  function hasClue(id) {
    return cluesFound.indexOf(id) !== -1;
  }

  function hasRequiredSmsClues() {
    var required = (STORY.sms && STORY.sms.requiredClues) || [];
    for (var i = 0; i < required.length; i++) {
      if (!hasClue(required[i])) {
        return false;
      }
    }
    return true;
  }

  function hasAllRequiredClues(selected, required) {
    for (var i = 0; i < required.length; i++) {
      if (selected.indexOf(required[i]) === -1) {
        return false;
      }
    }
    return true;
  }

  function itemUnlocksChoice(itemId) {
    var questions = (STORY.talk && STORY.talk.questions) || [];
    var startIdx = smsOnHold ? Math.max(nextTalkQuestionIndex, 2) : nextTalkQuestionIndex;
    for (var i = startIdx; i < questions.length; i++) {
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

  function addClue(id, opts) {
    if (!id || !STORY.clues[id] || hasClue(id)) {
      return false;
    }
    cluesFound.push(id);
    renderClueBags();
    if (!(opts && opts.silent)) {
      flashScene();
      announceForScreenReader(STORY.ui.clueToastPrefix + STORY.clues[id].title);
      pendingClueSettleIds.push(id);
      playClueFly(id);
    }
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
    if (!els.app) {
      exploreBarTop = Infinity;
      hotspotMinY = HOTSPOT_HALF_SIZE;
      stageWidth = window.innerWidth || 0;
      return;
    }
    var appRect = els.app.getBoundingClientRect();
    stageWidth = (appRect && appRect.width > 0) ? appRect.width : (window.innerWidth || 0);
    var appTop = appRect ? appRect.top : 0;
    var topBottom = 0;
    if (els.topbar && !els.topbar.hidden && els.topbar.getBoundingClientRect) {
      var topRect = els.topbar.getBoundingClientRect();
      if (topRect && topRect.height > 0) {
        topBottom = Math.max(topBottom, topRect.bottom - appTop);
      }
    }
    if (els.topPanel && !els.topPanel.hidden && els.topPanel.getBoundingClientRect) {
      var panelRect = els.topPanel.getBoundingClientRect();
      if (panelRect && panelRect.height > 0) {
        topBottom = Math.max(topBottom, panelRect.bottom - appTop);
      }
    }
    hotspotMinY = Math.ceil(topBottom) + HOTSPOT_HALF_SIZE;

    if (!els.exploreBar || els.exploreBar.hidden) {
      exploreBarTop = Infinity;
      return;
    }
    var innerRect = (els.exploreBarInner && els.exploreBarInner.getBoundingClientRect)
      ? els.exploreBarInner.getBoundingClientRect()
      : null;
    if (innerRect && innerRect.height > 0) {
      exploreBarTop = innerRect.top - appTop;
      return;
    }
    var barRect = els.exploreBar.getBoundingClientRect();
    if (barRect.height > 0) {
      exploreBarTop = barRect.top - appTop;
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
          focusSafe(candidate);
          return;
        }
      }
    }
    if (els.exploreBar && !els.exploreBar.hidden && els.btnClues && !els.btnClues.disabled) {
      focusSafe(els.btnClues);
      return;
    }
    if (els.topbar && !els.topbar.hidden && els.btnSound) {
      focusSafe(els.btnSound);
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
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (ev.detail !== 0 && (pointerState.active || performance.now() < suppressHotspotClickUntil)) {
            return;
          }
          onItemSelected(id);
        });
        els.hotspots.appendChild(btn);
        hotspotButtons[id] = btn;
      })(STORY.itemOrder[i], i + 1);
    }
  }

  function isExploringPhase() {
    return phase === 'explore' || (phase === 'quiet' && quietExploring);
  }

  function updateHotspots() {
    var active = isExploringPhase() && !Room.isUnfocusing();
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

    var minHotspotY = isFinite(hotspotMinY) ? hotspotMinY : HOTSPOT_HALF_SIZE;
    var maxHotspotY = isFinite(exploreBarTop) ? Math.floor(exploreBarTop - HOTSPOT_HALF_SIZE) : Infinity;
    var curWidth = stageWidth > 0 ? stageWidth : (window.innerWidth || 0);
    var minHotspotX = HOTSPOT_HALF_SIZE;
    var maxHotspotX = curWidth >= HOTSPOT_HALF_SIZE * 2 ? Math.floor(curWidth - HOTSPOT_HALF_SIZE) : Infinity;
    var projected = [];
    for (var i = 0; i < STORY.itemOrder.length; i++) {
      var id = STORY.itemOrder[i];
      var pos = Room.screenPosition(id);
      if (!pos.visible || pos.y > maxHotspotY) {
        continue;
      }
      var clampedX = pos.x;
      if (isFinite(maxHotspotX)) {
        clampedX = Math.max(minHotspotX, Math.min(maxHotspotX, clampedX));
      }
      var clampedY = pos.y < minHotspotY ? minHotspotY : pos.y;
      if (clampedY > maxHotspotY) {
        continue;
      }
      projected.push({ id: id, x: clampedX, y: clampedY, distance: pos.distance });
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

    var intercomReady = phase === 'explore' && !smsOnHold && allCluesFound();
    var smsPhoneReady = phase === 'explore' && smsOnHold && hasClue('address');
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
        (intercomReady && itemId === 'intercom') ||
        (smsPhoneReady && itemId === 'phone') ||
        (phase === 'quiet' && quietExploring && quietGapHintShown && itemId === 'gap');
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
    els.dialogueBox.hidden = false;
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
    els.dialogueText.classList.toggle('dialogue-text--recall', !!options.recall);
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
      if (options.onTyped) {
        options.onTyped();
      }
    });
    updateTopPanelBounds();
    if (!options.skipAutoFocus && canMoveDialogueFocus() && !els.dialogueBox.hidden) {
      focusSafe(els.dialogueBox);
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
    var recall = typeof entry === 'object' && !!entry.recall;
    var hasMore = dialogueQueueIndex < dialogueQueue.length - 1 || !!dialogueOnFinish;
    if (typeof entry === 'object' && typeof entry.onShow === 'function') {
      entry.onShow();
    }
    showDialogueSingle(speaker, text, { showNext: hasMore, recall: recall });
  }

  function onDialogueBoxActivate() {
    if (els.dialogue.hidden || els.dialogueBox.hidden) {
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
      updateTopPanelBounds();
      return;
    }
    var animate = !(opts && opts.animate === false) && !reducedMotion;
    dialogueChoicesEnabled = true;
    els.dialogueNext.hidden = true;
    if (els.app) {
      els.app.classList.toggle('is-deciding', phase === 'talk' && choices.length >= 2);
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
        btn.className = 'choice-btn' +
          (ch.primary ? ' choice-btn--primary' : '') +
          (ch.selected ? ' choice-btn--selected' : '') +
          (ch.disabled ? ' choice-btn--disabled' : '') +
          (animate ? ' choice-btn--enter' : '');
        if (animate) {
          setStyleVar(btn, '--choice-delay', (idx * 60) + 'ms');
        }
        if (ch.disabled) {
          btn.disabled = true;
        }
        if (typeof ch.pressed === 'boolean') {
          btn.setAttribute('aria-pressed', ch.pressed ? 'true' : 'false');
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
        if (ch.selected) {
          var checkSpan = document.createElement('span');
          checkSpan.className = 'choice-btn-check';
          checkSpan.setAttribute('aria-hidden', 'true');
          btn.appendChild(checkSpan);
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
          if (btn.disabled || choiceSelecting || performance.now() < suppressChoiceClickUntil) {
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
    updateTopPanelBounds();
    if (!(opts && opts.skipAutoFocus) && canMoveDialogueFocus()) {
      for (var j = 0; j < els.choiceList.children.length; j++) {
        var child = els.choiceList.children[j];
        if (!child.disabled && child.getAttribute('aria-disabled') !== 'true') {
          focusSafe(child);
          break;
        }
      }
    }
  }

  function showOnlyChoices(choices) {
    stopTypewriter();
    dialogueQueue = [];
    dialogueOnFinish = null;
    dialogueLockedAdvance = true;
    els.dialogue.hidden = false;
    els.dialogueBox.hidden = true;
    els.dialogueNext.hidden = true;
    setChoices(choices);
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
    if (cluesFound.length === 0) {
      return;
    }
    if (pointerState.active) {
      suppressHotspotClickUntil = performance.now() + 350;
    }
    resetPointerState();
    els.clueDrawerList.innerHTML = '';
    var drawerClueIds = STORY.clueOrder.concat(['man']);
    var anyClue = false;
    for (var i = 0; i < drawerClueIds.length; i++) {
      var id = drawerClueIds[i];
      if (!hasClue(id) || !STORY.clues[id]) {
        continue;
      }
      anyClue = true;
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
    if (!anyClue) {
      var empty = document.createElement('p');
      empty.className = 'clue-empty';
      empty.textContent = STORY.ui.cluesEmpty;
      els.clueDrawerList.appendChild(empty);
    }

    if (actionsFound.length > 0) {
      var subTitle = document.createElement('h3');
      subTitle.className = 'drawer-subtitle';
      subTitle.textContent = STORY.ui.actionsTitle;
      els.clueDrawerList.appendChild(subTitle);

      for (var a = 0; a < STORY.intercom.actionOrder.length; a++) {
        var actionId = STORY.intercom.actionOrder[a];
        if (actionsFound.indexOf(actionId) === -1) {
          continue;
        }
        var act = STORY.intercom.actions[actionId];
        if (!act) {
          continue;
        }
        var actCard = document.createElement('div');
        actCard.className = 'action-card';
        var actTitle = document.createElement('p');
        actTitle.className = 'action-card-title';
        actTitle.textContent = act.title;
        var actText = document.createElement('p');
        actText.className = 'action-card-text';
        actText.textContent = act.text;
        actCard.appendChild(actTitle);
        actCard.appendChild(actText);
        els.clueDrawerList.appendChild(actCard);
      }
    }

    els.clueDrawer.hidden = false;
    setDrawerBackgroundInert(true);
    focusSafe(els.btnCluesClose);
  }

  function closeClueDrawer() {
    if (els.clueDrawer.hidden) {
      return;
    }
    els.clueDrawer.hidden = true;
    setDrawerBackgroundInert(false);
    if (els.exploreBar && !els.exploreBar.hidden && els.btnClues && !els.btnClues.disabled) {
      focusSafe(els.btnClues);
    } else if (els.topbar && !els.topbar.hidden && els.btnSound) {
      focusSafe(els.btnSound);
    }
  }

  // ---- 단계 진입 ----
  function resetRunData() {
    cluesFound = [];
    actionsFound = [];
    inspectedItems = [];
    unlockedChoiceItems = [];
    revealedNeedsChoices = [];
    pendingClueSettleIds = [];
    smsOnHold = false;
    coverStarting = false;
    if (els.coverLabel) {
      els.coverLabel.classList.remove('is-leaving');
    }
    hideClueFly();
    announceForScreenReader('');
    currentQuestionId = null;
    nextTalkQuestionIndex = 0;
    hasDragged = false;
    intercomOpenedOnce = false;
    gapInspected = false;
    quietExploring = false;
    quietGapHintShown = false;
    gameOverState = null;
    suppressChoiceClickUntil = 0;
    endingIndex = 0;
    endingWaitingClick = false;
    suppressEndingClickUntil = 0;
    lastDialogueSpeaker = null;
    dialogueQueue = [];
    dialogueOnFinish = null;
    dialogueChoicesEnabled = false;
    dialogueLockedAdvance = false;
    clearSmsDom();
    menuSignals.reset();
    renderClueBags();
    if (els.clueDrawerList) {
      els.clueDrawerList.innerHTML = '';
    }
    stopTypewriter();
    hideToast();
  }

  function enterCover() {
    phase = 'cover';
    clearSceneFlash();
    bumpToken();
    Intercom.stop();
    stopAllSound();
    resetRunData();
    hideAllScreens();
    setStageClass('cover');
    els.topbar.hidden = true;
    els.cover.hidden = false;
    updateEmbeddedMenuUi();
    Room.setBlackout(0);
    Room.setHall(false);
    Room.setShadow('none');
    Room.setScreen(null, 0);
    Room.setIdleSway(true);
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
    ensureAudioContext(true);
    Room.setBlackout(0);
    Room.setHall(false);
    Room.setShadow('none');
    Room.setIdleSway(false);
    Room.unfocus(false);
    startAmbient();
    flashScene();

    var introEntries = STORY.intro.lines.map(function (line, idx) {
      return {
        text: line,
        onShow: idx === 1 ? function () {
          playDoorbell();
          Room.setHall(true);
          Room.setShadow('feet');
        } : null
      };
    });

    showDialogueSequence(introEntries, function () {
      if (token !== runToken) {
        return;
      }
      Room.focus('talk');
      showIntercomView();
      Intercom.playLoop('watch');
      var manLine = STORY.intro.man;
      var advanced = false;
      var goExplore = function () {
        if (advanced || token !== runToken) {
          return;
        }
        advanced = true;
        enterExplore();
      };
      playDialogueWithVoice(manLine.speaker, manLine.text, manLine.audio, token, {
        showNext: true,
        lockAdvance: false,
        afterVoiceMs: 450,
        onAdvance: goExplore
      });
      dialogueQueue = [{ speaker: manLine.speaker, text: manLine.text }];
      dialogueQueueIndex = 0;
      dialogueOnFinish = goExplore;
    });
  }

  function updateExploreHint() {
    var prevText = els.exploreHint.textContent;
    var nextText = prevText;
    if (phase === 'explore') {
      if (smsOnHold) {
        nextText = hasClue('address') ? STORY.ui.hintSmsReturn : STORY.ui.hintSmsHold;
      } else if (allCluesFound()) {
        nextText = STORY.ui.hintReady;
      } else if (hasDragged) {
        nextText = '';
      } else {
        nextText = STORY.ui.hintDrag;
      }
    } else if (phase === 'quiet' && quietExploring) {
      nextText = quietGapHintShown ? STORY.ui.hintQuietGap : STORY.ui.hintQuiet;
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
    quietExploring = false;
    hideAllScreens();
    setStageClass('explore');
    els.topbar.hidden = false;
    els.exploreBar.hidden = false;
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
  }

  function onItemSelected(id) {
    if (Room.isUnfocusing()) {
      return;
    }
    if (phase === 'explore') {
      inspectItem(id);
    } else if (phase === 'quiet' && quietExploring) {
      inspectQuietItem(id);
    }
  }

  function showIntercomWatchChoice() {
    var item = STORY.items.intercom;
    showIntercomView();
    showDialogueSingle('', item.watchLine, {
      showNext: false,
      lockAdvance: true
    });
    if (smsOnHold) {
      setChoices([
        {
          label: item.choices.more,
          primary: true,
          onClick: function () {
            enterExplore();
          }
        }
      ]);
      return;
    }
    setChoices([
      {
        label: item.choices.talk,
        primary: true,
        onClick: function () {
          startTalkSequence();
        }
      },
      {
        label: item.choices.more,
        onClick: function () {
          enterExplore();
        }
      }
    ]);
  }

  function inspectItem(id) {
    var item = STORY.items[id];
    if (!item) {
      return;
    }
    if (id === 'phone' && smsOnHold) {
      resumeSmsCombine();
      return;
    }
    phase = 'inspect';
    hideAllScreens();
    setStageClass('inspect');
    els.topbar.hidden = false;
    markInspected(id);
    if (itemUnlocksChoice(id) && unlockedChoiceItems.indexOf(id) === -1) {
      unlockedChoiceItems.push(id);
      showToast(STORY.ui.newChoiceToast, 2200);
    }
    Room.focus(id === 'intercom' ? 'talk' : id);

    if (id === 'gap') {
      gapInspected = true;
    }

    if (id === 'intercom') {
      showIntercomView();
      if (!intercomOpenedOnce) {
        Intercom.playLoop('watch');
        showDialogueSequence(item.lines, function () {
          intercomOpenedOnce = true;
          if (item.clueId && !hasClue(item.clueId)) {
            addClue(item.clueId);
          }
          showIntercomWatchChoice();
        });
      } else {
        showIntercomWatchChoice();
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

  // ---- 2. 인터폰 대화 ----
  function startTalkSequence() {
    var token = bumpToken();
    hideClueFly();
    pendingClueSettleIds = [];
    phase = 'talk';
    currentQuestionId = null;
    gameOverState = null;
    hideAllScreens();
    setStageClass('talk');
    els.topbar.hidden = false;
    Room.focus('talk');
    showIntercomView();

    var opening = STORY.talk.opening;
    playDialogueWithVoice(opening.speaker, opening.text, opening.audio, token, {
      showNext: false,
      lockAdvance: true,
      afterVoiceMs: 350,
      onAdvance: function () {
        if (token !== runToken) {
          return;
        }
        showDialogueSequence(STORY.talk.openingAfter, function () {
          if (token !== runToken) {
            return;
          }
          askTalkQuestion(0, token);
        });
      }
    });
  }

  function advanceAfterQuestion(index, token) {
    if (token !== runToken) {
      return;
    }
    nextTalkQuestionIndex = Math.max(nextTalkQuestionIndex, index + 1);
    if (index === 0) {
      enterMismatch(token);
    } else if (index === 1) {
      enterSmsFirst(token);
    } else if (index === 2) {
      enterQuiet();
    } else {
      enterQuiet();
    }
  }

  function askTalkQuestion(index, token, opts) {
    if (token !== runToken) {
      return;
    }
    var q = STORY.talk.questions[index];
    if (!q) {
      enterQuiet();
      return;
    }
    phase = 'talk';
    currentQuestionId = q.id;
    nextTalkQuestionIndex = Math.max(nextTalkQuestionIndex, index);
    hideAllScreens();
    setStageClass('talk');
    els.topbar.hidden = false;
    Room.focus('talk');
    showIntercomView();
    Intercom.playLoop(q.loop);

    var showQuestionPrompt = function () {
      if (token !== runToken) {
        return;
      }
      showDialogueSingle(q.speaker, q.text, {
        showNext: false,
        lockAdvance: true
      });
      var answered = false;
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
            if (c.reaction) {
              setChoices([]);
              if (c.reaction.sfx) {
                triggerSfxAndRoom(c.reaction.sfx);
              }
              var lineSfx = c.reaction.lineSfx || [];
              var seqEntries = c.reaction.lines.map(function (lineText, li) {
                var sfxKey = lineSfx[li];
                return {
                  text: lineText,
                  onShow: sfxKey ? function () { triggerSfxAndRoom(sfxKey); } : null
                };
              });
              var reactionDone = false;
              showDialogueSequence(seqEntries, function () {
                if (reactionDone || token !== runToken) {
                  return;
                }
                reactionDone = true;
                if (c.reaction.gameOver) {
                  enterGameOver(index, c.reaction.gameOver);
                } else {
                  advanceAfterQuestion(index, token);
                }
              });
            } else {
              advanceAfterQuestion(index, token);
            }
          }
        };
      }));
      playVoice(q.audio, token, null, q.text);
    };

    if (q.introSfx && !(opts && opts.skipIntroSfx)) {
      triggerSfxAndRoom(q.introSfx);
      safeTimeout(showQuestionPrompt, 700, token);
    } else {
      showQuestionPrompt();
    }
  }

  function enterGameOver(index, reason) {
    var q = STORY.talk.questions[index];
    // yank 여운이 짧게 남도록 효과음은 유지하고 배경음과 목소리만 멈춘다.
    bumpToken(true);
    stopAmbient();
    Intercom.stop();
    phase = 'gameover';
    currentQuestionId = q ? q.id : null;
    gameOverState = {
      index: index,
      questionId: currentQuestionId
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
    focusSafe(els.gameoverTitle);
  }

  function retryFromGameOver() {
    if (phase !== 'gameover' || !gameOverState) {
      return;
    }
    var saved = gameOverState;
    gameOverState = null;
    var token = bumpToken();
    phase = 'talk';
    Room.setBlackout(0);
    Room.setHall(true);
    Room.setShadow('feet');
    startAmbient();
    askTalkQuestion(saved.index, token, { skipIntroSfx: true });
    suppressChoiceClickUntil = performance.now() + 500;
  }

  // ---- 3. 어긋난 것 찾기 ----
  function enterMismatch(token) {
    if (token !== runToken) {
      return;
    }
    phase = 'mismatch';
    currentQuestionId = null;
    hideAllScreens();
    setStageClass('mismatch');
    els.topbar.hidden = false;
    Room.focus('talk');
    showMismatchNote();

    var mm = STORY.mismatch;
    var disabledIds = {};
    var hasAnimatedList = false;
    var renderMismatch = function (messageText) {
      showDialogueSingle('', messageText || mm.prompt, {
        showNext: false,
        lockAdvance: true
      });
      var opts = mm.options.map(function (cid) {
        if (!hasClue(cid)) {
          return {
            locked: true,
            lockedLabel: STORY.ui.lockedClueLabel
          };
        }
        var clue = STORY.clues[cid];
        var ans = mm.answers[cid];
        return {
          label: clue ? clue.title : cid,
          sub: clue ? clue.summary : '',
          disabled: !!disabledIds[cid],
          immediate: !(ans && ans.ok),
          onClick: function () {
            if (token !== runToken || disabledIds[cid]) {
              return;
            }
            if (!ans) {
              return;
            }
            if (ans.ok) {
              var seq = [ans.text].concat(mm.afterLines);
              showDialogueSequence(seq, function () {
                if (token !== runToken) {
                  return;
                }
                askTalkQuestion(1, token);
              });
            } else {
              disabledIds[cid] = true;
              renderMismatch(ans.text);
            }
          }
        };
      });
      setChoices(opts, { animate: !hasAnimatedList });
      hasAnimatedList = true;
    };
    renderMismatch(mm.prompt);
  }

  // ---- 4. 문자 신고 (첫 번째) ----
  function enterSmsFirst(token) {
    if (token !== runToken) {
      return;
    }
    phase = 'sms';
    currentQuestionId = null;
    hideAllScreens();
    setStageClass('sms');
    els.topbar.hidden = false;
    Room.focus('talk');
    // 이때부터 '문밖의 남자'가 단서 서랍에 보인다.
    addClue('man', { silent: true });

    showDialogueSequence(STORY.sms.introLines, function () {
      if (token !== runToken) {
        return;
      }
      showSmsView();
      showSmsCombinePrompt(token);
    });
  }

  function resumeSmsCombine() {
    smsOnHold = false;
    var token = bumpToken();
    hideClueFly();
    pendingClueSettleIds = [];
    phase = 'sms';
    currentQuestionId = null;
    hideAllScreens();
    setStageClass('sms');
    els.topbar.hidden = false;
    Room.focus('talk');
    showSmsView();
    showSmsCombinePrompt(token);
  }

  function showSmsCombinePrompt(token) {
    var sms = STORY.sms;
    var selected = [];
    var req = sms.requiredClues;
    var hasAnimatedList = false;
    var canLookAround = !hasRequiredSmsClues();
    var renderCombine = function (messageText, focusId) {
      var prevScrollTop = focusId ? els.dialogue.scrollTop : 0;
      showDialogueSingle('', messageText || sms.prompt, {
        showNext: false,
        lockAdvance: true,
        skipAutoFocus: !!focusId
      });
      var opts = sms.options.map(function (cid) {
        if (!hasClue(cid)) {
          return {
            locked: true,
            lockedLabel: STORY.ui.lockedClueLabel
          };
        }
        var clue = STORY.clues[cid];
        var isSel = selected.indexOf(cid) !== -1;
        var wouldComplete = false;
        if (req.indexOf(cid) !== -1 && !isSel) {
          wouldComplete = hasAllRequiredClues(selected.concat([cid]), req);
        }
        return {
          label: clue ? clue.title : cid,
          sub: clue ? clue.summary : '',
          selected: isSel,
          pressed: isSel,
          immediate: !wouldComplete,
          onClick: function () {
            if (token !== runToken) {
              return;
            }
            if (req.indexOf(cid) === -1) {
              renderCombine(sms.wrongMessage, cid);
              return;
            }
            var idx = selected.indexOf(cid);
            if (idx === -1) {
              selected.push(cid);
            } else {
              selected.splice(idx, 1);
            }
            if (hasAllRequiredClues(selected, req)) {
              smsOnHold = false;
              setChoices([]);
              els.dialogue.hidden = true;
              sendSmsExchange(sms.first, sms.firstReply, token, function () {
                showOnlyChoices([
                  {
                    label: sms.nextButton,
                    primary: true,
                    onClick: function () {
                      askTalkQuestion(2, token);
                    }
                  }
                ]);
              });
            } else {
              renderCombine(sms.prompt, cid);
            }
          }
        };
      });
      if (canLookAround) {
        opts.push({
          label: sms.lookAroundButton,
          onClick: function () {
            if (token !== runToken) {
              return;
            }
            smsOnHold = true;
            enterExplore();
          }
        });
      }
      setChoices(opts, { animate: !hasAnimatedList, skipAutoFocus: !!focusId });
      hasAnimatedList = true;
      if (focusId) {
        var isWrong = req.indexOf(focusId) === -1;
        if (!isWrong) {
          els.dialogue.scrollTop = prevScrollTop;
        }
        var focusIdx = sms.options.indexOf(focusId);
        var focusBtn = focusIdx !== -1 ? els.choiceList.children[focusIdx] : null;
        if (focusBtn) {
          focusSafe(focusBtn);
        }
        if (isWrong) {
          els.dialogue.scrollTop = 0;
        }
      }
    };
    renderCombine(sms.prompt, null);
  }

  // ---- 5. 조용한 복도 ----
  function enterQuiet() {
    var token = bumpToken();
    phase = 'quiet';
    currentQuestionId = null;
    quietExploring = false;
    quietGapHintShown = false;
    hideAllScreens();
    setStageClass('quiet');
    els.topbar.hidden = false;
    stopAmbient();

    Room.focus('talk');
    showIntercomView();
    Intercom.playLoop('idle');

    var leaving = STORY.quiet.leaving;
    playDialogueWithVoice(leaving.speaker, leaving.text, leaving.audio, token, {
      showNext: false,
      lockAdvance: true,
      afterVoiceMs: 350,
      onAdvance: function () {
        if (token !== runToken) {
          return;
        }
        playSfx('stepsAway');
        Intercom.show('empty');
        Room.setHall(true);
        Room.setShadow('none');
        safeTimeout(function () {
          if (token !== runToken) {
            return;
          }
          showDialogueSequence([STORY.quiet.question], function () {
            if (token !== runToken) {
              return;
            }
            enterQuietExplore(token);
          });
        }, 1500, token);
      }
    });
  }

  function enterQuietExplore(token) {
    phase = 'quiet';
    quietExploring = true;
    hideAllScreens();
    setStageClass('quiet');
    els.topbar.hidden = false;
    els.exploreBar.hidden = false;
    Room.unfocus(true);
    renderClueBags();
    updateExploreHint();
    updateExploreBarBounds();
    updateHotspots();

    if (!quietGapHintShown && !quietGapTimer) {
      quietGapTimer = safeTimeout(function () {
        quietGapTimer = null;
        if (token !== runToken || phase !== 'quiet') {
          return;
        }
        quietGapHintShown = true;
        if (quietExploring) {
          updateExploreHint();
          updateHotspots();
        }
      }, 12000, token);
    }
  }

  function inspectQuietItem(id) {
    var token = runToken;
    quietExploring = false;
    hideAllScreens();
    setStageClass('quiet');
    els.topbar.hidden = false;

    if (id === 'intercom') {
      Room.focus('talk');
      showIntercomView();
      Intercom.show('empty');
      showDialogueSequence(STORY.quiet.intercomLines, function () {
        enterQuietExplore(token);
      });
      return;
    }

    if (id === 'gap') {
      quietGapTimer = cancelTimer(quietGapTimer);
      Room.focus('gap');
      var secondEntry = gapInspected
        ? { text: STORY.quiet.recall, recall: true }
        : STORY.items.gap.lines[1];
      var seq = STORY.quiet.gapLines.concat([secondEntry]);
      showDialogueSequence(seq, function () {
        if (token !== runToken) {
          return;
        }
        Room.setShadow('feet');
        safeTimeout(function () {
          if (token !== runToken) {
            return;
          }
          showDialogueSingle('', STORY.quiet.shadowLine, {
            showNext: false,
            lockAdvance: true
          });
          setChoices([
            {
              label: STORY.quiet.textButton,
              primary: true,
              onClick: function () {
                sendQuietSecondSms(token);
              }
            }
          ]);
        }, 1800, token);
      });
      return;
    }

    showDialogueSequence([STORY.ui.quietOtherItem], function () {
      enterQuietExplore(token);
    });
  }

  function sendQuietSecondSms(token) {
    if (token !== runToken) {
      return;
    }
    setChoices([]);
    els.dialogue.hidden = true;
    showSmsView();
    sendSmsExchange(STORY.sms.second, STORY.sms.secondReply, token, function () {
      showOnlyChoices([
        {
          label: STORY.sms.nextButton,
          primary: true,
          onClick: function () {
            if (token !== runToken) {
              return;
            }
            setChoices([]);
            els.dialogue.hidden = true;
            hideTopViews();
            playSfx('carDoor');
            safeTimeout(function () {
              if (token !== runToken) {
                return;
              }
              Room.setShadow('flee');
              playSfx('run');
              showDialogueSequence([STORY.quiet.fleeLine], function () {
                enterArrive();
              });
            }, 2400, token);
          }
        }
      ]);
    });
  }

  // ---- 6. 경찰 도착 ----
  function enterArrive() {
    // 아직 남은 달아나는 발소리는 0.6초에 걸쳐 줄여 끄고 다른 효과음은 바로 멈춘다.
    var token = bumpToken(true);
    fadeOutSfxOnly('run', 600, token);
    phase = 'arrive';
    currentQuestionId = null;
    quietExploring = false;
    hideAllScreens();
    setStageClass('arrive');
    els.topbar.hidden = false;

    // 큰 화면은 아직 열지 않고 벽의 작은 화면만 경찰 화면으로 바꾼다.
    Intercom.show('police');
    hideTopViews();
    Room.setHall(true);
    Room.setShadow('feet');
    Room.focus('door');
    playDoorbell();

    showDialogueSequence([STORY.arrive.bellLine], function () {
      if (token !== runToken) {
        return;
      }
      var police = STORY.arrive.police;
      showDialogueSingle(police.speaker, police.text, {
        showNext: false,
        lockAdvance: true
      });
      setChoices(STORY.arrive.choices.map(function (ch) {
        return {
          label: ch.label,
          onClick: function () {
            handleArriveChoice(ch, token);
          }
        };
      }));
      playVoice(police.audio, token, null, police.text);
    });
  }

  function showArriveOpenButton() {
    setChoices([
      {
        label: STORY.ui.openDoorButton,
        primary: true,
        onClick: function () {
          enterEnding();
        }
      }
    ]);
  }

  function handleArriveChoice(choice, token) {
    if (token !== runToken || !choice) {
      return;
    }
    setChoices([]);
    if (choice.id === 'intercom') {
      Room.focus('talk');
      showIntercomView();
      Intercom.show('police');
      showDialogueSingle('', STORY.intercom.policeCaption, {
        showNext: false,
        lockAdvance: true
      });
      showArriveOpenButton();
      return;
    }
    if (choice.id === 'sms') {
      els.dialogue.hidden = true;
      Room.focus('talk');
      showSmsView();
      sendSmsExchange(STORY.sms.third, STORY.sms.thirdReply, token, function () {
        showOnlyChoices([
          {
            label: STORY.ui.openDoorButton,
            primary: true,
            onClick: function () {
              enterEnding();
            }
          }
        ]);
      });
      return;
    }
    if (choice.id === 'open' && choice.lines && choice.lines.length > 0) {
      if (choice.lines.length > 1) {
        showDialogueSequence(choice.lines.slice(0, choice.lines.length - 1), function () {
          if (token !== runToken) {
            return;
          }
          showDialogueSingle('', choice.lines[choice.lines.length - 1], {
            showNext: false,
            lockAdvance: true
          });
          showArriveOpenButton();
        });
      } else {
        showDialogueSingle('', choice.lines[0], {
          showNext: false,
          lockAdvance: true
        });
        showArriveOpenButton();
      }
    }
  }

  // ---- 7. 결말 ----
  function enterEnding() {
    var token = bumpToken();
    phase = 'ending';
    currentQuestionId = null;
    endingIndex = 0;
    endingWaitingClick = false;
    suppressEndingClickUntil = performance.now() + 400;
    stopAmbient();
    Intercom.stop();
    Room.setHall(false);
    Room.setShadow('none');
    hideAllScreens();
    setStageClass('ending');
    els.topbar.hidden = false;
    els.endingScreen.hidden = false;
    focusSafe(els.endingScreen);

    if (reducedMotion) {
      endingBlackoutTimer = cancelTimer(endingBlackoutTimer);
      Room.setBlackout(1);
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
    endingWaitingClick = false;
    var lines = STORY.arrive.endingLines;
    if (endingIndex >= lines.length) {
      enterCase();
      return;
    }
    var item = lines[endingIndex];
    els.endingText.textContent = item.text;
    if (item.image) {
      els.endingScreen.classList.add('ending-screen--photo');
      els.endingImage.src = item.image;
      els.endingImage.alt = item.imageAlt || '';
      els.endingFigure.hidden = false;
      // 사진이 있는 줄은 자동으로 넘기지 않고 눌러야 넘어간다.
      endingWaitingClick = true;
      suppressEndingClickUntil = Math.max(suppressEndingClickUntil, performance.now() + 600);
      focusSafe(els.endingScreen);
      return;
    }
    els.endingScreen.classList.remove('ending-screen--photo');
    els.endingFigure.hidden = true;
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
    if (phase !== 'ending' || performance.now() < suppressEndingClickUntil) {
      return;
    }
    endingWaitingClick = false;
    endingIndex += 1;
    showEndingLine(runToken);
  }

  // ---- 8. 실제 사건, 기억할 점, 마지막 카드 ----
  function enterCase() {
    bumpToken();
    phase = 'case';
    currentQuestionId = null;
    hideAllScreens();
    setStageClass('case');
    els.topbar.hidden = false;
    els.caseScreen.hidden = false;
    els.caseScreen.scrollTop = 0;
    Room.setBlackout(1);
    focusSafe(els.caseTitle);
  }

  function enterPoints() {
    var token = bumpToken();
    phase = 'points';
    currentQuestionId = null;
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
    focusSafe(els.pointsTitle);
  }

  function enterFinalCard() {
    phase = 'final';
    currentQuestionId = null;
    bumpToken();
    Intercom.stop();
    stopAllSound();
    hideAllScreens();
    setStageClass('final');
    els.topbar.hidden = true;
    els.finalScreen.hidden = false;
    els.finalScreen.scrollTop = 0;
    updateEmbeddedMenuUi();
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

    els.btnCaseNext.addEventListener('click', enterPoints);
    els.btnPointsNext.addEventListener('click', enterFinalCard);
    els.btnRestart.addEventListener('click', enterCover);
    els.btnCoverMenu.addEventListener('click', goToParentMenu);
    els.btnFinalMenu.addEventListener('click', goToParentMenu);
    els.btnErrorMenu.addEventListener('click', goToParentMenu);

    els.viewport.addEventListener('pointerdown', function (ev) {
      if (!isExploringPhase()) {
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
      if (isExploringPhase()) {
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
      if (!isExploringPhase()) {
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
      updateTopPanelBounds();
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
        Intercom.pause();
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
        Intercom.resume();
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
      questionId: currentQuestionId,
      cluesFound: cluesFound.slice(),
      actionsFound: actionsFound.slice(),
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

    Intercom.init({
      screenEl: els.intercomScreen,
      captionEl: els.intercomCaption,
      onAction: onIntercomAction,
      onFrame: function (sheet, index) {
        Room.setScreen(sheet, index);
      }
    });
    els.intercomScreen.addEventListener('click', updateTopPanelBounds);

    Room.setOnFrame(updateHotspots);
    if (window.ResizeObserver) {
      var safeAreaObserver = new ResizeObserver(function () {
        if (isExploringPhase() && els.exploreBar && !els.exploreBar.hidden) {
          updateExploreBarBounds();
          updateHotspots();
        }
        if (els.topPanel && !els.topPanel.hidden) {
          updateTopPanelBounds();
        }
      });
      if (els.exploreBar) {
        safeAreaObserver.observe(els.exploreBar);
      }
      if (els.exploreBarInner) {
        safeAreaObserver.observe(els.exploreBarInner);
      }
      if (els.dialogue) {
        safeAreaObserver.observe(els.dialogue);
      }
      if (els.dialogueBox) {
        safeAreaObserver.observe(els.dialogueBox);
      }
      if (els.intercomCaption) {
        safeAreaObserver.observe(els.intercomCaption);
      }
      if (els.topbar) {
        safeAreaObserver.observe(els.topbar);
      }
      if (els.app) {
        safeAreaObserver.observe(els.app);
      }
    }
    Room.setHall(false);
    Room.setShadow('none');
    Room.setScreen(null, 0);
    Room.setIdleSway(true);
    Room.start();

    var params = new URLSearchParams(window.location.search);
    if (params.get('debug') === '1') {
      window.__room = { Room: Room, App: App, Intercom: Intercom };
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

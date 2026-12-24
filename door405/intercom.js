var Intercom = (function () {
  'use strict';

  var screenEl = null;
  var picEl = null;
  var captionEl = null;
  var onActionCb = null;
  var onFrameCb = null;
  var boundScreenEl = null;

  var timerId = null;
  var pendingCallback = null;
  var stepDuration = 0;
  var stepStartedAt = 0;
  var remainingMs = 0;
  var paused = false;
  var pausedAt = 0;

  var mode = 'off'; // 'off' | 'loop' | 'still'
  var currentLoopName = null;
  var loopMotions = null;
  var motionIndex = 0;
  var frameIndex = 0;
  var currentMotion = null;
  var stillSheet = null;
  var lastSheet = null;

  var lastActionId = null;
  var lastActionEndedAt = 0;

  var reducedMotion = false;
  var motionMq = null;
  var motionMqBound = false;

  function getNow() {
    if (typeof performance !== 'undefined' && performance && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  function clearTimer() {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function scheduleNext(ms, cb) {
    clearTimer();
    var delay = Math.max(0, Number(ms) || 0);
    pendingCallback = cb || null;
    stepDuration = delay;
    remainingMs = delay;
    stepStartedAt = getNow();
    if (paused || !pendingCallback) {
      return;
    }
    timerId = setTimeout(function () {
      timerId = null;
      var fn = pendingCallback;
      pendingCallback = null;
      if (paused || mode !== 'loop') {
        return;
      }
      if (fn) {
        fn();
      }
    }, delay);
  }

  function setActingClass(active) {
    if (!screenEl || !screenEl.classList) {
      return;
    }
    if (typeof screenEl.classList.toggle === 'function') {
      screenEl.classList.toggle('intercom-screen--acting', !!active);
    } else if (active) {
      screenEl.classList.add('intercom-screen--acting');
    } else {
      screenEl.classList.remove('intercom-screen--acting');
    }
  }

  function setCaption(text) {
    if (captionEl) {
      captionEl.textContent = text || '';
    }
  }

  function readReducedMotion() {
    if (typeof window === 'undefined' || !window.matchMedia) {
      reducedMotion = false;
      return;
    }
    if (!motionMq) {
      try {
        motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
      } catch (err) {
        motionMq = null;
      }
    }
    if (!motionMq) {
      reducedMotion = false;
      return;
    }
    reducedMotion = !!motionMq.matches;
    if (!motionMqBound) {
      motionMqBound = true;
      var onChange = function (ev) {
        reducedMotion = !!(ev ? ev.matches : (motionMq && motionMq.matches));
        if (mode === 'loop' && currentMotion) {
          startCurrentMotion();
        }
      };
      if (motionMq.addEventListener) {
        motionMq.addEventListener('change', onChange);
      } else if (motionMq.addListener) {
        motionMq.addListener(onChange);
      }
    }
  }

  function renderCut(sheetKey, index) {
    if (sheetKey === null || sheetKey === undefined) {
      lastSheet = null;
      if (picEl && picEl.style) {
        picEl.style.backgroundImage = '';
        picEl.style.backgroundSize = '';
        picEl.style.backgroundPosition = '';
      }
      if (typeof onFrameCb === 'function') {
        onFrameCb(null, 0);
      }
      return;
    }

    var sheets = (typeof STORY !== 'undefined' && STORY && STORY.intercom && STORY.intercom.sheets) || {};
    var info = sheets[sheetKey];
    if (!info) {
      return;
    }
    var cols = info.cols || 1;
    var rows = info.rows || 1;
    var idx = Number(index) || 0;
    var col = idx % cols;
    var row = Math.floor(idx / cols);
    var posX = cols > 1 ? (col / (cols - 1)) * 100 : 0;
    var posY = rows > 1 ? (row / (rows - 1)) * 100 : 0;

    if (picEl && picEl.style) {
      if (lastSheet !== sheetKey) {
        var artUrl = (typeof ART !== 'undefined' && ART && ART[sheetKey]) ? ART[sheetKey] : '';
        picEl.style.backgroundImage = artUrl ? ('url("' + artUrl + '")') : '';
        lastSheet = sheetKey;
      }
      picEl.style.backgroundSize = (cols * 100) + '% ' + (rows * 100) + '%';
      picEl.style.backgroundPosition = posX + '% ' + posY + '%';
    }

    if (typeof onFrameCb === 'function') {
      onFrameCb(sheetKey, idx);
    }
  }

  function advanceMotion() {
    if (mode !== 'loop' || !loopMotions || loopMotions.length === 0) {
      return;
    }
    if (currentMotion && currentMotion.action) {
      lastActionId = currentMotion.action;
      lastActionEndedAt = getNow();
    }
    motionIndex += 1;
    if (motionIndex >= loopMotions.length) {
      // q2는 마지막 동작(nearHold)만 되풀이한다.
      motionIndex = (currentLoopName === 'q2') ? (loopMotions.length - 1) : 0;
    }
    startCurrentMotion();
  }

  function advanceFrame() {
    if (mode !== 'loop' || !currentMotion || !currentMotion.frames) {
      return;
    }
    if (frameIndex + 1 < currentMotion.frames.length) {
      frameIndex += 1;
      showCurrentFrame();
    } else {
      advanceMotion();
    }
  }

  function showCurrentFrame() {
    if (!currentMotion || !currentMotion.frames || currentMotion.frames.length === 0) {
      return;
    }
    var pair = currentMotion.frames[frameIndex];
    renderCut(currentMotion.sheet, pair[0]);
    scheduleNext(pair[1], advanceFrame);
  }

  function startCurrentMotion() {
    var motions = (typeof STORY !== 'undefined' && STORY && STORY.intercom && STORY.intercom.motions) || {};
    var motionName = loopMotions && loopMotions[motionIndex];
    currentMotion = motionName ? motions[motionName] : null;
    if (!currentMotion) {
      stop();
      return;
    }
    setActingClass(!!currentMotion.action);
    if (reducedMotion) {
      // 움직임 줄이기 설정이면 컷을 넘기지 않고 대표 정지 컷을 2.4초 보여 준다.
      frameIndex = 0;
      renderCut(currentMotion.sheet, currentMotion.still);
      scheduleNext(2400, advanceMotion);
    } else {
      frameIndex = 0;
      showCurrentFrame();
    }
  }

  function handleScreenClick() {
    if (typeof STORY === 'undefined' || !STORY || !STORY.intercom) {
      return;
    }
    var ic = STORY.intercom;
    if (mode === 'still') {
      if (stillSheet === 'empty') {
        setCaption(ic.emptyCaption);
      } else if (stillSheet === 'police') {
        setCaption(ic.policeCaption);
      } else {
        setCaption(ic.idleCaption);
      }
      return;
    }

    if (mode === 'loop') {
      var actionId = (currentMotion && currentMotion.action) ? currentMotion.action : null;
      if (!actionId && lastActionId) {
        // 동작이 막 끝난 뒤 700ms 안에 누른 것도 그 동작으로 쳐 준다.
        var now = paused ? pausedAt : getNow();
        if (now - lastActionEndedAt <= 700) {
          actionId = lastActionId;
        }
      }
      if (actionId && ic.actions && ic.actions[actionId]) {
        setCaption(ic.actions[actionId].text);
        if (typeof onActionCb === 'function') {
          onActionCb(actionId);
        }
      } else {
        setCaption(ic.idleCaption);
      }
    }
  }

  function init(opts) {
    var options = opts || {};
    if (boundScreenEl && boundScreenEl.removeEventListener) {
      boundScreenEl.removeEventListener('click', handleScreenClick);
    }
    screenEl = options.screenEl || null;
    captionEl = options.captionEl || null;
    onActionCb = options.onAction || null;
    onFrameCb = options.onFrame || null;

    if (screenEl) {
      picEl = (screenEl.querySelector && screenEl.querySelector('.intercom-pic')) ||
        screenEl.firstElementChild ||
        screenEl;
      if (screenEl.addEventListener) {
        screenEl.addEventListener('click', handleScreenClick);
      }
      boundScreenEl = screenEl;
    } else {
      picEl = null;
      boundScreenEl = null;
    }

    readReducedMotion();
  }

  function playLoop(loopName) {
    var ic = (typeof STORY !== 'undefined' && STORY && STORY.intercom) || {};
    var loops = ic.loops || {};
    var motions = ic.motions || {};
    var list = null;
    if (loops[loopName] && loops[loopName].length > 0) {
      list = loops[loopName];
    } else if (motions[loopName]) {
      // 루프 이름 대신 단일 동작 이름(예: 'idle')이 와도 재생한다.
      list = [loopName];
    }
    if (!list) {
      stop();
      return;
    }
    clearTimer();
    pendingCallback = null;
    paused = false;
    pausedAt = 0;
    mode = 'loop';
    stillSheet = null;
    currentLoopName = loopName;
    loopMotions = list;
    motionIndex = 0;
    frameIndex = 0;
    lastActionId = null;
    lastActionEndedAt = 0;
    setCaption('');
    startCurrentMotion();
  }

  function show(sheetKey) {
    clearTimer();
    pendingCallback = null;
    paused = false;
    pausedAt = 0;
    mode = 'still';
    stillSheet = sheetKey;
    currentLoopName = null;
    loopMotions = null;
    motionIndex = 0;
    frameIndex = 0;
    currentMotion = null;
    lastActionId = null;
    lastActionEndedAt = 0;
    setActingClass(false);
    setCaption('');
    renderCut(sheetKey, 0);
  }

  function stop() {
    clearTimer();
    pendingCallback = null;
    paused = false;
    pausedAt = 0;
    mode = 'off';
    stillSheet = null;
    currentLoopName = null;
    loopMotions = null;
    motionIndex = 0;
    frameIndex = 0;
    currentMotion = null;
    lastActionId = null;
    lastActionEndedAt = 0;
    setActingClass(false);
    setCaption('');
    renderCut(null, 0);
  }

  function pause() {
    if (mode !== 'loop' || paused) {
      return;
    }
    paused = true;
    pausedAt = getNow();
    if (timerId !== null) {
      clearTimer();
      var elapsed = Math.max(0, pausedAt - stepStartedAt);
      remainingMs = Math.max(0, stepDuration - elapsed);
    }
  }

  function resume() {
    if (!paused) {
      return;
    }
    var now = getNow();
    if (lastActionEndedAt > 0 && pausedAt > 0) {
      lastActionEndedAt += Math.max(0, now - pausedAt);
    }
    paused = false;
    pausedAt = 0;
    if (mode === 'loop' && pendingCallback) {
      scheduleNext(remainingMs, pendingCallback);
    }
  }

  return {
    init: init,
    playLoop: playLoop,
    show: show,
    stop: stop,
    pause: pause,
    resume: resume
  };
})();

// 인물의 동작 컷을 뚝뚝 끊어 넘긴다 (정류장과 302호가 같은 파일을 쓴다). 화면을 직접 그리지 않고 onCut으로 알려 준다.
var ManAct = (function () {
  'use strict';

  var GRACE = 0.7;
  var STILL_SEC = 2.4;
  var MAX_DT = 0.25;

  function create(opts) {
    var data = (opts && opts.data) || {};
    var motions = data.motions || {};
    var loops = data.loops || {};
    var onCut = (opts && opts.onCut) || function () {};
    var onAction = (opts && opts.onAction) || function () {};

    var list = [];
    var loopName = null;
    var listIndex = 0;
    var once = null;
    var name = null;
    var motion = null;
    var frame = 0;
    var left = 0;
    var clock = 0;
    var lastAction = null;
    var lastActionEnd = -999;
    var shownSheet = null;
    var shownCut = -1;
    var still = false;

    function has(obj, key) {
      return Object.prototype.hasOwnProperty.call(obj, key);
    }

    function emit(sheet, cut) {
      if (sheet === shownSheet && cut === shownCut) {
        return;
      }
      shownSheet = sheet;
      shownCut = cut;
      onCut(sheet, cut);
    }

    function begin(next) {
      name = next;
      motion = has(motions, next) ? motions[next] : null;
      frame = 0;
      if (!motion) {
        left = STILL_SEC;
        return;
      }
      if (still) {
        left = STILL_SEC;
        emit(motion.sheet, motion.still);
      } else {
        left = motion.frames[0][1] / 1000;
        emit(motion.sheet, motion.frames[0][0]);
      }
      onAction(motion.action || null);
    }

    function finish() {
      if (motion && motion.action) {
        lastAction = motion.action;
        lastActionEnd = clock;
      }
      if (once !== null) {
        once = null;
      } else if (list.length) {
        listIndex = (listIndex + 1) % list.length;
      }
      if (list.length) {
        begin(list[listIndex]);
      }
    }

    function setLoop(next) {
      if (!has(loops, next) || next === loopName) {
        return;
      }
      loopName = next;
      list = loops[next];
      listIndex = 0;
      once = null;
      lastAction = null;
      lastActionEnd = -999;
      begin(list[0]);
    }

    // 한 번만 끼워 넣는 동작. 끝나면 원래 차례로 돌아간다.
    function play(next) {
      if (!has(motions, next)) {
        return false;
      }
      once = next;
      begin(next);
      return true;
    }

    function setStill(on) {
      if (still === !!on) {
        return;
      }
      still = !!on;
      if (name) {
        begin(name);
      }
    }

    function update(dt) {
      var step = Number(dt);
      if (!isFinite(step) || step <= 0 || !motion) {
        return;
      }
      step = Math.min(step, MAX_DT);
      clock += step;
      left -= step;
      var guard = 0;
      while (left <= 0 && guard < 20) {
        guard += 1;
        var over = left;
        if (!still && frame + 1 < motion.frames.length) {
          frame += 1;
          left = motion.frames[frame][1] / 1000 + over;
          emit(motion.sheet, motion.frames[frame][0]);
        } else {
          finish();
          left += over;
          if (!motion) {
            return;
          }
        }
      }
    }

    // 지금 하는 행동. 방금 끝난 행동도 잠깐은 인정한다.
    function currentAction() {
      if (motion && motion.action) {
        return motion.action;
      }
      return lastAction && clock - lastActionEnd <= GRACE ? lastAction : null;
    }

    return {
      setLoop: setLoop,
      play: play,
      setStill: setStill,
      update: update,
      currentAction: currentAction,
      motionName: function () { return name; },
      loopName: function () { return loopName; }
    };
  }

  return { create: create };
})();

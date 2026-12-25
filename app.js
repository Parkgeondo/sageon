(() => {
  "use strict";

  const SITUATIONS = [
    {
      id: "room302",
      situation: "집 안을 둘러보며 신고할 말을 찾아요",
      title: "피자 라지 한 판, 3D로 들어가기",
      image: "room302/cover.jpg",
      src: "room302/index.html",
      tab: "302호",
      color: "#c08f86",
      pos: "52% 34%"
    },
    {
      id: "busstop",
      situation: "모르는 남자가 옆에서 내 통화를 듣고 있어요",
      title: "나 도서관 맞은편이야",
      image: "busstop/cover.jpg",
      src: "busstop/index.html",
      tab: "정류장",
      color: "#a3a877",
      pos: "43% 42%"
    },
    {
      id: "door405",
      situation: "새벽에 누가 문을 열어 달라고 해요",
      title: "문 앞에 두고 가세요",
      image: "door405/cover.jpg",
      src: "door405/index.html",
      tab: "현관",
      color: "#8fa3ad",
      pos: "50% 38%"
    },
    {
      id: "store24",
      situation: "숨겨 달라는 손님 뒤로 남자가 들어와요",
      title: "봉투 필요하세요?",
      image: "store24/cover.jpg",
      src: "store24/index.html",
      tab: "편의점",
      color: "#b9a06a",
      pos: "50% 45%"
    },
    {
      id: "motel507",
      situation: "모텔 방에서 나오지 말라는 전화가 와요",
      title: "방해하지 마세요",
      image: "motel507/cover.jpg",
      src: "motel507/index.html",
      tab: "모텔",
      color: "#a58aa6",
      pos: "50% 40%"
    },
    {
      id: "taxi4827",
      situation: "손님이 목적지를 자꾸 바꿔요",
      title: "목적지가 바뀌었어요",
      image: "taxi4827/cover.jpg",
      src: "taxi4827/index.html",
      tab: "택시",
      color: "#86a894",
      pos: "50% 45%"
    },
    {
      id: "fourth",
      title: "네 번째 집",
      dummy: true
    },
    {
      id: "pizza",
      title: "피자 라지 한 판",
      dummy: true
    },
    {
      id: "taxi",
      situation: "택시가 다른 길로 가요"
    },
    {
      id: "night-walk",
      situation: "밤길에 누가 따라와요"
    },
    {
      id: "elevator",
      situation: "엘리베이터에 단둘이 탔어요"
    },
    {
      id: "ex-visit",
      situation: "헤어진 사람이 찾아왔어요"
    }
  ];

  const NOTEBOOK_ITEMS = [
    {
      story: "fourth",
      ability: "문을 열지 않고 확인하기",
      prompt: "정수기 점검이라며 약속 없이 찾아왔어요. 문밖에서 기다립니다.",
      answer: "지금은 안 열어요. 확인하고 다시 예약할게요."
    },
    {
      story: "pizza",
      ability: "말 못 할 때 숫자 버튼으로 신고하기",
      prompt: "112에 전화했는데 옆 사람 때문에 한마디도 할 수 없어요.",
      answer: "경찰이 안내하면 숫자 버튼을 눌러요."
    },
    {
      story: "room302",
      ability: "들키지 않고 주소 알리기",
      prompt: "차 안에서 112에 전화했어요. 운전하는 사람이 듣고 있습니다.",
      answer: "평범한 통화처럼 말하면서 지금 있는 곳부터 알려요."
    },
    {
      story: "busstop",
      ability: "들키지 않고 나를 찾게 하기",
      prompt: "늦은 밤 카페 앞, 옆 사람이 통화를 듣고 있어요. 경찰이 나를 찾게 하려면 무엇을 말할까요?",
      answer: "눈에 띄는 건물이나 간판 하나, 내 옷에서 눈에 띄는 것 하나."
    },
    {
      story: "door405",
      ability: "문을 열지 않고 신고하기",
      prompt: "저녁에 누가 관리실에서 왔다며 물이 샌다고 문을 열어 달래요. 뭐라고 할까요?",
      answer: "문은 안 열어요. 관리실에 먼저 물어볼게요."
    },
    {
      story: "store24",
      ability: "누가 맞는지 몰라도 돕기",
      prompt: "카페에서 일하는데 한 사람이 화장실에 숨었어요. 가족이라는 사람이 와서 봤냐고 물어요.",
      answer: "봤다고도 못 봤다고도 하지 않고, 확인은 112에 맡겨요."
    },
    {
      story: "motel507",
      ability: "전화 속 사람을 다른 전화로 확인하기",
      prompt: "은행 직원이라는 사람이 전화를 끊지 말고 앱부터 깔라고 해요. 어떻게 할까요?",
      answer: "전화를 끊고, 다른 전화로 은행에 직접 물어봐요."
    },
    {
      story: "taxi4827",
      ability: "수상한 상황을 조용히 알리기",
      prompt: "가게 손님이 누군가와 통화하면서 상품권을 잔뜩 사려고 해요. 겁먹은 얼굴이에요. 어떻게 할까요?",
      answer: "따지거나 붙잡지 않고, 들리지 않는 곳에서 112에 알려요."
    }
  ];

  const STORY_FRAME_NAME = "pause-doc-story";
  const MENU_MESSAGE = "pause-doc:menu";
  const LEARNED_MESSAGE_TYPE = "pause-doc:learned";
  const NOTEBOOK_STORAGE_KEY = "pause-doc-notebook";
  const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;
  const MAX_TIMEOUT_MS = 2147483647;
  const NOTEBOOK_BY_STORY = new Map(NOTEBOOK_ITEMS.map((item) => [item.story, item]));

  const phoneShellEl = document.getElementById("phone-shell");
  const menuViewEl = document.getElementById("menu-view");
  const readyListEl = document.getElementById("ready-list");
  const notebookSectionEl = document.getElementById("notebook-section");
  const notebookHeadingEl = document.getElementById("notebook-heading");
  const notebookEmptyEl = document.getElementById("notebook-empty");
  const notebookListEl = document.getElementById("notebook-list");
  const notebookNoteEl = document.getElementById("notebook-note");
  const soonSectionEl = document.getElementById("soon-section");
  const soonGridEl = document.getElementById("soon-grid");
  const recallOverlayEl = document.getElementById("recall-overlay");
  const recallCloseTopBtn = document.getElementById("recall-close-top");
  const recallBodyEl = document.getElementById("recall-body");

  const FRONT_TAB_LAYOUT = [
    { left: "0%", width: "17%" },
    { left: "17%", width: "18%" },
    { left: "35%", width: "15%" },
    { left: "50%", width: "19%" },
    { left: "69%", width: "15%" },
    { left: "84%", width: "16%" }
  ];
  const BACK_TAB_LAYOUT = [
    { left: "6%", width: "38%" },
    { left: "50%", width: "44%" }
  ];
  const BACK_ROW_OFFSET_PX = 36;
  const STACK_STEP_PX = 2;

  const FOLDER_TIE_SVG =
    '<svg class="folder-tie" viewBox="0 0 36 148" fill="none" aria-hidden="true">' +
    '<path d="M13 18V130" stroke="#0a0908" stroke-width="6"/>' +
    '<path d="M13 18V130" stroke="#4a453e" stroke-width="1.5" stroke-dasharray="3 4"/>' +
    '<path d="M13 74c12-10 19-4 13 2s-13 3-13-2c6-4 11 4 14 18M13 74c5 12 6 26 3 44" stroke="#0a0908" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="13" cy="18" r="4.5" fill="#000"/>' +
    '<circle cx="13" cy="130" r="4.5" fill="#000"/>' +
    "</svg>";
  const FOLDER_CLIP_SVG =
    '<svg class="folder-clip" viewBox="0 0 26 70" fill="none" stroke-width="3" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M7 18v34a7 7 0 0 0 14 0V12a9 9 0 0 0-18 0v44" stroke="#5d6263"/>' +
    '<path d="M6 18v34a7 7 0 0 0 14 0V12a9 9 0 0 0-18 0v44" stroke="#d3d8d8" stroke-width="1.6"/>' +
    "</svg>";

  const readyFolders = [];
  const dummyFolders = [];
  let activeFolderIndex = 0;
  let isOpeningStory = false;
  let flipTimer = null;
  let pullTimer = null;
  let pullCleanup = null;
  let activeFrame = null;
  let activeStoryId = null;
  let lastTriggerBtn = null;
  let savedScrollTop = 0;
  let justLearnedStoryId = null;
  let activeRecallStoryId = null;
  let dueRefreshTimer = null;
  const pendingLearnedStories = new Set();
  let notebookData = {};

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function createSvgFromMarkup(markup) {
    const tpl = document.createElement("template");
    tpl.innerHTML = markup;
    return tpl.content.firstElementChild;
  }

  function isReducedMotion() {
    return Boolean(
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function focusNoScroll(el) {
    if (!el || !el.isConnected || typeof el.focus !== "function") return;
    try {
      el.focus({ preventScroll: true });
    } catch (e) {
      el.focus();
    }
  }

  function parseNotebook(raw) {
    if (!raw || typeof raw !== "string") return {};

    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return {};
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const clean = {};
    Object.entries(parsed).forEach(([story, entry]) => {
      if (!NOTEBOOK_BY_STORY.has(story)) return;
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
      if (typeof entry.learnedAt !== "number" || !Number.isFinite(entry.learnedAt)) return;
      const recalledAt =
        typeof entry.recalledAt === "number" && Number.isFinite(entry.recalledAt)
          ? entry.recalledAt
          : null;
      clean[story] = { learnedAt: entry.learnedAt, recalledAt };
    });

    return clean;
  }

  function replaceNotebookData(nextData) {
    notebookData = nextData;
    if (
      justLearnedStoryId !== null &&
      !Object.prototype.hasOwnProperty.call(notebookData, justLearnedStoryId)
    ) {
      justLearnedStoryId = null;
    }
  }

  function readNotebookFromStorage() {
    let raw;
    try {
      raw = window.localStorage.getItem(NOTEBOOK_STORAGE_KEY);
    } catch (e) {
      return false;
    }

    const latest = parseNotebook(raw);
    // 다른 탭에서 지운 기록은 되살리지 않고, 저장하지 못한 새 이야기만 보충한다.
    for (const story of pendingLearnedStories) {
      if (Object.prototype.hasOwnProperty.call(latest, story)) {
        pendingLearnedStories.delete(story);
      } else {
        latest[story] = notebookData[story];
      }
    }
    replaceNotebookData(latest);
    return true;
  }

  function writeNotebookToStorage() {
    try {
      window.localStorage.setItem(NOTEBOOK_STORAGE_KEY, JSON.stringify(notebookData));
      pendingLearnedStories.clear();
    } catch (e) {
      // 다음에 저장소를 읽을 때 다시 저장할 수 있도록 새 이야기를 남겨 둔다.
    }
  }

  function syncFromStorage() {
    if (!readNotebookFromStorage()) return false;
    if (pendingLearnedStories.size) writeNotebookToStorage();
    return true;
  }

  function recordLearned(story) {
    if (!NOTEBOOK_BY_STORY.has(story)) return;
    const readOk = readNotebookFromStorage();
    if (!Object.prototype.hasOwnProperty.call(notebookData, story)) {
      notebookData[story] = { learnedAt: Date.now(), recalledAt: null };
      pendingLearnedStories.add(story);
      justLearnedStoryId = story;
    }
    if (readOk && pendingLearnedStories.size) writeNotebookToStorage();
    if (recallOverlayEl.hidden) {
      renderNotebook();
    }
  }

  function recordRecalled(story) {
    if (!NOTEBOOK_BY_STORY.has(story)) return false;
    const readOk = readNotebookFromStorage();
    if (!Object.prototype.hasOwnProperty.call(notebookData, story)) {
      if (readOk && pendingLearnedStories.size) writeNotebookToStorage();
      if (!recallOverlayEl.hidden) {
        closeRecall();
      } else {
        renderNotebook();
      }
      return false;
    }
    const now = Date.now();
    const entry = notebookData[story];
    entry.recalledAt = entry.recalledAt === null ? now : Math.max(entry.recalledAt, now);
    if (readOk) writeNotebookToStorage();
    if (justLearnedStoryId === story) justLearnedStoryId = null;
    return true;
  }

  function getOrderedNotebookEntries() {
    const list = [];
    NOTEBOOK_ITEMS.forEach((item, idx) => {
      if (!Object.prototype.hasOwnProperty.call(notebookData, item.story)) return;
      list.push({ item, entry: notebookData[item.story], idx });
    });
    list.sort((a, b) => (a.entry.learnedAt - b.entry.learnedAt) || (a.idx - b.idx));
    return list;
  }

  function getNotebookStatus(story, entry, now) {
    const currentTime = typeof now === "number" ? now : Date.now();
    if (entry.recalledAt !== null) {
      return { label: "혼자 떠올렸어요", due: false };
    }
    if (currentTime - entry.learnedAt >= TWO_DAYS_MS) {
      return { label: "다시 떠올려 볼 때예요", due: true };
    }
    if (story === justLearnedStoryId) {
      return { label: "방금 적었어요", due: false };
    }
    return { label: "배웠어요", due: false };
  }

  function scheduleDueRefresh(entries, now) {
    if (dueRefreshTimer !== null) {
      window.clearTimeout(dueRefreshTimer);
      dueRefreshTimer = null;
    }

    let nextDelay = null;
    entries.forEach(({ entry }) => {
      if (entry.recalledAt !== null) return;
      const remaining = entry.learnedAt + TWO_DAYS_MS - now;
      if (remaining > 0 && (nextDelay === null || remaining < nextDelay)) {
        nextDelay = remaining;
      }
    });

    if (nextDelay === null) return;
    const delay = Math.min(Math.max(1, nextDelay), MAX_TIMEOUT_MS);
    dueRefreshTimer = window.setTimeout(() => {
      dueRefreshTimer = null;
      if (!recallOverlayEl.hidden) return;
      renderNotebook();
    }, delay);
  }

  function renderNotebook() {
    let focusedStory = null;
    const activeEl = document.activeElement;
    if (activeEl && notebookListEl.contains(activeEl)) {
      const focusedBtn =
        typeof activeEl.closest === "function" ? activeEl.closest("button[data-story]") : null;
      if (focusedBtn && focusedBtn.dataset && focusedBtn.dataset.story) {
        focusedStory = focusedBtn.dataset.story;
      }
    }

    const now = Date.now();
    const entries = getOrderedNotebookEntries();
    scheduleDueRefresh(entries, now);
    notebookListEl.textContent = "";

    if (entries.length === 0) {
      notebookEmptyEl.hidden = false;
      notebookListEl.hidden = true;
      notebookNoteEl.hidden = true;
      return;
    }

    notebookEmptyEl.hidden = true;
    notebookListEl.hidden = false;
    notebookNoteEl.hidden = false;

    let rowBtnToFocus = null;
    entries.forEach(({ item, entry }) => {
      const status = getNotebookStatus(item.story, entry, now);
      const li = createEl("li", "notebook-item");
      const btn = createEl("button", status.due ? "notebook-row is-due" : "notebook-row");
      btn.type = "button";
      btn.dataset.story = item.story;
      btn.append(
        createEl("span", "notebook-row-ability", item.ability),
        createEl("span", "notebook-row-status", status.label)
      );
      btn.addEventListener("click", () => {
        openRecall(item.story);
      });
      if (focusedStory && item.story === focusedStory) {
        rowBtnToFocus = btn;
      }
      li.appendChild(btn);
      notebookListEl.appendChild(li);
    });

    if (rowBtnToFocus && !menuViewEl.hidden && !menuViewEl.inert && recallOverlayEl.hidden) {
      focusNoScroll(rowBtnToFocus);
    }
  }

  function openRecall(story) {
    if (isOpeningStory || activeFrame || !NOTEBOOK_BY_STORY.has(story)) return;
    activeRecallStoryId = story;

    menuViewEl.inert = true;
    menuViewEl.setAttribute("inert", "");
    menuViewEl.setAttribute("aria-hidden", "true");
    recallOverlayEl.hidden = false;

    renderRecallStep1(NOTEBOOK_BY_STORY.get(story));
  }

  function renderRecallStep1(item) {
    recallCloseTopBtn.hidden = false;
    recallBodyEl.textContent = "";

    const content = createEl("div", "recall-content");
    const kicker = createEl("p", "recall-kicker", "이럴 때 뭐라고 할까요?");
    const heading = createEl("h2", "recall-main", item.prompt);
    heading.id = "recall-heading";
    heading.tabIndex = -1;
    const guide = createEl("p", "recall-guide", "소리 내어 말해도, 속으로 떠올려도 좋아요.");
    content.append(kicker, heading, guide);

    const actions = createEl("div", "recall-actions");
    const recalledBtn = createEl("button", "btn btn-primary", "떠올렸어요");
    recalledBtn.type = "button";
    recalledBtn.addEventListener("click", () => {
      if (recallOverlayEl.hidden || activeRecallStoryId !== item.story) return;
      renderRecallStep2(item);
    });

    const showAnswerBtn = createEl("button", "btn btn-secondary", "말을 보여 주세요");
    showAnswerBtn.type = "button";
    showAnswerBtn.addEventListener("click", () => {
      if (recallOverlayEl.hidden || activeRecallStoryId !== item.story) return;
      renderRecallStep3(item, false);
    });

    actions.append(recalledBtn, showAnswerBtn);
    recallBodyEl.append(content, actions);
    focusNoScroll(heading);
  }

  function renderRecallStep2(item) {
    recallCloseTopBtn.hidden = false;
    recallBodyEl.textContent = "";

    const content = createEl("div", "recall-content");
    const heading = createEl("h2", "recall-main is-answer", item.answer);
    heading.id = "recall-heading";
    heading.tabIndex = -1;
    const question = createEl("p", "recall-question", "비슷하게 떠올렸나요?");
    content.append(heading, question);

    const actions = createEl("div", "recall-actions");
    const yesBtn = createEl("button", "btn btn-primary", "네, 혼자 떠올렸어요");
    yesBtn.type = "button";
    yesBtn.addEventListener("click", () => {
      if (recallOverlayEl.hidden || activeRecallStoryId !== item.story) return;
      if (!recordRecalled(item.story)) return;
      renderRecallStep3(item, true);
    });

    const diffBtn = createEl("button", "btn btn-secondary", "조금 달랐어요");
    diffBtn.type = "button";
    diffBtn.addEventListener("click", () => {
      if (recallOverlayEl.hidden || activeRecallStoryId !== item.story) return;
      renderRecallStep3(item, false);
    });

    actions.append(yesBtn, diffBtn);
    recallBodyEl.append(content, actions);
    focusNoScroll(heading);
  }

  function renderRecallStep3(item, recalled) {
    recallCloseTopBtn.hidden = true;
    recallBodyEl.textContent = "";

    const content = createEl("div", "recall-content");
    const heading = createEl(
      "h2",
      recalled ? "recall-main" : "recall-main is-answer",
      recalled ? "이번엔 혼자 떠올렸어요. 필요할 때 꺼낼 말이 하나 생겼어요." : item.answer
    );
    heading.id = "recall-heading";
    heading.tabIndex = -1;
    content.appendChild(heading);

    if (!recalled) {
      content.appendChild(
        createEl("p", "recall-result", "괜찮아요. 한 번 더 본 만큼 다음에는 더 빨리 떠오를 거예요.")
      );
    }

    const actions = createEl("div", "recall-actions");
    const closeBtn = createEl("button", "recall-close-end", "닫기");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", closeRecall);
    actions.appendChild(closeBtn);

    recallBodyEl.append(content, actions);
    focusNoScroll(heading);
  }

  function closeRecall() {
    const storyToFocus = activeRecallStoryId;
    activeRecallStoryId = null;

    recallOverlayEl.hidden = true;
    recallBodyEl.textContent = "";
    menuViewEl.inert = false;
    menuViewEl.removeAttribute("inert");
    menuViewEl.removeAttribute("aria-hidden");

    renderNotebook();

    const targetBtn =
      (storyToFocus && notebookListEl.querySelector(`button[data-story="${storyToFocus}"]`)) ||
      notebookListEl.querySelector("button[data-story]");
    if (targetBtn) {
      focusNoScroll(targetBtn);
    } else {
      notebookHeadingEl.tabIndex = -1;
      focusNoScroll(notebookHeadingEl);
    }
  }

  function initFolderStackOffsets() {
    const dummyCount = dummyFolders.length;
    const readyCount = readyFolders.length;

    dummyFolders.forEach((folderEl, idx) => {
      const stackPos = dummyCount - 1 - idx;
      folderEl.style.zIndex = String(stackPos + 1);
      folderEl.style.setProperty("--stack-offset", `${stackPos * STACK_STEP_PX}px`);
    });

    readyFolders.forEach((folder, idx) => {
      const stackPos = readyCount - 1 - idx;
      folder.el.style.setProperty(
        "--stack-offset",
        `${BACK_ROW_OFFSET_PX + stackPos * STACK_STEP_PX}px`
      );
    });
  }

  function updateFolderStack() {
    const dummyCount = dummyFolders.length;
    const order = readyFolders
      .map((_, i) => i)
      .filter((i) => i !== activeFolderIndex)
      .concat(activeFolderIndex);

    order.forEach((folderIdx, orderPos) => {
      const folder = readyFolders[folderIdx];
      if (!folder) return;
      const stackPos = dummyCount + orderPos;
      const isFront = folderIdx === activeFolderIndex;
      folder.el.style.zIndex = String(stackPos + 1);
      folder.el.classList.toggle("is-active", isFront);
      folder.tabBtn.setAttribute("aria-pressed", isFront ? "true" : "false");
      folder.bodyEl.inert = !isFront;
      if (isFront) {
        folder.bodyEl.removeAttribute("inert");
        folder.bodyEl.removeAttribute("aria-hidden");
      } else {
        folder.bodyEl.setAttribute("inert", "");
        folder.bodyEl.setAttribute("aria-hidden", "true");
      }
    });
  }

  function clearPullState() {
    if (pullTimer !== null) {
      window.clearTimeout(pullTimer);
      pullTimer = null;
    }
    if (pullCleanup) {
      pullCleanup();
      pullCleanup = null;
    }
    readyFolders.forEach((folder) => {
      folder.el.classList.remove("is-pulling");
    });
  }

  function selectFolder(index) {
    if (isOpeningStory || activeFrame || !recallOverlayEl.hidden) return;
    if (index === activeFolderIndex || !readyFolders[index]) return;

    activeFolderIndex = index;
    updateFolderStack();
    clearPullState();

    if (isReducedMotion()) return;

    const folder = readyFolders[index];
    const target = folder.el;
    const animTarget = folder.printWrap;
    void target.offsetWidth;
    target.classList.add("is-pulling");

    const onEnd = (event) => {
      if (event.target !== animTarget) return;
      clearPullState();
    };
    animTarget.addEventListener("animationend", onEnd);
    pullCleanup = () => {
      animTarget.removeEventListener("animationend", onEnd);
    };
    pullTimer = window.setTimeout(() => {
      clearPullState();
    }, 340);
  }

  function triggerOpenStory(item, folderEl, openBtn) {
    if (isOpeningStory || activeFrame || !recallOverlayEl.hidden || !item || !item.src) return;
    isOpeningStory = true;

    if (isReducedMotion()) {
      openStory(item, openBtn);
      isOpeningStory = false;
      return;
    }

    clearPullState();
    folderEl.classList.add("is-flipping");

    flipTimer = window.setTimeout(() => {
      flipTimer = null;
      openStory(item, openBtn);
      folderEl.classList.remove("is-flipping");
      isOpeningStory = false;
    }, 500);
  }

  function createReadyButton(item, readyIdx) {
    const layout = FRONT_TAB_LAYOUT[readyIdx] || { left: "0%", width: "16%" };
    const folderEl = createEl("div", "folder-item story-card");
    folderEl.style.setProperty("--folder-color", item.color || "#c39a5a");
    folderEl.style.setProperty("--tab-left", layout.left);
    folderEl.style.setProperty("--tab-width", layout.width);

    const tabLabel = item.tab || item.title;
    const tabBtn = createEl("button", "folder-tab", tabLabel);
    tabBtn.type = "button";
    tabBtn.setAttribute(
      "aria-label",
      item.situation ? `${tabLabel}, ${item.situation}` : tabLabel
    );
    tabBtn.setAttribute("aria-pressed", "false");
    tabBtn.addEventListener("click", () => {
      selectFolder(readyIdx);
    });

    const bodyEl = createEl("div", "folder-body story-card-body");
    const spineEl = createEl("div", "folder-spine story-card-scrim");
    spineEl.setAttribute("aria-hidden", "true");
    const tieSvg = createSvgFromMarkup(FOLDER_TIE_SVG);
    bodyEl.append(spineEl, tieSvg);

    const printWrap = createEl("div", "folder-print-wrap");
    const printEl = createEl("div", "folder-print");
    if (item.image) {
      const img = createEl("img", "folder-photo story-card-img");
      img.src = item.image;
      img.alt = "";
      img.style.objectPosition = item.pos || "50% 40%";
      printEl.appendChild(img);
    }
    const clipSvg = createSvgFromMarkup(FOLDER_CLIP_SVG);
    printWrap.append(printEl, clipSvg);

    const situationEl = createEl("h2", "folder-situation story-card-situation", item.situation);

    const openBtn = createEl("button", "story-open");
    openBtn.type = "button";
    openBtn.appendChild(createEl("span", "story-open-label", "기록 펼치기"));
    if (item.title) {
      openBtn.appendChild(createEl("span", "story-open-title story-card-title", item.title));
    }
    openBtn.addEventListener("click", () => {
      triggerOpenStory(item, folderEl, openBtn);
    });

    bodyEl.append(printWrap, situationEl, openBtn);
    folderEl.append(tabBtn, bodyEl);

    readyFolders.push({ el: folderEl, tabBtn, bodyEl, printWrap, openBtn });
    return folderEl;
  }

  function createDummyFolder(item, dummyIdx) {
    const layout = BACK_TAB_LAYOUT[dummyIdx] || { left: "6%", width: "40%" };
    const folderEl = createEl("div", "folder-item is-dummy");
    folderEl.style.setProperty("--tab-left", layout.left);
    folderEl.style.setProperty("--tab-width", layout.width);

    const tabBtn = createEl("button", "folder-tab is-dummy", item.title);
    tabBtn.type = "button";
    tabBtn.disabled = true;

    const bodyEl = createEl("div", "folder-body is-dummy");
    bodyEl.setAttribute("aria-hidden", "true");

    folderEl.append(tabBtn, bodyEl);
    dummyFolders.push(folderEl);
    return folderEl;
  }

  function createSoonButton(item) {
    const btn = createEl("button", "soon-card");
    btn.type = "button";
    btn.disabled = true;

    btn.append(
      createEl("span", "soon-card-situation", item.situation),
      createEl("span", "soon-card-status", "준비 중")
    );

    return btn;
  }

  function renderMenu() {
    let readyIdx = 0;
    let dummyIdx = 0;
    let soonCount = 0;

    SITUATIONS.forEach((item) => {
      if (item.src) {
        readyListEl.appendChild(createReadyButton(item, readyIdx));
        readyIdx += 1;
      } else if (item.dummy) {
        readyListEl.appendChild(createDummyFolder(item, dummyIdx));
        dummyIdx += 1;
      } else {
        soonGridEl.appendChild(createSoonButton(item));
        soonCount += 1;
      }
    });

    initFolderStackOffsets();

    if (readyFolders.length > 0) {
      activeFolderIndex = Math.min(activeFolderIndex, readyFolders.length - 1);
      updateFolderStack();
    }

    soonSectionEl.hidden = soonCount === 0;
  }

  function openStory(item, triggerBtn) {
    if (activeFrame || !recallOverlayEl.hidden || !item || !item.src) return;

    justLearnedStoryId = null;
    savedScrollTop = menuViewEl.scrollTop;
    lastTriggerBtn = triggerBtn;
    activeStoryId = item.id;

    menuViewEl.hidden = true;
    menuViewEl.inert = true;
    menuViewEl.setAttribute("inert", "");

    const iframe = document.createElement("iframe");
    iframe.className = "story-frame";
    iframe.name = STORY_FRAME_NAME;
    iframe.title = item.title || item.situation;
    iframe.setAttribute("allow", "autoplay");
    iframe.tabIndex = -1;

    activeFrame = iframe;

    iframe.addEventListener("load", () => {
      if (activeFrame !== iframe || !iframe.isConnected) return;
      focusNoScroll(iframe);
    });

    iframe.src = item.src;
    phoneShellEl.appendChild(iframe);
  }

  function closeStory() {
    if (flipTimer !== null) {
      window.clearTimeout(flipTimer);
      flipTimer = null;
    }
    clearPullState();
    isOpeningStory = false;
    readyFolders.forEach((folder) => {
      folder.el.classList.remove("is-flipping");
    });

    const frame = activeFrame;
    activeFrame = null;
    activeStoryId = null;

    if (frame && frame.parentNode) {
      frame.parentNode.removeChild(frame);
    }

    menuViewEl.hidden = false;
    menuViewEl.inert = false;
    menuViewEl.removeAttribute("inert");
    renderNotebook();

    const btnToFocus = lastTriggerBtn;
    lastTriggerBtn = null;

    if (justLearnedStoryId) {
      const newRowBtn = notebookListEl.querySelector(`button[data-story="${justLearnedStoryId}"]`);
      menuViewEl.scrollTop = savedScrollTop;
      const reducedMotion = Boolean(
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
      );
      if (typeof notebookSectionEl.scrollIntoView === "function") {
        notebookSectionEl.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "center"
        });
      }
      focusNoScroll(newRowBtn);
      return;
    }

    menuViewEl.scrollTop = savedScrollTop;
    if (btnToFocus && btnToFocus.isConnected) {
      focusNoScroll(btnToFocus);
      menuViewEl.scrollTop = savedScrollTop;
    }
  }

  recallCloseTopBtn.addEventListener("click", closeRecall);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !recallOverlayEl.hidden) {
      event.preventDefault();
      closeRecall();
    }
  });

  window.addEventListener("message", (event) => {
    if (!activeFrame || !activeFrame.contentWindow) return;
    if (event.source !== activeFrame.contentWindow) return;
    if (event.data === MENU_MESSAGE) {
      closeStory();
      return;
    }
    if (
      event.data &&
      typeof event.data === "object" &&
      event.data.type === LEARNED_MESSAGE_TYPE &&
      typeof event.data.story === "string" &&
      event.data.story === activeStoryId
    ) {
      recordLearned(event.data.story);
    }
  });

  function refreshOnReturn() {
    syncFromStorage();
    if (!recallOverlayEl.hidden) return;
    renderNotebook();
  }

  window.addEventListener("storage", (event) => {
    if (event.key !== NOTEBOOK_STORAGE_KEY && event.key !== null) return;
    if (event.storageArea) {
      try {
        if (event.storageArea !== window.localStorage) return;
      } catch (e) {
        return;
      }
    }
    if (!syncFromStorage()) return;
    if (!recallOverlayEl.hidden) return;
    renderNotebook();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    refreshOnReturn();
  });

  window.addEventListener("pageshow", () => {
    refreshOnReturn();
  });

  syncFromStorage();
  renderMenu();
  renderNotebook();
})();

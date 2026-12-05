/* ============================================================
   全局事件：点击动作分发、浏览器后退与手势拦截
   ============================================================ */

/* ------------------------------------------------ events */
function renderAndResetScroll() {
  render();
  const sc = $(".scroll");
  if (sc) sc.scrollTop = 0;
}
/* 喇叭按钮点击抖动反馈（支持连续点击立即重放；用 rAF 避免长列表同步回流卡顿） */
function shakeBtn(el) {
  if (!el) return;
  if (el._shakeTimer) clearTimeout(el._shakeTimer);
  if (el._shakeRaf) cancelAnimationFrame(el._shakeRaf);
  el.classList.remove("is-shaking");
  el._shakeRaf = requestAnimationFrame(() => {
    el._shakeRaf = 0;
    el.classList.add("is-shaking");
    el._shakeTimer = setTimeout(() => {
      el.classList.remove("is-shaking");
      el._shakeTimer = null;
    }, 600);
  });
}

/* 家长角长按 + 浮空岛左右滑动 + 营地脚印彩蛋：合并为统一 pointer 监听 */
let parentGateTimer = null;
let parentGateHit = null;
let parentGateOpenAt = 0;
let _imTouchX = null;

function clearParentGate() {
  clearTimeout(parentGateTimer);
  parentGateTimer = null;
  parentGateHit = null;
}

document.addEventListener("pointerdown", (e) => {
  const target = e.target;
  if (!target || !target.closest) return;

  /* 0. 词汇/朗读按钮按下瞬间提前预拉取该词语音，抢跑 click 前的 ~100ms 窗口 */
  const speakEl = target.closest('[data-action="speak-word"], [data-action="speak-text"]');
  if (speakEl && typeof preloadVoice === "function") {
    const txt = speakEl.dataset.word || speakEl.dataset.text;
    if (txt) preloadVoice(txt);
  }

  /* 1. 家长角：右上角钥匙需长按 1.5 秒才进入，避免幼儿误触 */
  const gate = target.closest('[data-action="parent-gate"]');
  if (gate) {
    parentGateHit = gate;
    clearTimeout(parentGateTimer);
    parentGateTimer = setTimeout(() => {
      if (!parentGateHit) return;
      parentGateHit.dataset.gateOpen = "1";
      parentGateOpenAt = Date.now();
      sfx("tap");
      go("profile");
    }, 1500);
    return;
  }

  /* 2. 浮空岛舞台手势：支持在 iPad / 手机上左右滑动切换主题岛 */
  if (target.closest(".im-stage") && !target.closest(".im-nav-btn")) {
    _imTouchX = e.clientX;
    return;
  }

  /* 3. 全屏恐龙营地空白区域点击彩蛋：指尖绽放恐龙小脚印波纹（0.8s 淡出） */
  if (!target.closest("button, a, .bc-sign-board, .overlay") && target.closest(".basecamp-screen")) {
    const paw = document.createElement("span");
    paw.className = "dino-paw-ripple";
    paw.style.left = `${e.clientX}px`;
    paw.style.top = `${e.clientY}px`;
    paw.style.setProperty("--pr", `${Math.round(Math.random() * 44 - 22)}deg`);
    paw.innerHTML = `<svg viewBox="0 0 40 40" fill="none"><g fill="#8C6232" opacity=".55"><ellipse cx="20" cy="25" rx="8.5" ry="6.8"/><circle cx="11" cy="14" r="3.4"/><circle cx="20" cy="10.5" r="3.6"/><circle cx="29" cy="14" r="3.4"/></g></svg>`;
    document.body.appendChild(paw);
    setTimeout(() => paw.remove(), 820);
  }
}, { passive: true });

document.addEventListener("pointerup", (e) => {
  clearParentGate();
  if (_imTouchX !== null) {
    const dx = e.clientX - _imTouchX;
    _imTouchX = null;
    if (Math.abs(dx) > 48 && current === "map") shiftIsland(dx < 0 ? 1 : -1);
  }
}, { passive: true });

document.addEventListener("pointercancel", () => {
  clearParentGate();
  _imTouchX = null;
}, { passive: true });

/* 点击动作路由表（O(1) 分发，替代超长 if/else 链） */
const ACTIONS = {
  tab(el) {
    closeOverlay();
    go(el.dataset.screen, { replace: true });
    sfx("tap");
  },
  home() {
    closeOverlay();
    go("home", { replace: true });
  },
  "parent-gate"(el) {
    if (el.dataset.gateOpen === "1") { delete el.dataset.gateOpen; return; }
    toast("长按 1.5 秒进入家长角");
  },
  "nest-open"() { openNest(); sfx("tap"); },
  "claim-nest-task"(el) { if (typeof claimNestTask === "function") claimNestTask(el.dataset.id); },
  "growth-info"() { openGrowth(); sfx("tap"); },
  "open-achievements"() { openAchievements(); },
  "ach-detail"(el) {
    const a = achievementList().find((x) => x.id === el.dataset.id);
    if (a) toast(`${a.name}：${a.desc} · ${a.done ? "已点亮" : a.sub}`);
    sfx("tap");
  },
  "start-quiz"(el) {
    closeOverlay();
    /* 从单元地图卡直接开闯：先切到卡片对应的主题 */
    if (el.dataset.theme && THEME_BY_ID.get(el.dataset.theme)) {
      const next = THEME_BY_ID.get(el.dataset.theme);
      state.theme = el.dataset.theme;
      /* 单场景主题没有场景概念，清空上一个主题残留的场景，避免解锁/进度键错位 */
      if (!(next.scenes || []).some((s) => s.id === state.scene)) state.scene = "";
      save();
    }
    startQuiz(el.dataset.level);
  },
  "daily-start"() { closeOverlay(); startDailyQuiz(); },
  select(el) { selectOption(el.dataset.word, el); },
  "confirm-answer"() { confirmSelection(); },
  next() { nextQuestion(); },
  "close-quiz"() {
    /* 关闭答题页时立即中断题型提示 / 单词朗读 */
    if (typeof cancelTaskPrompt === "function") cancelTaskPrompt();
    else stopSpeak();
    settleLock = false;
    quiz = null;
    const prevTheme = state.theme;
    const prevScene = state.scene;
    go("map", { replace: true });
    /* 从带路线图的场景抽屉进入闯关 → 返回时自动重开该场景路线图 */
    if (hasSceneRoute(prevTheme, prevScene)) {
      setTimeout(() => openThemeScene(prevTheme, prevScene), 0);
    }
  },
  "speak-answer"(el) {
    /* 结果条喇叭：按题型协议朗读正确答案 */
    shakeBtn(el);
    const q = quiz && quiz.order[quiz.index];
    if (q) {
      const meta = answerMetaOf(q);
      if (meta.speakText) speak(meta.speakText);
    }
  },
  evolve() { beginEvolution(); },
  "skip-evo"() { if (window.EvoView) EvoView.finishNow(); },
  "open-ultra-pack"() { if (typeof revealUltraPackNow === "function") revealUltraPackNow(); },
  "collect-tab"(el) {
    collectTab = el.dataset.tab;
    sfx("tap");
    renderAndResetScroll();
  },
  "toggle-collect-sec"(el) {
    const sec = el.dataset.sec;
    if (!sec || typeof collectExpanded === "undefined") return;
    const sc = $(".scroll");
    const prevTop = sc ? sc.scrollTop : 0;
    collectExpanded[sec] = !collectExpanded[sec];
    sfx("tap");
    render();
    const nextSc = $(".scroll");
    if (nextSc) nextSc.scrollTop = prevTop;
  },
  "buy-bg"(el) { openBuyBg(el.dataset.id); },
  "equip-bg"(el) { equipBg(el.dataset.id); },
  "confirm-buy"() { confirmBuy(); },
  "buy-fx"(el) { openBuyFx(el.dataset.id); },
  "equip-fx"(el) { equipFx(el.dataset.id); },
  "confirm-buy-fx"() { confirmBuyFx(); },
  "pick-stage"(el) { equipStage(el.dataset.stage); },
  "pick-super"(el) {
    const skin = normalizeSuperId(el.dataset.skin);
    if (!superSkinOwned(skin)) { toast("先在图鉴里兑换这只完全体吧"); return; }
    equipSuper(skin);
  },
  "buy-super"(el) { openBuySuper(el.dataset.id || el.dataset.skin); },
  "confirm-super"() { confirmBuySuper(); },
  "pick-ultra"(el) {
    const skin = normalizeUltraId(el.dataset.skin);
    if (!ultraSkinOwned(skin)) { toast("先在图鉴里兑换这只究极体吧"); return; }
    equipUltra(skin);
  },
  "buy-ultra"(el) { openBuyUltra(el.dataset.id || el.dataset.skin); },
  "confirm-ultra"() { confirmBuyUltra(); },
  "open-ultra-dex"() {
    collectTab = "dex";
    sfx("tap");
    go("collect", { replace: true });
    requestAnimationFrame(() => {
      const sec = $("#ultra-dex-sec");
      if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  },
  "filter-word"(el) { wordsLetter = el.dataset.letter || "all"; sfx("tap"); renderAndResetScroll(); },
  "filter-word-topic"(el) { wordsTopic = el.dataset.topic || "all"; wordsLetter = "all"; sfx("tap"); renderAndResetScroll(); },
  "enlighten-toggle"() {
    /* 启蒙模式：2 选项 + 轻对话 */
    state.enlighten = !state.enlighten;
    save();
    sfx("tap");
    render();
  },
  unit(el) {
    /* 顶层单元切换：锁定单元只提示，不进入 */
    const target = UNIT_BY_ID.get(el.dataset.unit);
    if (!target) return;
    if (target.locked) { toast(`${target.name}正在筹备中，敬请期待`); return; }
    const first = themesOfUnit(target)[0];
    if (!first) { toast("这个单元还没有开放内容"); return; }
    state.unit = target.id;
    state.theme = first.id;
    save();
    sfx("tap");
    render();
  },
  "open-scene"(el) { sfx("tap"); openThemeScene(el.dataset.theme || state.theme, el.dataset.scene); },
  "route-node"(el) {
    /* 通用路线图抽屉里的关卡节点 */
    const level = Number(el.dataset.level) || 1;
    const themeId = el.dataset.theme || state.theme;
    const sceneId = el.dataset.scene || state.scene;
    const prog = sceneProgress(themeId, sceneId);
    const maxLv = levelsPerTheme(themeId);
    const curLevel = Math.min(maxLv, Math.max(1, prog.level || 1));
    const cleared = Boolean(prog.cleared && prog.cleared[level]);
    const best = (prog.stars && prog.stars[level]) || 0;
    const fullStar = window.STARS_PER_LEVEL || 5;
    if (level > curLevel) {
      toast(`先完成第 ${curLevel} 关，才能解锁这一关`);
      return;
    }
    sfx("tap");
    closeOverlay();
    /* 满星关也允许重玩：只从已解锁单词出题，不再解锁新单词 */
    startQuiz(level, {
      replay: cleared || level < curLevel,
      fromUnlocked: cleared && best >= fullStar,
    });
  },
  "route-zone"(el) {
    sfx("tap");
    if (window.RouteSheetView && RouteSheetView.focusLevel) {
      RouteSheetView.focusLevel(Number(el.dataset.from) || 1, true);
    }
  },
  "chest-claim"(el) {
    /* 🎁 旅程进度条上的里程碑宝箱：开箱即送 1 次免费转盘；按按钮上的主题领取对应进度 */
    const res = ChestManager.claimJourney(Number(el.dataset.threshold) || 0, el.dataset.theme);
    if (res.status === "locked") {
      toast(`再获得 ${res.need} 颗星就能开启这个宝箱`);
      return;
    }
    if (res.status === "done") return;
    sfx("win");
    LuckyWheel.open({ fromChest: true });
    render();
  },
  /* 🍎 动物喂食 Feed Animal */
  "fd-pick"(el) { selectOption(el.dataset.food, el); },
  settings() { openSettings({ tab: "general" }); },
  "settings-tab"(el) { sfx("tap"); openSettings({ tab: el.dataset.tab }); },
  "rw-step"(el) { SettingsRewards.step(Number(el.dataset.idx), Number(el.dataset.delta)); },
  "rw-icon-toggle"(el) { SettingsRewards.toggleIcon(Number(el.dataset.idx)); },
  "rw-icon-pick"(el) { SettingsRewards.pickIcon(Number(el.dataset.idx), el.dataset.icon); },
  "rw-add"() { SettingsRewards.add(); },
  "rw-del"(el) { SettingsRewards.remove(Number(el.dataset.idx)); },
  "rw-balance"() { SettingsRewards.balance(); },
  "rw-reset"() { SettingsRewards.reset(); },
  "rw-save"() { SettingsRewards.save(); },
  "wheel-open"() { LuckyWheel.open(); },
  "wheel-spin"() { LuckyWheel.spin(); },
  "wheel-win-ok"() { LuckyWheel.closeWinPop(); },
  /* 家长核销第一步：进入二次确认，避免宝宝误点 */
  "coupon-ask"(el) { LuckyWheel.askRedeem(Number(el.dataset.index)); },
  "coupon-cancel"() { LuckyWheel.cancelRedeem(); },
  "coupon-redeem"(el) { LuckyWheel.redeem(Number(el.dataset.index)); },
  "toggle-sound"() {
    state.sound = !state.sound;
    save();
    if (state.sound) { ensureAudio(); sfx("tap"); }
    openSettings({ tab: "general", keepScroll: true });
    toast(state.sound ? "音效已开启" : "音效已关闭");
  },
  "toggle-voice"() {
    state.voice = state.voice === "standard" ? "kids" : "standard";
    save();
    sfx("tap");
    stopSpeak();
    speak("Hello! Let's learn English together!");
    openSettings({ tab: "general", keepScroll: true });
    toast(state.voice === "kids" ? "已开启美音童声 Ana" : "已切换标准系统朗读");
  },
  "install-guide"() { openInstallGuide(); },
  "save-names"() {
    /* 家长角：宝宝昵称与恐龙名字，空值回落到默认名，全站文案同步刷新 */
    const childEl = $("#set-child-name");
    const dinoEl = $("#set-dino-name");
    const child = ((childEl && childEl.value) || "").trim().slice(0, 12) || DEFAULT_STATE.name;
    const buddy = ((dinoEl && dinoEl.value) || "").trim().slice(0, 12) || DEFAULT_STATE.dinoName;
    state.name = child;
    state.dinoName = buddy;
    save();
    sfx("tap");
    render();
    openSettings({ tab: "general", keepScroll: true });
    toast("名字已保存");
  },
  "reset-confirm"() { openResetConfirm(); },
  "confirm-reset"() {
    resetState();
    closeOverlay();
    go("home", { replace: true });
    toast("已重置演示进度");
  },
  "close-overlay"() { closeOverlay(); },
  "speak-word"(el) { speak(el.dataset.word); shakeBtn(el); },
  /* 情景对话：朗读 A 提问框里的完整句子 */
  "speak-text"(el) { speak(el.dataset.text); shakeBtn(el); },
  "open-review"() { openReview(); },
  "record-say"() { recordSay(); },
  "play-voice"() { playVoice(); },
  "poke-dino"(el) { pokeDinoInteraction(el); },
  "poke-collect-dino"() { if (typeof pokeCollectDino === "function") pokeCollectDino(); },
  "feed-home-dino"(el) { feedHomeDino(el); },
  "cheer-result-dino"(el) { if (window.ResultView) ResultView.cheerDino(el); },
  "island-prev"() { shiftIsland(-1); },
  "island-next"() { shiftIsland(1); },
  "island-jump"(el) { jumpIsland(el.dataset.idx); },
  "island-soon"(el) {
    sfx("tap");
    toast(`${el.dataset.name || "新岛屿"}正在云雾中建造，先去每日飞艇抢先体验单词吧！`);
  },
};

document.addEventListener("input", (e) => {
  const t = e.target;
  if (t && t.dataset && t.dataset.rwLabel !== undefined) {
    SettingsRewards.setLabel(Number(t.dataset.rwLabel), t.value);
  }
});

document.addEventListener("click", (e) => {
  /* 长按进门后的同一次点击可能是从旧元素冒泡来的，直接吞掉避免误触新页面 */
  if (parentGateOpenAt && Date.now() - parentGateOpenAt < 600) return;
  if (e.target.classList && e.target.classList.contains("overlay")) { closeOverlay(); return; }
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const handler = ACTIONS[el.dataset.action];
  if (handler) handler(el);
});

window.addEventListener("popstate", (e) => {
  const s = (e.state && e.state.screen) || "home";
  if (current === "quiz" && s !== "quiz") {
    if (typeof cancelTaskPrompt === "function") cancelTaskPrompt();
    settleLock = false;
    quiz = null;
  }
  if (!screenContextValid(s)) { current = s === "quiz" ? "map" : "home"; render(); return; }
  clearTimers();
  current = s;
  render();
});

document.addEventListener("gesturestart", (e) => e.preventDefault());
/* iPad / iOS Safari 防边缘上下拉动整页（橡皮筋回弹）：
   仅放行内部确实可滚动容器在边界内的正常滑动，其余区域一律拦截默认滚动 */
let _touchStartX = 0;
let _touchStartY = 0;
let _touchScroller = null;
let _touchHScroller = null;
function findScrollers(node) {
  let el = node && node.nodeType === 1 ? node : (node && node.parentElement);
  let v = null;
  let h = null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    if (!v && (style.overflowY === "auto" || style.overflowY === "scroll") && el.scrollHeight > el.clientHeight + 1) v = el;
    if (!h && (style.overflowX === "auto" || style.overflowX === "scroll") && el.scrollWidth > el.clientWidth + 1) h = el;
    if (v && h) break;
    el = el.parentElement;
  }
  return { v, h };
}
document.addEventListener("touchstart", (e) => {
  if (e.touches.length !== 1) { _touchScroller = null; _touchHScroller = null; return; }
  _touchStartX = e.touches[0].clientX;
  _touchStartY = e.touches[0].clientY;
  const sc = findScrollers(e.target);
  _touchScroller = sc.v;
  _touchHScroller = sc.h;
}, { passive: true });
document.addEventListener("touchmove", (e) => {
  if (e.touches.length !== 1) return;
  const dx = e.touches[0].clientX - _touchStartX;
  const dy = e.touches[0].clientY - _touchStartY;
  /* 轻微手指抖动（<8px）不拦截，避免触屏点击被取消 click 合成事件 */
  if (Math.hypot(dx, dy) < 8) return;
  /* 放行横向滚动容器（如主题路线图 .rs-viewport / 区域胶囊栏）的左右滑动 */
  if (_touchHScroller && Math.abs(dx) >= Math.abs(dy)) return;
  if (!_touchScroller) {
    if (e.cancelable) e.preventDefault();
    return;
  }
  const atTop = _touchScroller.scrollTop <= 0 && dy > 0;
  const atBottom = _touchScroller.scrollTop + _touchScroller.clientHeight >= _touchScroller.scrollHeight - 1 && dy < 0;
  if ((atTop || atBottom) && e.cancelable) e.preventDefault();
}, { passive: false });
/* 兜底：阻止任何图片被原生拖拽（长按图片拖出框） */
document.addEventListener("dragstart", (e) => {
  const t = e.target;
  if (t && t.tagName === "IMG") e.preventDefault();
}, true);

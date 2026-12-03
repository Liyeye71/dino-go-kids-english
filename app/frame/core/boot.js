/* ============================================================
   启动与渲染：屏幕注册、首屏渲染与 PWA 注册
   ============================================================ */

/* ------------------------------------------------ render */
/* 页面渲染表在 boot() 里装配，保证各屏幕模块都已加载 */
let SCREEN_FN = {};
function render() {
  const prevScreen = $("#view > .screen")?.dataset?.screen;
  const sameScreen = prevScreen === current;
  const prevScroll = sameScreen ? ($(".scroll")?.scrollTop || 0) : 0;
  const fn = SCREEN_FN[current] || screenHome;
  $("#view").innerHTML = fn();
  /* 同页刷新跳过 screenIn 入场动画，避免切换场景、兑换图鉴、筛选等操作整页白闪 */
  if (sameScreen) {
    const nextScreen = $("#view > .screen");
    if (nextScreen) nextScreen.style.animation = "none";
  }
  if (prevScroll > 0) {
    const sc = $(".scroll");
    if (sc) sc.scrollTop = prevScroll;
  }
  if (window.QuizView) QuizView.afterRender();
  if (current === "result" && window.ResultView) ResultView.afterRender();
  if (current === "evolution" && window.EvoView) EvoView.afterRender();
  if (current === "home") fitHomeWord();
}

/* ------------------------------------------------ boot */
function boot() {
  SCREEN_FN = {
    home: screenHome,
    map: screenMap,
    quiz: screenQuiz,
    result: screenResult,
    evolution: screenEvolution,
    collect: screenCollect,
    words: screenWords,
    profile: screenProfile,
  };
  try {
    if (!history.state || !history.state.screen) history.replaceState({ screen: "home" }, "");
    else current = history.state.screen;
  } catch (e) { current = "home"; }

  // Quiz, result and evolution screens require runtime context.
  if (!screenContextValid(current)) current = "home";
  /* 旧存档里的“图鉴”Tab 已并入收藏 → 图鉴 */
  if (current === "dex") { current = "collect"; collectTab = "dex"; }

  render();

  /* 太阳 / 月亮 / 星星 / 云随真实时间切换：跨过时段边界时刷新首页与收藏 */
  let skyAt = skyPhase();
  setInterval(() => {
    const now = skyPhase();
    if (now === skyAt) return;
    skyAt = now;
    if (current === "home" || current === "collect") render();
  }, 60000);

  // iOS install hint — only once, and only in Safari (not standalone).
  const ios = isIOSDevice();
  const standalone = isStandaloneMode();
  let seen = false;
  try { seen = localStorage.getItem("dinogo.installHint") === "1"; } catch (e) {}
  if (ios && !standalone && !seen) {
    setTimeout(() => {
      if (current !== "home") return;
      try { localStorage.setItem("dinogo.installHint", "1"); } catch (e) {}
      toast("提示：分享 → 添加到主屏幕，可全屏离线玩");
    }, 2400);
  }
}

/* PWA: cache the app for offline use when served over http(s). */
if ("serviceWorker" in navigator && !window.__DINOGO_SINGLE__ && /^https?:$/.test(location.protocol)) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

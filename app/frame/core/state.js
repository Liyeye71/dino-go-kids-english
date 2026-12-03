/* ============================================================
   应用状态：存档读写、学习记录、计时器与路由
   ============================================================ */

/* ------------------------------------------------ state */
const STORE_KEY = "dinogo.v1";
const LEGACY_STORAGE_KEYS = ["dinogo", "dinogo.wrongbank", "dinogo.dailyPoke"];
try {
  if (new URLSearchParams(location.search).get("fresh") === "1") localStorage.removeItem(STORE_KEY);
} catch (e) { /* private mode */ }

let state = loadState();
setSuperSkin(state.superSkin);
setUltraSkin(state.ultraSkin);
let current = "home";
let quiz = null;
let lastResult = null;
let evolutionInfo = null;
let timers = [];

function clearLegacyStorage() {
  try {
    LEGACY_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch (e) { /* private mode */ }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      /* 1.0 首次启动：清理旧版存档、转盘奖励与错题缓存，从零初始化并落盘 */
      clearLegacyStorage();
      const fresh = initialState();
      try { localStorage.setItem(STORE_KEY, JSON.stringify(fresh)); } catch (e2) { /* ignore */ }
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.v !== DEFAULT_STATE.v) {
      clearLegacyStorage();
      const fresh = initialState();
      try { localStorage.setItem(STORE_KEY, JSON.stringify(fresh)); } catch (e2) { /* ignore */ }
      return fresh;
    }
    const progress = { ...(parsed.progress || {}) };
    /* 主题关卡数调整时，将当前关卡号钳位到合法范围 */
    Object.entries(progress).forEach(([key, p]) => {
      if (!p || typeof p !== "object") return;
      const [tid, sid] = key.split(":");
      const theme = THEME_BY_ID.get(tid);
      if (!theme) return;
      const scene = sid && Array.isArray(theme.scenes)
        ? theme.scenes.find((sc) => sc.id === sid)
        : (Array.isArray(theme.scenes) ? theme.scenes[0] : null);
      const maxLv = (scene && scene.levelCount) || theme.levelCount || LEVELS_PER_THEME;
      if (Number(p.level) > maxLv) p.level = maxLv;
      if (p.cleared && typeof p.cleared === "object") {
        const curLv = Math.max(1, Number(p.level) || 1);
        let nextLv = curLv;
        while (nextLv < maxLv && p.cleared[nextLv]) nextLv += 1;
        if (nextLv > curLv) p.level = nextLv;
      }
    });
    const unlocked = Array.isArray(parsed.unlocked) ? parsed.unlocked : [];
    const next = {
      ...initialState(),
      ...parsed,
      v: DEFAULT_STATE.v,
      name: parsed.name || DEFAULT_STATE.name,
      dinoName: parsed.dinoName || DEFAULT_STATE.dinoName,
      stars: Number(parsed.stars) || 0,
      tasks: { ...DEFAULT_STATE.tasks, ...(parsed.tasks || {}) },
      scene: parsed.scene || DEFAULT_STATE.scene,
      progress,
      log: parsed.log || {},
      unlocked,
      words: unlocked.length,
      bgOwned: Array.isArray(parsed.bgOwned) ? parsed.bgOwned : [...DEFAULT_STATE.bgOwned],
      fx: typeof parsed.fx === "string" ? parsed.fx : DEFAULT_STATE.fx,
      fxOwned: Array.isArray(parsed.fxOwned) ? parsed.fxOwned : [...DEFAULT_STATE.fxOwned],
      superSkin: normalizeSuperId(parsed.superSkin),
      superOwned: Array.isArray(parsed.superOwned)
        ? [...new Set(parsed.superOwned.filter((id) => SUPER_DINOS.some((d) => d.id === id)))]
        : [],
      ultraSkin: normalizeUltraId(parsed.ultraSkin),
      ultraOwned: Array.isArray(parsed.ultraOwned)
        ? [...new Set(parsed.ultraOwned.filter((id) => ULTRA_DINOS.some((d) => d.id === id)))]
        : [],
      dex: Array.isArray(parsed.dex) ? parsed.dex : [...DEFAULT_STATE.dex],
      dinoLook: typeof parsed.dinoLook === "string" ? parsed.dinoLook : "",
      joinedAt: parsed.joinedAt || dateKey(),
    };
    if (!themeHasContent(THEME_BY_ID.get(next.theme))) next.theme = defaultTheme().id;
    return next;
  } catch (e) {
    return initialState();
  }
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
}
function resetState() {
  state = initialState();
  setSuperSkin(state.superSkin);
  setUltraSkin(state.ultraSkin);
  if (window.WrongBank) WrongBank.clear();
  if (window.LuckyWheel && LuckyWheel.resetRewards) LuckyWheel.resetRewards();
  lastResult = null;
  evolutionInfo = null;
  quiz = null;
  save();
}

/* ------------------------------------------------ stars */
/* 可消费的星星余额：闯关考核获得，购买背景时扣减 */
function starBalance() {
  return Math.max(0, Math.floor(Number(state.stars) || 0));
}

/* ------------------------------------------------ daily challenge */
/* 每日随机挑战：全主题共享 1 次/天，完成结算才计次，按自然日重置 */
const DAILY_CHALLENGE_LIMIT = 1;
function dailyChallengeLeft() {
  if (state.dailyDay !== dateKey()) return DAILY_CHALLENGE_LIMIT;
  return Math.max(0, DAILY_CHALLENGE_LIMIT - (Number(state.dailyCount) || 0));
}
function takeDailyChallenge() {
  if (state.dailyDay !== dateKey()) {
    state.dailyDay = dateKey();
    state.dailyCount = 0;
  }
  state.dailyCount = (Number(state.dailyCount) || 0) + 1;
}

/* ------------------------------------------------ study log */
function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function recordLevel(stars) {
  const k = dateKey();
  const rec = state.log[k] || { levels: 0, stars: 0 };
  state.log[k] = { levels: rec.levels + 1, stars: rec.stars + stars };
}

/* ------------------------------------------------ timers */
function setTimer(fn, ms) {
  const id = setTimeout(() => { timers = timers.filter((t) => t !== id); fn(); }, ms);
  timers.push(id);
  return id;
}
function clearTimers() {
  timers.forEach((t) => clearTimeout(t));
  timers = [];
}

/* 全新存档：零星星、零成长、零记录，所有主题从第 1 关开始 */
function initialState() {
  return {
    ...DEFAULT_STATE,
    tasks: { ...DEFAULT_STATE.tasks },
    progress: {},
    log: {},
    unlocked: [],
    bgOwned: [...DEFAULT_STATE.bgOwned],
    fxOwned: [...DEFAULT_STATE.fxOwned],
    superOwned: [...DEFAULT_STATE.superOwned],
    ultraOwned: [...DEFAULT_STATE.ultraOwned],
    dex: [...DEFAULT_STATE.dex],
    dinoLook: "",
    joinedAt: dateKey(),
  };
}

/* ------------------------------------------------ router */
function screenContextValid(name) {
  if (name === "quiz") return !!quiz;
  if (name === "result") return !!lastResult;
  if (name === "evolution") return !!evolutionInfo;
  return true;
}
function go(name, opts = {}) {
  if (name === current && !opts.replace && !opts.force) { render(); return; }
  clearTimers();
  current = name;
  try {
    if (opts.replace) history.replaceState({ screen: name }, "");
    else history.pushState({ screen: name }, "");
  } catch (e) { /* local file / restricted history */ }
  render();
  requestAnimationFrame(() => {
    const sc = $(".scroll");
    if (sc) sc.scrollTop = 0;
  });
}

/* ============================================================
   通用工具：DOM 查询、转义、阶段计算、格式化与背景映射
   ============================================================ */

const $ = (sel, root = document) => root.querySelector(sel);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function isIOSDevice() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function isStandaloneMode() {
  return window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
}

let _stageIndexMap = null;
function stageIndex(key) {
  if (!_stageIndexMap) _stageIndexMap = new Map(STAGES.map((s, i) => [s.key, i]));
  return _stageIndexMap.has(key) ? _stageIndexMap.get(key) : 0;
}
function stageMeta(key) { return STAGES[stageIndex(key)] || STAGES[0]; }
/* 自动进化只到完全体；究极体改为成长值达标后用星星兑换 */
function nextStage(key) {
  if (key === "super" || key === "ultra") return null;
  return STAGES[stageIndex(key) + 1] || null;
}
function stageForGrowth(growth) {
  let out = STAGES[0];
  for (const s of STAGES) {
    if (s.key === "ultra") break;
    if (growth >= s.min) out = s;
  }
  return out;
}
/* 补齐从初始形态到目标形态（含）的所有前置图鉴，避免跨级进化或直接兑换究极体遗漏中间形态 */
function dexWithStagesUpTo(dex, targetKey) {
  const valid = new Set(STAGES.map((s) => s.key));
  const set = new Set((Array.isArray(dex) ? dex : []).filter((k) => valid.has(k)));
  let maxIdx = stageIndex(targetKey);
  set.forEach((k) => {
    const idx = stageIndex(k);
    if (idx > maxIdx) maxIdx = idx;
  });
  for (let i = 0; i <= maxIdx; i++) {
    if (STAGES[i]) set.add(STAGES[i].key);
  }
  return STAGES.map((s) => s.key).filter((k) => set.has(k));
}
function highestUnlockedStageKey(s) {
  let maxIdx = stageIndex(s && s.stage);
  if (s && Array.isArray(s.ultraOwned) && s.ultraOwned.length > 0) {
    maxIdx = Math.max(maxIdx, stageIndex("ultra"));
  }
  if (s && Array.isArray(s.dex)) {
    const valid = new Set(STAGES.map((st) => st.key));
    s.dex.forEach((k) => {
      if (valid.has(k)) maxIdx = Math.max(maxIdx, stageIndex(k));
    });
  }
  return (STAGES[maxIdx] || STAGES[0]).key;
}
/* 按图鉴收录数补发背景奖励，返回本次新解锁的背景名列表 */
function grantDexBgRewards(targetState) {
  const unlockedNames = [];
  if (!targetState || !Array.isArray(targetState.dex)) return unlockedNames;
  if (!Array.isArray(targetState.bgOwned)) targetState.bgOwned = ["jungle"];
  if (targetState.dex.length >= Math.max(3, STAGES.length - 1) && !targetState.bgOwned.includes("sunset")) {
    targetState.bgOwned.push("sunset");
    unlockedNames.push("静谧湖畔");
  }
  if (targetState.dex.length >= STAGES.length && !targetState.bgOwned.includes("night")) {
    targetState.bgOwned.push("night");
    unlockedNames.push("珊瑚海湾");
  }
  return unlockedNames;
}
function superExchangeOpen() {
  return state.growth >= SUPER_MIN || (state.dex || []).includes("super");
}
function superSkinOwned(id) {
  const key = normalizeSuperId(id);
  const meta = SUPER_DINOS.find((d) => d.id === key);
  if (meta && meta.free && superExchangeOpen()) return true;
  return (state.superOwned || []).includes(key);
}
function superFormMeta(id) {
  const key = normalizeSuperId(id);
  return SUPER_DINOS.find((d) => d.id === key) || SUPER_DINOS[0];
}
function ultraBaseOwned() {
  return (state.ultraOwned || []).length > 0 || state.dex.includes("ultra");
}
function ultraSkinOwned(id) {
  const key = normalizeUltraId(id);
  return (state.ultraOwned || []).includes(key);
}
function ultraExchangeOpen() { return state.growth >= ULTRA_MIN; }
/* 当前展示的恐龙形态：允许在已解锁的任意图鉴（含低级形态）间自由切换，不影响真实成长阶段 state.stage */
function displayStage() {
  if (typeof state === "undefined" || !state) return "egg";
  const look = state.dinoLook;
  if (look && Array.isArray(state.dex) && state.dex.includes(look)) {
    if (look !== "ultra" || ultraBaseOwned()) return look;
  }
  return state.stage || "egg";
}
function ultraFormMeta(id) {
  const key = normalizeUltraId(id);
  return ULTRA_DINOS.find((d) => d.id === key) || ULTRA_DINOS[0];
}
function fmt(n) { return Number(n).toLocaleString("en-US"); }
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function bgClass(bg) { return `bg-${bgMeta(bg).cls}`; }
let _bgMetaMap = null;
function bgMeta(id) {
  if (!_bgMetaMap) _bgMetaMap = new Map(BACKGROUNDS.map((b) => [b.id, b]));
  return _bgMetaMap.get(id) || BACKGROUNDS[0];
}

/* ============================================================
   DinoGo · 恐龙英语 — 温馨小家（Home）
   已收录 32 个家居词（统一引用全局词库，插画位于 images/words/home/）
   当前保持 playable: false 锁定中，暂不接入题型与每日挑战玩法
   ============================================================ */
const HOME_WORDS = buildLibraryWords([
  /* 卧室与客厅 */
  "bed", "pillow", "blanket", "sofa", "lamp", "alarm clock", "mirror", "coat",
  "door", "window", "house", "umbrella",
  /* 厨房与餐具 */
  "fridge", "pot", "frying pan", "kettle", "microwave", "toaster",
  "bowl", "plate", "mug", "water bottle", "chopsticks", "fork", "spoon", "knife", "ladle",
  /* 清洁与卫浴 */
  "sink", "washing machine", "laundry basket", "vacuum", "trash can",
], { imgDir: "home" });

defineDinoTheme({
  id: "home",
  name: "温馨小家",
  islandName: "温馨小家",
  chip: "家居",
  unit: "basic",
  emoji: "🏠",
  cover: "./images/background/theme-home.webp",
  wordImgDir: "home",
  playable: false,
  words: HOME_WORDS,
  scenes: [],
  dialog: {
    q: "What's this at home?",
    a: "It's a {word}.",
  },
  picHint: "猜猜这是家里的什么物品",
  picPrompt: "What's this?",
  map: {
    title: "温馨小家",
    intro: "家居主题岛正在建造中，敬请期待！",
    sceneSelector: false,
    render() {
      return "";
    },
  },
});

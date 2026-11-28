/* ============================================================
   DinoGo · 恐龙英语 — 上学了（未开放主题）
   26 件文具/教室词表已就绪，仅供每日随机挑战混抽；闯关暂不开放
   ============================================================ */
/* 文具词表：插画位于 images/words/tool/，文件名由单词生成 */
const SCHOOL_WORDS = buildThemeWordList([
  ["pencil", "铅笔", "/ˈpensl/", "I draw with a pencil.", "✏️"],
  ["crayon", "蜡笔", "/ˈkreɪən/", "The crayon is red.", "🖍️"],
  ["pen", "钢笔", "/pen/", "This pen is blue.", "🖊️"],
  ["marker", "马克笔", "/ˈmɑːkə(r)/", "I write with a marker.", "🖊️"],
  ["scissors", "剪刀", "/ˈsɪzəz/", "Cut the paper with scissors.", "✂️"],
  ["glue", "胶水", "/ɡluː/", "I use glue to stick the paper.", "🧴"],
  ["notebook", "笔记本", "/ˈnəʊtbʊk/", "Write it in your notebook.", "📓"],
  ["book", "书", "/bʊk/", "This book is fun.", "📘"],
  ["eraser", "橡皮", "/ɪˈreɪzə(r)/", "The eraser is small.", "🧽"],
  ["ruler", "尺子", "/ˈruːlə(r)/", "The ruler is long.", "📏"],
  ["backpack", "书包", "/ˈbækpæk/", "My backpack is heavy.", "🎒"],
  ["paint palette", "调色盘", "/peɪnt ˈpælət/", "Mix the colors on the paint palette.", "🎨"],
  ["globe", "地球仪", "/ɡləʊb/", "The globe shows the world.", "🌍"],
  ["pencil case", "铅笔盒", "/ˈpensl keɪs/", "My pencil case is blue.", "✏️"],
  ["water bottle", "水壶", "/ˈwɔːtə ˈbɒtl/", "I drink water from my water bottle.", "🥤"],
  ["alarm clock", "闹钟", "/əˈlɑːm klɒk/", "The alarm clock rings in the morning.", "⏰"],
  ["bell", "铃铛", "/bel/", "The school bell rings.", "🔔"],
  ["blackboard", "黑板", "/ˈblækbɔːd/", "The teacher writes on the blackboard.", "📋"],
  ["desk", "书桌", "/desk/", "My desk is clean.", "🪑"],
  ["chair", "椅子", "/tʃeə(r)/", "Sit on the chair.", "💺"],
  ["lamp", "台灯", "/læmp/", "Turn on the lamp.", "💡"],
  ["glasses", "眼镜", "/ˈɡlɑːsɪz/", "I wear glasses to read.", "👓"],
], "tool");

/* 校园动作动词 6 个：开启「动作猜猜」题型，插画位于 images/words/action/school-<word>.webp */
const SCHOOL_ACTION_WORDS = [
  { word: "read", actor: "🦖", motion: "sit", zh: "读", phon: "/riːd/", example: "I read a picture book.", emoji: "📖" },
  { word: "write", actor: "🦖", motion: "sit", zh: "写", phon: "/raɪt/", example: "I write in my notebook.", emoji: "✍️" },
  { word: "draw", actor: "🦖", motion: "dance", zh: "画画", phon: "/drɔː/", example: "I draw a rainbow with crayons.", emoji: "🎨" },
  { word: "cut", actor: "🦖", motion: "sit", zh: "剪", phon: "/kʌt/", example: "I cut the paper with scissors.", emoji: "✂️" },
  { word: "study", actor: "🦖", motion: "sit", zh: "学习", phon: "/ˈstʌdi/", example: "I study hard at school.", emoji: "💡" },
  { word: "count", actor: "🦖", motion: "stand", zh: "数数", phon: "/kaʊnt/", example: "Let's count the wooden blocks.", emoji: "🔢" },
].map((w) => ({
  ...w,
  category: "verb",
  assetKey: `school-${w.word}`,
  img: `images/words/action/school-${w.word}.webp`,
}));

/* 校园人物词表（引用 library.js 已有语音）：插画位于 images/words/people/ */
const SCHOOL_PEOPLE_WORDS = buildThemeWordList([
  ["teacher", "老师", "/ˈtiːtʃə(r)/", "My teacher is kind.", "👩‍🏫"],
  ["student", "学生", "/ˈstjuːdnt/", "I am a student.", "🧑‍🎓"],
  ["classmate", "同学", "/ˈklɑːsmeɪt/", "She is my classmate.", "🧑‍🎓"],
  ["friend", "朋友", "/frend/", "She is my friend.", "🤝"],
  ["boy", "男孩", "/bɔɪ/", "The boy likes soccer.", "👦"],
  ["girl", "女孩", "/ɡɜːl/", "The girl loves cats.", "👧"],
], "people").map((w) => ({
  ...w,
  isPerson: true,
  picHint: "猜猜这是谁",
  picPrompt: "Who is this?",
}));

/* 校园情景线索库：丰富「上学了」情景对话（人物角色问答 + 文具用途问答） */
const SCHOOL_SCENE_CLUES = {
  teacher: { ask: "Who helps us learn in the classroom?", reply: "It's the ___.", answer: "It's the teacher.", zh: "在教室教我们学习的是老师。" },
  student: { ask: "Who carries a backpack and learns at school?", reply: "It's a ___.", answer: "It's a student.", zh: "背着书包来上学的是学生。" },
  classmate: { ask: "Who sits beside you and studies together in class?", reply: "It's my ___.", answer: "It's my classmate.", zh: "在班里一起学习的是同学。" },
  friend: { ask: "Who plays games and shares toys with you?", reply: "It's my ___.", answer: "It's my friend.", zh: "一起玩耍分享的是好朋友。" },
  pencil: { ask: "Which school thing do we use to write and draw?", reply: "We use a ___.", answer: "We use a pencil.", zh: "我们用铅笔写字和画画。" },
  crayon: { ask: "Which school thing do we use to color a rainbow?", reply: "We use a ___.", answer: "We use a crayon.", zh: "我们用蜡笔给彩虹涂色。" },
  scissors: { ask: "Which school thing do we use to cut paper?", reply: "We use ___.", answer: "We use scissors.", zh: "我们用剪刀剪纸。" },
  glue: { ask: "Which school thing do we use to stick paper together?", reply: "We use ___.", answer: "We use glue.", zh: "我们用胶水粘纸。" },
  eraser: { ask: "Which school thing cleans a pencil mistake?", reply: "It's an ___.", answer: "It's an eraser.", zh: "橡皮可以擦掉铅笔字。" },
  ruler: { ask: "Which school thing helps us draw a straight line?", reply: "It's a ___.", answer: "It's a ruler.", zh: "尺子可以帮我们画直线。" },
  backpack: { ask: "What do we wear on our back to carry books to school?", reply: "It's a ___.", answer: "It's a backpack.", zh: "背着书本去上学用的是书包。" },
  globe: { ask: "Which classroom thing shows the whole world?", reply: "It's a ___.", answer: "It's a globe.", zh: "地球仪可以展示整个世界。" },
  "alarm clock": { ask: "What rings in the morning to wake you up for school?", reply: "It's an ___.", answer: "It's an alarm clock.", zh: "早上叫我们起床的是闹钟。" },
  "water bottle": { ask: "What do you drink water from at school?", reply: "It's a ___.", answer: "It's a water bottle.", zh: "在学校喝水用的是水壶。" },
  blackboard: { ask: "Where does the teacher write in the classroom?", reply: "On the ___.", answer: "On the blackboard.", zh: "老师在教室的黑板上写字。" },
};

const SCHOOL_ALL_WORDS = [...SCHOOL_WORDS, ...SCHOOL_PEOPLE_WORDS, ...SCHOOL_ACTION_WORDS].map((w) => (
  SCHOOL_SCENE_CLUES[w.word] ? { ...w, sceneClue: SCHOOL_SCENE_CLUES[w.word] } : w
));

/* 关卡列表：10 关（可随词库扩充），横向绘本长卷路线图 */
const SCHOOL_CAMPUS_LEVEL_COUNT = 10;
const SCHOOL_CAMPUS_LEVELS = Array.from({ length: SCHOOL_CAMPUS_LEVEL_COUNT }, (_, i) => ({
  level: i + 1,
}));

const SCHOOL_SCENES = [
  {
    id: "campus",
    name: "上学了",
    emoji: "🎒",
    levelCount: SCHOOL_CAMPUS_LEVELS.length,
    levels: SCHOOL_CAMPUS_LEVELS,
    routeTheme: {
      style: "school",
      skyTop: "#E8F4FF",
      skyBottom: "#FEF7E5",
      hillFar: "#DCECD0",
      hillNear: "#C4DFB2",
      ground: "#E6F0D8",
      roadFill: "#FAEED6",
      roadStroke: "#CFAF7E",
      roadDash: "#DEC499",
      accent: "#E08743",
      zones: [
        { name: "书包出发", emoji: "🎒", from: 1, to: 5, deco: ["backpack", "pencil", "book", "crayon"] },
        { name: "魔法课堂", emoji: "🔔", from: 6, to: 10, deco: ["globe", "paint palette", "alarm clock", "bell"] },
      ],
    },
    words: SCHOOL_ALL_WORDS,
  },
];

/* 已开放：28 个文具/教室与动作词 + 10 关横向绘本路线图 */
defineDinoTheme({
  id: "school",
  name: "上学了",
  islandName: "上学了",
  chip: "文具单词",
  emoji: "🎒",
  cover: "./images/background/theme-school.webp",
  wordImgDir: "tool",
  useWrongBank: true,
  dialog: { q: "What's this?", a: "It's a {word}." },
  picHint: "猜猜这是什么文具",
  picPrompt: "What is this?",
  scenes: SCHOOL_SCENES,
});

/* ============================================================
   DinoGo · 恐龙英语 — 上学了
   文具/教室词 + 校园人物 + 午餐食物 + 校园动作，15 关横向绘本路线图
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

/* 午餐食物词表：插画位于 images/words/food/，文件名由单词生成
   picHint 单独覆盖，避免看图题沿用到「猜猜这是什么文具」 */
const SCHOOL_FOOD_WORDS = buildThemeWordList([
  ["apple", "苹果", "/ˈæpəl/", "I eat an apple at lunch.", "🍎"],
  ["banana", "香蕉", "/bəˈnɑːnə/", "The banana is yellow.", "🍌"],
  ["orange", "橙子", "/ˈɒrɪndʒ/", "This orange is sweet.", "🍊"],
  ["grape", "葡萄", "/ɡreɪp/", "The grape is purple.", "🍇"],
  ["strawberry", "草莓", "/ˈstrɔːbəri/", "I like this strawberry.", "🍓"],
  ["watermelon", "西瓜", "/ˈwɔːtəmelən/", "We eat watermelon in summer.", "🍉"],
  ["bread", "面包", "/bred/", "I eat bread for breakfast.", "🍞"],
  ["cake", "蛋糕", "/keɪk/", "We share a birthday cake.", "🍰"],
  ["cupcake", "纸杯蛋糕", "/ˈkʌpkeɪk/", "She has a cupcake.", "🧁"],
  ["donut", "甜甜圈", "/ˈdəʊnʌt/", "The donut is round.", "🍩"],
  ["rice", "米饭", "/raɪs/", "We have rice for lunch.", "🍚"],
  ["milk", "牛奶", "/mɪlk/", "I drink milk at lunch.", "🥛"],
  ["juice", "果汁", "/dʒuːs/", "This juice is sweet.", "🧃"],
  ["water", "水", "/ˈwɔːtə(r)/", "I drink water after running.", "💧"],
  ["hamburger", "汉堡", "/ˈhæmbɜːɡər/", "He orders a hamburger.", "🍔"],
  ["pizza", "披萨", "/ˈpiːtsə/", "We eat pizza on Friday.", "🍕"],
  ["ice-cream", "冰淇淋", "/ˌaɪs ˈkriːm/", "The ice-cream is cold.", "🍦"],
  ["carrot", "胡萝卜", "/ˈkærət/", "I eat a carrot at lunch.", "🥕"],
], "food").map((w) => ({
  ...w,
  subType: "food",
  picHint: "猜猜这是什么食物",
}));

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
  /* —— 午餐食物 —— */
  apple: { ask: "Which lunch fruit is red and crunchy?", reply: "It's an ___.", answer: "It's an apple.", zh: "午餐里红红的脆水果是苹果。" },
  banana: { ask: "Which fruit is long and yellow?", reply: "It's a ___.", answer: "It's a banana.", zh: "又长又黄的水果是香蕉。" },
  orange: { ask: "Which round fruit is orange and juicy?", reply: "It's an ___.", answer: "It's an orange.", zh: "圆圆的橙色多汁水果是橙子。" },
  grape: { ask: "Which small fruit grows in a bunch?", reply: "It's a ___.", answer: "It's a grape.", zh: "一串一串长着的小水果是葡萄。" },
  strawberry: { ask: "Which small red fruit has tiny seeds outside?", reply: "It's a ___.", answer: "It's a strawberry.", zh: "外面有小籽的红色小水果是草莓。" },
  watermelon: { ask: "Which big green fruit is red inside?", reply: "It's a ___.", answer: "It's a watermelon.", zh: "外面绿、里面红的大水果是西瓜。" },
  bread: { ask: "What soft food do we eat for breakfast?", reply: "It's ___.", answer: "It's bread.", zh: "早餐常吃的软软食物是面包。" },
  cake: { ask: "What sweet food do we eat on a birthday?", reply: "It's a ___.", answer: "It's a cake.", zh: "过生日时吃的甜甜食物是蛋糕。" },
  cupcake: { ask: "Which small cake has frosting on top?", reply: "It's a ___.", answer: "It's a cupcake.", zh: "上面有奶油的小蛋糕是纸杯蛋糕。" },
  donut: { ask: "Which round snack has a hole in the middle?", reply: "It's a ___.", answer: "It's a donut.", zh: "中间有个圆孔的圆形点心是甜甜圈。" },
  rice: { ask: "What white food do we eat with chopsticks?", reply: "It's ___.", answer: "It's rice.", zh: "用筷子吃的白色食物是米饭。" },
  milk: { ask: "What white drink is good for your bones?", reply: "It's ___.", answer: "It's milk.", zh: "对骨骼好的白色饮品是牛奶。" },
  juice: { ask: "What sweet drink comes from fruit?", reply: "It's ___.", answer: "It's juice.", zh: "用水果做成的甜饮品是果汁。" },
  water: { ask: "What clear drink do we need every day?", reply: "It's ___.", answer: "It's water.", zh: "我们每天都需要的透明饮品是水。" },
  hamburger: { ask: "Which round food has bread, meat and cheese?", reply: "It's a ___.", answer: "It's a hamburger.", zh: "夹着肉和奶酪的圆食物是汉堡。" },
  pizza: { ask: "Which round food has cheese on top?", reply: "It's a ___.", answer: "It's a pizza.", zh: "上面铺着奶酪的圆食物是披萨。" },
  "ice-cream": { ask: "What cold sweet food do we like in summer?", reply: "It's ___.", answer: "It's ice-cream.", zh: "夏天爱吃的冰冰甜甜的食物是冰淇淋。" },
  carrot: { ask: "Which long orange vegetable do rabbits like?", reply: "It's a ___.", answer: "It's a carrot.", zh: "兔子爱吃的橙色长蔬菜是胡萝卜。" },
};

/* 校园礼仪与生活好习惯词表（暂用 emoji 兜底展示，后续可逐步补插画） */
const SCHOOL_HABIT_WORD_IMGS = {
  soap: "images/words/tool/soap.webp",
  towel: "images/words/tool/towel.webp",
  lunchbox: "images/words/tool/lunchbox.webp",
  "trash bin": "images/words/tool/trash-bin.webp",
};
const SCHOOL_HABIT_WORDS = [
  ["soap", "肥皂", "/səʊp/", "Wash hands with soap.", "🧼"],
  ["towel", "毛巾", "/ˈtaʊəl/", "Dry your hands with a towel.", "🧣"],
  ["lunchbox", "饭盒", "/ˈlʌntʃbɒks/", "Open your lunchbox for lunch.", "🍱"],
  ["trash bin", "垃圾桶", "/træʃ bɪn/", "Put paper in the trash bin.", "🗑️"],
].map(([word, zh, phon, example, emoji]) => ({
  word,
  zh,
  phon,
  example,
  emoji,
  category: "noun",
  assetKey: word,
  img: SCHOOL_HABIT_WORD_IMGS[word] || "",
  picHint: "猜猜这个生活好习惯物品",
}));

const SCHOOL_HABIT_ACTION_IMGS = {
  "raise hand": "images/words/action/school-raise-hand.webp",
  "line up": "images/words/action/school-line-up.webp",
  "wash hands": "images/words/action/school-wash-hands.webp",
  "take a nap": "images/words/action/school-take-a-nap.webp",
  "wash dishes": "images/words/action/school-wash-dishes.webp",
  "tidy up": "images/words/action/school-tidy-up.webp",
};
const SCHOOL_HABIT_ACTIONS = [
  { word: "raise hand", zh: "举手", phon: "/reɪz hænd/", example: "Raise your hand to answer.", emoji: "✋", motion: "stand" },
  { word: "line up", zh: "排队", phon: "/laɪn ʌp/", example: "Line up one by one.", emoji: "👫", motion: "walk" },
  { word: "wash hands", zh: "洗手", phon: "/wɒʃ hændz/", example: "Wash your hands before lunch.", emoji: "🫧", motion: "dance" },
  { word: "take a nap", zh: "睡午觉", phon: "/teɪk ə næp/", example: "Take a nap after lunch.", emoji: "😴", motion: "sleep" },
  { word: "wash dishes", zh: "洗碗", phon: "/wɒʃ ˈdɪʃɪz/", example: "Wash the dishes after eating.", emoji: "🍽️", motion: "sit" },
  { word: "tidy up", zh: "收拾整理", phon: "/ˈtaɪdi ʌp/", example: "Tidy up your desk after class.", emoji: "🧹", motion: "dance" },
].map((w) => ({
  ...w,
  category: "verb",
  assetKey: `school-${w.word.replace(/ /g, "-")}`,
  img: SCHOOL_HABIT_ACTION_IMGS[w.word] || "",
}));

/* 课堂礼仪与生活好习惯情景对话（支持启蒙 2 选 1 图卡 + 普通 3 选 1 整句） */
const SCHOOL_LIFE_RULES = {
  "raise hand": {
    ask: "You know the answer in class! What should you do?",
    answer: "Raise my hand.",
    wrongs: ["Shout out loud.", "Take a nap."],
    zh: "上课想回答问题，要先举手。",
    shortAsk: "Answer the teacher! What do we do?",
    shortAnswer: { emoji: "✋", label: "Raise hand", zh: "举手回答", speak: "Raise my hand." },
    shortWrong: { emoji: "😴", label: "Sleep", zh: "趴着睡觉", speak: "Go to sleep." },
  },
  "line up": {
    ask: "It's time to go out of the classroom. How should we walk?",
    answer: "Line up nicely.",
    wrongs: ["Push our classmates.", "Run everywhere."],
    zh: "排好队一个个走，不推不挤。",
    shortAsk: "Walk together! What do we do?",
    shortAnswer: { emoji: "👫", label: "Line up", zh: "排好队", speak: "Line up nicely." },
    shortWrong: { emoji: "🏃", label: "Push", zh: "乱跑推挤", speak: "Run everywhere." },
  },
  "wash hands": {
    ask: "Lunch is ready! What should we do before eating?",
    answer: "Wash our hands.",
    wrongs: ["Draw on the desk.", "Jump on the chair."],
    zh: "吃午饭前要先把手洗干净。",
    shortAsk: "Before lunch! What do we do?",
    shortAnswer: { emoji: "🫧", label: "Wash hands", zh: "先洗手", speak: "Wash our hands." },
    shortWrong: { emoji: "🎨", label: "Draw", zh: "先画画", speak: "Draw a picture." },
  },
  "take a nap": {
    ask: "After lunch, it's quiet rest time. What should we do?",
    answer: "Take a nap.",
    wrongs: ["Ring the bell loud.", "Run around the room."],
    zh: "午饭后安静地睡个午觉，下午更有精神。",
    shortAsk: "Nap time! What do we do?",
    shortAnswer: { emoji: "😴", label: "Take a nap", zh: "睡午觉", speak: "Take a nap." },
    shortWrong: { emoji: "🔔", label: "Make noise", zh: "大声吵闹", speak: "Make noise." },
  },
  "wash dishes": {
    ask: "We finished our meal! How can we help keep things clean?",
    answer: "Wash the dishes.",
    wrongs: ["Leave food on the floor.", "Hide the bowl."],
    zh: "吃完饭把碗洗干净，养成爱清洁的好习惯。",
    shortAsk: "After eating! How do we help?",
    shortAnswer: { emoji: "🍽️", label: "Wash dishes", zh: "洗碗收拾", speak: "Wash the dishes." },
    shortWrong: { emoji: "🙈", label: "Leave a mess", zh: "乱丢不管", speak: "Leave a mess." },
  },
  "tidy up": {
    ask: "Class is over and books are everywhere. What should we do?",
    answer: "Tidy up the desk.",
    wrongs: ["Throw books away.", "Leave them on the floor."],
    zh: "下课或玩完后要把书桌收拾整齐。",
    shortAsk: "Class is over! What do we do?",
    shortAnswer: { emoji: "🧹", label: "Tidy up", zh: "收拾整理", speak: "Tidy up the desk." },
    shortWrong: { emoji: "💥", label: "Throw books", zh: "乱扔书本", speak: "Throw books." },
  },
  soap: {
    ask: "Your hands are dirty after painting. What helps wash them clean?",
    answer: "Use soap and water.",
    wrongs: ["Use a crayon.", "Use glue."],
    zh: "画完画手脏了，要用肥皂和水洗干净。",
    shortAsk: "Hands are dirty! What do we use?",
    shortAnswer: { emoji: "🧼", label: "Soap", zh: "用肥皂", speak: "Use soap and water." },
    shortWrong: { emoji: "🖍️", label: "Crayon", zh: "用蜡笔", speak: "Use a crayon." },
  },
  towel: {
    ask: "You just washed your hands. What do you use to dry them?",
    answer: "Dry them with a towel.",
    wrongs: ["Wipe them on a book.", "Shake water on friends."],
    zh: "洗完手要用毛巾把手擦干。",
    shortAsk: "Hands are wet! What do we use?",
    shortAnswer: { emoji: "🧣", label: "Towel", zh: "毛巾擦干", speak: "Dry with a towel." },
    shortWrong: { emoji: "📘", label: "Book", zh: "擦在书上", speak: "Use a book." },
  },
  lunchbox: {
    ask: "It's lunch time! Where is your yummy school meal?",
    answer: "In my lunchbox.",
    wrongs: ["In my pencil case.", "In the trash bin."],
    zh: "美味的午餐装在饭盒里。",
    shortAsk: "Lunch time! Where is our food?",
    shortAnswer: { emoji: "🍱", label: "Lunchbox", zh: "在饭盒里", speak: "In my lunchbox." },
    shortWrong: { emoji: "✏️", label: "Pencil case", zh: "在铅笔盒里", speak: "In my pencil case." },
  },
  "trash bin": {
    ask: "You finished cutting paper and have scraps. Where do they go?",
    answer: "Put them in the trash bin.",
    wrongs: ["Drop them on the floor.", "Put them in the lunchbox."],
    zh: "剪纸剩下的碎纸屑要放进垃圾桶。",
    shortAsk: "Paper trash! Where does it go?",
    shortAnswer: { emoji: "🗑️", label: "Trash bin", zh: "扔垃圾桶", speak: "In the trash bin." },
    shortWrong: { emoji: "🪑", label: "On the floor", zh: "丢在地上", speak: "On the floor." },
  },
};

/* 从全局词库 DINO_WORD_LIBRARY 扩充校园高频词（自带音标、例句与离线 Ana 语音） */
const SCHOOL_LIB_PLACES = buildLibraryWords(
  ["classroom", "school", "library", "playground", "gym", "bathroom"],
  { subType: "place", picHint: "猜猜这是校园里的哪里" }
);
const SCHOOL_LIB_THINGS = buildLibraryWords(
  ["storybook", "computer", "picture", "shelf", "window", "door", "football", "kite"],
  {
    picHint: "猜猜这是什么校园物品",
    imgMap: {
      window: "images/words/home/window.webp",
      door: "images/words/home/door.webp",
    },
  }
);
const SCHOOL_LIB_TABLEWARE = buildLibraryWords(
  ["plate", "spoon", "fork", "chopsticks"],
  { subType: "tableware", picHint: "猜猜这是什么餐具" }
);
const SCHOOL_LIB_FOOD = buildLibraryWords(
  ["noodles", "egg", "sandwich", "dumpling", "soup", "salad", "pear", "tomato"],
  {
    subType: "food",
    picHint: "猜猜这是什么食物",
    imgMap: {
      pear: "images/words/food/pear.webp",
      noodles: "images/words/food/noodles.webp",
    },
  }
);
const SCHOOL_LIB_ACTIONS = buildLibraryWords(
  ["learn", "listen", "think", "paint", "fold", "show", "clean", "sweep", "wash", "share", "help", "thank"],
  {
    category: "verb",
    imgMap: { clean: "images/words/action/school-clean.webp" },
  }
).map((w) => (w.word === "clean" ? { ...w, zh: "打扫", motion: "dance" } : w));

const SCHOOL_ALL_WORDS = [
  ...SCHOOL_WORDS,
  ...SCHOOL_LIB_THINGS,
  ...SCHOOL_LIB_PLACES,
  ...SCHOOL_LIB_TABLEWARE,
  ...SCHOOL_PEOPLE_WORDS,
  ...SCHOOL_FOOD_WORDS,
  ...SCHOOL_LIB_FOOD,
  ...SCHOOL_ACTION_WORDS,
  ...SCHOOL_LIB_ACTIONS,
  ...SCHOOL_HABIT_WORDS,
  ...SCHOOL_HABIT_ACTIONS,
].map((w) => ({
  ...w,
  ...(SCHOOL_SCENE_CLUES[w.word] ? { sceneClue: SCHOOL_SCENE_CLUES[w.word] } : {}),
  ...(SCHOOL_LIFE_RULES[w.word] ? { lifeRule: SCHOOL_LIFE_RULES[w.word] } : {}),
}));

/* 关卡列表：统一固定 16 关，横向绘本长卷路线图 */
const SCHOOL_CAMPUS_LEVEL_COUNT = 16;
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
        { name: "书包出发", emoji: "🎒", from: 1, to: 6, deco: ["backpack", "pencil", "book", "crayon"] },
        { name: "魔法课堂", emoji: "🔔", from: 7, to: 11, deco: ["globe", "paint palette", "alarm clock", "bell"] },
        { name: "午餐时间", emoji: "🍱", from: 12, to: 16, deco: ["apple", "bread", "milk", "pizza"] },
      ],
    },
    words: SCHOOL_ALL_WORDS,
  },
];

/* 已开放：46 个名词（文具/人物/午餐食物）+ 6 个动作词 + 16 关横向绘本路线图 */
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

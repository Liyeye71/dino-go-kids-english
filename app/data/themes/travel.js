 /* ============================================================
   DinoGo · 恐龙英语 — 去旅行（未开放主题）
   20 个交通词表已就绪，仅供每日随机挑战混抽；闯关暂不开放
   ============================================================ */
/* 交通词表：插画位于 images/words/transport/，文件名由单词生成 */
const TRAVEL_TRANSPORT_WORDS = buildThemeWordList([
  ["car", "小汽车", "/kɑː(r)/", "We go to the park by car.", "🚗"],
  ["bus", "公交车", "/bʌs/", "I take the bus to town.", "🚌"],
  ["school bus", "校车", "/skuːl bʌs/", "I take the school bus.", "🚌"],
  ["police car", "警车", "/pəˈliːs kɑː(r)/", "The police car is fast.", "🚓"],
  ["fire truck", "消防车", "/ˈfaɪə trʌk/", "The fire truck has a ladder.", "🚒"],
  ["ambulance", "救护车", "/ˈæmbjələns/", "The ambulance helps sick people.", "🚑"],
  ["taxi", "出租车", "/ˈtæksi/", "We take a taxi to the station.", "🚕"],
  ["jeep", "吉普车", "/dʒiːp/", "The jeep drives up the hill.", "🚙"],
  ["van", "面包车", "/væn/", "The van is white.", "🚐"],
  ["motorcycle", "摩托车", "/ˈməʊtəsaɪkl/", "He rides a motorcycle.", "🏍️"],
  ["bicycle", "自行车", "/ˈbaɪsɪkl/", "I ride my bicycle.", "🚲"],
  ["train", "火车", "/treɪn/", "The train is long.", "🚂"],
  ["bullet train", "高铁", "/ˈbʊlɪt treɪn/", "The bullet train is very fast.", "🚄"],
  ["airplane", "飞机", "/ˈeəpleɪn/", "The airplane flies high.", "✈️"],
  ["helicopter", "直升机", "/ˈhelɪkɒptə(r)/", "The helicopter flies in the sky.", "🚁"],
  ["rocket", "火箭", "/ˈrɒkɪt/", "The rocket goes to space.", "🚀"],
  ["boat", "小船", "/bəʊt/", "The boat floats on the lake.", "⛵"],
  ["tractor", "拖拉机", "/ˈtræktə(r)/", "The tractor works on the farm.", "🚜"],
  ["excavator", "挖掘机", "/ˈekskəveɪtə(r)/", "The excavator digs holes.", "🚧"],
  ["garbage truck", "垃圾车", "/ˈɡɑːbɪdʒ trʌk/", "The garbage truck comes on Monday.", "🚮"],
], "transport");

/* 旅行装备词表：复用 images/words/tool/ 下的现成插画 */
const TRAVEL_GEAR_WORDS = buildThemeWordList([
  ["suitcase", "行李箱", "/ˈsuːtkeɪs/", "Pack your clothes in the suitcase.", "🧳"],
  ["map", "地图", "/mæp/", "Look at the map to find the way.", "🗺️"],
  ["camera", "相机", "/ˈkæmrə/", "Take a photo with the camera.", "📷"],
  ["hat", "帽子", "/hæt/", "Wear a hat in the sun.", "👒"],
  ["sunglasses", "太阳镜", "/ˈsʌnɡlɑːsɪz/", "I wear sunglasses at the beach.", "🕶️"],
], "tool");

/* 旅行动作动词 6 个：开启「动作猜猜」题型，插画位于 images/words/action/travel-<word>.webp */
const TRAVEL_ACTION_WORDS = [
  { word: "drive", actor: "🦖", motion: "run", zh: "开车", phon: "/draɪv/", example: "I drive a little red car.", emoji: "🚗" },
  { word: "ride", actor: "🦖", motion: "run", zh: "骑车", phon: "/raɪd/", example: "I ride my blue bicycle.", emoji: "🚲" },
  { word: "pack", actor: "🦖", motion: "sit", zh: "打包", phon: "/pæk/", example: "I pack my yellow suitcase.", emoji: "🧳" },
  { word: "sail", actor: "🦖", motion: "swim", zh: "航行", phon: "/seɪl/", example: "We sail a boat on the sea.", emoji: "⛵" },
  { word: "camp", actor: "🦖", motion: "sit", zh: "露营", phon: "/kæmp/", example: "We camp beside the campfire.", emoji: "⛺" },
  { word: "hike", actor: "🦖", motion: "walk", zh: "徒步", phon: "/haɪk/", example: "I hike up the green hill.", emoji: "🥾" },
].map((w) => ({
  ...w,
  category: "verb",
  assetKey: `travel-${w.word}`,
  img: `images/words/action/travel-${w.word}.webp`,
}));

/* 旅途人物词表（引用 library.js 已有语音，与警车/救护车/交通工具呼应）：插画位于 images/words/people/ */
const TRAVEL_PEOPLE_WORDS = buildThemeWordList([
  ["driver", "司机", "/ˈdraɪvə(r)/", "The driver is careful.", "🚗"],
  ["policeman", "警察", "/pəˈliːsmən/", "The policeman helps people.", "👮"],
  ["doctor", "医生", "/ˈdɒktə(r)/", "The doctor helps sick people.", "👨‍⚕️"],
  ["nurse", "护士", "/nɜːs/", "The nurse is gentle.", "👩‍⚕️"],
], "people").map((w) => ({
  ...w,
  isPerson: true,
  picHint: "猜猜这是谁",
  picPrompt: "Who is this?",
}));

/* 旅途情景线索库：丰富「去旅行」情景对话（职业角色联动 + 交通工具与装备用途问答） */
const TRAVEL_SCENE_CLUES = {
  driver: { ask: "Who drives the bus carefully on the road?", reply: "It's the ___.", answer: "It's the driver.", zh: "在路上认真开车的是司机。" },
  policeman: { ask: "Who drives the police car and keeps the street safe?", reply: "It's the ___.", answer: "It's the policeman.", zh: "开警车保护街道安全的是警察。" },
  doctor: { ask: "Who helps sick people get better?", reply: "It's the ___.", answer: "It's the doctor.", zh: "帮助病人康复的是医生。" },
  nurse: { ask: "Who is gentle and takes care of sick people with the doctor?", reply: "It's the ___.", answer: "It's the nurse.", zh: "温柔照顾病人的是护士。" },
  airplane: { ask: "Which vehicle flies high in the sky?", reply: "It's an ___.", answer: "It's an airplane.", zh: "在天空高高飞翔的是飞机。" },
  rocket: { ask: "Which vehicle flies all the way into space?", reply: "It's a ___.", answer: "It's a rocket.", zh: "飞向太空的是火箭。" },
  boat: { ask: "Which vehicle sails on the lake or sea?", reply: "It's a ___.", answer: "It's a boat.", zh: "在水面上航行的是小船。" },
  train: { ask: "Which long vehicle runs on the railway track?", reply: "It's a ___.", answer: "It's a train.", zh: "在铁轨上行驶的是火车。" },
  "bullet train": { ask: "Which super fast train takes us to another city?", reply: "It's a ___.", answer: "It's a bullet train.", zh: "飞快带我们去别的城市的是高铁。" },
  "fire truck": { ask: "Which red truck has a ladder and puts out fires?", reply: "It's a ___.", answer: "It's a fire truck.", zh: "带梯子去灭火的是消防车。" },
  ambulance: { ask: "Which vehicle helps the doctor carry sick people?", reply: "It's an ___.", answer: "It's an ambulance.", zh: "帮医生护送病人的是救护车。" },
  "police car": { ask: "Which car does the policeman drive on the street?", reply: "It's a ___.", answer: "It's a police car.", zh: "警察在街上开的是警车。" },
  "school bus": { ask: "Which yellow bus takes students to school?", reply: "It's a ___.", answer: "It's a school bus.", zh: "接送学生上学的是校车。" },
  camera: { ask: "What travel gear do we use to take happy photos?", reply: "It's a ___.", answer: "It's a camera.", zh: "旅行时拍照片用的是相机。" },
  map: { ask: "What do we look at to find the right way?", reply: "It's a ___.", answer: "It's a map.", zh: "找路时要看地图。" },
  suitcase: { ask: "Where do we pack our clothes before a trip?", reply: "In a ___.", answer: "In a suitcase.", zh: "出发前把衣服装进行李箱。" },
};

/* 交通安全与出行常识词表（已有插画的词直连 webp，其余暂用 emoji 兜底） */
const TRAVEL_SAFETY_IMGS = {
  "traffic light": "images/words/transport/traffic-light.webp",
  "zebra crossing": "images/words/transport/zebra-crossing.webp",
  seatbelt: "images/words/transport/seatbelt.webp",
  helmet: "images/words/transport/helmet.webp",
  "bus stop": "images/words/transport/bus-stop.webp",
  ticket: "images/words/transport/ticket.webp",
};
const TRAVEL_SAFETY_WORDS = [
  ["traffic light", "红绿灯", "/ˈtræfɪk laɪt/", "Red means stop, green means go.", "🚦"],
  ["zebra crossing", "斑马线", "/ˈziːbrə ˈkrɒsɪŋ/", "Walk on the zebra crossing.", "🦓"],
  ["seatbelt", "安全带", "/ˈsiːtbelt/", "Wear your seatbelt in the car.", "🪢"],
  ["helmet", "头盔", "/ˈhelmɪt/", "Wear a helmet on your bike.", "⛑️"],
  ["bus stop", "公交站", "/bʌs stɒp/", "We wait at the bus stop.", "🚏"],
  ["ticket", "车票", "/ˈtɪkɪt/", "Show your ticket at the gate.", "🎫"],
].map(([word, zh, phon, example, emoji]) => ({
  word,
  zh,
  phon,
  example,
  emoji,
  category: "noun",
  assetKey: word,
  img: TRAVEL_SAFETY_IMGS[word] || "",
  picHint: "猜猜这个出行常识词",
}));

const TRAVEL_SAFETY_ACTIONS = [
  { word: "stop", actor: "🦖", motion: "stand", zh: "停下", phon: "/stɒp/", example: "Stop at the red light.", emoji: "🛑" },
  { word: "wait", actor: "🦖", motion: "sit", zh: "等待", phon: "/weɪt/", example: "Wait in line at the bus stop.", emoji: "⏳" },
  { word: "cross", actor: "🦖", motion: "walk", zh: "过马路", phon: "/krɒs/", example: "Look left and right before you cross.", emoji: "🚶" },
].map((w) => ({
  ...w,
  category: "verb",
  assetKey: `travel-${w.word}`,
  img: `images/words/action/travel-${w.word}.webp`,
}));

/* 交通安全与出行常识情景对话（支持启蒙 2 选 1 图卡 + 普通 3 选 1 整句） */
const TRAVEL_LIFE_RULES = {
  "traffic light": {
    ask: "The traffic light is red! What should we do?",
    answer: "Stop and wait.",
    wrongs: ["Run across fast.", "Play on the road."],
    zh: "红灯亮了，我们要停下来等一等。",
    shortAsk: "Red light! What do we do?",
    shortAnswer: { emoji: "🛑", label: "Stop", zh: "停下来", speak: "Stop and wait." },
    shortWrong: { emoji: "🏃", label: "Run", zh: "往前跑", speak: "Run fast." },
  },
  "zebra crossing": {
    ask: "We want to cross the street. Where should we walk?",
    answer: "Walk on the zebra crossing.",
    wrongs: ["Run between cars.", "Jump over the fence."],
    zh: "过马路要走斑马线。",
    shortAsk: "Where do we cross the road?",
    shortAnswer: { emoji: "🦓", label: "Zebra crossing", zh: "走斑马线", speak: "Walk on the zebra crossing." },
    shortWrong: { emoji: "🚗", label: "Between cars", zh: "穿车缝", speak: "Between cars." },
  },
  seatbelt: {
    ask: "You get into the car for a trip. What should you do first?",
    answer: "Put on the seatbelt.",
    wrongs: ["Stand on the seat.", "Open the car door."],
    zh: "坐上汽车要先系好安全带。",
    shortAsk: "In the car, what do we wear?",
    shortAnswer: { emoji: "🪢", label: "Seatbelt", zh: "系安全带", speak: "Put on the seatbelt." },
    shortWrong: { emoji: "🛌", label: "Stand up", zh: "站起来", speak: "Stand up." },
  },
  helmet: {
    ask: "Before riding a bicycle, what keeps your head safe?",
    answer: "Wear a helmet.",
    wrongs: ["Hold an umbrella.", "Close your eyes."],
    zh: "骑自行车前要戴好头盔保护头部。",
    shortAsk: "Ride a bike! What do we wear?",
    shortAnswer: { emoji: "⛑️", label: "Helmet", zh: "戴头盔", speak: "Wear a helmet." },
    shortWrong: { emoji: "😴", label: "Sleep", zh: "闭眼睛", speak: "Close your eyes." },
  },
  "bus stop": {
    ask: "We are waiting for the bus. Where should we stand?",
    answer: "Wait in line at the bus stop.",
    wrongs: ["Run onto the street.", "Push our friends."],
    zh: "等公交车要在公交站排队。",
    shortAsk: "Wait for the bus! Where?",
    shortAnswer: { emoji: "🚏", label: "Bus stop", zh: "公交站排队", speak: "Wait at the bus stop." },
    shortWrong: { emoji: "🛣️", label: "On the road", zh: "跑到马路上", speak: "Run on the road." },
  },
  ticket: {
    ask: "Before getting on the train, what do we show at the gate?",
    answer: "Show our ticket.",
    wrongs: ["Show a pillow.", "Throw our bag."],
    zh: "坐火车进站前要出示车票。",
    shortAsk: "Get on the train! What do we show?",
    shortAnswer: { emoji: "🎫", label: "Ticket", zh: "出示车票", speak: "Show our ticket." },
    shortWrong: { emoji: "🧸", label: "Toy", zh: "丢行李", speak: "Show a toy." },
  },
  stop: {
    ask: "The red man is on at the crossing. What should we do?",
    answer: "Stop and wait for green.",
    wrongs: ["Run across right now.", "Play a ball game."],
    zh: "过马路遇到红灯要停下等绿灯。",
    shortAsk: "Red light! Stop or go?",
    shortAnswer: { emoji: "🛑", label: "Stop", zh: "停下等待", speak: "Stop and wait." },
    shortWrong: { emoji: "🟢", label: "Go", zh: "直接走", speak: "Go now." },
  },
  wait: {
    ask: "The yellow light is blinking. What should we do?",
    answer: "Wait safely on the side.",
    wrongs: ["Run fast across.", "Ride a bike fast."],
    zh: "黄灯闪烁时要在路边安全等待。",
    shortAsk: "Yellow light! What do we do?",
    shortAnswer: { emoji: "⏳", label: "Wait", zh: "等一等", speak: "Wait safely." },
    shortWrong: { emoji: "🏃", label: "Run", zh: "冲过去", speak: "Run fast." },
  },
  cross: {
    ask: "The green light is on! What do we do before crossing?",
    answer: "Look left and right, then cross.",
    wrongs: ["Look down at shoes.", "Run without looking."],
    zh: "绿灯亮了，先左右看一看再过马路。",
    shortAsk: "Green light! Look left and right?",
    shortAnswer: { emoji: "👀", label: "Look & cross", zh: "左右看再走", speak: "Look left and right." },
    shortWrong: { emoji: "🙈", label: "Don't look", zh: "不看直接跑", speak: "Run without looking." },
  },
};

/* 从全局词库 DINO_WORD_LIBRARY 扩充旅途高频词（自带音标、例句与离线 Ana 语音） */
const TRAVEL_LIB_VEHICLES = buildLibraryWords(
  ["subway", "ship", "truck"],
  {
    picHint: "猜猜这是什么交通工具",
    imgMap: {
      subway: "images/words/transport/subway.webp",
      ship: "images/words/transport/ship.webp",
      truck: "images/words/transport/truck.webp",
    },
  }
);
const TRAVEL_LIB_PLACES = buildLibraryWords(
  ["city", "village", "country", "hospital", "supermarket", "cinema", "farm"],
  { subType: "place", picHint: "猜猜这是什么地方" }
);
const TRAVEL_LIB_NATURE = buildLibraryWords(
  ["road", "mountain", "river", "lake", "forest", "path", "cloud", "rainbow", "sun", "rain"],
  { subType: "nature", picHint: "猜猜这是什么自然风景" }
);
const TRAVEL_LIB_GEAR = buildLibraryWords(
  ["umbrella", "raincoat", "photo", "phone", "key", "money", "boots"],
  { subType: "gear", picHint: "猜猜这是什么出行物品", imgMap: { umbrella: "images/words/home/umbrella.webp" } }
);
const TRAVEL_LIB_DIRECTIONS = buildLibraryWords(
  ["north", "south", "east", "west"],
  { subType: "direction", picHint: "猜猜这是什么方向" }
);
const TRAVEL_LIB_ACTIONS = buildLibraryWords(
  ["go", "buy", "take", "wear", "meet", "walk"],
  { category: "verb" }
);

const TRAVEL_WORDS = [
  ...TRAVEL_TRANSPORT_WORDS,
  ...TRAVEL_LIB_VEHICLES,
  ...TRAVEL_GEAR_WORDS,
  ...TRAVEL_LIB_GEAR,
  ...TRAVEL_LIB_PLACES,
  ...TRAVEL_LIB_NATURE,
  ...TRAVEL_LIB_DIRECTIONS,
  ...TRAVEL_PEOPLE_WORDS,
  ...TRAVEL_ACTION_WORDS,
  ...TRAVEL_LIB_ACTIONS,
  ...TRAVEL_SAFETY_WORDS,
  ...TRAVEL_SAFETY_ACTIONS,
].map((w) => ({
  ...w,
  ...(TRAVEL_SCENE_CLUES[w.word] ? { sceneClue: TRAVEL_SCENE_CLUES[w.word] } : {}),
  ...(TRAVEL_LIFE_RULES[w.word] ? { lifeRule: TRAVEL_LIFE_RULES[w.word] } : {}),
}));

/* 关卡列表：统一固定 16 关，横向绘本长卷路线图 */
const TRAVEL_JOURNEY_LEVEL_COUNT = 16;
const TRAVEL_JOURNEY_LEVELS = Array.from({ length: TRAVEL_JOURNEY_LEVEL_COUNT }, (_, i) => ({
  level: i + 1,
}));

const TRAVEL_SCENES = [
  {
    id: "journey",
    name: "去旅行",
    emoji: "✈️",
    levelCount: TRAVEL_JOURNEY_LEVELS.length,
    levels: TRAVEL_JOURNEY_LEVELS,
    routeTheme: {
      style: "travel",
      skyTop: "#DCF1FF",
      skyBottom: "#F4FAFF",
      hillFar: "#CBE5DD",
      hillNear: "#A8D2C6",
      ground: "#D6ECE4",
      roadFill: "#F2F5F8",
      roadStroke: "#8EA5BA",
      roadDash: "#B5C5D4",
      accent: "#4A8CC7",
      zones: [
        { name: "公路启程", emoji: "🚗", from: 1, to: 6, deco: ["car", "bus", "bicycle", "train"] },
        { name: "城市穿梭", emoji: "🚓", from: 7, to: 11, deco: ["police car", "fire truck", "ambulance", "taxi"] },
        { name: "海空漫游", emoji: "✈️", from: 12, to: 16, deco: ["boat", "airplane", "helicopter", "rocket"] },
      ],
    },
    words: TRAVEL_WORDS,
  },
];

/* 已开放：32 个交通/旅行与动作词 + 16 关横向绘本路线图 */
defineDinoTheme({
  id: "travel",
  name: "去旅行",
  islandName: "去旅行",
  chip: "交通单词",
  emoji: "✈️",
  cover: "./images/background/theme-travel.webp",
  wordImgDir: "transport",
  useWrongBank: true,
  dialog: { q: "Where are we going?", a: "We are going by {word}." },
  picHint: "猜猜这是什么交通工具",
  picPrompt: "What is this?",
  scenes: TRAVEL_SCENES,
});

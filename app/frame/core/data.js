/* ============================================================
   静态配置：进化阶段、收藏道具、背景、图鉴与默认存档
   ============================================================ */

const STAGES = [
  { key: "egg", name: "恐龙蛋", phase: "孵化期", min: 0, rarity: 3, desc: "一颗奶油色的恐龙蛋，壳上画着彩色小斑点。每天认真学习，它就会听见你的声音。" },
  { key: "baby", name: "幼龙", phase: "幼年期", min: 200, rarity: 3, desc: "刚破壳的小家伙，橙色皮肤上挂着彩色斑点，走起路来摇摇晃晃。最喜欢和你一起读单词。" },
  { key: "teen", name: "少年龙", phase: "成长期", min: 500, rarity: 4, desc: "嘴巴张得大大的，露出小牙齿，橙色鳞片越擦越亮。它已经能记住好多水果单词了。" },
  { key: "super", name: "成年龙", phase: "完全体", min: 1000, rarity: 5, desc: "背上升起一排气派的彩色骨板，身边像有火焰在跳动。它记得你陪它走过的每一次闯关。" },
  { key: "ultra", name: "终极恐龙", phase: "究极体", min: 2000, rarity: 5, desc: "骨板燃起金红色的光，威风凛凛地站在山岗上。只有最坚持的小探险家才能遇见它。" },
];

/* 自动进化止步于完全体；成长值达标后开放完全体（6★/只）与究极体（10★/只）图鉴兑换 */
const EVOLVE_MAX_INDEX = STAGES.findIndex((s) => s.key === "super");
const SUPER_MIN = STAGES.find((s) => s.key === "super").min;
const SUPER_PRICE = 6;
const ULTRA_MIN = STAGES.find((s) => s.key === "ultra").min;
const ULTRA_PRICE = 10;

const BACKGROUNDS = [
  { id: "jungle", name: "丛林瀑布", sub: "默认场景", price: 0, cls: "jungle" },
  { id: "sunset", name: "静谧湖畔", sub: "背景 · 湖光", price: 10, cls: "sunset" },
  { id: "night", name: "珊瑚海湾", sub: "背景 · 海岛", price: 10, cls: "night" },
  { id: "sakura", name: "星际基地", sub: "背景 · 科幻", price: 10, cls: "sakura" },
  { id: "canyon", name: "复古钟楼港", sub: "背景 · 复古", price: 10, cls: "canyon" },
  { id: "snow", name: "云端糖果城", sub: "背景 · 童话", price: 10, cls: "snow" },
  { id: "meadow", name: "远古遗迹谷", sub: "背景 · 探险", price: 10, cls: "meadow" },
];

/* 首页与收藏预览区氛围特效（全屏纯 CSS/SVG 层，不遮挡恐龙与交互按钮，可与任意背景自由搭配） */
const AMBIENT_FX = [
  { id: "none", name: "纯净晴空", sub: "默认 · 无特效", price: 0, icon: "☁️" },
  { id: "sakura", name: "落樱纷纷", sub: "氛围 · 粉色花瓣", price: 15, icon: "🌸" },
  { id: "butterfly", name: "林间彩蝶", sub: "氛围 · 翩翩飞舞", price: 15, icon: "🦋" },
  { id: "rainbow", name: "梦幻彩虹", sub: "氛围 · 七彩虹桥", price: 15, icon: "🌈" },
  { id: "firefly", name: "森间萤火", sub: "氛围 · 暖光微闪", price: 15, icon: "✨" },
  { id: "meteor", name: "许愿流星", sub: "氛围 · 星光划空", price: 15, icon: "🌠" },
];

/* 完全体图鉴（成长值满 SUPER_MIN 自动解锁默认成年霸王龙，其余 6★/只 单独兑换）
   ID 采用「品种前缀-序号」命名，对应图片 images/dino/super-<id>.webp */
const SUPER_DINOS = [
  { id: "trex-1",    name: "成年霸王龙", sub: "彩虹骨板 · 进化默认", free: true },
  { id: "trex-2",    name: "烈焰霸王龙", sub: "赤焰背纹 · 霸气咆哮" },
  { id: "tri-1",     name: "暖阳三角龙", sub: "翠绿身躯 · 橙粉盾冠" },
  { id: "stego-1",   name: "彩板剑龙",   sub: "薄荷绿 · 彩虹骨板" },
  { id: "brach-1",   name: "彩虹腕龙",   sub: "蜜桃长颈 · 彩虹背纹" },
  { id: "anky-1",    name: "尾锤甲龙",   sub: "青绿甲壳 · 暖橙尾锤" },
  { id: "ptero-1",   name: "蓝翼翼龙",   sub: "水蓝身躯 · 紫粉双翼" },
  { id: "raptor-1",  name: "翠影迅猛龙", sub: "青绿条纹 · 敏捷猎手" },
  { id: "mammoth-1", name: "冰原猛犸象", sub: "灰蓝长毛 · 晚霞彩斑" },
  { id: "saber-1",   name: "剑齿虎",     sub: "金橙虎纹 · 威风獠牙" },
];

/* 究极体图鉴（10★/只 单独兑换；ID 采用「品种前缀-序号」命名，对应图片 images/dino/ultra-<id>.webp）
   品种前缀：trex 霸王龙 / tri 三角龙 / stego 剑龙 / brach 腕龙 / anky 甲龙 / ptero 翼龙 / raptor 迅猛龙 / para 副栉龙 */
const ULTRA_DINOS = [
  { id: "trex-1",   name: "彩虹霸王龙", sub: "尾巴彩虹能量环" },
  { id: "trex-2",   name: "炮塔霸王龙", sub: "护目镜 · 背部炮塔" },
  { id: "trex-3",   name: "疾行霸王龙", sub: "霓虹电路 · 喷射推进" },
  { id: "trex-4",   name: "重装霸王龙", sub: "红眼重装 · 机械臂甲" },
  { id: "trex-5",   name: "霓虹霸王龙", sub: "彩虹骨板 · 喷射尾环" },
  { id: "trex-6",   name: "黑曜霸王龙", sub: "暗红装甲 · 聚能炮" },
  { id: "trex-7",   name: "星核霸王龙", sub: "银白机甲 · 能源核心" },
  { id: "trex-8",   name: "甜心霸王龙", sub: "草莓奶油 · 脆筒尾" },
  { id: "tri-1",    name: "冰晶三角龙", sub: "冰蓝能量罩 · 三重尖角" },
  { id: "tri-2",    name: "黄金三角龙", sub: "蒸汽齿轮 · 翡翠棱角" },
  { id: "tri-3",    name: "霜雪三角龙", sub: "冰晶三棱角 · 雪花披风" },
  { id: "stego-1",  name: "机甲剑龙",   sub: "青铜装甲 · 雷电骨板" },
  { id: "stego-2",  name: "熔岩剑龙",   sub: "炽焰骨板 · 岩浆流纹" },
  { id: "brach-1",  name: "机甲腕龙",   sub: "太阳能帆板 · 长颈侦察" },
  { id: "brach-2",  name: "星河腕龙",   sub: "弯月头冠 · 银河星轨" },
  { id: "anky-1",   name: "磐石甲龙",   sub: "尾锤护盾 · 重装防御" },
  { id: "anky-2",   name: "花藤甲龙",   sub: "青苔花藤 · 彩蝶伴飞" },
  { id: "ptero-1",  name: "苍穹翼龙",   sub: "霓虹电路 · 高空滑翔" },
  { id: "ptero-2",  name: "星梦翼龙",   sub: "魔法尖帽 · 彩虹琉璃翼" },
  { id: "raptor-1", name: "疾风迅猛龙", sub: "光刃爪 · 极速突袭" },
  { id: "para-1",   name: "音波副栉龙", sub: "声波头冠 · 音浪冲击" },
];

const DEFAULT_STATE = {
  v: "1.0",
  name: "毛肚",
  /* 恐龙伙伴名字：可在家长角修改，旧存档缺省回落到「小诺」 */
  dinoName: "小诺",
  stars: 0,
  /* 宝箱赠送的免费转盘机会，可累积并保留到下次 */
  spins: 0,
  /* 每日转盘次数限制：spinDay 记录当天日期键，spinCount 为当天已转次数 */
  spinDay: "",
  spinCount: 0,
  /* 每日随机挑战（全主题共享）：dailyDay 记录日期键，dailyCount 为当天已完成次数 */
  dailyDay: "",
  dailyCount: 0,
  /* 启蒙模式：开启后 2 选项，屏蔽情景对话 */
  enlighten: false,
  growth: 0,
  stage: "egg",
  theme: "animal",
  /* 闯关单元：basic 开放；advance 锁定待后续迭代，旧存档缺省回落 basic */
  unit: "basic",
  /* 多场景主题的当前场景（动物乐园：zoo），各场景进度独立 */
  scene: "zoo",
  progress: {},
  log: {},
  /* 已解锁单词：存档键为 "主题:场景:单词"，词汇页只展示这里列出的词 */
  unlocked: [],
  words: 0,
  threeStars: 0,
  tasks: { level: false },
  bg: "jungle",
  bgOwned: ["jungle"],
  fx: "none",
  fxOwned: ["none"],
  superSkin: "trex-1",
  /* 已兑换的完全体形态 ID 列表（对应 SUPER_DINOS 中的 id；trex-1 进化达标自动解锁） */
  superOwned: [],
  ultraSkin: "trex-1",
  /* 已兑换的究极体形态 ID 列表（对应 ULTRA_DINOS 中的 id，均单独解锁） */
  ultraOwned: [],
  dex: ["egg"],
  sound: true,
  /* 英文读音风格：kids 童趣朗读（默认，更慢更亮）/ standard 标准朗读（教材发音） */
  voice: "kids",
};

/* 宝宝昵称与恐龙名字：家长角可改，未设置或空值时回落到默认名字 */
function childName() {
  return (typeof state !== "undefined" && state && state.name) || DEFAULT_STATE.name;
}
function dinoName() {
  return (typeof state !== "undefined" && state && state.dinoName) || DEFAULT_STATE.dinoName;
}

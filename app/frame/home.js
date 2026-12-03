/* ============================================================
   DinoGo · 恐龙英语 — 乐园（home）
   底部 Tab 1：首页 + 成长档案 + 随机记单词弹层
   ============================================================ */

/* ------------------------------------------------ home */
let reviewWord = null;
let voiceRec = null;
let voiceChunks = [];
let voiceUrl = "";
let voiceTimer = null;

/* 头像图标：直接用恐龙大图 + CSS 裁切头部，与 hero 完全一致 */
function avatarArtSrc() {
  return dinoArtSrc(displayStage());
}

function resetVoice() {
  if (voiceTimer) { clearInterval(voiceTimer); voiceTimer = null; }
  if (voiceRec && voiceRec.state !== "inactive") {
    try { voiceRec.stop(); } catch (e) {}
  }
  voiceRec = null;
  voiceChunks = [];
  if (voiceUrl) { URL.revokeObjectURL(voiceUrl); voiceUrl = ""; }
}

function setRecBtn(label, recording) {
  const btn = $('[data-action="record-say"]');
  if (!btn) return;
  btn.classList.toggle("recording", !!recording);
  btn.innerHTML = recording ? `<span class="rec-dot"></span>${label}` : `${I.speaker(18)} ${label}`;
}

async function recordSay() {
  if (voiceRec && voiceRec.state === "recording") {
    if (voiceTimer) { clearInterval(voiceTimer); voiceTimer = null; }
    voiceRec.stop();
    return;
  }
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast("当前浏览器不支持录音"); return; }
  setRecBtn("准备录音…", true);
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (!$("#rec-btn")) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    voiceChunks = [];
    voiceRec = new MediaRecorder(stream);
    voiceRec.ondataavailable = (e) => { if (e.data && e.data.size) voiceChunks.push(e.data); };
    voiceRec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (voiceUrl) URL.revokeObjectURL(voiceUrl);
      const blob = new Blob(voiceChunks, voiceRec.mimeType ? { type: voiceRec.mimeType } : {});
      voiceUrl = URL.createObjectURL(blob);
      setRecBtn("重新跟读", false);
      if (voiceTimer) { clearInterval(voiceTimer); voiceTimer = null; }
      toast("录好啦，点「回放声音」听一听");
    };
    voiceRec.start();
    let left = 5;
    setRecBtn(`录音中 ${left}s · 点击结束`, true);
    voiceTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(voiceTimer); voiceTimer = null;
        if (voiceRec && voiceRec.state === "recording") voiceRec.stop();
        return;
      }
      setRecBtn(`录音中 ${left}s · 点击结束`, true);
    }, 1000);
  } catch (e) {
    setRecBtn("跟着读", false);
    toast("无法使用麦克风，请允许录音权限");
  }
}

function playVoice() {
  if (!voiceUrl) { toast("还没有录音，先跟着读一次吧"); return; }
  const audio = new Audio(voiceUrl);
  audio.play().catch(() => toast("播放失败，请再试一次"));
}

/* 每日随机学单词按单元解锁状态抽取：advance 未解锁时只取 basic，解锁后 basic + advance 都取 */
function randomWord() {
  const advanceOpen = !(UNIT_BY_ID.get("advance") || {}).locked;
  const pool = advanceOpen
    ? REVIEW_WORDS
    : REVIEW_WORDS.filter((w) => (w.attrs || []).includes("basic"));
  const list = pool.length ? pool : REVIEW_WORDS;
  return list[Math.floor(Math.random() * list.length)];
}
function wordPosLabel(w) { return w.pos === "verb" ? "phr." : "n."; }



function todayLevels() {
  return (state.log[dateKey()] || {}).levels || 0;
}
function streakDays() {
  let n = 0;
  const d = new Date();
  if (!(state.log[dateKey(d)] || {}).levels) d.setDate(d.getDate() - 1);
  while ((state.log[dateKey(d)] || {}).levels) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
function joinedDays() {
  const startKey = state.joinedAt || Object.keys(state.log || {}).sort()[0] || dateKey();
  const [y, m, d] = startKey.split("-").map(Number);
  if (!y || !m || !d) return 1;
  const start = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(1, Math.floor((today - start) / 86400000) + 1);
}
function ensureTodayTasks() {
  const today = dateKey();
  if (state.tasksDay !== today) {
    state.tasksDay = today;
    state.tasks = { level: false, words: false, streak: false };
  }
  return state.tasks || (state.tasks = { level: false, words: false, streak: false });
}
function tasksData(lv, streak) {
  const rec = state.log[dateKey()] || { levels: 0, stars: 0 };
  const claimedMap = state.tasksDay === dateKey() && state.tasks ? state.tasks : {};
  const todayStars = Math.max(0, Number(rec.stars) || 0);
  const doneLevel = lv >= 1;
  const doneWords = todayStars >= 5 || lv >= 2;
  const doneStreak = streak >= 3;
  return [
    {
      id: "level",
      done: doneLevel,
      claimed: !!claimedMap.level,
      color: "orange",
      icon: I.flag,
      title: "完成 1 次闯关",
      sub: doneLevel ? (claimedMap.level ? "今日目标已领取" : "已达成，快点右侧领取！") : "还差 1 次，约 3 分钟",
      reward: "+60 成长值",
      growth: 60,
      stars: 0,
    },
    {
      id: "words",
      done: doneWords,
      claimed: !!claimedMap.words,
      color: "blue",
      icon: I.book,
      title: "今日集齐 5 ★ 或闯关 2 次",
      sub: doneWords ? (claimedMap.words ? "今日目标已领取" : "已达成，快点右侧领取！") : `今日已得 ${Math.min(5, todayStars)} / 5 ★ · 已闯 ${lv} 关`,
      reward: "+40 成长值",
      growth: 40,
      stars: 0,
    },
    {
      id: "streak",
      done: doneStreak,
      claimed: !!claimedMap.streak,
      color: "coral",
      icon: I.flame,
      title: "连续学习 3 天",
      sub: doneStreak ? (claimedMap.streak ? "今日目标已领取" : "已达成，快点右侧领取！") : (streak ? `已连续 ${streak} / 3 天` : "今天开始计数"),
      reward: "+10 星星",
      growth: 0,
      stars: 10,
    },
  ];
}
function claimNestTask(id) {
  const tasks = tasksData(todayLevels(), streakDays());
  const task = tasks.find((t) => t.id === id);
  if (!task || !task.done || task.claimed) return;
  const map = ensureTodayTasks();
  map[id] = true;
  if (task.growth) {
    const prevStage = state.stage;
    state.growth += task.growth;
    const target = stageForGrowth(state.growth);
    if (stageIndex(target.key) > stageIndex(prevStage)) {
      state.stage = target.key;
      state.dinoLook = target.key;
      state.dex = dexWithStagesUpTo(state.dex, target.key);
      grantDexBgRewards(state);
    }
  }
  if (task.stars) state.stars = starBalance() + task.stars;
  sfx("coin");
  save();
  toast(`领取成功！${task.reward}`);
  render();
  openNest();
}

/* 长单词自适应缩放，避免文案溢出卡片 */
function fitHomeWord() {
  const el = document.querySelector(".w-word");
  if (!el) return;
  const box = el.closest(".w-main, .bc-sign-board");
  if (!box) return;
  el.style.fontSize = "";
  const base = parseFloat(getComputedStyle(el).fontSize) || 36;
  const avail = box.clientWidth;
  const need = el.scrollWidth;
  if (avail > 0 && need > avail) {
    el.style.fontSize = `${Math.max(18, Math.floor((base * avail) / need) - 1)}px`;
  }
}


const DINO_GREETINGS = [
  "Hi! 今天去哪玩?",
  "Roar! 准备出发啦!",
  "点我一起学英语!",
  "Let's explore!",
  "You are awesome!",
  "哈哈，好痒呀! Hehe!",
  "High five! 击个掌!",
  "Good job! 你真棒!",
  "我最爱吃小星星啦 ★",
  "去动物园看看狮子吧!",
  "书包背好，上学去!",
  "嘀嘀! 坐小火车去旅行!",
  "Give me a hug! 抱抱!",
  "Yay! 再戳我一下!",
  "小恐龙正在长大哦!",
  "Super star! 超级小天才!",
  "肚子咕噜噜，快去闯关!",
  "Let's go! 冒险开始!",
  "今天也要开心学单词!",
  "Roar~ 我是最勇敢的{name}!",
  "{child}，今天也要加油哦!",
];
const DINO_EGG_GREETINGS = [
  "咚咚！{name}快破壳啦~",
  "蛋壳里暖烘烘的，再点点我!",
  "Hi {child}! 我在里面听你读英语!",
  "摇一摇，快要见到你啦 ✨",
];
const DINO_ULTRA_GREETINGS = [
  "Roar! 究极{name}能量满满 ⚡",
  "Super power! 一起去征服新关卡!",
  "闪闪发光！今天也所向披靡 ★",
];
const DINO_HOME_SNACKS = [
  { word: "apple", zh: "苹果", emoji: "🍎" },
  { word: "banana", zh: "香蕉", emoji: "🍌" },
  { word: "strawberry", zh: "草莓", emoji: "🍓" },
  { word: "orange", zh: "橙子", emoji: "🍊" },
  { word: "watermelon", zh: "西瓜", emoji: "🍉" },
  { word: "cake", zh: "蛋糕", emoji: "🍰" },
  { word: "milk", zh: "牛奶", emoji: "🥛" },
  { word: "carrot", zh: "胡萝卜", emoji: "🥕" },
];
const DINO_POKE_ANIMS = ["is-poked", "is-wiggle", "is-spin", "is-cheer", "is-dizzy", "is-eat"];
const DINO_DAILY_POKE_KEY = "dinogo.dailyPoke";

let dinoGreetIdx = 0;
let dinoTapStreak = 0;
let dinoLastTapAt = 0;
let dinoLastSpeakAt = 0;
let dinoLastAnim = "";
let dinoAnimTimer = null;
let dinoComboTimer = null;
let dinoSnackTimer = null;
let _homeUnlockedCache = { len: -1, list: [] };

function getHomeUnlockedWords() {
  const len = (state && Array.isArray(state.unlocked)) ? state.unlocked.length : 0;
  if (_homeUnlockedCache.len === len) return _homeUnlockedCache.list;
  const list = (typeof allThemeWords === "function" && typeof isWordUnlocked === "function")
    ? allThemeWords().filter((w) => w && w.word && isWordUnlocked(w.word, w.themeId, w.sceneId))
    : [];
  _homeUnlockedCache = { len, list };
  return list;
}

function pickHomeReviewWord() {
  const unlocked = getHomeUnlockedWords();
  if (!unlocked.length) return null;
  /* 有未消除错词时 40% 概率优先冒出提醒复习 */
  if (typeof WrongBank !== "undefined" && Math.random() < 0.4) {
    const wrongMatches = unlocked.filter((w) => WrongBank.isWrongWord(WrongBank.makeId(w.sceneId || w.themeId, w.word)));
    if (wrongMatches.length) {
      return { word: wrongMatches[Math.floor(Math.random() * wrongMatches.length)], isWrong: true };
    }
  }
  return { word: unlocked[Math.floor(Math.random() * unlocked.length)], isWrong: false };
}

function setDinoBubble(text) {
  const bubble = $(".bc-bubble");
  if (!bubble) return;
  bubble.textContent = text;
  bubble.classList.remove("is-pop");
  void bubble.offsetWidth;
  bubble.classList.add("is-pop");
}

function triggerDinoAnim(btn, cls, dur = 600) {
  if (!btn || !btn.isConnected) return;
  if (dinoAnimTimer) { clearTimeout(dinoAnimTimer); dinoAnimTimer = null; }
  DINO_POKE_ANIMS.forEach((c) => btn.classList.remove(c));
  void btn.offsetWidth;
  btn.classList.add(cls);
  dinoAnimTimer = setTimeout(() => {
    if (btn.isConnected) btn.classList.remove(cls);
    dinoAnimTimer = null;
  }, dur);
}

function spawnDinoParticles(stage, symbols) {
  if (!stage || !stage.isConnected) return;
  /* 限制同时存在的粒子数量，防止连续狂点造成 DOM 堆积 */
  const existing = stage.querySelectorAll(".bc-heart-pop");
  if (existing.length > 9) {
    for (let i = 0; i < existing.length - 6; i++) existing[i].remove();
  }
  const mid = (symbols.length - 1) / 2;
  symbols.forEach((sym, i) => {
    const sp = document.createElement("span");
    sp.className = "bc-heart-pop";
    sp.textContent = sym;
    sp.style.setProperty("--hx", `${Math.round((i - mid) * 32)}px`);
    sp.style.animationDelay = `${i * 65}ms`;
    stage.appendChild(sp);
    setTimeout(() => { if (sp.isConnected) sp.remove(); }, 950);
  });
}

function speakHomeSoft(text) {
  if (!text || typeof speak !== "function") return;
  const now = Date.now();
  if (now - dinoLastSpeakAt < 420) return;
  dinoLastSpeakAt = now;
  if (typeof stopSpeak === "function") stopSpeak();
  speak(text);
}

function maybeSpawnHomeSnack(stage) {
  if (!stage || !stage.isConnected || displayStage() === "egg") return;
  if (stage.querySelector(".bc-dino-snack")) return;
  const snack = DINO_HOME_SNACKS[Math.floor(Math.random() * DINO_HOME_SNACKS.length)];
  const side = Math.random() < 0.5 ? "left" : "right";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `bc-dino-snack is-${side}`;
  btn.dataset.action = "feed-home-dino";
  btn.dataset.word = snack.word;
  btn.dataset.zh = snack.zh;
  btn.dataset.emoji = snack.emoji;
  btn.setAttribute("aria-label", `喂小恐龙吃 ${snack.word}`);
  btn.innerHTML = `<span class="bc-snack-em" aria-hidden="true">${snack.emoji}</span><span class="bc-snack-tag">${snack.word}</span>`;
  stage.appendChild(btn);
  if (dinoSnackTimer) clearTimeout(dinoSnackTimer);
  dinoSnackTimer = setTimeout(() => {
    if (btn.isConnected && !btn.classList.contains("is-flying")) btn.remove();
    dinoSnackTimer = null;
  }, 6000);
}

function feedHomeDino(el) {
  if (!el || !el.isConnected || el.classList.contains("is-flying")) return;
  if (dinoSnackTimer) { clearTimeout(dinoSnackTimer); dinoSnackTimer = null; }
  const word = el.dataset.word || "apple";
  const zh = el.dataset.zh || "小零食";
  const emoji = el.dataset.emoji || "🍎";
  const stage = el.closest(".bc-dino-stage");
  const dinoBtn = stage && stage.querySelector(".bc-dino-btn");
  el.classList.add("is-flying");
  sfx("crunch");
  triggerDinoAnim(dinoBtn, "is-eat", 620);
  setDinoBubble(`😋 Yummy! ${word} · ${zh}真好吃!`);
  spawnDinoParticles(stage, [emoji, "😋", "✨"]);
  speakHomeSoft(word);
  setTimeout(() => { if (el.isConnected) el.remove(); }, 460);
}

function pokeDinoInteraction(btn) {
  const now = Date.now();
  dinoTapStreak = (now - dinoLastTapAt < 1400) ? dinoTapStreak + 1 : 1;
  dinoLastTapAt = now;
  if (dinoComboTimer) clearTimeout(dinoComboTimer);
  dinoComboTimer = setTimeout(() => { dinoTapStreak = 0; dinoComboTimer = null; }, 1600);

  const stage = btn && btn.closest(".bc-dino-stage");
  const st = stageMeta(state.stage);
  const next = nextStage(st.key);
  const canEvoNow = Boolean(next && state.growth >= next.min);
  const isEgg = st.key === "egg";
  const isPower = st.key === "super" || st.key === "ultra";

  /* 1. 连击彩蛋（6 连击：好痒转晕；3 连击：兴奋欢呼撒花） */
  if (dinoTapStreak >= 6) {
    dinoTapStreak = 0;
    sfx("boing");
    triggerDinoAnim(btn, "is-dizzy", 760);
    setDinoBubble(`😆 哈哈好痒！${dinoName()}要转晕啦~`);
    spawnDinoParticles(stage, ["💫", "😆", "🌀", "✨"]);
    return;
  }
  if (dinoTapStreak === 3) {
    sfx("excellent");
    triggerDinoAnim(btn, "is-cheer", 680);
    setDinoBubble(`🎉 Yay! ${childName()}和我超合拍!`);
    spawnDinoParticles(stage, ["🌟", "💛", "🎉", "✨", "💚"]);
    return;
  }

  /* 2. 每日首次点恐龙：时段英语问候 + 惊喜彩星 */
  const today = dateKey();
  let isFirstToday = false;
  try {
    if (localStorage.getItem(DINO_DAILY_POKE_KEY) !== today) {
      localStorage.setItem(DINO_DAILY_POKE_KEY, today);
      isFirstToday = true;
    }
  } catch (e) { /* private mode */ }
  if (isFirstToday) {
    const h = new Date().getHours();
    const greet = h < 12
      ? { en: "Good morning", zh: "早安，新的一天加油!" }
      : h < 18
        ? { en: "Good afternoon", zh: "下午好，一起玩英语吧!" }
        : { en: "Good evening", zh: "晚上好，学一会儿再休息!" };
    sfx("excellent");
    triggerDinoAnim(btn, isEgg ? "is-wiggle" : "is-cheer", 680);
    setDinoBubble(`✨ ${greet.en}! ${greet.zh}`);
    spawnDinoParticles(stage, ["🌟", "💛", "✨", "💚"]);
    speakHomeSoft(greet.en);
    return;
  }

  /* 3. 状态感知提示（小概率触发，贴心不打扰） */
  const roll = Math.random();
  if (canEvoNow && roll < 0.22) {
    sfx("excellent");
    triggerDinoAnim(btn, "is-cheer", 660);
    setDinoBubble(`✨ 我准备好进化啦！点左上角看看!`);
    spawnDinoParticles(stage, ["✨", "🌟", "💫"]);
    return;
  }
  if (Number(state.spins) > 0 && roll < 0.16) {
    sfx("star");
    triggerDinoAnim(btn, "is-wiggle", 600);
    setDinoBubble(`🎁 右边蛋巢还有 ${state.spins} 次转盘礼物哦!`);
    spawnDinoParticles(stage, ["🎁", "✨", "💛"]);
    return;
  }

  /* 4. 开口说英语（约 38% 概率读已学单词/错题词） */
  if (roll < 0.38) {
    const picked = pickHomeReviewWord();
    if (picked && picked.word) {
      const w = picked.word;
      const em = w.emoji || "📖";
      const anim = isEgg ? "is-wiggle" : (Math.random() < 0.5 ? "is-poked" : "is-cheer");
      sfx("tap");
      triggerDinoAnim(btn, anim, 580);
      setDinoBubble(picked.isWrong
        ? `${em} 记住我哦：${w.word} · ${w.zh}`
        : `${em} ${w.word} · ${w.zh}`);
      spawnDinoParticles(stage, isPower ? ["⚡", "🌟", "✨"] : ["🎵", "✨", "💛"]);
      speakHomeSoft(w.word);
      if (Math.random() < 0.2) maybeSpawnHomeSnack(stage);
      return;
    }
  }

  /* 5. 日常多动作轮换 + 阶段专属台词 + 随机掉落投喂小零食 */
  sfx("star");
  const animPool = isEgg
    ? ["is-wiggle", "is-poked"]
    : ["is-poked", "is-wiggle", "is-spin", "is-cheer"];
  const freshAnims = animPool.filter((a) => a !== dinoLastAnim);
  const chosenAnim = freshAnims[Math.floor(Math.random() * freshAnims.length)] || animPool[0];
  dinoLastAnim = chosenAnim;
  triggerDinoAnim(btn, chosenAnim, chosenAnim === "is-spin" ? 680 : 580);

  const lines = isEgg
    ? DINO_EGG_GREETINGS
    : (isPower && Math.random() < 0.35 ? DINO_ULTRA_GREETINGS : DINO_GREETINGS);
  let nextIdx = Math.floor(Math.random() * lines.length);
  if (lines === DINO_GREETINGS && lines.length > 1) {
    while (nextIdx === dinoGreetIdx) nextIdx = Math.floor(Math.random() * lines.length);
    dinoGreetIdx = nextIdx;
  }
  const text = lines[nextIdx]
    .replaceAll("{name}", dinoName())
    .replaceAll("{child}", childName());
  setDinoBubble(text);

  const particleSets = isPower
    ? [["⚡", "🌟", "🔥"], ["✨", "👑", "💛"]]
    : [["💛", "✨", "💚"], ["🎵", "⭐", "💕"], ["🍀", "✨", "💛"]];
  spawnDinoParticles(stage, particleSets[Math.floor(Math.random() * particleSets.length)]);

  if (Math.random() < 0.25) maybeSpawnHomeSnack(stage);
}

/* 首页 CTA 按钮专用品牌 Logo（仅此一处使用，不再抽公共组件） */
const HOME_LOGO_SVG = `<svg class="bc-play-logo" width="724" height="132" viewBox="0 0 724 132" preserveAspectRatio="xMidYMid meet" role="img" aria-label="DinoGo 恐龙英语">
  <defs>
    <filter id="dinogo-sticker-shadow" x="-10%" y="-15%" width="120%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="3.5" flood-color="#1A4D2E" flood-opacity="0.28"/>
    </filter>
    <!-- 逐字歪头排版：DinoGo -->
    <g id="dinogo-text-en" text-anchor="middle" font-weight="400"
       font-family="'ZCOOL KuaiLe', ui-rounded, 'SF Pro Rounded', sans-serif">
      <text x="58"  y="89" font-size="68" transform="rotate(-8 58 89)">D</text>
      <text x="103" y="83" font-size="64" transform="rotate(6 103 83)">i</text>
      <text x="140" y="90" font-size="64" transform="rotate(-5 140 90)">n</text>
      <text x="186" y="84" font-size="64" transform="rotate(7 186 84)">o</text>
      <text x="236" y="90" font-size="68" transform="rotate(-6 236 90)">G</text>
      <text x="285" y="84" font-size="64" transform="rotate(6 285 84)">o</text>
    </g>
    <!-- 逐字歪头排版：恐龙英语 -->
    <g id="dinogo-text-zh" text-anchor="middle" font-weight="400"
       font-family="'ZCOOL KuaiLe', 'Hiragino Maru Gothic ProN', 'Yuanti SC', 'YouYuan', sans-serif">
      <text x="354" y="89" font-size="64" transform="rotate(-6 354 89)">恐</text>
      <text x="418" y="82" font-size="64" transform="rotate(5 418 82)">龙</text>
      <text x="482" y="90" font-size="64" transform="rotate(-5 482 90)">英</text>
      <text x="546" y="83" font-size="64" transform="rotate(6 546 83)">语</text>
    </g>
  </defs>

  <!-- 第 1 层：右侧方案 4 翡翠金冠恐龙徽章 -->
  <g filter="url(#dinogo-sticker-shadow)" transform="translate(604 8) scale(0.222)">
    <circle cx="256" cy="264" r="204" fill="#FFFDF5" stroke="#FFD43B" stroke-width="20"/>
    <path d="M196 138 L212 86 L246 116 L256 76 L266 116 L300 86 L316 138 Z" fill="#FFD43B" stroke="#7A4910" stroke-width="12" stroke-linejoin="round"/>
    <path d="M148 394 L148 228 C148 164 198 134 268 134 C334 134 374 172 374 228 C374 276 342 308 292 308 L244 308 L244 394 Z" fill="#2EB86A" stroke="#145C3E" stroke-width="16" stroke-linejoin="round"/>
    <path d="M144 176 L112 162 L134 206 Z M144 232 L110 226 L136 264 Z M144 288 L112 290 L138 320 Z" fill="#FFB81C" stroke="#145C3E" stroke-width="11" stroke-linejoin="round"/>
    <circle cx="256" cy="204" r="30" fill="#FFFFFF"/>
    <circle cx="264" cy="204" r="16" fill="#1F2937"/>
    <circle cx="259" cy="198" r="5.5" fill="#FFFFFF"/>
    <path d="M294 252 Q322 268 344 246" fill="none" stroke="#145C3E" stroke-width="13" stroke-linecap="round"/>
    <path d="M388 124 L396 142 L414 150 L396 158 L388 176 L380 158 L362 150 L380 142 Z" fill="#FFD43B"/>
  </g>

  <!-- 第 2 层：立体底厚（中英统一深棕，保证白字更干净） -->
  <g transform="translate(0 5)" fill="#6E3F1C" stroke="#6E3F1C" stroke-width="11" stroke-linejoin="round" paint-order="stroke fill">
    <use href="#dinogo-text-en"/>
  </g>
  <g transform="translate(0 5)" fill="#6E3F1C" stroke="#6E3F1C" stroke-width="11" stroke-linejoin="round" paint-order="stroke fill">
    <use href="#dinogo-text-zh"/>
  </g>

  <!-- 第 3 层：白色主字 + 描边（绿色按钮上的反色版本） -->
  <use href="#dinogo-text-en" fill="#FFFFFF" stroke="#764422" stroke-width="10" stroke-linejoin="round" paint-order="stroke fill"/>
  <use href="#dinogo-text-zh" fill="#FFFFFF" stroke="#764422" stroke-width="10" stroke-linejoin="round" paint-order="stroke fill"/>

  <!-- 第 4 层：糖果高光点与童趣小星星 -->
  <g fill="#FFFFFF" opacity="0.82">
    <ellipse cx="44" cy="48" rx="6" ry="3" transform="rotate(-24 44 48)"/>
    <ellipse cx="222" cy="48" rx="7" ry="3" transform="rotate(-22 222 48)"/>
    <ellipse cx="340" cy="46" rx="6" ry="3" transform="rotate(-20 340 46)"/>
    <ellipse cx="470" cy="46" rx="6" ry="3" transform="rotate(-18 470 46)"/>
  </g>
  <path d="M18 38 L21 45 L28 47 L21 50 L18 57 L15 50 L8 47 L15 45 Z" fill="#FFD36E" stroke="#764422" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="313" cy="34" r="4" fill="#A7D979" stroke="#764422" stroke-width="2"/>
</svg>`;

/* 首页静态装饰 SVG（模块级常量，避免每次渲染重复拼接） */
const HOME_TENT_SVG = `<svg viewBox="0 0 120 96" fill="none" aria-hidden="true">
  <ellipse cx="60" cy="84" rx="44" ry="8" fill="#4F8A45" opacity=".28"/>
  <path d="M60 14 L60 4" stroke="#5C411D" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M60 4 L80 10 L60 16 Z" fill="#FF8A4C" stroke="#5C411D" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M16 82 L60 16 L104 82 Z" fill="#FFE6AC" stroke="#5C411D" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M40 82 L60 44 L80 82 Z" fill="#8C6232" stroke="#5C411D" stroke-width="3" stroke-linejoin="round"/>
</svg>`;
const HOME_WORDS_BAG_SVG = `<svg viewBox="0 0 104 96" fill="none" aria-hidden="true">
  <ellipse cx="52" cy="84" rx="34" ry="7" fill="#4F8A45" opacity=".25"/>
  <path d="M36 26 C36 14 68 14 68 26" stroke="#5C411D" stroke-width="4" stroke-linecap="round"/>
  <rect x="20" y="26" width="64" height="54" rx="18" fill="#FFD766" stroke="#5C411D" stroke-width="3.5"/>
  <rect x="28" y="48" width="48" height="22" rx="9" fill="#FFFDF7" stroke="#5C411D" stroke-width="2.6"/>
  <path d="M40 59 H64" stroke="#2E8B57" stroke-width="3.2" stroke-linecap="round"/>
  <circle cx="52" cy="38" r="5" fill="#FF8A4C" stroke="#5C411D" stroke-width="2.2"/>
</svg>`;
const HOME_FERN_L = `<svg class="bc-fern left" viewBox="0 0 110 90" fill="none" aria-hidden="true">
  <path d="M12 88 Q28 42 74 14" stroke="#1E6B47" stroke-width="4" stroke-linecap="round"/>
  <path d="M24 68 C8 54 14 32 32 38 C38 52 34 62 24 68 Z" fill="#7AC766" stroke="#1E6B47" stroke-width="2.5"/>
  <path d="M44 48 C34 26 54 14 66 28 C64 42 54 48 44 48 Z" fill="#9BE382" stroke="#1E6B47" stroke-width="2.5"/>
  <path d="M42 66 C60 56 82 62 84 78 C68 84 52 78 42 66 Z" fill="#63B848" stroke="#1E6B47" stroke-width="2.5"/>
</svg>`;
const HOME_FERN_R = HOME_FERN_L.replace('class="bc-fern left"', 'class="bc-fern right"');

function screenHome() {
  const st = stageMeta(state.stage);
  const next = nextStage(st.key);
  const pending = next && state.growth >= next.min;
  const pct = next ? clamp((state.growth - st.min) / (next.min - st.min), 0, 1) : 1;
  const atMax = st.key === "super";
  const isUltra = st.key === "ultra";
  const ultraOpen = ultraExchangeOpen();
  const ultraPct = clamp(state.growth / ULTRA_MIN, 0, 1);
  const barPct = isUltra ? 1 : atMax ? ultraPct : pct;
  const lv = todayLevels();
  const streak = streakDays();
  const tasks = tasksData(lv, streak);
  const claimableCount = tasks.filter((t) => t.done && !t.claimed).length;
  const freeSpins = Math.max(0, Number(state.spins) || 0);
  const remindCount = claimableCount + freeSpins;
  const hasReward = remindCount > 0;
  const word = reviewWord || (reviewWord = randomWord());
  const curLook = displayStage();
  const dinoCls = curLook === "ultra" ? "ultra" : "";
  const evoReady = pending || (atMax && ultraOpen);
  const evoAction = isUltra || (atMax && ultraOpen) ? "open-ultra-dex" : pending ? "evolve" : "growth-info";
  const evoSub = isUltra ? "究极体已解锁" : evoReady ? "可进化 · 点我!" : `成长 ${Math.round(barPct * 100)}% · 连续${streak}天`;
  const ringC = 138.23;
  const ringOffset = (ringC * (1 - barPct)).toFixed(2);

  const nestSvg = `<svg viewBox="0 0 120 100" fill="none" aria-hidden="true">
    <circle cx="60" cy="48" r="38" fill="#FFD766" opacity="${hasReward ? ".28" : ".12"}"/>
    <ellipse cx="60" cy="76" rx="44" ry="15" fill="#C89B63" stroke="#5C411D" stroke-width="3.5"/>
    <ellipse cx="60" cy="72" rx="34" ry="9" fill="#9E723C"/>
    <ellipse cx="60" cy="50" rx="22" ry="29" fill="#FFFDF7" stroke="#5C411D" stroke-width="3.5"/>
    <circle cx="51" cy="43" r="5" fill="#FF8A4C" opacity=".82"/>
    <circle cx="68" cy="54" r="6" fill="#FFD766" opacity=".9"/>
    <circle cx="54" cy="62" r="4" fill="#3FA46A" opacity=".78"/>
  </svg>`;

  return `<section class="screen basecamp-screen ${heroSkyClass()}" data-screen="home">
    ${skyFx()}
    ${ambientFxLayer()}
    <div class="hero-deco" aria-hidden="true">
      ${skyPhase() === "night" ? `<span class="firefly x1"></span><span class="firefly x2"></span><span class="firefly x3"></span><span class="firefly x4"></span><span class="firefly x5"></span>` : ""}
    </div>
    <div class="bc-hills" aria-hidden="true"><div class="bc-hill h1"></div><div class="bc-hill h2"></div><div class="bc-hill h3"></div></div>
    ${HOME_FERN_L}${HOME_FERN_R}

    <header class="bc-hud">
      <button class="bc-evo-hud ${evoReady ? "is-ready" : ""}" data-action="${evoAction}" aria-label="恐龙成长与进化">
        <span class="bc-ring-wrap">
          <svg class="bc-ring-svg" viewBox="0 0 52 52" aria-hidden="true">
            <circle class="bc-ring-track" cx="26" cy="26" r="22"></circle>
            <circle class="bc-ring-fill" cx="26" cy="26" r="22" stroke-dasharray="${ringC}" stroke-dashoffset="${ringOffset}"></circle>
          </svg>
          <span class="bc-ring-ava"><img src="${avatarArtSrc()}" alt=""></span>
        </span>
        <span class="bc-evo-info">
          <span class="bc-evo-stage">${esc(dinoName())} · ${st.name}</span>
          <span class="bc-evo-sub">${evoSub}</span>
        </span>
      </button>
      <div class="bc-hud-right">
        ${starPill()}
        <button class="parent-gate" data-action="parent-gate" aria-label="家长角，长按 1.5 秒进入">${I.lock(14)}<span>家长</span></button>
      </div>
    </header>

    <div class="bc-world" data-basecamp-world>
      <button class="bc-prop bc-prop-tent" data-action="tab" data-screen="collect" aria-label="恐龙图鉴与换装">
        ${HOME_TENT_SVG}<span class="bc-prop-label">图鉴 · 装扮</span>
      </button>
      <button class="bc-prop bc-prop-words" data-action="tab" data-screen="words" aria-label="我的单词本">
        ${HOME_WORDS_BAG_SVG}<span class="bc-prop-label">单词本</span>
      </button>
      <div class="bc-dino-stage">
        <div class="bc-bubble">${esc(DINO_GREETINGS[dinoGreetIdx].replaceAll("{name}", dinoName()).replaceAll("{child}", childName()))}</div>
        <div class="bc-dino-pad"></div>
        <div class="bc-dino-shadow"></div>
        <button class="bc-dino-btn ${dinoCls}" data-action="poke-dino" aria-label="和小恐龙${esc(dinoName())}互动">${dino(curLook)}</button>
      </div>
      <button class="bc-prop bc-prop-nest ${hasReward ? "has-reward" : ""}" data-action="nest-open" aria-label="恐龙蛋巢奖励与今日任务">
        ${nestSvg}
        ${remindCount > 0 ? `<span class="bc-prop-badge">${remindCount}</span>` : ""}
        <span class="bc-prop-label">蛋巢奖励</span>
      </button>
      <div class="bc-word-sign">
        <div class="bc-sign-board">
          <div class="bc-sign-top">
            <span class="bc-sign-tag">每日一词</span>
            <button class="bc-sign-mini-btn" data-action="speak-word" data-word="${word.word}" aria-label="朗读 ${word.word}">${I.speaker(18, "#B4811C")}</button>
          </div>
          <button type="button" style="width:100%" data-action="open-review" aria-label="打开单词跟读 ${word.word}">
            <span class="bc-sign-word w-word">${word.word}</span>
            <span class="bc-sign-zh">${word.zh} · 点我跟读</span>
          </button>
        </div>
        <div class="bc-sign-post"></div>
      </div>
    </div>

    <div class="bc-cta-bar">
      <button class="bc-play-btn" data-action="tab" data-screen="map" aria-label="进入恐龙乐园闯关">
        ${HOME_LOGO_SVG}
      </button>
    </div>
  </section>`;
}


/* ------------------------------------------------ achievements */
/* 12 枚徽章全部由现有存档实时计算，不新增存档字段 */
const ACH_CATS = [
  { id: "streak", name: "坚持", tone: "gold" },
  { id: "words", name: "学习", tone: "blue" },
  { id: "level", name: "闯关", tone: "green" },
  { id: "collect", name: "收集", tone: "purple" },
];
const ACH_TONE_INK = { gold: "#8A5A10", blue: "#265A80", green: "#2C7A4C", purple: "#5B3FA0" };
const ACH_TONE_BY_CAT = Object.fromEntries(ACH_CATS.map((c) => [c.id, c.tone]));
function achTone(catId) {
  return ACH_TONE_BY_CAT[catId] || "gold";
}
function achievementList() {
  const streak = streakDays();
  const words = Number(state.words) || 0;
  const levels = totalLevelsDone();
  const three = Number(state.threeStars) || 0;
  const dex = (state.dex || []).length;
  const ultra = ultraBaseOwned() ? 1 : 0;
  const raw = [
    { id: "streak3", cat: "streak", name: "小小坚持", desc: "连续学习 3 天", goal: 3, value: streak, unit: "天", icon: (c) => I.flame(22, c) },
    { id: "streak7", cat: "streak", name: "一周不落", desc: "连续学习 7 天", goal: 7, value: streak, unit: "天", icon: (c) => I.flame(22, c) },
    { id: "streak14", cat: "streak", name: "习惯成自然", desc: "连续学习 14 天", goal: 14, value: streak, unit: "天", icon: (c) => I.flame(22, c) },
    { id: "words10", cat: "words", name: "单词萌芽", desc: "累计学会 10 个单词", goal: 10, value: words, unit: "词", icon: (c) => I.book(22, c) },
    { id: "words50", cat: "words", name: "单词小达人", desc: "累计学会 50 个单词", goal: 50, value: words, unit: "词", icon: (c) => I.book(22, c) },
    { id: "words100", cat: "words", name: "百词斩", desc: "累计学会 100 个单词", goal: 100, value: words, unit: "词", icon: (c) => I.book(22, c) },
    { id: "level1", cat: "level", name: "第一声吼", desc: "完成 1 次闯关", goal: 1, value: levels, unit: "次", icon: (c) => I.flag(22, c) },
    { id: "level10", cat: "level", name: "闯关小能手", desc: "累计完成 10 次闯关", goal: 10, value: levels, unit: "次", icon: (c) => I.flag(22, c) },
    { id: "level30", cat: "level", name: "关卡达人", desc: "累计完成 30 次闯关", goal: 30, value: levels, unit: "次", icon: (c) => I.flag(22, c) },
    { id: "three1", cat: "collect", name: "满星初体验", desc: "首次拿到满分 5 星", goal: 1, value: three, unit: "次", icon: (c) => star(22, "#FFE7A0", c) },
    { id: "dex4", cat: "collect", name: "图鉴新星", desc: "收集 4 种恐龙形态", goal: 4, value: dex, unit: "种", icon: (c) => I.bag(22, c) },
    { id: "ultra", cat: "collect", name: "究极相逢", desc: "解锁究极体形态", goal: 1, value: ultra, unit: "", icon: (c) => I.crownMini(22, c) },
  ];
  return raw.map((a) => {
    const value = Math.max(0, Number(a.value) || 0);
    const done = value >= a.goal;
    const pct = done ? 100 : clamp(Math.round((value / a.goal) * 100), 0, 99);
    const sub = done ? "已点亮" : a.unit ? `${Math.min(value, a.goal)} / ${a.goal} ${a.unit}` : "未解锁";
    return { ...a, value, done, pct, sub };
  });
}
/* 首页卡片展示 4 枚：优先已点亮，再从不同分类里挑最接近达成的 */
function featuredAchievements(list) {
  const picked = list.filter((a) => a.done).slice(0, 4);
  const rest = list.filter((a) => !a.done).sort((a, b) => b.pct - a.pct);
  const cats = new Set(picked.map((a) => a.cat));
  for (const a of rest) {
    if (picked.length >= 4) break;
    if (cats.has(a.cat)) continue;
    picked.push(a);
    cats.add(a.cat);
  }
  for (const a of rest) {
    if (picked.length >= 4) break;
    if (!picked.includes(a)) picked.push(a);
  }
  return picked.slice(0, 4);
}
function achBadge(a) {
  const tone = achTone(a.cat);
  return `<button class="ach ${a.done ? "is-done" : "is-locked"}" data-action="ach-detail" data-id="${a.id}" aria-label="${a.name}，${a.done ? "已点亮" : a.sub}">
    <span class="medal tone-${tone}" style="--p:${a.pct}">
      <span class="ach-face">${a.done ? a.icon(ACH_TONE_INK[tone]) : I.lock(16, "#B9AE99")}</span>
      ${a.done ? `<span class="dot">${I.check(8)}</span>` : ""}
    </span>
    <b>${a.name}</b>
    <span class="ach-sub">${a.sub}</span>
  </button>`;
}
function achCard() {
  const list = achievementList();
  const done = list.filter((a) => a.done).length;
  const pct = Math.round((done / list.length) * 100);
  return `<div class="card ach-card">
    <div class="ach-head">
      <div class="ach-title"><span class="ach-title-ic">${I.crownMini(14, "#8A5A10")}</span><b>成就徽章</b></div>
      <span class="ach-count"><b class="num">${done}</b> / ${list.length} 已点亮</span>
    </div>
    <div class="ach-track"><i style="width:${pct}%"></i></div>
    <div class="ach-list">${featuredAchievements(list).map(achBadge).join("")}</div>
    <button class="ach-all" data-action="open-achievements">查看全部 ${list.length} 枚成就 ${I.chevron(10)}</button>
  </div>`;
}
function openAchievements() {
  const list = achievementList();
  const done = list.filter((a) => a.done).length;
  const pct = Math.round((done / list.length) * 100);
  const groups = ACH_CATS.map((cat) => {
    const items = list.filter((a) => a.cat === cat.id);
    const got = items.filter((a) => a.done).length;
    return `<section class="achv-cat">
      <div class="achv-cat-head"><span class="achv-dot tone-${cat.tone}"></span><b>${cat.name}</b><em>${got} / ${items.length}</em></div>
      <div class="achv-grid">${items.map(achBadge).join("")}</div>
    </section>`;
  }).join("");
  openOverlay(`<div class="overlay">
    <div class="sheet achv-sheet">
      <div class="grab"></div>
      <button class="achv-close" data-action="close-overlay" aria-label="关闭">${I.close(15)}</button>
      <div class="achv-hero">
        <div class="achv-ring" style="--p:${pct}"><span>${done}<em>/${list.length}</em></span></div>
        <div class="achv-hero-txt"><h2>成就徽章</h2><p>${done ? `已点亮 ${done} 枚，还差 ${list.length - done} 枚就集齐啦` : "每一次学习，都会点亮一枚新徽章"}</p></div>
      </div>
      <div class="achv-tip">${spark(11, "#F0B53B")} 完成条件会自动点亮，进度随学习实时更新</div>
      <div class="achv-groups">${groups}</div>
      <div class="sheet-actions"><button class="btn" data-action="close-overlay">继续加油</button></div>
    </div>
  </div>`);
  sfx("tap");
}


/* ------------------------------------------------ profile */
function screenProfile() {
  const st = stageMeta(state.stage);
  const labels = ["一", "二", "三", "四", "五", "六", "日"];
  const today = new Date();
  const dow = (today.getDay() + 6) % 7;
  const days = labels.map((label, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - dow + i);
    const rec = state.log[dateKey(date)] || { levels: 0 };
    return [label, rec.levels * 2, Math.min(76, 12 + rec.levels * 24), i === dow];
  });
  const weekMin = days.reduce((n, d) => n + d[1], 0);
  const wordsCount = state.words;
  return `<section class="screen" data-screen="profile">
    <div class="scroll profile-scroll">
      <div class="profile-head">
        <button class="circle-btn" data-action="home" aria-label="返回">${I.back(18)}</button>
        <div class="t"><h1>成长档案</h1><p>${esc(childName())} · 和${esc(dinoName())}一起长大的第 ${joinedDays()} 天</p></div>
        <button class="circle-btn" data-action="settings" aria-label="设置">${I.gear(19)}</button>
      </div>

      <div class="profile-card">
        <svg class="leaf" viewBox="0 0 100 100"><path d="M96 96C92 52 68 20 24 6c8 34 24 58 48 70-18-12-32-26-40-44 24 20 44 42 64 64z" fill="#8FC47A"/></svg>
        <div class="pc-ava"><img class="ava-icon" src="${avatarArtSrc()}" alt=""></div>
        <div class="pc-main"><b>${esc(childName())}</b><span class="lv">LV.${stageIndex(state.stage) + 1}</span><p>加入 ${joinedDays()} 天 · 累计闯关 ${totalLevelsDone()} 次</p></div>
        <div class="pc-stage"><span class="chip">${I.leaf(11)} ${st.name}</span><p>图鉴 No.${String(stageIndex(state.stage) + 1).padStart(3, "0")}</p></div>
      </div>

      <div class="stat-row">
        <div class="stat-card"><div class="v">${star(13)}<span class="num">${fmt(starBalance())}</span></div><div class="k">我的星星</div></div>
        <div class="stat-card"><div class="v num">${wordsCount}</div><div class="k">已学单词</div></div>
        <div class="stat-card"><div class="v num">${state.dex.length}</div><div class="k">已收集恐龙</div></div>
      </div>

      <div class="card chart-card">
        <div class="ch-head">
          <div><div class="lb">WEEKLY REPORT · 本周学习</div><div class="v">${weekMin} <small>分钟</small></div></div>
          <div class="goal">目标 10 分钟 ${weekMin >= 10 ? "✓" : ""}</div>
        </div>
        <div class="chart">
          <div class="gl"></div>
          ${days.map(([d, mins, h, today]) => `<div class="col ${today ? "today" : ""}">
            ${today ? `<span class="tip">${mins}′</span>` : ""}
            <div class="b" style="height:${h}px"></div><span class="d">${d}</span>
          </div>`).join("")}
        </div>
      </div>

      ${achCard()}

      <div class="quote-card">
        <div class="qi">${I.flame(18, "#E2A62E")}</div>
        <div class="q">${esc(dinoName())}说：「今天也一起学 10 分钟吧，我离超级霸王龙又近了一步！」</div>
      </div>

      <div class="profile-cta"><button class="btn" data-action="start-quiz">去闯关，帮${esc(dinoName())}进化 <span class="hint">+120 EXP</span></button></div>
    </div>
  </section>`;
}


function openNest() {
  const lv = todayLevels();
  const streak = streakDays();
  const tasks = tasksData(lv, streak);
  const doneCount = tasks.filter((t) => t.done).length;
  const spins = Math.max(0, Number(state.spins) || 0);
  openOverlay(`<div class="overlay">
    <div class="sheet nest-sheet">
      <div class="grab"></div>
      <div class="nest-sheet-head">
        <h2>恐龙蛋巢</h2>
        <span class="nest-sheet-count">${doneCount}/3</span>
      </div>
      <div class="sheet-sub">达成今日任务即可点右侧领取奖励（每天 0 点刷新）；免费抽奖永不过期且不占每日星星抽奖次数。</div>
      <div class="nest-tasks">
        ${tasks.map((t) => {
          const canClaim = t.done && !t.claimed;
          const right = canClaim
            ? `<button type="button" class="task-claim" data-action="claim-nest-task" data-id="${t.id}">领取 ${t.reward}</button>`
            : t.claimed
              ? `<span class="reward claimed">已领取</span><span class="check">${I.check(11)}</span>`
              : `<span class="reward">${t.reward}</span><span class="check"></span>`;
          return `<div class="task${t.claimed ? " done" : ""}${canClaim ? " claimable" : ""}">
            <div class="ico ${t.color}">${t.icon(16)}</div>
            <div class="t-body"><div class="t-title">${t.title}</div><div class="t-sub">${t.sub}</div></div>
            ${right}
          </div>`;
        }).join("")}
      </div>
      <button class="btn yellow nest-wheel" data-action="wheel-open">${I.gift(20, "#4C3306")} 打开 DinoGo 恐龙转盘${spins ? `<span class="hint">免费 ${spins} 次</span>` : ""}</button>
      <div class="sheet-actions">
        <button class="btn ghost" data-action="close-overlay">完成</button>
      </div>
    </div>
  </div>`);
}


/* 成长路径抽屉：点击头像查看各阶段门槛与当前进度 */
function openGrowth() {
  const now = stageIndex(state.stage);
  const ultraLeft = Math.max(0, ULTRA_MIN - state.growth);
  const rows = STAGES.filter((s) => s.key !== "ultra").map((s, i) => {
    const reached = i <= now;
    const cur = i === now && state.stage !== "ultra";
    return `<div class="growth-row${reached ? " reached" : ""}${cur ? " current" : ""}">
      <span class="gr-dot"></span>
      <span class="gr-name">${s.name}<em>${s.phase}</em></span>
      <span class="gr-min num">${s.min} 成长值</span>
      <span class="gr-state">${cur ? "当前" : reached ? "已达成" : "未解锁"}</span>
    </div>`;
  }).join("");
  openOverlay(`<div class="overlay">
    <div class="sheet">
      <div class="grab"></div>
      <h2>成长路径</h2>
      <div class="sheet-sub">答对题目和完成闯关都会攒成长值，攒满就能进化。自动进化到完全体后，究极体可用星星兑换。</div>
      <div class="growth-list">${rows}</div>
      <div class="ultra-note">究极体 · 已解锁 ${ultraBaseOwned() ? "是" : "否"}${ultraLeft ? ` · 还差 ${ultraLeft} 成长值` : " · 已开放星星兑换"}</div>
      <div class="sheet-actions">
        <button class="btn" data-action="close-overlay">知道啦</button>
      </div>
    </div>
  </div>`);
}

function openReview() {
  const w = reviewWord || (reviewWord = randomWord());
  resetVoice();
  openOverlay(`<div class="overlay">
    <div class="sheet word-sheet">
      <div class="grab"></div>
      <div class="eyebrow">RANDOM WORDS</div>
      <button class="word-art" data-action="speak-word" data-word="${w.word}" aria-label="播放 ${w.word} 发音">${w.art()}</button>
      <button class="word-big" data-action="speak-word" data-word="${w.word}" aria-label="播放 ${w.word} 发音">${w.word}</button>
      <div class="word-phon">${w.phon}</div>
      <div class="word-zh">${wordPosLabel(w)} ${w.zh}</div>
      <div class="tip">例句：${w.example}</div>
      <button class="btn speak-btn" data-action="record-say">${I.speaker(18)} 跟着读</button>
      <div class="sheet-actions">
        <button class="btn ghost" data-action="play-voice">${I.speaker(18)} 回放声音</button>
        <button class="btn" data-action="close-overlay">我记住啦</button>
      </div>
    </div>
  </div>`);
}

/* ============================================================
   DinoGo · 恐龙英语 — 词汇（words）+ 恐龙图鉴（dex）
   底部 Tab 3：词汇本（按 A–Z 分组）
   恐龙图鉴并入「收藏 → 图鉴」，用 dexBody() 渲染
   ============================================================ */

let dexFilter = "all";
let wordsLetter = "all";
let wordsTopic = "all";

/* ------------------------------------------------ dex */
const DEX_FILTERS = [["all", "全部"], ["baby", "幼年期"], ["teen", "成长期"], ["adult", "成熟期"], ["super", "完全体"], ["ultra", "究极体"]];
const DEX_FILTER_PHASES = { baby: "幼年期", teen: "成长期", adult: "成熟期", super: "完全体", ultra: "究极体" };

function dexRewardInfo() {
  if (state.dex.length >= 6) return { title: "图鉴全收集 · 珊瑚海湾", note: `所有形态都已收录，${esc(dinoName())}为你骄傲`, cur: 6, max: 6, reward: "全部完成" };
  if (state.dex.length >= 4) return { title: "收集奖励 · 珊瑚海湾", note: `再发现 ${6 - state.dex.length} 种形态，解锁「珊瑚海湾」背景`, cur: state.dex.length, max: 6, reward: "珊瑚海湾" };
  return { title: "收集奖励 · 静谧湖畔", note: `再发现 ${4 - state.dex.length} 种形态，解锁「静谧湖畔」背景`, cur: state.dex.length, max: 4, reward: "静谧湖畔" };
}

/* 图鉴正文：收藏 Tab 内嵌使用（不含 .scroll 与底部 Tab） */
function dexBody() {
  /* 究极体筛选下，超级霸王龙统一在下方「究极体图鉴」里展示，避免重复 */
  const list = STAGES.filter((d) => (dexFilter === "all" || d.phase === DEX_FILTER_PHASES[dexFilter])
    && !(dexFilter === "ultra" && d.key === "ultra"));
  const reward = dexRewardInfo();
  const pct = Math.round((state.dex.length / STAGES.length) * 100);
  const ultraOpen = ultraExchangeOpen();
  const ultraOwned = ultraBaseOwned();
  return `<div class="dex-sum card">
      <div class="ds-main">
        <div class="ds-row"><b>图鉴收集度</b><span class="num">${pct}%</span></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="ds-foot">${spark(10, "#F0B53B")} 已收录 ${state.dex.length} / ${STAGES.length} 种形态 · 继续成长解锁传说</div>
      </div>
      <div class="ds-badge">${I.book(26)}</div>
    </div>

    <div class="dex-filters">${DEX_FILTERS.map(([id, label]) => `<button class="f ${dexFilter === id ? "on" : ""}" data-action="filter-dex" data-filter="${id}">${label}</button>`).join("")}</div>

    ${list.length ? `<div class="dex-grid">
      ${list.map((d) => {
        const isUltra = d.key === "ultra";
        const found = isUltra ? ultraOwned : state.dex.includes(d.key);
        const isNow = d.key === state.stage;
        const bgT = (stageIndex(d.key) % 5) + 1;
        const ultraHint = ultraOpen ? `${ULTRA_PRICE}★ 兑换` : `${ULTRA_MIN} 成长值开放`;
        const nm = found || isUltra ? d.name : "未发现";
        const stg = found ? d.phase : isUltra ? ultraHint : "???";
        const inner = `${found ? `<span class="rare r${d.rarity}">★</span>` : isUltra && ultraOpen ? "" : `<span class="lock-ic">${I.lock(13)}</span>`}
          ${!found && isUltra && ultraOpen ? `<span class="buy-tag">${star(10)}${ULTRA_PRICE}</span>` : ""}
          ${isNow ? `<span class="now-tag">当前</span>` : ""}
          <div class="pic t${bgT}">${dino(d.key)}</div>
          <div class="nm">${nm}</div>
          <div class="stg">${stg}</div>`;
        const cls = `dex-card ${found ? "" : "locked"} ${isNow ? "current" : ""}`;
        if (isUltra) {
          const action = found ? "pick-ultra" : "buy-ultra";
          const pickSkin = ultraSkinOwned(state.ultraSkin) ? state.ultraSkin : ((state.ultraOwned || [])[0] || 1);
          return `<button class="${cls}" data-action="${action}" data-id="${pickSkin}" data-skin="${pickSkin}" aria-label="${found ? d.name : `${d.name} 兑换`}">${inner}</button>`;
        }
        return `<div class="${cls}" aria-label="${found ? d.name : "未发现"}">${inner}</div>`;
      }).join("")}
    </div>` : ""}

    ${dexFilter === "ultra" ? ultraDexSection() : ""}

    <div class="dex-reward">
      <div class="dr-ic"><div class="bg-thumb ${state.dex.length >= 4 ? "sunset" : "jungle"}" style="width:100%;height:100%;border-radius:0"></div></div>
      <div class="dr-main">
        <div class="dr-row"><b>${reward.title}</b><span>${reward.cur} / ${reward.max}</span></div>
        <div class="bar"><i style="width:${Math.round((reward.cur / reward.max) * 100)}%"></i></div>
        <div class="dr-note">${reward.note}</div>
      </div>
      <div class="dr-lock">${reward.cur >= reward.max ? I.check(14, "#B4811C") : I.lock(14, "#B4811C")}</div>
    </div>`;
}

/* 究极体图鉴：超级霸王龙的 4 种形态 + 10 种机甲恐龙，均需 10★ 单独解锁 */
function ultraDexSection() {
  const open = ultraExchangeOpen();
  const allUltra = [...ULTRA_SKINS, ...ULTRA_DINOS];
  const total = allUltra.length;
  const ownedCount = allUltra.filter((d) => ultraSkinOwned(d.id)).length;
  const head = open
    ? `${ULTRA_PRICE}★/只 · 已兑换 ${ownedCount}/${total}`
    : `成长值达到 ${ULTRA_MIN} 后开放 · 还差 ${Math.max(0, ULTRA_MIN - state.growth)}`;
  const cards = allUltra.map((d) => {
    const owned = ultraSkinOwned(d.id);
    const on = state.stage === "ultra" && state.ultraSkin === d.id;
    return `<button class="skin-card form-card ${owned ? "" : "locked"} ${on && owned ? "on" : ""}" data-action="${owned ? "pick-ultra" : "buy-ultra"}" data-id="${d.id}" data-skin="${d.id}">
      <div class="pic">${dino("ultra", { skin: d.id })}</div>
      <div class="nm">${d.name}</div>
      <div class="sub">${owned ? d.sub : open ? `${ULTRA_PRICE}★ 兑换` : "未解锁"}</div>
      ${owned && on ? `<span class="cur">使用中</span>` : ""}
      ${owned ? "" : open ? `<span class="buy-tag">${star(10)}${ULTRA_PRICE}</span>` : `<span class="lock-ic">${I.lock(13)}</span>`}
    </button>`;
  }).join("");
  return `<div class="skin-head"><b>究极体图鉴</b><span>${head}</span></div>
    <div class="skin-grid">${cards}</div>`;
}

/* ------------------------------------------------ words */
/* 词汇本：按 8 大生活语义分类筛选 + A–Z 字母分组的贴纸收集册；已解锁排前、未解锁紧凑折叠 */
function allWordsAlpha(topicFilter = "all") {
  const byWord = new Map();
  const add = (w, unlocked) => {
    /* 同拼写 + 同语义分类只保留一条，优先展示已解锁的那条；颜色与同拼写食物/名词分开 */
    const tid = wordTopicId(w);
    const key = `${w.word}|${tid}`;
    const exist = byWord.get(key);
    if (!exist || (!exist.unlocked && unlocked)) byWord.set(key, { w, unlocked, topicId: tid });
  };
  allThemeWords().forEach((w) => add(w, isWordUnlocked(w.word, w.themeId, w.sceneId)));
  if (typeof colorWordsForDex === "function") {
    colorWordsForDex().forEach((w) => add(w, isWordUnlocked(w.word, "color", "")));
  }
  const groupMap = new Map();
  const topicCounts = {};
  let total = 0;
  let learned = 0;
  [...byWord.values()]
    .sort((a, b) => a.w.word.localeCompare(b.w.word, "en"))
    .forEach(({ w, unlocked, topicId }) => {
      total += 1;
      if (unlocked) learned += 1;
      topicCounts[topicId] = (topicCounts[topicId] || 0) + 1;
      if (topicFilter !== "all" && topicId !== topicFilter) return;
      const L = (w.word && w.word[0] ? w.word[0] : "#").toUpperCase();
      let g = groupMap.get(L);
      if (!g) groupMap.set(L, (g = { letter: L, unlocked: [], locked: [] }));
      if (unlocked) g.unlocked.push(w);
      else g.locked.push(w);
    });
  const groups = [...groupMap.values()].sort((a, b) => a.letter.localeCompare(b.letter, "en"));
  return { groups, letterSet: new Set(groupMap.keys()), topicCounts, total, learned };
}

function screenWords() {
  const { groups, letterSet, topicCounts, total, learned } = allWordsAlpha(wordsTopic);
  if (wordsLetter !== "all" && !letterSet.has(wordsLetter)) wordsLetter = "all";
  const shown = wordsLetter === "all" ? groups : groups.filter((g) => g.letter === wordsLetter);
  /* 进页或切字母时预加载首屏可见的最多 12 个已解锁单词语音，减少首次点击等待 */
  if (typeof preloadVoice === "function") {
    const initialVoices = [];
    for (const g of shown) {
      for (const w of g.unlocked) {
        if (w && w.word) {
          initialVoices.push(w.word);
          if (initialVoices.length >= 12) break;
        }
      }
      if (initialVoices.length >= 12) break;
    }
    if (initialVoices.length) preloadVoice(initialVoices);
  }

  const pct = total ? Math.round((learned / total) * 100) : 0;
  const ringC = 138.23;
  const ringOff = (ringC * (1 - pct / 100)).toFixed(2);
  const heroTip = learned >= total && total > 0
    ? "全部单词已收集！太棒啦"
    : learned === 0
      ? "去闯关答对单词，就能贴进收集册"
      : `已点亮 ${learned} 张贴纸，再学 ${total - learned} 词集齐`;

  const topicBar = WORD_TOPICS.map((t) => {
    const cnt = t.id === "all" ? total : (topicCounts[t.id] || 0);
    return `<button type="button" class="wt${wordsTopic === t.id ? " on" : ""}" data-action="filter-word-topic" data-topic="${t.id}">
      <span class="wt-em" aria-hidden="true">${t.emoji}</span><span>${t.label}</span><em>${cnt}</em>
    </button>`;
  }).join("");

  const index = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")
    .map((L) => {
      const has = letterSet.has(L);
      return `<button type="button" class="wl${wordsLetter === L ? " on" : ""}${has ? "" : " off"}" data-action="filter-word" data-letter="${L}"${has ? "" : " disabled"}>${L}</button>`;
    }).join("");

  const groupsHtml = shown.map((g) => {
    const gTotal = g.unlocked.length + g.locked.length;
    const gPct = gTotal ? Math.round((g.unlocked.length / gTotal) * 100) : 0;
    const unlockedHtml = g.unlocked.length
      ? `<div class="wg-grid">${g.unlocked.map((w, idx) => {
          const topic = wordTopicMeta(w);
          return `<button type="button" class="word-card" data-action="speak-word" data-word="${esc(w.word)}" aria-label="朗读 ${w.word} ${w.zh}">
            <div class="wc-top">
              ${topic.label ? `<span class="wc-pos cat-${topic.id}">${topic.label}</span>` : `<span></span>`}
              <span class="wc-say" aria-hidden="true">${I.speaker(14, "#3B7A4A")}</span>
            </div>
            <div class="wc-art t${idx % 4}">${w.art()}</div>
            <div class="wc-word">${esc(w.word)}</div>
            <div class="wc-zh">${esc(w.zh || "")}</div>
            ${w.phon ? `<div class="wc-phon">${esc(w.phon)}</div>` : ""}
          </button>`;
        }).join("")}</div>`
      : "";

    const maxChips = 6;
    const shownLocked = g.locked.slice(0, maxChips);
    const moreLocked = g.locked.length - shownLocked.length;
    const lockedHtml = g.locked.length
      ? `<div class="wg-locked-grid">
          ${shownLocked.map((w) => `<div class="word-lock-chip" aria-label="未解锁单词">
            <span class="wlc-ic">${I.lock(12, "#B9AE99")}</span>
            <b>???</b>
            ${categoryZh(w) ? `<em>${categoryZh(w)}</em>` : ""}
          </div>`).join("")}
          ${moreLocked > 0 ? `<div class="word-lock-chip is-more">+${moreLocked} 个待解锁</div>` : ""}
        </div>`
      : "";

    return `<div class="word-group">
      <div class="wg-head">
        <span class="wg-badge">${g.letter}</span>
        <div class="wg-prog">
          <span class="wg-cnt"><b>${g.unlocked.length}</b> / ${gTotal} 词</span>
          <span class="wg-bar"><i style="width:${gPct}%"></i></span>
        </div>
      </div>
      ${unlockedHtml}
      ${lockedHtml}
    </div>`;
  }).join("");

  return `<section class="screen has-tab" data-screen="words">
    <div class="scroll">
      <div class="words-hero">
        <div class="wh-ring" aria-hidden="true">
          <svg viewBox="0 0 52 52">
            <circle class="wh-ring-bg" cx="26" cy="26" r="22"></circle>
            <circle class="wh-ring-fg" cx="26" cy="26" r="22" stroke-dasharray="${ringC}" stroke-dashoffset="${ringOff}"></circle>
          </svg>
          <span class="num">${pct}%</span>
        </div>
        <div class="wh-info">
          <div class="wh-row">
            <h1>单词本</h1>
            <span class="words-count"><b class="num">${learned}</b><span>/ ${total} 词</span></span>
          </div>
          <p>${heroTip}</p>
        </div>
      </div>

      <div class="wt-bar" role="tablist" aria-label="按主题分类筛选">
        ${topicBar}
      </div>

      <div class="wl-bar" role="tablist" aria-label="按字母筛选">
        <button type="button" class="wl all${wordsLetter === "all" ? " on" : ""}" data-action="filter-word" data-letter="all">ALL</button>
        ${index}
      </div>

      ${groupsHtml}

      <div class="words-foot">${I.leaf(12)} 点击单词贴纸听发音，闯关答对自动解锁新贴纸</div>
    </div>
    ${tabbar("words")}
  </section>`;
}

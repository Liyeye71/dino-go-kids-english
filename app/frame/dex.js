/* ============================================================
   DinoGo · 恐龙英语 — 词汇（words）+ 恐龙图鉴（dex）
   底部 Tab 3：词汇本（按 A–Z 分组）
   恐龙图鉴并入「收藏 → 图鉴」，用 dexBody() 渲染
   ============================================================ */

let dexFilter = "all";
let wordsPos = "all";

/* ------------------------------------------------ dex */
const DEX_FILTERS = [["all", "全部"], ["baby", "幼年期"], ["teen", "成长期"], ["adult", "成熟期"], ["super", "完全体"], ["ultra", "究极体"]];
const DEX_FILTER_PHASES = { baby: "幼年期", teen: "成长期", adult: "成熟期", super: "完全体", ultra: "究极体" };

function dexRewardInfo() {
  if (state.dex.length >= 6) return { title: "图鉴全收集 · 珊瑚海湾", note: `所有形态都已收录，${dinoName()}为你骄傲`, cur: 6, max: 6, reward: "全部完成" };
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
/* 词汇本：只展示闯关答对后解锁的单词，未解锁的灰化占位；按词性分组 */
const WORD_POS_ORDER = ["noun", "verb", "part", "adj", "adv", "num", "other"];
/* 颜色归入名词组，但行内标签仍显示“颜色” */
function wordGroupKey(w) {
  if (!w) return "other";
  return w.category === "color" ? "noun" : (w.category || "other");
}
function allWordsAlpha() {
  const byWord = new Map();
  const add = (w, unlocked) => {
    /* 同拼写 + 同词性只保留一条，优先展示已解锁的那条；颜色与同拼写名词分开 */
    const key = `${w.word}|${w.category || ""}`;
    const exist = byWord.get(key);
    if (!exist || (!exist.unlocked && unlocked)) byWord.set(key, { w, unlocked });
  };
  allThemeWords().forEach((w) => add(w, isWordUnlocked(w.word, w.themeId, w.sceneId)));
  if (typeof colorWordsForDex === "function") {
    colorWordsForDex().forEach((w) => add(w, isWordUnlocked(w.word, "color", "")));
  }
  const groupMap = new Map();
  let total = 0;
  let learned = 0;
  [...byWord.values()]
    .sort((a, b) => a.w.word.localeCompare(b.w.word, "en"))
    .forEach(({ w, unlocked }) => {
      total += 1;
      if (unlocked) learned += 1;
      const pos = wordGroupKey(w);
      let g = groupMap.get(pos);
      if (!g) groupMap.set(pos, (g = { pos, label: CATEGORY_ZH[pos] || "其他", words: [] }));
      g.words.push({ w, unlocked });
    });
  const rank = (pos) => {
    const i = WORD_POS_ORDER.indexOf(pos);
    return i < 0 ? WORD_POS_ORDER.length : i;
  };
  const groups = [...groupMap.values()].sort((a, b) => rank(a.pos) - rank(b.pos));
  return { groups, total, learned };
}

function screenWords() {
  const { groups, total, learned } = allWordsAlpha();
  const shown = wordsPos === "all" ? groups : groups.filter((g) => g.pos === wordsPos);
  /* 进页或切词性时预加载首屏可见的最多 12 个已解锁单词语音，减少首次点击等待 */
  if (typeof preloadVoice === "function") {
    const initialVoices = [];
    for (const g of shown) {
      for (const item of g.words) {
        if (item.unlocked && item.w && item.w.word) {
          initialVoices.push(item.w.word);
          if (initialVoices.length >= 12) break;
        }
      }
      if (initialVoices.length >= 12) break;
    }
    if (initialVoices.length) preloadVoice(initialVoices);
  }
  const posBar = groups
    .map((g) => `<button class="wl cat ${wordsPos === g.pos ? "on" : ""}" data-action="filter-word" data-pos="${g.pos}">${g.label}</button>`)
    .join("");
  return `<section class="screen has-tab" data-screen="words">
    <div class="scroll">
      <div class="words-head">
        <div class="t"><h1>单词本</h1><p>闯关答对就能解锁新单词</p></div>
        <div class="words-count"><b class="num">${learned}</b><span>/ ${total} 词</span></div>
      </div>

      <div class="wl-bar">
        <button class="wl all ${wordsPos === "all" ? "on" : ""}" data-action="filter-word" data-pos="all">ALL</button>
        ${posBar}
      </div>

      ${shown.map((g) => `<div class="word-group">
        <div class="wg-letter">${g.label}<span>${g.words.length}</span></div>
        <div class="wg-list">
          ${g.words.map(({ w, unlocked }) => {
            if (!unlocked) {
              return `<div class="word-row locked" aria-label="未解锁单词">
                <span class="wr-pic">${I.lock(16, "#B9AE99")}</span>
                <span class="wr-main">
                  <span class="wr-line"><b>???</b><i>待解锁</i></span>
                  <span class="wr-line sub"><em>闯关答对后解锁</em>${categoryZh(w) ? `<span class="wr-tag pos">${categoryZh(w)}</span>` : ""}</span>
                </span>
              </div>`;
            }
            return `<button class="word-row" data-action="speak-word" data-word="${esc(w.word)}" aria-label="${w.word} ${w.zh}">
              <span class="wr-pic">${w.art()}</span>
              <span class="wr-main">
                <span class="wr-line"><b>${w.word}</b><i>${w.zh}</i></span>
                <span class="wr-line sub"><em>${w.phon || ""}</em>${categoryZh(w) ? `<span class="wr-tag pos">${categoryZh(w)}</span>` : ""}</span>
              </span>
            </button>`;
          }).join("")}
        </div>
      </div>`).join("")}

      <div class="words-foot">${I.leaf(12)} 点单词可以听发音，闯关答对后新词会自动解锁</div>
    </div>
    ${tabbar("words")}
  </section>`;
}

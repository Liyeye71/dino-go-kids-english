/* ============================================================
   DinoGo · 恐龙英语 — 词汇（words）+ 恐龙图鉴（dex）
   底部 Tab 3：词汇本（按 A–Z 分组）
   恐龙图鉴并入「收藏 → 图鉴」，用 dexBody() 渲染
   ============================================================ */

let wordsLetter = "all";
let wordsTopic = "all";

/* ------------------------------------------------ dex */
function dexStats() {
  const baseStages = STAGES.filter((s) => s.key !== "ultra");
  const baseOwned = baseStages.filter((s) => (state.dex || []).includes(s.key)).length;
  const superOwnedCount = SUPER_DINOS.filter((d) => superSkinOwned(d.id)).length;
  const superExtraOwned = SUPER_DINOS.filter((d) => !d.free && superSkinOwned(d.id)).length;
  const superExtraTotal = SUPER_DINOS.filter((d) => !d.free).length;
  const ultraOwnedCount = ULTRA_DINOS.filter((d) => ultraSkinOwned(d.id)).length;
  const ownedTotal = baseOwned + superExtraOwned + ultraOwnedCount;
  const totalCount = baseStages.length + superExtraTotal + ULTRA_DINOS.length;
  return { baseStages, baseOwned, superOwnedCount, ultraOwnedCount, ownedTotal, totalCount };
}

/* 图鉴正文：三分区（上区：4 阶自动进化之路；中区：10 只完全体图鉴；下区：21 只究极体图鉴） */
function dexBody() {
  const { baseStages, baseOwned, superOwnedCount, ultraOwnedCount, ownedTotal, totalCount } = dexStats();
  const pct = totalCount ? Math.round((ownedTotal / totalCount) * 100) : 0;

  const evoCards = baseStages.map((d, idx) => {
    const found = (state.dex || []).includes(d.key);
    const isNow = d.key === displayStage();
    const bgT = (idx % 4) + 1;
    const nm = found ? d.name : "未发现";
    const stg = found ? `${d.phase} · LV.${idx + 1}` : `${d.min} 成长值解锁`;
    const inner = `${found ? `<span class="rare r${d.rarity}">★</span>` : `<span class="lock-ic">${I.lock(13)}</span>`}
      ${isNow ? `<span class="now-tag">当前</span>` : ""}
      <div class="pic t${bgT}">${dino(d.key, d.key === "super" ? { skin: "trex-1" } : {})}</div>
      <div class="nm">${nm}</div>
      <div class="stg">${stg}</div>
      ${idx < baseStages.length - 1 ? `<span class="dex-step-arr" aria-hidden="true">→</span>` : ""}`;
    const cls = `dex-card ${found ? "" : "locked"} ${isNow ? "current" : ""}`;
    if (found) {
      return `<button type="button" class="${cls}" data-action="pick-stage" data-stage="${d.key}" aria-label="切换为 ${d.name}">${inner}</button>`;
    }
    return `<div class="${cls}" aria-label="未发现">${inner}</div>`;
  }).join("");

  return `<div class="dex-sum card">
      <div class="ds-main">
        <div class="ds-row"><b>图鉴收集度</b><span class="num">${pct}%</span></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="ds-foot">${spark(10, "#F0B53B")} 进化 ${baseOwned}/${baseStages.length} · 完全体 ${superOwnedCount}/${SUPER_DINOS.length} · 究极体 ${ultraOwnedCount}/${ULTRA_DINOS.length}</div>
      </div>
      <div class="ds-badge">${I.book(26)}</div>
    </div>

    <div class="skin-head dex-sec-head"><b>进化之路</b><span>成长值达标自动进化 · ${baseOwned}/${baseStages.length}</span></div>
    <div class="dex-grid dex-evo-chain">${evoCards}</div>

    ${superDexSection(superOwnedCount)}
    ${ultraDexSection(ULTRA_DINOS, ultraOwnedCount)}`;
}

/* 完全体图鉴：成长值满 SUPER_MIN 自动解锁默认成年霸王龙，其余 6★/只 自由兑换 */
function superDexSection(ownedCountVal) {
  const open = superExchangeOpen();
  const total = SUPER_DINOS.length;
  const ownedCount = ownedCountVal != null ? ownedCountVal : SUPER_DINOS.filter((d) => superSkinOwned(d.id)).length;
  const left = Math.max(0, SUPER_MIN - state.growth);
  const progressPct = Math.round(clamp(state.growth / SUPER_MIN, 0, 1) * 100);
  const head = open
    ? `${SUPER_PRICE}★/只 自由兑换 · 已解锁 ${ownedCount}/${total}`
    : `成长值满 ${SUPER_MIN} 开放 · 还差 ${left}`;
  const sortedSuper = typeof sortCollectItems === "function"
    ? sortCollectItems(SUPER_DINOS, (d) => ({
      using: displayStage() === "super" && state.superSkin === d.id,
      owned: superSkinOwned(d.id),
    }))
    : SUPER_DINOS;
  const renderCard = (d) => {
    const owned = superSkinOwned(d.id);
    const on = displayStage() === "super" && state.superSkin === d.id;
    return `<button class="skin-card form-card ${owned ? "" : "locked"} ${on && owned ? "on" : ""}" data-action="${owned ? "pick-super" : "buy-super"}" data-id="${d.id}" data-skin="${d.id}">
      <div class="pic">${dino("super", { skin: d.id })}</div>
      <div class="nm">${d.name}</div>
      <div class="sub">${owned ? d.sub : open ? `${SUPER_PRICE}★ 兑换` : "成长达标开放"}</div>
      ${owned && on ? `<span class="cur">使用中</span>` : ""}
      ${owned ? "" : open ? `<span class="buy-tag">${star(10)}${SUPER_PRICE}</span>` : `<span class="lock-ic">${I.lock(13)}</span>`}
    </button>`;
  };
  const gridHtml = typeof renderCollapsibleGrid === "function"
    ? renderCollapsibleGrid("super", sortedSuper, renderCard, "skin-grid", "只")
    : `<div class="skin-grid">${sortedSuper.map(renderCard).join("")}</div>`;
  const lockBar = open ? "" : `<div class="ultra-unlock-bar">
    <div class="uub-top"><span>完全体解锁进度</span><b class="num">${fmt(state.growth)} / ${fmt(SUPER_MIN)}</b></div>
    <div class="bar"><i style="width:${progressPct}%"></i></div>
  </div>`;
  return `<div class="skin-head" id="super-dex-sec"><b>完全体图鉴</b><span>${head}</span></div>
    ${lockBar}
    ${gridHtml}`;
}

/* 究极体图鉴：成长值达标后可花费星星自由兑换任意形态 */
function ultraDexSection(allUltraList, ownedCountVal) {
  const open = ultraExchangeOpen();
  const allUltra = allUltraList || ULTRA_DINOS;
  const total = allUltra.length;
  const ownedCount = ownedCountVal != null ? ownedCountVal : allUltra.filter((d) => ultraSkinOwned(d.id)).length;
  const left = Math.max(0, ULTRA_MIN - state.growth);
  const progressPct = Math.round(clamp(state.growth / ULTRA_MIN, 0, 1) * 100);
  const head = open
    ? `${ULTRA_PRICE}★/只 自由兑换 · 已解锁 ${ownedCount}/${total}`
    : `成长值满 ${ULTRA_MIN} 开放 · 还差 ${left}`;
  const sortedUltra = typeof sortCollectItems === "function"
    ? sortCollectItems(allUltra, (d) => ({
      using: displayStage() === "ultra" && state.ultraSkin === d.id,
      owned: ultraSkinOwned(d.id),
    }))
    : allUltra;
  const renderCard = (d) => {
    const owned = ultraSkinOwned(d.id);
    const on = displayStage() === "ultra" && state.ultraSkin === d.id;
    return `<button class="skin-card form-card is-ultra ${owned ? "" : "locked"} ${on && owned ? "on" : ""}" data-action="${owned ? "pick-ultra" : "buy-ultra"}" data-id="${d.id}" data-skin="${d.id}">
      <div class="pic">${dino("ultra", { skin: d.id })}</div>
      <div class="nm">${d.name}</div>
      <div class="sub">${owned ? d.sub : open ? `${ULTRA_PRICE}★ 兑换` : "成长达标开放"}</div>
      ${owned && on ? `<span class="cur">使用中</span>` : ""}
      ${owned ? `<span class="ultra-crown" aria-hidden="true">${I.crownMini(11, "#FFFDF5")}</span>` : open ? `<span class="buy-tag">${star(10)}${ULTRA_PRICE}</span>` : `<span class="lock-ic">${I.lock(13)}</span>`}
    </button>`;
  };
  const gridHtml = typeof renderCollapsibleGrid === "function"
    ? renderCollapsibleGrid("ultra", sortedUltra, renderCard, "skin-grid", "只")
    : `<div class="skin-grid">${sortedUltra.map(renderCard).join("")}</div>`;
  const lockBar = open ? "" : `<div class="ultra-unlock-bar">
    <div class="uub-top"><span>究极体解锁进度</span><b class="num">${fmt(state.growth)} / ${fmt(ULTRA_MIN)}</b></div>
    <div class="bar"><i style="width:${progressPct}%"></i></div>
  </div>`;
  return `<div class="skin-head" id="ultra-dex-sec"><b>究极体图鉴</b><span>${head}</span></div>
    ${lockBar}
    ${gridHtml}`;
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

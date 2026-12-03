/* ============================================================
   题型：听音翻牌配对（memory）
   - 启蒙模式：2×3（3 对图片卡，翻开自动朗读，找相同图片）
   - 普通模式：2×3（3 对图+词卡，翻开自动朗读，图与英文词配对）
   - 反相邻洗牌：避免同组配对卡片落在上下左右相邻位置
   - 纯局部 DOM 交互（通过 QuizView.onMount 挂载），全部配对后调用 finalizeTask
   ============================================================ */
(function () {
  "use strict";

  const T = window.DinoGameTypes;

  /* 统计网格中上下左右直接相邻的同组配对数 */
  function countAdjacentPairs(cards, cols) {
    const pos = new Map();
    let adj = 0;
    cards.forEach((c, idx) => {
      if (!pos.has(c.word)) {
        pos.set(c.word, idx);
      } else {
        const prev = pos.get(c.word);
        const r1 = Math.floor(prev / cols), c1 = prev % cols;
        const r2 = Math.floor(idx / cols), c2 = idx % cols;
        if (Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1) adj++;
      }
    });
    return adj;
  }

  /* 反相邻洗牌：优先挑选没有任何一对上下左右紧挨着的排列 */
  function disperseMemoryCards(cards, cols) {
    let best = shuffle(cards);
    let bestAdj = countAdjacentPairs(best, cols);
    if (bestAdj === 0) return best;
    for (let i = 0; i < 60; i++) {
      const cand = shuffle(cards);
      const adj = countAdjacentPairs(cand, cols);
      if (adj < bestAdj) {
        best = cand;
        bestAdj = adj;
        if (bestAdj === 0) break;
      }
    }
    return best;
  }

  function buildMemory(task, pool) {
    const pairCount = 3;
    /* 优先挑带图的名词，确保每张图片卡都有精美插画 */
    const withImg = (pool || []).filter((w) => w && w.word && w.category === "noun" && w.img);
    const basePool = withImg.length >= pairCount ? withImg : (pool || []).filter((w) => w && w.word);

    const chosen = [];
    const seen = new Set();
    const target = basePool.find((w) => w.word === task.word) || task;
    if (target && target.word) {
      chosen.push(target);
      seen.add(target.word);
    }

    for (const w of shuffle(basePool)) {
      if (chosen.length >= pairCount) break;
      if (seen.has(w.word)) continue;
      if (chosen.some((c) => T.isAmbiguous(c, w))) continue;
      chosen.push(w);
      seen.add(w.word);
    }
    /* 兜底补足 */
    for (const w of shuffle(basePool)) {
      if (chosen.length >= pairCount) break;
      if (seen.has(w.word)) continue;
      chosen.push(w);
      seen.add(w.word);
    }

    const useWordCard = !enlightenOn();
    const cards = [];
    chosen.forEach((w, idx) => {
      const imgSrc = w.img || wordImgPath(w.word, task.themeId);
      const emoji = w.emoji || wordGlyph(w.word);
      cards.push({
        uid: `m${idx}a`,
        word: w.word,
        zh: w.zh || "",
        kind: "img",
        img: imgSrc,
        emoji,
      });
      cards.push({
        uid: `m${idx}b`,
        word: w.word,
        zh: w.zh || "",
        kind: useWordCard ? "word" : "img",
        img: imgSrc,
        emoji,
      });
    });

    task.memoryPairs = chosen.length;
    task.memoryWords = chosen.map((w) => w.word);
    const cols = chosen.length <= 2 ? 2 : 3;
    task.memoryCards = disperseMemoryCards(cards, cols);
  }

  function renderMemory({ q, quiz }) {
    const revealed = quiz.revealed;
    const cards = q.memoryCards || [];
    const pairCount = q.memoryPairs || Math.floor(cards.length / 2);
    const isEnlighten = enlightenOn();
    const colsCls = pairCount <= 2 ? "cols-2" : "cols-3";

    const cardsHtml = cards.map((c) => {
      const frontInner = c.kind === "word"
        ? `<span class="mem-word-txt">${esc(c.word)}</span><span class="mem-word-say" aria-hidden="true">${I.speaker(14, "#8D6835")}</span>`
        : `<span class="mem-art">${wordArtImg(c.img, "mem-img", c.emoji, "mem-emoji")}</span>`;
      const stateCls = revealed ? " is-flipped is-matched" : "";
      return `<button type="button" class="mem-card${stateCls}" data-mem-uid="${c.uid}" data-mem-word="${esc(c.word)}" data-mem-kind="${c.kind}" aria-label="翻开卡片"${revealed ? " disabled" : ""}>
        <span class="mem-inner">
          <span class="mem-face mem-back" aria-hidden="true">
            <span class="mem-back-paw">🐾</span>
          </span>
          <span class="mem-face mem-front kind-${c.kind}">
            ${frontInner}
          </span>
        </span>
      </button>`;
    }).join("");

    const hintText = isEnlighten
      ? `翻开卡片听单词，找到相同的 ${pairCount} 对图`
      : `翻开卡片听单词，把图片和英文配成 ${pairCount} 对`;

    return {
      body: `<div class="ref-memory-wrap">
        <div class="mem-status-bar">
          <span class="mem-progress-pill">已配对 <b class="mem-matched-cnt">${revealed ? pairCount : 0}</b> / ${pairCount} 对</span>
        </div>
        <div class="mem-grid ${colsCls}">
          ${cardsHtml}
        </div>
        <p class="ref-hint mem-hint">${hintText}</p>
      </div>`,
      btn: "",
    };
  }

  function mountMemory(root, q, view) {
    if (!root || !q || !quiz || quiz.revealed) return;
    const grid = root.querySelector(".mem-grid");
    if (!grid) return;

    const signal = view && view.abort ? view.abort.signal : undefined;
    const totalPairs = q.memoryPairs || 2;
    const countEl = root.querySelector(".mem-matched-cnt");
    let firstCard = null;
    let locked = false;
    let matchedPairs = 0;

    grid.addEventListener("click", (e) => {
      const card = e.target && e.target.closest ? e.target.closest(".mem-card") : null;
      if (!card || locked || !quiz || quiz.revealed) return;
      if (card.classList.contains("is-flipped") || card.classList.contains("is-matched")) return;

      card.classList.add("is-flipped");
      const word = card.dataset.memWord || "";
      if (typeof sfx === "function") sfx("tap");
      if (word && typeof speak === "function") speak(word);

      if (!firstCard) {
        firstCard = card;
        return;
      }

      const prev = firstCard;
      firstCard = null;
      locked = true;

      const isMatch = prev.dataset.memWord === word;
      if (isMatch) {
        setTimer(() => {
          prev.classList.add("is-matched");
          card.classList.add("is-matched");
          if (typeof sfx === "function") sfx("pop");
          matchedPairs += 1;
          if (countEl) countEl.textContent = String(matchedPairs);
          locked = false;

          if (matchedPairs >= totalPairs) {
            locked = true;
            setTimer(() => {
              if (!document.querySelector(".quiz-page") || !quiz || quiz.revealed) return;
              finalizeTask(q, true, {
                okSfx: "excellent",
                words: Array.isArray(q.memoryWords) && q.memoryWords.length ? q.memoryWords : [q.word],
                speakOnOk: "",
              });
            }, 520);
          }
        }, 280);
      } else {
        setTimer(() => {
          prev.classList.add("is-mismatch");
          card.classList.add("is-mismatch");
          if (typeof sfx === "function") sfx("boing");
          setTimer(() => {
            prev.classList.remove("is-flipped", "is-mismatch");
            card.classList.remove("is-flipped", "is-mismatch");
            locked = false;
          }, 560);
        }, 380);
      }
    }, signal ? { signal } : undefined);
  }

  T.registry.memory = {
    label: "听音翻牌",
    title: "翻开卡片，找到好朋友",
    prompt: "Flip and match the pairs!",
    pageClass: "memory-page",
    badgeIcon: "speaker",
    autoSpeak: false,
    build: buildMemory,
    render: renderMemory,
    onMount: mountMemory,
    getAnswerMeta(q) {
      return {
        word: (q && q.word) || null,
        zh: (q && q.zh) || "",
        phon: (q && q.phon) || "",
        speakText: (q && q.word) || "",
        isSentence: false,
      };
    },
    getPromptLines(q) {
      return Array.isArray(q && q.memoryWords) ? q.memoryWords : [];
    },
    getFeedbackOpts: () => ({ okSfx: "excellent", wrongSfx: "wrong", speakOnOk: "" }),
  };
})();

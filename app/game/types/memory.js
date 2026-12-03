/* ============================================================
   题型：听音翻牌找目标词（memory）
   - 进题自动朗读目标单词，同时 6 张牌开局记忆闪现 2 秒后盖上
   - 启蒙模式：2×3（6 张图片卡，含 2 张目标图），3 次容错机会
   - 普通模式：2×3（6 张图+词卡，含 1 张目标图 + 1 张目标英文词），2 次容错机会
   - 反相邻洗牌：避免同组卡片落在上下左右相邻位置
   - 底部提供「再听一遍」与「单词提示」按钮；找齐 2 张目标卡即过关（解锁该词），
     机会用完则高亮翻开正确答案并判错进入复习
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

    task.memoryTarget = target && target.word ? target.word : task.word;
    task.memoryTargetZh = (target && target.zh) || task.zh || "";
    task.memoryChances = enlightenOn() ? 3 : 2;
    task.memoryWords = chosen.map((w) => w.word);
    const cols = chosen.length <= 2 ? 2 : 3;
    task.memoryCards = disperseMemoryCards(cards, cols);
  }

  function renderHeartsHtml(left, total) {
    let html = "";
    for (let i = 0; i < total; i++) {
      html += `<span class="mem-heart${i < left ? "" : " is-lost"}" aria-hidden="true">${i < left ? "❤️" : "🤍"}</span>`;
    }
    return html;
  }

  function renderMemory({ q, quiz }) {
    const revealed = quiz.revealed;
    const cards = q.memoryCards || [];
    const targetWord = q.memoryTarget || q.word;
    const maxChances = q.memoryChances || (enlightenOn() ? 3 : 2);
    const ok = Boolean(quiz.choiceCorrect);
    const colsCls = cards.length <= 4 ? "cols-2" : "cols-3";

    const cardsHtml = cards.map((c) => {
      const frontInner = c.kind === "word"
        ? `<span class="mem-word-txt">${esc(c.word)}</span><span class="mem-word-say" aria-hidden="true">${I.speaker(14, "#8D6835")}</span>`
        : `<span class="mem-art">${wordArtImg(c.img, "mem-img", c.emoji, "mem-emoji")}</span>`;
      const isTarget = c.word === targetWord;
      let stateCls = "";
      if (revealed) {
        if (isTarget) stateCls = ok ? " is-flipped is-matched" : " is-flipped is-target-reveal";
        else stateCls = " is-dim";
      } else {
        /* 开局记忆闪现：挂载时默认翻开，2 秒后自动翻回背面 */
        stateCls = " is-flipped is-peeking";
      }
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

    const hintZh = q.memoryTargetZh || q.zh || "";
    const statusText = revealed
      ? (ok ? "太棒了！2 张目标卡都找到啦" : "机会用完啦，亮出的就是正确答案")
      : "先记住位置，马上开始翻牌…";

    return {
      body: `<div class="ref-memory-wrap">
        <div class="mem-status-bar">
          <span class="mem-progress-pill">已找到 <b class="mem-matched-cnt">${revealed && ok ? 2 : 0}</b> / 2</span>
          <span class="mem-lives-pill" aria-label="剩余机会">${renderHeartsHtml(revealed && !ok ? 0 : maxChances, maxChances)}</span>
        </div>
        <div class="mem-grid ${colsCls}">
          ${cardsHtml}
        </div>
        <p class="ref-hint mem-hint">${statusText}</p>
        <div class="mem-tools">
          <button type="button" class="listen-bubble-replay" data-action="speak-word" data-word="${esc(targetWord)}" aria-label="再听一遍">
            ${I.speaker(18, "#5C411D")}<span>再听一遍</span>
          </button>
          ${hintZh ? `<button type="button" class="mem-hint-btn" data-mem-hint-btn="1" aria-label="提示单词含义">
            <span>💡 提示一下</span>
          </button>` : ""}
        </div>
      </div>`,
      btn: "",
    };
  }

  function mountMemory(root, q, view) {
    if (!root || !q || !quiz || quiz.revealed) return;
    const grid = root.querySelector(".mem-grid");
    if (!grid) return;

    const signal = view && view.abort ? view.abort.signal : undefined;
    const targetWord = q.memoryTarget || q.word;
    const targetZh = q.memoryTargetZh || q.zh || "";
    const maxChances = q.memoryChances || (enlightenOn() ? 3 : 2);
    const countEl = root.querySelector(".mem-matched-cnt");
    const livesEl = root.querySelector(".mem-lives-pill");
    const hintEl = root.querySelector(".mem-hint");
    const hintBtn = root.querySelector("[data-mem-hint-btn]");

    let locked = true;
    let foundCount = 0;
    let chancesLeft = maxChances;
    let hintShown = false;

    const readyHint = enlightenOn()
      ? "听单词，找出对应的 2 张相同图片"
      : "听单词，找出对应的 1 张图 + 1 张英文卡";

    /* 开局 2 秒记忆闪现后全部盖上，开始寻找 */
    setTimer(() => {
      if (!grid.isConnected || !quiz || quiz.revealed) return;
      grid.querySelectorAll(".mem-card.is-peeking").forEach((c) => {
        c.classList.remove("is-flipped", "is-peeking");
      });
      if (hintEl && !hintShown) hintEl.textContent = readyHint;
      locked = false;
    }, 2000);

    /* 提示单词按钮：展开中文意思并重读英文，不剧透卡片位置 */
    if (hintBtn && targetZh) {
      hintBtn.addEventListener("click", () => {
        if (!quiz || quiz.revealed) return;
        hintShown = true;
        if (typeof sfx === "function") sfx("tap");
        if (targetWord && typeof speak === "function") speak(targetWord);
        hintBtn.classList.add("is-revealed");
        hintBtn.innerHTML = `<span>💡 要找：${esc(targetZh)}</span>`;
        if (hintEl) hintEl.textContent = `要找「${targetZh}」，找出它的 2 张卡片`;
      }, signal ? { signal } : undefined);
    }

    grid.addEventListener("click", (e) => {
      const card = e.target && e.target.closest ? e.target.closest(".mem-card") : null;
      if (!card || locked || !quiz || quiz.revealed) return;
      if (card.classList.contains("is-flipped") || card.classList.contains("is-matched")) return;

      card.classList.add("is-flipped");
      const word = card.dataset.memWord || "";
      if (typeof sfx === "function") sfx("tap");
      if (word && typeof speak === "function") speak(word);

      if (word === targetWord) {
        locked = true;
        setTimer(() => {
          card.classList.add("is-matched");
          if (typeof sfx === "function") sfx("pop");
          foundCount += 1;
          if (countEl) countEl.textContent = String(foundCount);

          if (foundCount >= 2) {
            setTimer(() => {
              if (!document.querySelector(".quiz-page") || !quiz || quiz.revealed) return;
              finalizeTask(q, true, {
                okSfx: "excellent",
                words: [targetWord],
                speakOnOk: "",
              });
            }, 480);
          } else {
            locked = false;
          }
        }, 220);
      } else {
        locked = true;
        chancesLeft = Math.max(0, chancesLeft - 1);
        setTimer(() => {
          card.classList.add("is-mismatch");
          if (typeof sfx === "function") sfx("boing");
          if (livesEl) livesEl.innerHTML = renderHeartsHtml(chancesLeft, maxChances);

          if (chancesLeft <= 0) {
            /* 机会用完：翻开目标 2 张卡高亮揭晓答案，再判错进入结算 */
            setTimer(() => {
              card.classList.remove("is-flipped", "is-mismatch");
              grid.querySelectorAll(".mem-card").forEach((c) => {
                if (c.dataset.memWord === targetWord) {
                  c.classList.add("is-flipped", "is-target-reveal");
                } else {
                  c.classList.add("is-dim");
                }
              });
              setTimer(() => {
                if (!document.querySelector(".quiz-page") || !quiz || quiz.revealed) return;
                finalizeTask(q, false, {
                  wrongSfx: "wrong",
                  words: [targetWord],
                });
              }, 780);
            }, 460);
          } else {
            setTimer(() => {
              card.classList.remove("is-flipped", "is-mismatch");
              locked = false;
            }, 640);
          }
        }, 280);
      }
    }, signal ? { signal } : undefined);
  }

  T.registry.memory = {
    label: "听音翻牌",
    title: "听单词，翻出对应的 2 张卡",
    prompt: "Listen and find the 2 matching cards!",
    pageClass: "memory-page",
    badgeIcon: "speaker",
    autoSpeak: true,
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
      const w = (q && (q.memoryTarget || q.word)) || "";
      return w ? [w] : [];
    },
    getFeedbackOpts: () => ({ okSfx: "excellent", wrongSfx: "wrong", speakOnOk: "" }),
  };
})();

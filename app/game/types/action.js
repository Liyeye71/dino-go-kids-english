/* ============================================================
   题型：听音找动作（action）
   - 进题自动播英文动词，舞台展示 2~3 张带 motion 微动效的动作图卡
   - 优先挑选不同 motion 类型的干扰项，答对播放 actionSfx 拟声音效
   ============================================================ */
(function () {
  "use strict";

  const T = window.DinoGameTypes;

  function buildAction(task, pool) {
    const need = T.optionCount();
    const others = (pool || []).filter((x) => x && x.word !== task.word && x.category === "verb" && x.img);
    const clean = others.filter((x) => !T.isAmbiguous(x, task));
    const diffMotion = clean.filter((x) => x.motion && x.motion !== task.motion);
    const picked = [];
    const seen = new Set([task.word]);
    const usedMotions = new Set(task.motion ? [task.motion] : []);

    for (const w of shuffle(diffMotion)) {
      if (picked.length >= need - 1) break;
      if (seen.has(w.word) || (w.motion && usedMotions.has(w.motion))) continue;
      picked.push(w);
      seen.add(w.word);
      if (w.motion) usedMotions.add(w.motion);
    }
    for (const src of [clean, others]) {
      for (const w of shuffle(src)) {
        if (picked.length >= need - 1) break;
        if (seen.has(w.word)) continue;
        picked.push(w);
        seen.add(w.word);
      }
    }

    const allChoices = shuffle([task, ...picked]);
    task.options = allChoices.map((x) => x.word);
    task.actionMeta = {};
    allChoices.forEach((x) => {
      task.actionMeta[x.word] = {
        img: x.img || `images/words/action/${x.assetKey || x.word}.webp`,
        emoji: x.emoji || wordGlyph(x.word),
        motion: x.motion || "bounce",
      };
    });
  }

  function renderAction({ q, quiz }) {
    const revealed = quiz.revealed;
    const selected = quiz.selected;
    const metaMap = q.actionMeta || {};
    const count = (q.options || []).length;

    const cards = (q.options || []).map((opt) => {
      const m = metaMap[opt] || { img: `images/words/action/${opt}.webp`, emoji: wordGlyph(opt), motion: "bounce" };
      const isCorrect = revealed && opt === q.word;
      const isWrong = revealed && opt === selected && opt !== q.word;
      const cls = ["act-card"]
        .concat(isCorrect ? ["ok"] : [])
        .concat(isWrong ? ["wrong"] : [])
        .concat(revealed && !isCorrect && !isWrong ? ["dim"] : [])
        .join(" ");
      return `<button type="button" class="${cls}" data-action="select" data-word="${esc(opt)}" data-motion="${esc(m.motion)}" aria-label="选择动作 ${esc(opt)}"${revealed ? " disabled" : ""}>
        <span class="act-card-art">
          ${wordArtImg(m.img, "act-card-img", m.emoji, "act-card-emoji")}
          ${m.motion === "sleep" ? `<span class="act-zzz" aria-hidden="true">Zzz</span>` : ""}
        </span>
        ${isCorrect ? `<i class="ref-listen-mark">✓</i>` : ""}
        ${isWrong ? `<i class="ref-listen-mark bad">✕</i>` : ""}
      </button>`;
    }).join("");

    return {
      body: `<div class="ref-action-listen-wrap">
        <div class="act-cards-grid count-${count}">
          ${cards}
        </div>
        <p class="ref-hint">${q.themeId === "animal" ? "听一听，哪只小动物在做这个动作？" : "听一听，哪张图在做这个动作？"}</p>
        <div class="ref-listen-grid listen-bubble-hint">
          <button type="button" class="listen-bubble-replay" data-action="speak-word" data-word="${esc(q.word)}" aria-label="再听一遍">
            ${I.speaker(18, "#5C411D")}<span>点我，再听一遍</span>
          </button>
        </div>
      </div>`,
      btn: revealed ? quizNextButton() : "",
    };
  }

  function playActionHit({ q, el }) {
    if (el) el.classList.add("is-hit");
    if (q && q.word && typeof actionSfx === "function") actionSfx(q.word);
  }

  function playActionMiss({ el }) {
    if (el) el.classList.add("is-miss");
    if (typeof sfx === "function") sfx("boing");
  }

  T.registry.action = {
    label: "听音找动作",
    title: "听声音，点出正确的动作",
    prompt: "Listen and tap the right action!",
    pageClass: "action-listen-page",
    badgeIcon: "speaker",
    autoSpeak: true,
    build: buildAction,
    render: renderAction,
    getAnswerMeta: T.defaultAnswerMeta,
    getPromptLines(q) {
      return q && q.word ? [q.word] : [];
    },
    getFeedbackOpts: () => ({ okSfx: "excellent", wrongSfx: "wrong", speakOnOk: "" }),
    settleDelay: 520,
    onCorrectFx: playActionHit,
    wrongSettleDelay: 420,
    onWrongFx: playActionMiss,
  };
})();

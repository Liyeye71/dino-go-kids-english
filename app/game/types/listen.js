/* ============================================================
   题型：听音戳泡泡（listen）
   - 泡泡错落布局、渲染、爆裂救援特效、戳错果冻晃动特效
   ============================================================ */
(function () {
  "use strict";

  const T = window.DinoGameTypes;

  /* 泡泡位置：从图片框内的安全槽位随机抽取（带轻微抖动），每次新题都不同 */
  function bubbleLayout(count) {
    /* 斜向错落布局：每颗泡泡 x 各不相同（避免同列）、y 也错开（避免平行），
       且任意两颗中心距 > 30% 舞台宽（泡泡直径约占 21%~24%），确保不重叠
       同时避开左下角小恐龙与底部草坪 */
    const triA = [{ x: 28, y: 22 }, { x: 72, y: 38 }, { x: 48, y: 60 }];
    const triB = [{ x: 72, y: 22 }, { x: 28, y: 38 }, { x: 52, y: 60 }];
    const duoA = [{ x: 30, y: 26 }, { x: 68, y: 56 }];
    const duoB = [{ x: 68, y: 26 }, { x: 30, y: 56 }];
    const sets = count >= 3 ? [triA, triB] : [duoA, duoB];
    const base = sets[Math.floor(Math.random() * sets.length)].slice(0, count);
    return base.map((s) => ({
      /* 抖动收窄到 ±1%，不会把安全间距吃掉 */
      x: `${(s.x + Math.random() * 2 - 1).toFixed(1)}%`,
      y: `${(s.y + Math.random() * 2 - 1).toFixed(1)}%`,
      /* 只保留上下浮动，取消水平漂移 */
      dx: "0rem",
      dy: `${(-(0.8 + Math.random() * 0.6)).toFixed(2)}rem`,
      duration: +(3.8 + Math.random() * 1.2).toFixed(1),
      delay: -+(Math.random() * 3).toFixed(1),
    }));
  }

  /* 听音戳泡泡：答对即时特效（不触发整页重绘），延时结算前先播爆裂光环 + 水花飞溅 + 救援 */
  function playBubbleRescue({ el }) {
    const stage = el && el.closest ? el.closest(".listen-bubble-stage") : null;
    if (!stage) return;
    if (typeof sfx === "function") sfx("pop");
    const rect = el.getBoundingClientRect();
    const sRect = stage.getBoundingClientRect();
    const cx = rect.left - sRect.left + rect.width / 2;
    const cy = rect.top - sRect.top + rect.height / 2;
    const radius = Math.max(rect.width, rect.height, 76) / 2;

    /* 1. 双层气泡爆裂光环 */
    [0, 1].forEach((idx) => {
      const ring = document.createElement("span");
      ring.className = idx === 0 ? "bubble-pop-ring" : "bubble-pop-ring r2";
      ring.style.cssText = `left:${cx}px;top:${cy}px;width:${(radius * 2).toFixed(1)}px;height:${(radius * 2).toFixed(1)}px;`;
      stage.appendChild(ring);
      setTimeout(() => ring.remove(), 520);
    });

    /* 2. 8 条漫画感爆裂放射线 */
    for (let i = 0; i < 8; i++) {
      const ray = document.createElement("span");
      const deg = i * 45 + (Math.random() * 12 - 6);
      ray.className = "bubble-burst-ray";
      ray.style.cssText = `left:${cx}px;top:${cy}px;--rot:${deg.toFixed(1)}deg;--r0:${(radius * 0.72).toFixed(1)}px;--r1:${(radius * 1.48).toFixed(1)}px;`;
      stage.appendChild(ray);
      setTimeout(() => ray.remove(), 420);
    }

    /* 3. 12 颗飞出泡泡外缘的水花微粒 */
    const colors = ["#7BE0F7", "#FFE066", "#FFA6C4", "#A8E68C", "#FFFFFF"];
    for (let i = 0; i < 12; i++) {
      const p = document.createElement("i");
      const rad = (i / 12) * Math.PI * 2 + (Math.random() * 0.22 - 0.11);
      const dist = radius * (1.15 + Math.random() * 0.65);
      const size = (0.58 + Math.random() * 0.45).toFixed(2);
      p.className = "bubble-spark";
      p.style.cssText =
        `left:${cx}px;top:${cy}px;width:${size}rem;height:${size}rem;` +
        `--tx:${(Math.cos(rad) * dist).toFixed(1)}px;` +
        `--ty:${(Math.sin(rad) * dist).toFixed(1)}px;` +
        `background:${colors[i % colors.length]};`;
      stage.appendChild(p);
      setTimeout(() => p.remove(), 620);
    }
    el.classList.add("is-rescued");
    const dino = stage.querySelector(".bubble-dino");
    if (dino) {
      dino.classList.remove("is-blowing");
      dino.classList.add("is-cheering");
    }
  }

  /* 听音戳泡泡：戳错即时特效（果冻晃动弹开 + 恐龙疑惑抖动），延时后再进入统一结算 */
  function playBubbleWrong({ el }) {
    const stage = el && el.closest ? el.closest(".listen-bubble-stage") : null;
    if (!stage) return;
    if (typeof sfx === "function") sfx("boing");
    el.classList.remove("is-wrong-wobble");
    void el.offsetWidth;
    el.classList.add("is-wrong-wobble");
    const rect = el.getBoundingClientRect();
    const sRect = stage.getBoundingClientRect();
    const tag = document.createElement("span");
    tag.className = "bubble-oops-tag";
    tag.textContent = "?";
    tag.style.left = `${rect.left - sRect.left + rect.width / 2}px`;
    tag.style.top = `${Math.max(18, rect.top - sRect.top)}px`;
    stage.appendChild(tag);
    setTimeout(() => tag.remove(), 520);
    const dino = stage.querySelector(".bubble-dino");
    if (dino) {
      dino.classList.remove("is-blowing", "is-oops");
      void dino.offsetWidth;
      dino.classList.add("is-oops");
    }
  }

  /* 听音戳泡泡：在原展示框内浮动，答对后内部动物落到草坪 */
  function renderListen({ q, quiz, artOf }) {
    const revealed = quiz.revealed;
    const selected = quiz.selected;
    /* 位置缓存到题目上，答题后重渲染不再跳动 */
    if (!q.bubbleLayout) q.bubbleLayout = bubbleLayout(q.options.length);
    const positions = q.bubbleLayout;
    const bubbles = q.options.map((opt, i) => {
      const p = positions[i] || positions[0];
      const isCorrect = revealed && opt === q.word;
      const isWrong = revealed && opt === selected && opt !== q.word;
      const cls = ["listen-bubble"]
        .concat(isCorrect ? ["ok"] : [])
        .concat(isWrong ? ["wrong"] : [])
        .concat(revealed && isCorrect ? ["is-rescued"] : [])
        .join(" ");
      return `<button type="button" class="${cls}" style="--bubble-x:${p.x};--bubble-y:${p.y};--bubble-dx:${p.dx};--bubble-dy:${p.dy};--bubble-duration:${p.duration}s;--bubble-delay:${p.delay}s;--blow-delay:${(i * 0.11).toFixed(2)}s"
              data-action="select" data-word="${opt}" aria-label="戳破 ${opt} 泡泡"${revealed ? " disabled" : ""}>
              <span class="listen-bubble-art">${wordArtImg(q.optionImgs && opt in q.optionImgs ? q.optionImgs[opt] : wordImgPath(opt, q.themeId), "listen-card-img", (q.optionEmojis && q.optionEmojis[opt]) || artOf(opt)(), "listen-card-emoji")}</span>
              ${isCorrect ? `<i class="ref-listen-mark">✓</i>` : ""}
              ${isWrong ? `<i class="ref-listen-mark bad">✕</i>` : ""}
            </button>`;
    }).join("");
    const dinoSvg = typeof bubbleDinoSvg === "function" ? bubbleDinoSvg() : "";
    return {
      body: `<div class="ref-listen-wrap listen-bubble-wrap">
                <div class="ref-listen-speaker listen-bubble-stage${revealed ? " is-revealed" : ""}" data-count="${q.options.length}">
                  ${bubbles}
                  <div class="bubble-grass" aria-hidden="true"></div>
                  <div class="bubble-dino${revealed ? " is-cheering" : " is-blowing"}" aria-hidden="true">${dinoSvg}</div>
                </div>
                <p class="ref-hint">${q.themeId === "animal" ? "小恐龙，快救出小动物！" : "小恐龙，快戳破正确的泡泡！"}</p>
                <div class="ref-listen-grid listen-bubble-hint">
                  <button type="button" class="listen-bubble-replay" data-action="speak-word" data-word="${q.word}" aria-label="再听一遍">
                    ${I.speaker(18, "#5C411D")}<span>点我，再听一遍</span>
                  </button>
                </div>
              </div>`,
      btn: quiz.revealed ? quizNextButton() : "",
    };
  }

  T.registry.listen = {
    label: "听音戳泡泡",
    title: "听单词，戳破正确的泡泡",
    prompt: "Listen and pop the right bubble!",
    badgeIcon: "speaker",
    autoSpeak: true,
    build: T.threeChoiceBuild,
    render: renderListen,
    getAnswerMeta: T.defaultAnswerMeta,
    getPromptLines(q) {
      /* 直接播目标词，去掉冗长前导句，避免还没读完就戳泡泡 */
      return q && q.word ? [q.word] : [];
    },
    getFeedbackOpts: () => ({ okSfx: "excellent", wrongSfx: "wrong", speakOnOk: "" }),
    /* 答对：爆裂救援特效；答错：果冻晃动弹开，延迟后统一结算 */
    settleDelay: 650,
    onCorrectFx: playBubbleRescue,
    wrongSettleDelay: 540,
    onWrongFx: playBubbleWrong,
  };
})();

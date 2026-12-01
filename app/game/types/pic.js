/* ============================================================
   题型：看图认词（pic）
   - 合并原看图选词 + 认识颜色
   - 非颜色且带插画的名词：50% 概率开启「剪影揭秘」变体，答对还原彩色
   ============================================================ */
(function () {
  "use strict";

  const T = window.DinoGameTypes;

  function buildPic(task, pool) {
    T.threeChoiceBuild(task, pool);
    task.isSilhouette = Boolean(!task.isColor && task.img && Math.random() < 0.5);
  }

  function renderPic({ q, quiz, choiceButton, options }) {
    const revealed = quiz.revealed;
    const isSil = Boolean(q.isSilhouette);
    const silCls = isSil ? (revealed ? " is-silhouette is-unveiled" : " is-silhouette") : "";
    const silBadge = isSil && !revealed
      ? `<span class="pic-sil-badge" aria-hidden="true">🕵️ 剪影猜猜看</span>`
      : "";
    const defaultHint = q.isColor
      ? "看看颜色，选出正确的单词"
      : isSil
        ? "点单词听一听，猜猜这个黑影是谁？"
        : (q.picHint || (currentTheme() && currentTheme().picHint) || "猜猜这是什么动物");
    const hintText = q.isColor || isSil ? defaultHint : `点单词听一听，${defaultHint}`;
    return {
      body: `<div class="ref-pic-wrap">
                <div class="ref-picture-frame${silCls}">
                  ${silBadge}
                  <div class="ref-picture-art">${T.wordHeroArt(q)}</div>
                </div>
                <p class="ref-hint">${hintText}</p>
                <div class="options ref-pic-options">${options(q.options)}</div>
              </div>`,
      btn: choiceButton(),
    };
  }

  T.registry.pic = {
    label: "看图认词",
    title: "看图，选出正确的单词",
    prompt: "What is this animal?",
    pageClass: "pic-page",
    build: buildPic,
    render: renderPic,
    getAnswerMeta: T.defaultAnswerMeta,
    getPromptLines(q) {
      const t = typeof currentTheme === "function" ? currentTheme() : null;
      const prompt = (q && q.picPrompt) || (t && t.picPrompt) || this.prompt;
      return prompt ? [prompt] : [];
    },
    getFeedbackOpts: (q) => ({
      ...T.wordOptionFeedback(q),
      /* 颜色题只做认知练习，不写入主题错题库 */
      wrongBank: !(q && q.isColor),
    }),
  };
})();

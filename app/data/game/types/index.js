/* ============================================================
   题型汇总：看图选词（pic）/ 认识颜色（color）/ 动作猜猜（action）
   - 汇总全部已注册题型，对外暴露 defaultGames() 与 getDefaultGame()
   ============================================================ */
(function () {
  "use strict";

  const T = window.DinoGameTypes;

  /* 看图选词 */
  function renderPic({ q, choiceButton, options }) {
    return {
      body: `<div class="ref-pic-wrap">
                <div class="ref-picture-frame">
                  <div class="ref-picture-art">${T.wordHeroArt(q)}</div>
                </div>
                <p class="ref-hint">点单词听一听，${q.picHint || (currentTheme() && currentTheme().picHint) || "猜猜这是什么动物"}</p>
                <div class="options ref-pic-options">${options(q.options)}</div>
              </div>`,
      btn: choiceButton(),
    };
  }

  /* 动作猜猜：动作图片（点击可重播卡通拟声音效）+ 提示 + 文字选项 */
  function renderAction({ q, quiz, options }) {
    const actionSrc = q.img || `images/words/action/${q.assetKey}.webp`;
    return T.advancedLayout({
      wrap: "ref-action-wrap",
      stage: `<div class="ref-action-stage" data-action="action-sfx" data-word="${esc(q.word)}">
                  ${wordArtImg(actionSrc, "ref-action-img", q.emoji || wordGlyph(q.word), "pic-emoji")}
                </div>`,
      tipClass: "ref-hint",
      tip: q.themeId === "animal" ? "点单词听一听，动物在干什么？" : "点单词听一听，小恐龙在干什么？",
      optionsClass: "ref-action-options",
      options: options(q.options),
      btn: quiz.revealed ? quizNextButton() : "",
    });
  }

  const pic = {
    label: "看图选词",
    title: "看图，选出正确的单词",
    prompt: "What is this animal?",
    pageClass: "pic-page",
    build: T.threeChoiceBuild,
    render: renderPic,
    getAnswerMeta: T.defaultAnswerMeta,
    getPromptLines(q) {
      const t = typeof currentTheme === "function" ? currentTheme() : null;
      const prompt = (q && q.picPrompt) || (t && t.picPrompt) || this.prompt;
      return prompt ? [prompt] : [];
    },
    getFeedbackOpts: T.wordOptionFeedback,
  };

  /* 颜色认知题：复用看图选词布局，题目来自 library 颜色词（emoji 色块） */
  const color = {
    ...pic,
    label: "认识颜色",
    title: "看颜色，选出正确的单词",
    prompt: "What color is this?",
    /* 颜色题只做认知练习，不写主题错题库 */
    getFeedbackOpts: (q) => ({ ...T.wordOptionFeedback(q), wrongBank: false }),
  };

  /* 动作猜猜 Action（进阶题：中央动态动物 + 纯文字选项） */
  const action = {
    label: "动作猜猜",
    title: "看动作，选出正确的单词",
    prompt: "What is the animal doing?",
    hasOwnCue: true,
    build: T.threeChoiceBuild,
    render: renderAction,
    getAnswerMeta: T.defaultAnswerMeta,
    getPromptLines(q) { return T.defaultPromptLines(q, this); },
    getFeedbackOpts: T.wordOptionFeedback,
    onMount(root, q) {
      if (q && q.word && typeof actionSfx === "function") {
        setTimer(() => actionSfx(q.word), 120);
      }
    },
  };

  T.registry.pic = pic;
  T.registry.color = color;
  T.registry.action = action;

  function defaultGames() {
    return {
      pic: T.registry.pic,
      color: T.registry.color,
      listen: T.registry.listen,
      dialog: T.registry.dialog,
      feed_animal: T.registry.feed_animal,
      action: T.registry.action,
    };
  }

  /* 只读缓存：供高频查题型复用，避免每次调用 defaultGames() 重建对象 */
  let _defaultGamesCache = null;
  function getDefaultGame(type) {
    if (!_defaultGamesCache) _defaultGamesCache = defaultGames();
    return _defaultGamesCache[type];
  }

  T.defaultGames = defaultGames;
  T.getDefaultGame = getDefaultGame;
})();

/* ============================================================
   DinoGameTypes · 题型公共基座
   - 歧义词过滤（AMBIGUOUS_GROUPS / isAmbiguous）
   - 通用选择题选项生成（buildOptions / threeChoiceBuild）
   - 通用插图与反馈辅助函数
   ============================================================ */
(function () {
  "use strict";

  /* 启蒙模式（3 岁）：2 选项（enlightenOn 由 shared.js 统一提供） */
  function optionCount() {
    return enlightenOn() ? 2 : 3;
  }

  /* ============================================================
     歧义词过滤：同义/近义/时态易混的词不出现在同一道题的选项里
     （如正确答案 sleep 的选项不出现 nap，避免儿童看图/听音无法区分）
     ============================================================ */
  const AMBIGUOUS_GROUPS = [
    /* 动词同义/近义 */
    ["sleep", "nap"], ["smile", "laugh"], ["see", "look", "watch", "saw"], ["listen", "hear"],
    /* 动作场景易混：2 选项时同一动作的不同说法会让孩子无法判断 */
    ["run", "chase", "hunt", "race"], ["swim", "splash"], ["hold", "carry", "catch"],
    ["give", "share", "help"], ["eat", "bite", "lick"], ["hug", "love"],
    /* 上位词与具体动物：bird 不能和 eagle / owl 等同时选项 */
    ["bird", "eagle", "owl", "parrot", "duck", "chicken", "crow", "peacock", "flamingo"],
    ["say", "speak", "talk", "tell", "said", "told"], ["start", "begin"], ["like", "love"],
    /* 形容词近义 */
    ["small", "little"], ["big", "large", "huge"], ["happy", "glad"], ["sad", "unhappy"],
    ["fast", "quick", "quickly"], ["beautiful", "pretty"], ["tall", "high"],
    /* 名词同义 */
    ["film", "movie"], ["picture", "photo"], ["gift", "present"],
    ["autumn", "fall"], ["colour", "color"], ["grey", "gray"],
    /* 家庭称呼变体 */
    ["mum", "mom", "mother", "mummy"], ["dad", "father", "daddy"],
    ["grandma", "grandmother"], ["grandpa", "grandfather"],
    /* 交际用语 */
    ["hello", "hi"], ["thanks", "thank you"], ["bye", "goodbye"],
    /* 不规则动词现在/过去式易混 */
    ["eat", "ate"], ["go", "went"], ["take", "took"], ["come", "came"], ["run", "ran"],
    ["sing", "sang"], ["drink", "drank"], ["give", "gave"], ["buy", "bought"], ["make", "made"],
    ["get", "got"], ["have", "had"], ["do", "did"], ["fly", "flew"], ["draw", "drew"],
    ["swim", "swam"], ["sit", "sat"], ["stand", "stood"], ["write", "wrote"],
    ["teach", "taught"], ["find", "found"], ["know", "knew"], ["grow", "grew"], ["blow", "blew"],
    ["break", "broke"], ["drive", "drove"], ["ride", "rode"], ["wear", "wore"], ["think", "thought"],
  ];
  const AMBIG_INDEX = {};
  AMBIGUOUS_GROUPS.forEach((group, gi) => group.forEach((w) => {
    const key = w.toLowerCase();
    if (!AMBIG_INDEX[key]) AMBIG_INDEX[key] = [];
    AMBIG_INDEX[key].push(gi);
  }));

  /* 两个词条是否互为歧义：落在同一歧义组，或中文释义完全相同 */
  function isAmbiguous(a, b) {
    if (!a || !b) return false;
    const ga = AMBIG_INDEX[String(a.word || a).toLowerCase()];
    const gb = AMBIG_INDEX[String(b.word || b).toLowerCase()];
    if (ga && gb && ga.some((g) => gb.indexOf(g) >= 0)) return true;
    return !!a.zh && !!b.zh && a.zh === b.zh;
  }

  /* 选择题通用选项：干扰项优先取同类词（人物配人物、物品配物品、动词配动词），并排除与答案歧义的词 */
  function buildOptions(task, pool, count) {
    const others = pool.filter((x) => x.word !== task.word);
    const clean = others.filter((x) => !isAmbiguous(x, task));
    const sameCatClean = clean.filter((x) => x.category && x.category === task.category);
    let sameSubClean = task.category === "noun"
      ? sameCatClean.filter((x) => Boolean(x.isPerson) === Boolean(task.isPerson))
      : sameCatClean;
    /* 带子类型的词（如 school 食物）优先只用同子类做干扰项，避免出现文具/人物等不合常识的选项 */
    if (task.subType) {
      const sameType = sameSubClean.filter((x) => x.subType === task.subType);
      if (sameType.length >= count - 1) sameSubClean = sameType;
    }
    /* 优先同子类无歧义 → 同词性无歧义 → 全池无歧义 → 兜底放开，保证选项总能凑齐 */
    let source = sameSubClean;
    if (source.length < count - 1) source = sameCatClean;
    if (source.length < count - 1) source = clean;
    if (source.length < count - 1) source = others;
    task.options = shuffle([
      task.word,
      ...shuffle(source).slice(0, count - 1).map((x) => x.word),
    ]);
  }

  /* 选择题共用 build（看图 / 听音 / 对话 / 动作）：启蒙模式只给 2 个选项 */
  function threeChoiceBuild(task, pool) {
    buildOptions(task, pool, optionCount());
  }

  /* 单词主图：优先使用数据层的 img，缺图时按主题目录拼路径并回退 emoji */
  function wordImageSrc(w) {
    if (!w) return "";
    /* 颜色题没有专门图片，直接走 emoji 色块，避免发起不存在的图片请求 */
    if (w.isColor) return w.img || "";
    return w.img || wordImgPath(w.word, w.themeId);
  }

  /* 带图片回退的通用插图：复用 shared.js 的 wordArtImg（webp → png → fallback） */
  function artWithImage(src, cls, fallback) {
    if (!src) return fallback;
    return wordArtImg(src, cls, fallback, "art-fallback", "eager", {
      imgStyle: "width:100%;height:100%;object-fit:contain",
      fallbackStyle: "width:100%;height:100%;place-items:center",
    });
  }

  function wordHeroArt(w) {
    return wordArtImg(wordImageSrc(w), "pic-img", w.emoji || wordGlyph(w.word), "pic-emoji");
  }

  /* 动作题使用的「舞台 + 提示 + 选项」外壳 */
  function advancedLayout({ wrap, stage, tipClass, tip, optionsClass, options, btn }) {
    return {
      body: `<div class="${wrap}">${stage}<p class="${tipClass}">${tip}</p><div class="options ${optionsClass}">${options}</div></div>`,
      btn,
    };
  }

  /* 通用默认答后信息与反馈策略（各题型可按需覆盖，消除 main.js / events.js 中的题型 if/else） */
  function defaultAnswerMeta(q) {
    const word = q && q.options && q.word ? q.word : null;
    return {
      word,
      zh: (q && q.zh) || "",
      phon: (q && q.phon) || "",
      speakText: (q && q.word) || "",
      isSentence: false,
    };
  }

  function wordOptionFeedback(q) {
    return { okSfx: "answer-right", wrongSfx: "answer-wrong", speakOnOk: (q && (q.answerValue || q.word)) || "" };
  }

  function defaultPromptLines(q, game) {
    const lines = [];
    if (game && game.prompt) lines.push(game.prompt);
    if (game && game.autoSpeak && q && q.word) lines.push(q.word);
    return lines;
  }

  window.DinoGameTypes = {
    optionCount,
    AMBIGUOUS_GROUPS,
    isAmbiguous,
    buildOptions,
    threeChoiceBuild,
    wordImageSrc,
    artWithImage,
    wordHeroArt,
    advancedLayout,
    defaultAnswerMeta,
    wordOptionFeedback,
    defaultPromptLines,
    registry: {},
  };
})();

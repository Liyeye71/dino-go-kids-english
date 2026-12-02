/* ============================================================
   DynamicEngine · 关卡组卷与调度引擎
   - 各题型具体实现已拆分至 data/game/types/（common / listen / dialog / feed / index）
   - 本文件负责：关卡配比、难度分层、错题加权、BOSS 关与每日挑战组卷
   - 对外保持 window.DynamicEngine 与 window.quizSize 接口不变
   ============================================================ */
(function () {
  "use strict";

  const { defaultGames, getDefaultGame } = window.DinoGameTypes;

  /* 关卡题数：所有关卡统一 5 道题（1 题 1 星，满分 5 ★） */
  function quizSize() {
    return 5;
  }
  window.quizSize = quizSize;

  /* 普通与启蒙共用题型池；启蒙模式下的情景对话自动切换为轻对话（2 选项图文判断 / 听句选图） */
  const ENLIGHTEN_BLOCKED_TYPES = new Set();
  function typesForMode(types) {
    return enlightenOn() ? types.filter((type) => !ENLIGHTEN_BLOCKED_TYPES.has(type)) : types;
  }
  /* 普通闯关只使用当前主题注册的题型；每日挑战不受主题禁用限制 */
  function typesForCurrentTheme(types) {
    const games = currentTheme().games || {};
    return typesForMode(types).filter((type) => games[type]);
  }

  /* 题型规则（严格 6 种）
     basic    = 基础与互动题（看图认词 / 听音戳泡泡 / 听音翻牌 / 动物喂食 / 情景对话）
     advanced = 动作听力题（听音找动作） */
  const GAME_RULES = [
    { key: "pic",         label: "看图认词", group: "basic",    cats: ["noun"], recordWrong: true },
    { key: "listen",      label: "听音戳泡泡", group: "basic",  cats: ["noun"], recordWrong: true },
    { key: "memory",      label: "听音翻牌", group: "basic",    cats: ["noun"], recordWrong: true },
    { key: "feed_animal", label: "动物喂食", group: "basic",    cats: ["noun"], recordWrong: true },
    { key: "dialog",      label: "情景对话", group: "basic",    cats: ["noun", "verb"], recordWrong: true },
    { key: "action",      label: "听音找动作", group: "advanced", cats: ["verb"], recordWrong: true },
  ];
  const RULE_BY_KEY = GAME_RULES.reduce((map, rule) => {
    map[rule.key] = rule;
    return map;
  }, {});
  const IMPLEMENTED_TYPES = GAME_RULES.map((rule) => rule.key);

  /* 名词互动题型池 */
  function nounTypesForStep() {
    return typesForCurrentTheme(["listen", "memory", "feed_animal", "pic"]);
  }

  /* 单词是否符合某个题型：标签匹配 + 特殊资源（动作图 / 食物）齐备 */
  function fitsRule(w, rule) {
    /* 听音戳泡泡：启蒙模式下允许动词（选项用 action 动作图），其余情况仍限名词 */
    const catOk = rule.cats.includes(w && w.category)
      || (rule.key === "listen" && enlightenOn() && w && w.category === "verb");
    if (!w || !catOk) return false;
    if (rule.key === "action" && !w.img) return false;
    if (rule.key === "memory" && !w.img) return false;
    if (rule.key === "feed_animal" && !w.food) return false;
    /* 启蒙模式：杂食动物可吃食物太杂，2 选项容易误伤，改出其他题型 */
    if (rule.key === "feed_animal" && enlightenOn() && w.diet === "omnivore") return false;
    /* 情景对话：动作词需具备动作插画或生活常识问答；启蒙轻对话要求具备图片/emoji或常识图卡 */
    if (rule.key === "dialog" && w.category === "verb" && !w.img && !w.lifeRule) return false;
    if (rule.key === "dialog" && enlightenOn() && !w.img && !w.animal && !w.emoji && !w.lifeRule) return false;
    return true;
  }

  /* 同类型题型尽量不重复，让一关里题型更丰富 */
  function pickType(types, usedTypes) {
    const fresh = shuffle(types).filter((type) => !usedTypes.has(type));
    return fresh[0] || shuffle(types)[0];
  }

  /* 生成一道题：按题型筛词 + 错题库加权 + 同局去重
     familiarSet 存在时（BOSS 关）严格按「错题库 → 已解锁词 → 其他词」优先抽词 */
  function makeQuestion(type, pool, sceneId, usedWords, usedTypes, familiarSet, targetPool) {
    const rule = RULE_BY_KEY[type];
    if (!rule) return null;

    /* 动作题与其它题型一样使用主题词池；缺图的动词由 fitsRule 排除 */
    let candidates = pool.filter((w) => fitsRule(w, rule) && !usedWords.has(w.word));
    if (!candidates.length) candidates = pool.filter((w) => fitsRule(w, rule));
    if (!candidates.length) return null;
    /* 重玩关卡：目标词只从错词库抽，错词不够时自然回落到正常词补足 */
    if (targetPool && targetPool.size) {
      const wrongOnly = candidates.filter((w) => targetPool.has(w.word));
      if (wrongOnly.length) candidates = wrongOnly;
    }

    let target;
    if (familiarSet) {
      const wrong = candidates.filter((w) => WrongBank.isWrongWord(WrongBank.makeId(sceneId, w.word)));
      const known = candidates.filter((w) => familiarSet.has(w.word));
      const tier = wrong.length ? wrong : (known.length ? known : candidates);
      target = tier[Math.floor(Math.random() * tier.length)];
    } else {
      /* 错题库加权抽词：答错过的词优先复现 */
      target = WrongBank.pickWithBias(candidates, (w) => WrongBank.makeId(sceneId, w.word)) || candidates[0];
    }
    usedWords.add(target.word);
    usedTypes.add(type);
    return { gameType: type, recordWrong: rule.recordWrong, targetWord: target };
  }

  /* 颜色认知词池：复用 library 中 type=color 的词条（emoji 色块 + Ana 音频，无需新增图片） */
  let _colorWordsCache = null;
  function colorWords() {
    if (_colorWordsCache) return _colorWordsCache;
    const lib = window.DINO_WORD_LIBRARY || {};
    _colorWordsCache = Object.keys(lib)
      .map((key) => ({ ...lib[key], key }))
      .filter((w) => w && w.type === "color")
      .map((w) => ({
        ...w,
        isColor: true,
        picPrompt: "What color is this?",
        picHint: "看看颜色，选出正确的单词",
      }));
    return _colorWordsCache;
  }
  /* 颜色题合并至 pic（看图认词）：不计错题、不写入主题词池，避免影响词书 / 满星复习规则 */
  function makeColorQuestion() {
    const pool = colorWords();
    if (!pool.length) return null;
    return {
      gameType: "pic",
      recordWrong: false,
      isColor: true,
      poolKind: "color",
      targetWord: pool[Math.floor(Math.random() * pool.length)],
    };
  }

  /* 检查词池是否足以支撑情景对话（保证同词性干扰项达标，避免退化为简陋兜底问答） */
  function canBoostDialog(pool, isEnlighten) {
    const minSameCat = isEnlighten ? 2 : 3;
    const dialogWords = (pool || []).filter((w) => fitsRule(w, RULE_BY_KEY.dialog));
    if (dialogWords.length < minSameCat) return false;
    const byCat = {};
    for (let i = 0; i < dialogWords.length; i++) {
      const cat = dialogWords[i].category || "";
      byCat[cat] = (byCat[cat] || 0) + 1;
      if (byCat[cat] >= minSameCat) return true;
    }
    return false;
  }

  /* 组卷策略（以 16 关为例，按比例自动适配任意总关数）：
     - 每关固定 5 道题，6 种题型轮换，确保同关视觉结构尽量不重复
     - 前期（1~7 关）：1 pic + 1 action + 1 memory + 2 互动，不出对话
     - 半程微剧场（第 8 关）：1 pic + 2 互动/动作 + 2 题微联动对话
     - 中后期（9~11 关）：pic 隔关出，腾位给双互动 + 1~2 对话
     - Mini-BOSS（第 12 关）：2 互动/动作 + 3 题小剧情联动对话
     - 冲刺期（13~15 关）：取消常规 pic，3 互动/动作 + 2 对话（非启蒙退坡高亮）
     - 终极 BOSS（第 16 关）：普通 5 题故事联动对话；启蒙 2 互动 + 3 题轻对话联动 */
  function buildSession(level, pool, sceneId, familiarSet, targetPool, totalLevels, opts) {
    const size = quizSize(level);
    const total = Number(totalLevels) || (typeof levelsPerTheme === "function" ? levelsPerTheme() : 16);
    const usedWords = new Set();
    const usedTypes = new Set();
    const questions = [];
    const isEnlighten = enlightenOn();
    const allowDialog = Boolean(currentTheme().games && currentTheme().games.dialog);
    const halfLevel = Math.floor(total / 2);
    const miniBossLevel = Math.round(total * 0.75);
    const isBoss = level === total;
    const isMiniBoss = allowDialog && !isBoss && level === miniBossLevel;
    const isHalfMilestone = allowDialog && !isBoss && level === halfLevel;

    let dialogQuota = 0;
    let storyTier = null;
    if (allowDialog) {
      if (isBoss) {
        dialogQuota = isEnlighten ? 3 : size;
        storyTier = "boss";
      } else if (isMiniBoss) {
        dialogQuota = 3;
        storyTier = "mini";
      } else if (isHalfMilestone) {
        dialogQuota = 2;
        storyTier = "half";
      } else if (level > miniBossLevel) {
        dialogQuota = 2;
      } else if (level > halfLevel) {
        dialogQuota = level % 2 === 0 ? 2 : 1;
      }
      /* 5 星关卡复习（直接叠加）：普通关按阶段提高情景对话概率，里程碑/BOSS 保持原剧情幕数 */
      if (opts && opts.fullStarReview && !storyTier && canBoostDialog(pool, isEnlighten)) {
        const maxReviewDialog = isEnlighten ? Math.min(3, size) : Math.min(4, size);
        const dialogWordCount = pool.filter((w) => fitsRule(w, RULE_BY_KEY.dialog)).length;
        if (level < halfLevel) {
          const boost = Math.random() < 0.7 ? 1 : 2;
          dialogQuota = dialogWordCount < 4 ? 1 : boost;
        } else if (level > miniBossLevel) {
          const r = Math.random();
          if (r < 0.55) dialogQuota += 1;
          else if (r < 0.85) dialogQuota += 2;
        } else {
          if (Math.random() < 0.8) dialogQuota += 1;
        }
        dialogQuota = Math.min(dialogQuota, maxReviewDialog);
      }
    }

    const pushDialog = (idx) => {
      const dq = makeQuestion("dialog", pool, sceneId, usedWords, usedTypes, familiarSet, targetPool);
      if (!dq) return false;
      if (storyTier) {
        dq.storyTier = storyTier;
        dq.storyIndex = idx;
        dq.storyTotal = dialogQuota;
      }
      questions.push(dq);
      return true;
    };

    /* 1. 最终 BOSS 关（非启蒙）：纯 5 道故事联动情景对话 */
    if (dialogQuota >= size) {
      for (let i = 0; i < size; i++) {
        if (!pushDialog(i)) break;
      }
      return questions;
    }

    /* 2. 普通关 / 里程碑 / 启蒙 BOSS 关：前半段从互动题池不重复抽签并打乱顺序，后半段故事对话压轴 */
    const nonDialogTarget = Math.max(0, size - dialogQuota);
    const includePic = level <= halfLevel || (level > halfLevel && level < miniBossLevel && level % 2 === 1);
    const themeGames = currentTheme().games || {};
    const hasFeedGame = Boolean(themeGames.feed_animal)
      && pool.some((w) => fitsRule(w, RULE_BY_KEY.feed_animal));
    const hasMemoryPool = Boolean(themeGames.memory)
      && pool.filter((w) => fitsRule(w, RULE_BY_KEY.memory)).length >= 2;
    const verbCount = Boolean(themeGames.action)
      ? pool.filter((w) => fitsRule(w, RULE_BY_KEY.action)).length
      : 0;
    /* 动词多的主题（如动物园）常驻抽签池；动词少的主题（如校园/旅行仅 6 词）按比例降频入池，避免刷腻 */
    const allowActionInPool = verbCount >= 12 || (verbCount > 0 && Math.random() < Math.min(0.65, verbCount / 10));

    const interactivePool = [];
    if (themeGames.listen) interactivePool.push("listen");
    if (hasMemoryPool) interactivePool.push("memory");
    if (hasFeedGame) interactivePool.push("feed_animal");
    if (allowActionInPool) interactivePool.push("action");

    const normalTypes = typesForCurrentTheme(IMPLEMENTED_TYPES)
      .filter((t) => t !== "dialog" && (includePic || t !== "pic") && (t !== "action" || verbCount > 0));
    const frontQuestions = [];

    /* 看图认词：前 50% 关出 1 题、50%~75% 隔关出 1 题、75%+ 取消常规 pic */
    if (includePic && nonDialogTarget > 0) {
      if (!(opts && opts.skipColor) && Math.random() < 0.25) {
        const colorQuestion = makeColorQuestion();
        if (colorQuestion) {
          usedTypes.add("pic");
          frontQuestions.push(colorQuestion);
        }
      }
      if (!frontQuestions.length) {
        const pq = makeQuestion("pic", pool, sceneId, usedWords, usedTypes, familiarSet, targetPool);
        if (pq) frontQuestions.push(pq);
      }
    }

    /* 剩余前半段名额：从互动题池不重复抽签（题型用尽后再从兜底池补齐） */
    let guard = 0;
    while (frontQuestions.length < nonDialogTarget && guard++ < 16) {
      const poolToPick = interactivePool.some((t) => !usedTypes.has(t))
        ? interactivePool
        : (normalTypes.length ? normalTypes : ["listen", "pic"]);
      const t = pickType(poolToPick, usedTypes);
      const q = makeQuestion(t, pool, sceneId, usedWords, usedTypes, familiarSet, targetPool);
      if (!q) {
        const idx = interactivePool.indexOf(t);
        if (idx >= 0) interactivePool.splice(idx, 1);
        continue;
      }
      frontQuestions.push(q);
    }

    /* 打乱前半段互动题顺序，打破固定流程疲劳；故事对话保持顺序放末尾压轴 */
    shuffle(frontQuestions).forEach((q) => questions.push(q));

    /* 3. 末尾补入情景对话（含半程微剧场 2 题 / Mini-BOSS 3 题 / 启蒙 BOSS 3 题） */
    let dlgIdx = 0;
    while (dlgIdx < dialogQuota && questions.length < size) {
      if (!pushDialog(dlgIdx)) break;
      dlgIdx += 1;
    }

    return questions;
  }

  /* 把引擎输出转换成现有 quiz.order 兼容的 task 对象
     buildPool：出题 / 干扰项用词池，BOSS 关会收窄到错题库 + 已解锁词 */
  function toTask(question, allWords, dlg, sceneId, buildPool, sourceTheme, wordMap, levelCtx) {
    const theme = sourceTheme || currentTheme();
    const w = (wordMap ? wordMap.get(question.targetWord.word) : allWords.find((x) => x.word === question.targetWord.word)) || question.targetWord;
    const storyBeat = question.storyTier && window.DialogTemplates && typeof window.DialogTemplates.storyBeatFor === "function"
      ? window.DialogTemplates.storyBeatFor({ themeId: theme.id || sceneId, sceneId }, question.storyTier, question.storyIndex || 0, question.storyTotal || 1)
      : null;
    const task = {
      type: question.gameType,
      themeId: theme.id || sceneId,
      sceneId,
      level: levelCtx ? levelCtx.level : 0,
      totalLevels: levelCtx ? levelCtx.totalLevels : 0,
      storyBeat,
      word: w.word,
      zh: w.zh || "",
      emoji: w.emoji || "",
      art: w.art || (() => UNKNOWN_ART(w.word)),
      phon: w.phon || "",
      category: w.category || "",
      subType: w.subType || "",
      isColor: Boolean(question.isColor),
      example: w.example || "",
      picHint: w.picHint || theme.picHint || "",
      picPrompt: w.picPrompt || theme.picPrompt || "",
      /* 素材键：题目与图片解耦 */
      assetKey: w.assetKey || w.word,
      animal: !!w.animal,
      isPerson: !!w.isPerson,
      sceneClue: w.sceneClue || null,
      lifeRule: w.lifeRule || null,
      /* 图片与食物：数据层挂载，缺图时渲染层回退 emoji */
      img: w.img || "",
      food: w.food || null,
      foodId: w.foodId || "",
      eats: w.eats || "",
      diet: w.diet || "",
      habitat: w.habitat || "",
      dialogueClue: w.dialogueClue || "",
      /* 进阶题型专用数据 */
      actor: w.actor || "",
      motion: w.motion || "",
      dlgQ: question.gameType === "dialog" && w.dialogueClue ? w.dialogueClue : dlg.q,
      dlgA: dlg.a,
      recordWrong: question.recordWrong,
      wrongWordId: WrongBank.makeId(sceneId, w.word),
    };
    /* 每日挑战可回退到公共题型实现，不受来源主题禁用限制 */
    const game = (theme.games && theme.games[question.gameType]) || getDefaultGame(question.gameType);
    /* 颜色题选项只从颜色词池取，不混入主题词 */
    const taskPool = question.poolKind === "color"
      ? colorWords()
      : (buildPool && buildPool.length ? buildPool : allWords);
    if (game && game.build) game.build(task, taskPool);
    return task;
  }

  /* 选项图片映射：从本主题词池取词条插画，供听音戳泡泡等题型直接复用 */
  function attachOptionArt(task, pool, wordMap) {
    if (!task || !Array.isArray(task.options) || task.optionImgs) return task;
    if (!task.options.every((opt) => typeof opt === "string")) return task;
    const lookup = wordMap || new Map(pool.map((x) => [x.word, x]));
    task.optionImgs = {};
    task.optionEmojis = {};
    task.options.forEach((opt) => {
      const w = lookup.get(opt);
      task.optionImgs[opt] = (w && w.img) || "";
      task.optionEmojis[opt] = (w && w.emoji) || "";
    });
    return task;
  }

  /* 兜底补题：从共用全题型池中按词汇适配补入 */
  function fillTasks(tasks, size, allWords, dlg, sceneId, allowedTypes, primaryPool, targetPool, wordMap) {
    const types = typesForCurrentTheme(allowedTypes && allowedTypes.length ? allowedTypes : IMPLEMENTED_TYPES);
    const usedWords = new Set(tasks.map((task) => task.word));
    /* 同一关题型不重复：优先从未出现的题型里抽，题型池用尽后才允许重复 */
    const usedTypes = new Set(tasks.map((task) => task.gameType));
    const primary = primaryPool && primaryPool.length ? primaryPool : allWords;
    let guard = 0;
    while (tasks.length < size && guard++ < 20) {
      const fresh = types.filter((type) => !usedTypes.has(type));
      const pickFrom = fresh.length ? fresh : types;
      const type = pickFrom[Math.floor(Math.random() * pickFrom.length)];
      usedTypes.add(type);
      const rule = RULE_BY_KEY[type];
      let candidates = primary.filter((w) => fitsRule(w, rule) && !usedWords.has(w.word));
      /* 优先池凑不满时，回退到完整场景词表兜底 */
      if (!candidates.length) candidates = allWords.filter((w) => fitsRule(w, rule) && !usedWords.has(w.word));
      if (!candidates.length) candidates = allWords.filter((w) => fitsRule(w, rule));
      if (!candidates.length) continue;
      /* 重玩关卡：补题也优先只抽错词库里的词 */
      if (targetPool && targetPool.size) {
        const wrongOnly = candidates.filter((w) => targetPool.has(w.word));
        if (wrongOnly.length) candidates = wrongOnly;
      }
      const w = candidates[Math.floor(Math.random() * candidates.length)];
      usedWords.add(w.word);
      tasks.push(toTask({ gameType: type, recordWrong: rule.recordWrong, targetWord: w }, allWords, dlg, sceneId, primary, null, wordMap));
    }
    return tasks;
  }

  /* 关卡题型：主题显式配置优先；未配置时从当前主题可用题型池随机抽取 */
  function levelPlan(level) {
    const plans = currentTheme().levelGames || {};
    const configured = plans[level] || plans[10];
    if (Array.isArray(configured) && configured.length) return configured.slice();
    return shuffle(typesForCurrentTheme(IMPLEMENTED_TYPES));
  }

  function buildTasks(level, opts = {}) {
    const theme = currentTheme();
    const pool = themeWords();
    const dlg = theme.dialog || { q: "What's this?", a: "It's a {word}." };
    const size = quizSize(level);

    /* 多场景路线图主题：按四类题库 + 关卡模板动态组卷 */
    if (hasSceneRoute() && window.DynamicEngine) {
      const scene = activeScene();
      const sceneId = (scene && scene.id) || state.scene || theme.id;
      const allSceneWords = scene && scene.words && scene.words.length ? scene.words : pool;

      /* 重玩未满星关卡：目标词只从错词库抽，错词不够时再用正常词补足 */
      let targetPool = null;
      if (opts.replay) {
        const prefix = `${sceneId}_`;
        const wrongWords = new Set(WrongBank.listInScene(sceneId).map((id) => id.slice(prefix.length)));
        targetPool = new Set(allSceneWords.filter((w) => wrongWords.has(w.word)).map((w) => w.word));
      }

      /* 满星关重玩：从当前场景已解锁词 + 本场景未消除错词出题，避免未解锁错词被过滤而无法消错 */
      let practicePool = null;
      if (opts.fromUnlocked && typeof isWordUnlocked === "function") {
        const unlockedWords = allSceneWords.filter(
          (w) => isWordUnlocked(w.word, theme.id, sceneId) || (targetPool && targetPool.has(w.word))
        );
        if (unlockedWords.length >= 3) practicePool = unlockedWords;
      }

      const wordMap = new Map(allSceneWords.map((w) => [w.word, w]));
      const totalLevels = (scene && scene.levelCount) || levelsPerTheme();
      /* 按关卡比例做词库难度分层：前 35% 为 Tier 1，35%~75% 解锁 Tier 1~2，后 25% 全池综合
         若重玩且错词库包含更高阶词，保留错词；分层池过小时自动回退全池 */
      const ratio = totalLevels > 0 ? level / totalLevels : 1;
      const maxTier = ratio <= 0.35 ? 1 : (ratio <= 0.75 ? 2 : 3);
      const hasTiers = allSceneWords.some((w) => w.tier);
      const tiered = hasTiers
        ? allSceneWords.filter((w) => (w.tier || 3) <= maxTier || (targetPool && targetPool.has(w.word)))
        : allSceneWords;
      const sessionPool = practicePool || (tiered.length >= 12 ? tiered : allSceneWords);
      /* 满星练习模式：选项也只用已解锁词，避免出现未学过的单词 */
      const optionPool = practicePool || allSceneWords;

      const questions = buildSession(level, sessionPool, sceneId, null, targetPool, totalLevels, {
        skipColor: Boolean(practicePool),
        fullStarReview: Boolean(opts.fullStarReview),
      });
      const levelCtx = { level, totalLevels };
      const tasks = questions
        .filter((q) => theme.games[q.gameType] && theme.games[q.gameType].render)
        .map((q) => toTask(q, optionPool, dlg, sceneId, sessionPool, null, wordMap, levelCtx));

      /* 兜底补题：普通 BOSS 关优先补 dialog，前 50% 关（不含半程第 8 关与 5 星复习）不补 dialog */
      const isBoss = level === totalLevels && !enlightenOn();
      const allowEarlyDialog = Boolean(opts.fullStarReview);
      const allowed = isBoss
        ? typesForCurrentTheme(["dialog"])
        : typesForCurrentTheme(IMPLEMENTED_TYPES).filter((t) => allowEarlyDialog || level >= Math.floor(totalLevels / 2) || t !== "dialog");
      const filled = fillTasks(tasks, size, optionPool, dlg, sceneId, allowed.length ? allowed : IMPLEMENTED_TYPES, sessionPool, targetPool, wordMap).slice(0, size);
      /* 选项图片按本场景词池解析：动作动词取 action 目录，保证听音戳泡泡能显示动词图片 */
      return filled.map((task) => (task.isColor ? task : attachOptionArt(task, allSceneWords, wordMap)));
    }

    /* 单场景主题：与动物乐园共用同一套动态出题 */
    const themeId = theme.id || state.theme || "theme";
    const usedWords = new Set();
    const usedTypes = new Set();
    const plan = typesForCurrentTheme(levelPlan(level) || [])
      .filter((type) => theme.games[type] && theme.games[type].render);
    const questions = [];
    for (const type of plan) {
      if (questions.length >= size) break;
      if (usedTypes.has(type)) continue;
      const q = makeQuestion(type, pool, themeId, usedWords, usedTypes);
      if (q) questions.push(q);
    }

    const wordMap = new Map(pool.map((w) => [w.word, w]));
    let tasks = questions.map((q) => toTask(q, pool, dlg, themeId, pool, null, wordMap));
    tasks = fillTasks(tasks, size, pool, dlg, themeId, plan, pool, null, wordMap).slice(0, size);
    return tasks.map((task) => attachOptionArt(task, pool, wordMap));
  }

  /* 默认关卡题型：返回空表 → levelPlan 从当前主题可用题型池随机抽取，同一关内题型不重复 */
  function defaultLevelGames() {
    return {};
  }

  /* ============================================================
     每日随机挑战：跨主题混抽词汇，从共用全题型池随机抽取适配题型
     ============================================================ */
  function dailyWordPool(theme, types) {
    const scenes = (theme.scenes || []).filter((s) => s.playable !== false && (s.words || []).length);
    const list = scenes.length ? scenes.flatMap((s) => s.words) : (theme.words || []);
    return list.filter((w) => {
      if (!w || !w.word) return false;
      return types.some((type) => {
        const rule = RULE_BY_KEY[type];
        return rule && fitsRule(w, rule);
      });
    });
  }
  function buildDailyTasks(size) {
    const count = Math.max(1, Number(size) || 10);
    const types = typesForMode(IMPLEMENTED_TYPES);
    /* 未开放主题（上学了 / 去旅行）只要有适配词表也参与混抽 */
    const themes = (window.DINO_WORD_SETS || []).filter(
      (t) => t && t.isTheme && dailyWordPool(t, types).length
    );
    if (!themes.length) return [];
    const pools = new Map(themes.map((t) => [t.id, dailyWordPool(t, types)]));
    const wordMaps = new Map(themes.map((t) => [t.id, new Map(pools.get(t.id).map((w) => [w.word, w]))]));
    const used = new Set();
    const usedTypes = new Set();
    const picked = [];
    /* 先每个主题各抽 1 个，保证跨主题；不足再从全局补抽 */
    const themeQueue = shuffle(themes);
    while (themeQueue.length && picked.length < count) {
      const theme = themeQueue.pop();
      const pool = pools.get(theme.id).filter((w) => !used.has(w.word));
      const w = shuffle(pool)[0];
      if (w) { used.add(w.word); picked.push({ theme, w }); }
    }
    const rest = shuffle(
      themes.flatMap((theme) => pools.get(theme.id).filter((w) => !used.has(w.word)).map((w) => ({ theme, w })))
    );
    while (picked.length < count && rest.length) {
      const item = rest.pop();
      if (used.has(item.w.word)) continue;
      used.add(item.w.word);
      picked.push(item);
    }
    return picked.map(({ theme, w }) => {
      const pool = pools.get(theme.id) || [];
      const wordMap = wordMaps.get(theme.id);
      const compatible = types.filter((type) => fitsRule(w, RULE_BY_KEY[type]));
      const type = pickType(compatible, usedTypes);
      usedTypes.add(type);
      const rule = RULE_BY_KEY[type];
      const task = toTask(
        { gameType: type, recordWrong: rule.recordWrong, targetWord: w },
        pool,
        theme.dialog || { q: "What's this?", a: "It's a {word}." },
        theme.id,
        pool,
        theme,
        wordMap
      );
      return attachOptionArt(task, pool, wordMap);
    });
  }

  window.DynamicEngine = {
    GAME_RULES,
    quizSize,
    /* 题型实现（由 data/game/types/ 注册，主题注册时取用） */
    defaultGames,
    getDefaultGame,
    defaultLevelGames,
    buildTasks,
    buildDailyTasks,
  };
})();

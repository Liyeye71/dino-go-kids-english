/* ============================================================
   DinoGo · 恐龙英语 — 情景对话模板库
   用现有单词数据组合短句问答，支持三种作答形式：
   word   缺词补全（单词选项）
   sentence 整句应答（整句英文选项）
   image  图片选择（图片选项）
   ============================================================ */
(function () {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const foodEn = (food) => (food && (food.en || food.word)) || "";

  /* 主题作用域：对话句式与词汇只能来自当前闯关主题 / 场景。
     zoo   = 神奇动物园（含动物园、饲养员、游客等场景语）
     animal = 动物主题兜底
     default = 其他主题（学校、旅行等）使用通用句式 */
  const ZOO_ASKS = {
    word: [
      "Welcome to the zoo! Look at the picture. What animal is this?",
      "The zookeeper points at the picture. What animal is this?",
      "You are visiting the zoo. What do you see in this picture?",
      "Look at the zoo sign. Can you tell me this animal's name?",
      "At the zoo, we can see many animals. What is this one?",
      "This animal lives in the zoo. Do you know what it is?",
    ],
    wordGeneric: [
      "Welcome to the zoo! Look at the picture. What is this?",
      "The zookeeper shows you a picture. What is this?",
      "At the zoo, what do you see in the picture?",
      "Do you know this zoo word? What is it?",
    ],
    eat: [
      "At the zoo, what does the {word} eat?",
      "The zookeeper asks: what food does the {word} like?",
      "Look at the {word} in its enclosure. What does it eat?",
      "What do visitors feed the {word} at the zoo?",
      "What is the {word}'s favourite food at the zoo?",
      "The {word} is hungry. What should the zookeeper give it?",
    ],
    eatYesNo: [
      "Does the {word} like {food} at the zoo?",
      "The zookeeper feeds the {word} some {food}. Is that right?",
      "Is {food} good food for the {word} at the zoo?",
      "A visitor asks: does the {word} like {food}?",
    ],
    yesno: [
      "A visitor asks: is this {aWrong}?",
      "Look at the zoo sign. Is this {aWrong}?",
      "The little boy at the zoo says: is this {aWrong}? What do you think?",
      "This animal is in the zoo. Is it {aWrong}?",
    ],
    image: [
      "The zoo map shows many animals. Which one is the {word}?",
      "Can you find the {word} in the zoo?",
      "Point to the {word} on the zoo map, please.",
      "Where is the {word} in the zoo picture?",
      "The zookeeper is looking for the {word}. Which one is it?",
    ],
    foodImage: [
      "Which zoo animal eats {food}?",
      "At the zoo, who likes to eat {food}?",
      "Which animal would like some {food} at the zoo?",
      "The zookeeper has some {food}. Which animal wants it?",
    ],
  };

  const DEFAULT_ASKS = {
    word: [
      "Look at the picture. What animal is this?",
      "Can you tell me what this is?",
      "What do you see in the picture?",
      "Do you know this animal? What is it?",
      "Look carefully. What is in the picture?",
    ],
    wordGeneric: [
      "Look at the picture. What is this?",
      "Can you tell me what this is?",
      "What do you see in the picture?",
      "Do you know this word? What is it?",
      "Look carefully. What is this?",
    ],
    eat: [
      "What does the {word} eat?",
      "What food does the {word} like?",
      "Tell me, what does a {word} eat?",
      "What is the {word}'s favourite food?",
      "The {word} is hungry. What does it eat?",
    ],
    eatYesNo: [
      "Does the {word} eat {food}?",
      "Is {food} good food for the {word}?",
      "Does the {word} like {food}?",
    ],
    yesno: [
      "Is this {aWrong}?",
      "Look carefully. Is this {aWrong}?",
      "Excuse me, is this {aWrong}?",
      "Look at the picture. Is it {aWrong}?",
    ],
    image: [
      "Which one is the {word}?",
      "Can you find the {word}?",
      "Point to the {word}, please.",
      "Where is the {word}?",
      "Which picture shows the {word}?",
    ],
    foodImage: [
      "Which animal eats {food}?",
      "Who likes to eat {food}?",
      "Which animal would like some {food}?",
    ],
  };

  /* 校园/文具专属情景对话句式 */
  const SCHOOL_ASKS = {
    wordGeneric: [
      "Welcome to the classroom! Look on the desk. What is this?",
      "Time for class! What is in your schoolbag?",
      "Let's draw and learn! What school thing is this?",
      "The teacher holds up a picture. What is this?",
      "Look at the classroom table. Do you know what this is?",
    ],
    yesno: [
      "In the classroom, is this {aWrong}?",
      "Look in your schoolbag. Is this {aWrong}?",
      "Your classmate asks: is this {aWrong}?",
      "Check the desk! Is it {aWrong}?",
    ],
    yesnoPlural: [
      "In the classroom, are these {wrong}?",
      "Look on the desk. Are these {wrong}?",
      "Your classmate asks: are these {wrong}?",
    ],
    image: [
      "Time for class! Can you find the {word}?",
      "Look on the desk. Which one is the {word}?",
      "Pack your bag! Point to the {word}, please.",
      "Where is the {word} in the classroom?",
      "The teacher needs the {word}. Which one is it?",
    ],
    personWord: [
      "Welcome to school! Look at the picture. Who is this?",
      "In our classroom, who do you see?",
      "Say hello! Who is in this school picture?",
    ],
    personYesNo: [
      "At school, is this {aWrong}?",
      "Look at the picture. Is this {aWrong}?",
      "Your friend asks: is this {aWrong}?",
    ],
    personImage: [
      "At school, which one is the {word}?",
      "Say hello! Can you find the {word}?",
      "Point to the {word} in our school, please.",
    ],
  };

  /* 旅行/交通专属情景对话句式 */
  const TRAVEL_ASKS = {
    wordGeneric: [
      "Let's go on a trip! Look at the picture. What is this?",
      "Beep beep! Look on the road. What is this?",
      "We are going to travel! What vehicle do you see?",
      "Look out the window! Do you know what this is?",
      "Ready to go! What is in this travel picture?",
    ],
    yesno: [
      "Look on the road! Is this {aWrong}?",
      "We are at the station. Is this {aWrong}?",
      "Look out the window! Is it {aWrong}?",
      "Your friend asks: is this {aWrong}?",
    ],
    image: [
      "Let's travel! Which one is the {word}?",
      "Look at the busy street. Can you find the {word}?",
      "Point to the {word} for our trip, please.",
      "Where is the {word}?",
      "Which picture shows the {word}?",
    ],
    personWord: [
      "On our trip, we meet someone helpful! Who is this?",
      "Look on the street! Who do you see?",
      "Say hello! Who is helping everyone?",
    ],
    personYesNo: [
      "Look on the street! Is this {aWrong}?",
      "On our trip, is this {aWrong}?",
      "Your friend asks: is this {aWrong}?",
    ],
    personImage: [
      "On our trip, which one is the {word}?",
      "Look on the street! Can you find the {word}?",
      "Point to the {word}, please.",
    ],
  };

  /* 启蒙模式（3 岁）超短问句：3–5 词，减轻听觉工作记忆负担 */
  const ENLIGHTEN_ASKS = {
    image: [
      "Where is the {word}?",
      "Can you find the {word}?",
      "Point to the {word}.",
    ],
    personImage: [
      "Where is the {word}?",
      "Who is the {word}?",
      "Can you find the {word}?",
    ],
    foodImage: [
      "Who eats {food}?",
      "Which animal eats {food}?",
    ],
    yesno: [
      "Is this {aTarget}?",
    ],
    yesnoPlural: [
      "Are these {target}?",
    ],
    actionImage: [
      "Who can {word}?",
      "Find {gerund}!",
      "Show me {word}!",
    ],
    actionYesNo: [
      "Is it {gerund}?",
    ],
  };

  /* 动作类（verb）情景对话问句 */
  const ACTION_ASKS = {
    sentence: [
      "Look at the picture! What is it doing?",
      "Watch carefully! What is happening here?",
      "Look! What is our friend doing?",
    ],
    image: [
      "Who is {gerund} in the picture?",
      "Can you find who is {gerund}?",
      "Which picture shows {gerund}?",
    ],
    word: [
      "Look at the action! What can it do?",
      "Watch this move! What action is this?",
    ],
  };

  /* 里程碑微剧场与终极 BOSS 故事串联（第 8 关半程 / 第 12 关 Mini-BOSS / 第 16 关终极 BOSS） */
  const STORY_ARCS = {
    zoo: {
      half: { title: "动物园小导游", steps: ["认识新朋友", "找找小伙伴"] },
      mini: { title: "动物园喂食日", steps: ["发现动物朋友", "准备最爱食物", "开心互动时刻"] },
      boss: { title: "神奇动物园大冒险", steps: ["入园打招呼", "寻找明星动物", "饲养员喂食", "观察小动作", "动物园大合影"] },
    },
    campus: {
      half: { title: "书包大检查", steps: ["整理学习用品", "找到小文具"] },
      mini: { title: "快乐午餐时间", steps: ["走进小教室", "挑选午餐美食", "和伙伴分享"] },
      boss: { title: "校园奇妙一天", steps: ["背书包上学", "魔法小课堂", "课间做动作", "美味午餐角", "放学说再见"] },
    },
    journey: {
      half: { title: "准备出发啦", steps: ["检查出行工具", "找到目的地"] },
      mini: { title: "城市交通站", steps: ["认识交通工具", "出发去旅行", "旅途小动作"] },
      boss: { title: "环球小旅行", steps: ["整理旅行箱", "公路启程", "城市穿梭", "海空漫游", "快乐抵达"] },
    },
    default: {
      half: { title: "小小情景剧", steps: ["第一幕", "第二幕"] },
      mini: { title: "探险小剧场", steps: ["出发啦", "新发现", "大挑战"] },
      boss: { title: "终极情景大冒险", steps: ["第一幕", "第二幕", "第三幕", "第四幕", "大结局"] },
    },
  };

  function storyBeatFor(scope, tier, stepIndex, totalSteps) {
    const s = scope || {};
    const arcSet = STORY_ARCS[s.sceneId] || STORY_ARCS[s.themeId] || STORY_ARCS.default;
    const arc = (arcSet && arcSet[tier]) || STORY_ARCS.default[tier] || STORY_ARCS.default.half;
    const label = arc.steps[stepIndex] || arc.steps[arc.steps.length - 1] || `第 ${stepIndex + 1} 幕`;
    return {
      tier,
      title: arc.title,
      step: stepIndex + 1,
      total: totalSteps,
      label,
      castKind: (s.sceneId === "zoo" || s.themeId === "animal") ? "keeper" : "kids",
    };
  }

  /* 常见动词现在分词转换（用于动作类情景对话） */
  const IRREGULAR_ING = {
    run: "running", swim: "swimming", sit: "sitting", hug: "hugging", hop: "hopping",
    dig: "digging", clap: "clapping", nap: "napping", nod: "nodding", wag: "wagging",
    chat: "chatting", stop: "stopping", shop: "shopping", skip: "skipping",
    lie: "lying", tie: "tying", die: "dying",
  };
  function toGerund(verb) {
    const v = String(verb || "").trim().toLowerCase();
    if (!v) return "";
    if (IRREGULAR_ING[v]) return IRREGULAR_ING[v];
    if (v.includes(" ")) {
      const [first, ...rest] = v.split(" ");
      return `${toGerund(first)} ${rest.join(" ")}`;
    }
    if (v.endsWith("ee") || v.endsWith("ye") || v.endsWith("oe")) return `${v}ing`;
    if (v.endsWith("e") && v.length > 2) return `${v.slice(0, -1)}ing`;
    return `${v}ing`;
  }

  const SCOPES = {
    zoo: ZOO_ASKS,
    animal: ZOO_ASKS,
    campus: SCHOOL_ASKS,
    school: SCHOOL_ASKS,
    journey: TRAVEL_ASKS,
    travel: TRAVEL_ASKS,
    default: DEFAULT_ASKS,
  };
  /* 按「场景 → 主题 → 通用」顺序解析作用域，主题不存在时自动使用通用句式 */
  function asksFor(scope) {
    const s = scope || {};
    return SCOPES[s.sceneId] || SCOPES[s.themeId] || SCOPES.default;
  }

  /* 按词条 subType 分流的精准问句（避免给风景/场所/餐具套用“交通工具/书包”问句） */
  const SUBTYPE_ASKS = {
    place: [
      "Look at the picture. What place is this?",
      "Where is this? Can you name this place?",
      "What place do you see in the picture?",
    ],
    nature: [
      "Look outside! What do you see in nature?",
      "Look at the picture. What is this in nature?",
      "What do you see in the sky or nature?",
    ],
    direction: [
      "Look at the compass! Which direction is this?",
      "Look at the arrow. What direction is this?",
    ],
    food: [
      "Yummy! Look at the picture. What food is this?",
      "Time for lunch! What food do you see?",
    ],
    tableware: [
      "Look at the lunch table. What is this?",
      "We use this at mealtime. What is it?",
    ],
    gear: [
      "Ready for a trip! What travel thing is this?",
      "Look at the picture. What travel item is this?",
    ],
  };

  /* 英文冠词、复数词与不可数名词适配（如 an eraser / scissors / boots / soup 不加 a） */
  const PLURAL_WORDS = new Set([
    "scissors", "glasses", "sunglasses", "shoes", "socks", "pants", "shorts", "jeans", "gloves",
    "boots", "chopsticks", "noodles",
  ]);
  const UNCOUNTABLE_WORDS = new Set([
    "bread", "rice", "milk", "juice", "water", "ice-cream",
    "money", "rain", "soup", "salad", "soap",
  ]);
  function isPluralWord(word) {
    return PLURAL_WORDS.has(String(word || "").trim().toLowerCase());
  }
  function isUncountableWord(word) {
    return UNCOUNTABLE_WORDS.has(String(word || "").trim().toLowerCase());
  }
  function articleOf(word) {
    const clean = String(word || "").trim().toLowerCase();
    if (!clean || isPluralWord(clean) || isUncountableWord(clean)) return "";
    if (/^(uni|use|eur|one\b)/i.test(clean)) return "a";
    return /^[aeiou]/i.test(clean) ? "an" : "a";
  }
  function withArticle(word) {
    const art = articleOf(word);
    return art ? `${art} ${word}` : String(word || "");
  }

  function animalOption(w) {
    return {
      value: w.word,
      label: w.word,
      img: w.img || (w.animal ? `images/words/animal/${w.word}.webp` : ""),
    };
  }

  function build(task, pool, scope) {
    const w = task;
    if (!w || !w.word) return null;
    const T = window.DinoGameTypes;
    const isEnlighten = typeof enlightenOn === "function" && enlightenOn();

    /* 生活/安全常识情景问答（travel 交通安全 / school 课堂与卫生习惯）：优先触发 */
    if (w.lifeRule && (isEnlighten || !w.img || Math.random() < 0.78)) {
      const r = w.lifeRule;
      if (isEnlighten && r.shortAnswer && r.shortWrong) {
        const okOpt = { value: "ok", emoji: r.shortAnswer.emoji, label: r.shortAnswer.label, zh: r.shortAnswer.zh };
        const badOpt = { value: "bad", emoji: r.shortWrong.emoji, label: r.shortWrong.label, zh: r.shortWrong.zh };
        return {
          mode: "rule",
          replyMode: "sentence",
          askImg: true,
          ask: r.shortAsk || r.ask,
          options: shuffle([okOpt, badOpt]),
          answerValue: "ok",
          answerText: r.shortAnswer.speak || r.answer,
          answerZh: r.zh || "",
        };
      }
      if (r.ask && r.answer && Array.isArray(r.wrongs) && r.wrongs.length >= 2) {
        const opts = shuffle([r.answer, ...r.wrongs.slice(0, 2)]).map((v) => ({ value: v, label: v }));
        return {
          mode: "sentence",
          replyMode: "sentence",
          askImg: true,
          ask: r.ask,
          options: opts,
          answerValue: r.answer,
          answerText: r.answer,
          answerZh: r.zh || "",
        };
      }
    }

    const optCount = T && typeof T.optionCount === "function" ? T.optionCount() : (isEnlighten ? 2 : 3);
    const needDistractors = Math.max(1, optCount - 1);
    const ASKS = asksFor(scope);
    const rawOthers = (pool || []).filter(
      (x) => x && x.word && x.word !== w.word && x.category === w.category
    );
    /* 复用公共歧义词过滤，避免上下位词或近义词同时成为选项 */
    const isAmb = T && typeof T.isAmbiguous === "function" ? T.isAmbiguous : () => false;
    const cleanOthers = rawOthers.filter((x) => !isAmb(x, w));
    const allOthers = cleanOthers.length >= needDistractors ? cleanOthers : rawOthers;
    /* 带子类型的词（如 school 食物）只在同子类里取干扰项，避免出现文具/人物等不合常识的选项 */
    const sameType = w.subType ? allOthers.filter((x) => x.subType === w.subType) : allOthers;
    /* 人物词优先与人物词同组出干扰项，物品/交通词优先与非人物词同组 */
    const sameGroup = sameType.filter((x) => Boolean(x.isPerson) === Boolean(w.isPerson));
    const others = sameGroup.length >= needDistractors
      ? sameGroup
      : (sameType.length >= needDistractors ? sameType : allOthers);
    if (others.length < needDistractors) return null;

    const distractors = shuffle(others).slice(0, needDistractors);
    const itemZh = w.zh || w.word;

    /* 动作类（verb）情景对话：复用动作插画，支持启蒙图文判断/选图与普通整句/选图/补词 */
    if (w.category === "verb") {
      const gerund = toGerund(w.word);
      const verbModes = isEnlighten
        ? ["actionYesNo", ...(others.every((x) => x.img) ? ["actionImage"] : [])]
        : ["actionSentence", "actionWord", ...(others.every((x) => x.img) ? ["actionImage"] : [])];
      const vMode = pick(verbModes);

      if (vMode === "actionYesNo") {
        const isRight = Math.random() < 0.5;
        const asked = isRight ? w : distractors[0];
        const askedGerund = toGerund(asked.word);
        return {
          mode: "yesno",
          replyMode: "sentence",
          askImg: true,
          ask: pick(ENLIGHTEN_ASKS.actionYesNo).replace("{gerund}", askedGerund),
          options: [
            { value: "yes", label: "Yes", zh: "是的" },
            { value: "no", label: "No", zh: "不是" },
          ],
          answerValue: isRight ? "yes" : "no",
          answerText: isRight ? `Yes, it is ${gerund}.` : `No, it is ${gerund}.`,
          answerZh: isRight ? `是的！它正在${itemZh}。` : `不是哦，它正在${itemZh}。`,
        };
      }

      if (vMode === "actionImage") {
        const askList = isEnlighten ? ENLIGHTEN_ASKS.actionImage : ACTION_ASKS.image;
        return {
          mode: "image",
          replyMode: "blank",
          askImg: false,
          ask: pick(askList).replace("{word}", w.word).replace("{gerund}", gerund),
          reply: "It can ___!",
          options: shuffle([w, ...distractors].map(animalOption)),
          answerValue: w.word,
          answerText: `It is ${gerund}.`,
          answerZh: `它正在${itemZh}。`,
        };
      }

      if (vMode === "actionSentence") {
        const correct = `It is ${gerund}.`;
        const opts = [
          { value: correct, label: correct },
          ...distractors.map((d) => {
            const s = `It is ${toGerund(d.word)}.`;
            return { value: s, label: s };
          }),
        ];
        return {
          mode: "sentence",
          replyMode: "sentence",
          askImg: true,
          ask: pick(ACTION_ASKS.sentence),
          options: shuffle(opts),
          answerValue: correct,
          answerText: correct,
          answerZh: `它正在${itemZh}。`,
        };
      }

      const words = shuffle([w, ...distractors].map((x) => x.word));
      return {
        mode: "word",
        replyMode: "blank",
        askImg: true,
        ask: pick(ACTION_ASKS.word),
        reply: "Look! It can ___.",
        options: words.map((value) => ({ value, label: value })),
        answerValue: w.word,
        answerText: `It can ${w.word}.`,
        answerZh: `它会${itemZh}。`,
      };
    }

    const food = foodEn(w.food);
    /* 结果卡展示正确答案时使用的中文翻译素材 */
    const foodZh = (w.food && w.food.zh) || food;
    /* 备选食物全部来自当前场景的动物数据，保证不超出主题词库 */
    const altFoods = [...new Set(others.map((x) => foodEn(x.food)).filter((f) => f && f !== food))];

    let modes;
    if (isEnlighten) {
      /* 启蒙轻对话：仅开放免认读的图文判断与听句选图，屏蔽文字/长句选项 */
      modes = ["simpleYesNo"];
      if (others.every((x) => x.img || x.animal || x.emoji)) modes.push("image");
      if (w.animal && food && others.filter((x) => foodEn(x.food) && foodEn(x.food) !== food).length >= needDistractors) {
        modes.push("foodImage");
      }
    } else {
      modes = ["word", "yesno"];
      if (others.every((x) => x.img || x.animal || x.emoji)) modes.push("image");
      if (w.animal && food && altFoods.length >= 2) modes.push("eat", "foodImage");
      if (w.animal && food && altFoods.length >= 3) modes.push("eatYesNo");
      /* 校园/旅行专属：按角色或用途线索问答（文字猜词 + 看描述选图） */
      if (w.sceneClue && w.sceneClue.ask) {
        modes.push("clueWord");
        if (others.every((x) => x.img || x.emoji)) modes.push("clueImage");
      }
    }

    let mode = pick(modes);

    if (mode === "simpleYesNo") {
      const isRight = Math.random() < 0.5;
      const askedWord = isRight ? w.word : distractors[0].word;
      const askPlural = isPluralWord(askedWord);
      const askList = askPlural ? ENLIGHTEN_ASKS.yesnoPlural : ENLIGHTEN_ASKS.yesno;
      const ask = pick(askList)
        .replace("{aTarget}", withArticle(askedWord))
        .replace("{target}", askedWord);
      const yesText = askPlural ? "Yes, they are." : "Yes, it is.";
      const noText = askPlural ? "No, they aren't." : "No, it isn't.";
      return {
        mode: "yesno",
        replyMode: "sentence",
        askImg: true,
        ask,
        options: [
          { value: "yes", label: "Yes", zh: "是的" },
          { value: "no", label: "No", zh: "不是" },
        ],
        answerValue: isRight ? "yes" : "no",
        answerText: isRight ? yesText : noText,
        answerZh: isRight ? `是的！它是${itemZh}。` : `不是哦，它是${itemZh}。`,
      };
    }

    if (mode === "clueWord") {
      const words = shuffle([w, ...distractors].map((x) => x.word));
      return {
        mode: "word",
        replyMode: "blank",
        askImg: false,
        ask: w.sceneClue.ask,
        reply: w.sceneClue.reply || (w.isPerson ? "This is a ___." : `It's ${articleOf(w.word)} ___.`),
        options: words.map((value) => ({ value, label: value })),
        answerValue: w.word,
        answerText: w.sceneClue.answer || (w.isPerson ? `This is ${withArticle(w.word)}.` : `It's ${withArticle(w.word)}.`),
        answerZh: w.sceneClue.zh || "",
      };
    }

    if (mode === "clueImage") {
      return {
        mode: "image",
        replyMode: "blank",
        askImg: false,
        ask: w.sceneClue.ask,
        reply: w.sceneClue.reply || (w.isPerson ? "This is the ___." : "It's the ___."),
        options: shuffle([w, ...distractors].map(animalOption)),
        answerValue: w.word,
        answerText: w.sceneClue.answer || (w.isPerson ? `This is the ${w.word}.` : `It is the ${w.word}.`),
        answerZh: w.sceneClue.zh || "",
      };
    }

    if (mode === "eat") {
      const [f1, f2] = shuffle(altFoods).slice(0, 2);
      const correct = `It eats ${food}.`;
      return {
        mode: "sentence",
        replyMode: "sentence",
        askImg: true,
        ask: pick(ASKS.eat).replace("{word}", w.word),
        options: shuffle([
          { value: correct, label: correct },
          { value: `It eats ${f1}.`, label: `It eats ${f1}.` },
          { value: `It eats ${f2}.`, label: `It eats ${f2}.` },
        ]),
        answerValue: correct,
        answerText: correct,
        answerZh: `它吃${foodZh}。`,
        foodImg: (w.food && w.food.img) || "",
      };
    }

    if (mode === "eatYesNo") {
      const askedFood = Math.random() < 0.5 ? food : pick(altFoods);
      const isRight = askedFood === food;
      const correct = isRight ? "Yes, it does." : `No, it doesn't. It eats ${food}.`;
      const wrongFoods = shuffle(altFoods.filter((f) => f !== askedFood)).slice(0, 2);
      const noAnswer = `No, it doesn't. It eats ${wrongFoods[0]}.`;
      const options = isRight
        ? [correct, noAnswer, `No, it doesn't. It eats ${wrongFoods[1]}.`]
        : [correct, "Yes, it does.", noAnswer];
      return {
        mode: "sentence",
        replyMode: "sentence",
        askImg: true,
        ask: pick(ASKS.eatYesNo)
          .replace("{word}", w.word)
          .replace("{food}", askedFood),
        options: shuffle(options.map((v) => ({ value: v, label: v }))),
        answerValue: correct,
        answerText: correct,
        answerZh: isRight ? "是的，它吃。" : `不，它不吃。它吃${foodZh}。`,
        foodImg: (w.food && w.food.img) || "",
      };
    }

    if (mode === "yesno") {
      const wrong = distractors[0].word;
      const third = distractors[1] ? distractors[1].word : "";
      const isRight = Math.random() < 0.5;
      const askedWord = isRight ? w.word : wrong;
      const askPlural = isPluralWord(askedWord);
      const ansPlural = isPluralWord(w.word);
      const askList = w.isPerson
        ? (ASKS.personYesNo || ["Look at the picture. Is this {aWrong}?"])
        : askPlural
          ? (ASKS.yesnoPlural || ["Are these {wrong}?", "Look carefully. Are these {wrong}?"])
          : (ASKS.yesno || DEFAULT_ASKS.yesno);
      const ask = pick(askList)
        .replace("{aWrong}", withArticle(askedWord))
        .replace("{wrong}", askedWord);
      const yesOpt = w.isPerson ? "Yes, it is." : (askPlural ? "Yes, they are." : "Yes, it is.");
      const noPrefix = w.isPerson ? "No, this isn't." : (askPlural ? "No, they aren't." : "No, it isn't.");
      const stmt = (word) => (w.isPerson
        ? `This is ${withArticle(word)}.`
        : (isPluralWord(word) ? `They are ${word}.` : `It is ${withArticle(word)}.`));
      const correct = isRight ? yesOpt : `${noPrefix} ${stmt(w.word)}`;
      const optsList = isRight
        ? [
            { value: yesOpt, label: yesOpt },
            { value: `${noPrefix} ${stmt(wrong)}`, label: `${noPrefix} ${stmt(wrong)}` },
            ...(third ? [{ value: `${noPrefix} ${stmt(third)}`, label: `${noPrefix} ${stmt(third)}` }] : []),
          ]
        : [
            { value: correct, label: correct },
            { value: yesOpt, label: yesOpt },
            ...(third ? [{ value: `${noPrefix} ${stmt(third)}`, label: `${noPrefix} ${stmt(third)}` }] : []),
          ];
      return {
        mode: "sentence",
        replyMode: "sentence",
        askImg: true,
        ask,
        options: shuffle(optsList),
        answerValue: correct,
        answerText: correct,
        answerZh: isRight
          ? (w.isPerson ? `是的，这位是${itemZh}。` : (ansPlural ? `是的，它们是${itemZh}。` : `是的，它是${itemZh}。`))
          : (w.isPerson ? `不，不是的。这位是${itemZh}。` : (ansPlural ? `不，它们不是。它们是${itemZh}。` : `不，它不是。它是${itemZh}。`)),
      };
    }

    if (mode === "image") {
      const imgAsks = isEnlighten
        ? (w.isPerson ? ENLIGHTEN_ASKS.personImage : ENLIGHTEN_ASKS.image)
        : (w.isPerson
          ? (ASKS.personImage || ["Who is the {word}?", "Can you find the {word}?"])
          : (ASKS.image || DEFAULT_ASKS.image));
      return {
        mode: "image",
        replyMode: "blank",
        askImg: false,
        ask: pick(imgAsks).replace("{word}", w.word),
        reply: w.isPerson ? "This is the ___." : (isPluralWord(w.word) ? "They are the ___." : "It's the ___."),
        options: shuffle([w, ...distractors].map(animalOption)),
        answerValue: w.word,
        answerText: w.isPerson
          ? `This is the ${w.word}.`
          : (isPluralWord(w.word) ? `They are the ${w.word}.` : `It is the ${w.word}.`),
      };
    }

    if (mode === "foodImage") {
      const poolFood = others.filter((x) => foodEn(x.food) && foodEn(x.food) !== food);
      if (poolFood.length < needDistractors) mode = "word";
      else {
        const foodAsks = isEnlighten ? ENLIGHTEN_ASKS.foodImage : ASKS.foodImage;
        return {
          mode: "image",
          replyMode: "blank",
          askImg: false,
          ask: pick(foodAsks).replace("{food}", food),
          reply: "It's the ___.",
          options: shuffle([w, ...shuffle(poolFood).slice(0, needDistractors)].map(animalOption)),
          answerValue: w.word,
          answerText: `The ${w.word} eats ${food}.`,
        };
      }
    }

    const words = shuffle([w, ...distractors].map((x) => x.word));
    const plural = isPluralWord(w.word);
    const art = articleOf(w.word);
    const subAsk = w.subType && SUBTYPE_ASKS[w.subType];
    const askList = w.isPerson
      ? (ASKS.personWord || ["Look at the picture. Who is this?"])
      : (subAsk || (w.animal ? (ASKS.word || DEFAULT_ASKS.word) : (ASKS.wordGeneric || DEFAULT_ASKS.wordGeneric)));
    return {
      mode: "word",
      replyMode: "blank",
      askImg: true,
      ask: pick(askList),
      reply: w.isPerson
        ? (art ? `This is ${art} ___.` : "This is ___.")
        : (plural ? "They are ___." : (art ? `It's ${art} ___.` : "It's ___.")),
      options: words.map((value) => ({ value, label: value })),
      answerValue: w.word,
      answerText: w.isPerson
        ? `This is ${withArticle(w.word)}.`
        : (plural ? `They are ${w.word}.` : `It's ${withArticle(w.word)}.`),
    };
  }

  /* 情景对话出场角色：
     - 动物园场景：动物×动物、饲养员×小朋友、小朋友×小朋友
     - 其他主题场景（school / travel 等）：小朋友（Ben / Mia）对话，避免串出饲养员 */
  const CAST_NAMES = { boy: "Ben", girl: "Mia", keeper: "Zookeeper" };
  const cap = (word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : "");
  function buildCast(task, pool, dlg) {
    if (!task || !dlg) return null;
    const isZoo = typeof window.isZooScene === "function" && window.isZooScene();
    if (!isZoo) {
      const boyFirst = Math.random() < 0.5;
      return {
        kind: "kids",
        ask: { type: "child", gender: boyFirst ? "boy" : "girl", name: CAST_NAMES[boyFirst ? "boy" : "girl"] },
        reply: { type: "child", gender: boyFirst ? "girl" : "boy", name: CAST_NAMES[boyFirst ? "girl" : "boy"] },
      };
    }
    const avatarSet = typeof QuizUiArt !== "undefined" && Array.isArray(QuizUiArt.zooAnimalWords)
      ? new Set(QuizUiArt.zooAnimalWords) : null;
    const others = avatarSet
      ? (pool || []).filter((x) => x && x.animal && x.word && x.word !== task.word && avatarSet.has(x.word))
      : [];
    const kinds = ["kids", "keeper"];
    /* 图片选项题的画面在选项里，不使用动物角色，避免角色与题目混淆 */
    if (others.length >= 2 && dlg.mode !== "image") kinds.push("animal");
    /* 故事串联关卡保持统一角色（如饲养员全程带队），增强连续剧场感 */
    const preferred = task.storyBeat && task.storyBeat.castKind;
    const kind = preferred && kinds.includes(preferred) ? preferred : pick(kinds);
    if (kind === "animal") {
      const [friendA, friendB] = shuffle(others).slice(0, 2);
      return {
        kind,
        ask: { type: "animal", word: friendA.word, name: cap(friendA.word) },
        reply: { type: "animal", word: friendB.word, name: cap(friendB.word) },
      };
    }
    if (kind === "keeper") {
      return {
        kind,
        ask: { type: "keeper", name: CAST_NAMES.keeper },
        reply: { type: "child", gender: "girl", name: CAST_NAMES.girl },
      };
    }
    const boyFirst = Math.random() < 0.5;
    return {
      kind: "kids",
      ask: { type: "child", gender: boyFirst ? "boy" : "girl", name: CAST_NAMES[boyFirst ? "boy" : "girl"] },
      reply: { type: "child", gender: boyFirst ? "girl" : "boy", name: CAST_NAMES[boyFirst ? "girl" : "boy"] },
    };
  }

  window.DialogTemplates = { build, buildCast, storyBeatFor, toGerund, ASKS: DEFAULT_ASKS, SCOPES };
})();

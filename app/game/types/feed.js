/* ============================================================
   题型：动物喂食（feed_animal）
   - 干扰项按「栖息地 + 食性」双维度隔离、渲染、咀嚼/摇头特效
   ============================================================ */
(function () {
  "use strict";

  const T = window.DinoGameTypes;

  /* 动物喂食：干扰项按「栖息地 + 食性」双维度隔离
     - habitat 隔离：海洋动物只从海洋食物池挑干扰项，陆地动物只从陆地池挑
       避免 shark 吃草、panda 吃 shellfish 这类跨域乱配
     - diet 隔离：carnivore 只配 plant 类干扰，herbivore 只配 animal 类干扰
       herbivore 额外排除 milk（奶牛产奶易误判）和 worm（鸟/爬行动物也吃） */
  function buildFeedAnimal(task, pool) {
    /* 1. 从 pool 里收集所有不重复的食物（自带 cls / habitat 字段） */
    const unique = [];
    const seenFood = new Set();
    pool.forEach((w) => {
      if (!w.food || seenFood.has(w.food.id)) return;
      seenFood.add(w.food.id);
      unique.push(w.food);
    });
    const need = T.optionCount();
    if (task.food && unique.length >= need) {
      const correct = task.food;
      const targetHabitat = task.habitat || "land"; /* 兜底陆地 */

      /* 2. 先按 habitat 过滤同域食物（正确答案天然已在同域） */
      let sameHabitat = unique.filter((f) => f.habitat === targetHabitat && f.id !== correct.id);

      /* 3. 再按 diet 过滤：食性安全池 */
      let safe;
      if (task.diet === "carnivore") {
        /* 肉食动物 → 植物类干扰 */
        safe = sameHabitat.filter((f) => f.cls === "plant");
      } else if (task.diet === "herbivore") {
        /* 食草动物 → 动物类干扰，排除 milk/worm（孩子易误判为正确） */
        safe = sameHabitat.filter((f) => f.cls === "animal" && f.id !== "milk" && f.id !== "worm");
      } else {
        /* omnivore（启蒙模式不出喂食题，这里兜底） */
        safe = sameHabitat;
      }

      /* 4. 分层兜底：同域安全 → 同域不限食性 → 全域安全 → 全域不限 */
      let rest = shuffle(safe).slice(0, need - 1);
      if (rest.length < need - 1) {
        const seenIds = new Set([correct.id, ...rest.map((f) => f.id)]);
        /* 同域不限食性补齐 */
        for (const f of sameHabitat) {
          if (rest.length >= need - 1) break;
          if (seenIds.has(f.id)) continue;
          rest.push(f); seenIds.add(f.id);
        }
      }
      if (rest.length < need - 1) {
        const seenIds = new Set([correct.id, ...rest.map((f) => f.id)]);
        /* 全域安全池补齐（仍保持食性安全，但允许跨域） */
        let globalSafe = unique.filter((f) => f.id !== correct.id && !seenIds.has(f.id));
        if (task.diet === "carnivore") globalSafe = globalSafe.filter((f) => f.cls === "plant");
        else if (task.diet === "herbivore") globalSafe = globalSafe.filter((f) => f.cls === "animal" && f.id !== "milk" && f.id !== "worm");
        for (const f of shuffle(globalSafe)) {
          if (rest.length >= need - 1) break;
          rest.push(f);
        }
      }
      if (rest.length < need - 1) {
        /* 最终兜底：全域不限 */
        const seenIds = new Set([correct.id, ...rest.map((f) => f.id)]);
        for (const f of shuffle(unique)) {
          if (rest.length >= need - 1) break;
          if (seenIds.has(f.id)) continue;
          rest.push(f); seenIds.add(f.id);
        }
      }

      task.foods = shuffle([correct, ...rest]);
      task.correctFood = correct.id;
      task.correctZh = correct.zh || "";
      task.correctPhon = correct.phon || "";
      return;
    }
    /* 其他主题沿用原有 emoji 食物池 */
    const foodPool = pool.filter((w) => w.category === "food" || ["banana", "meat", "grass", "honey", "bamboo"].includes(w.word));
    const foods = foodPool.slice(0, need).map((w) => ({ word: w.word, emoji: w.emoji || "🍎", zh: w.zh || "", phon: w.phon || "" }));
    if (foods.length < need) {
      /* 兜底：用不重复的基础食物补足选项数 */
      const seen = new Set(foods.map((f) => f.word));
      const fallback = [
        { word: "meat", emoji: "🥩", zh: "肉", phon: "/miːt/" },
        { word: "banana", emoji: "🍌", zh: "香蕉", phon: "/bəˈnɑːnə/" },
        { word: "bamboo", emoji: "🎋", zh: "竹子", phon: "/bæmˈbuː/" },
      ];
      for (const f of fallback) {
        if (foods.length >= need) break;
        if (seen.has(f.word)) continue;
        foods.push(f);
        seen.add(f.word);
      }
    }
    /* 打乱；正确答案优先用词条自带的 eats，其次用动物常量映射 */
    task.foods = shuffle(foods);
    const match = { panda: "bamboo", lion: "meat", tiger: "meat", bear: "honey", monkey: "banana", koala: "eucalyptus", rabbit: "carrot" };
    const preferred = task.eats || match[task.word];
    task.correctFood = preferred && task.foods.some((f) => f.word === preferred)
      ? preferred
      : task.foods[0].word;
    /* 答错提示用：正确食物的中文翻译 */
    task.correctZh = (task.foods.find((f) => f.word === task.correctFood) || {}).zh || "";
    task.correctPhon = (task.foods.find((f) => f.word === task.correctFood) || {}).phon || "";
  }

  function renderFeedAnimal({ q, quiz, artOf }) {
    const revealed = quiz.revealed;
    const foods = q.foods.map((f) => {
      const id = f.id || f.word;
      const art = f.img ? T.artWithImage(f.img, "ref-food-img", f.emoji || "🍎") : (f.emoji || artOf(id)());
      let mark = "";
      if (revealed) {
        if (id === q.correctFood) mark = `<span class="mark">${I.check(11)}</span>`;
        else if (quiz.selected === id) mark = `<span class="mark bad">${I.close(12, "#fff")}</span>`;
      } else if (quiz.selected === id) {
        mark = `<span class="mark radio"><i></i></span>`;
      }
      /* 所有模式均使用纯图片选项，不显示英文名 */
      return `<button type="button" class="fd-food ${revealed && id === q.correctFood ? "correct" : ""} ${revealed && quiz.selected === id && id !== q.correctFood ? "wrong" : ""} ${!revealed && quiz.selected === id ? "selected" : ""}"
              data-action="fd-pick" data-food="${id}"><span class="ref-food-art">${art}</span>${mark}</button>`;
    }).join("");
    const body = `
            <div class="fd-wrap ref-feed-wrap">
              <div class="fd-animal ref-feed-animal">
                <div class="fd-art">${T.artWithImage(q.img, "fd-animal-img", artOf(q.word)())}</div>
                ${revealed ? "" : `<span class="feed-hungry-badge" aria-hidden="true">💭</span>`}
              </div>
              <p class="ref-hint">${q.zh} 爱吃什么？点选食物喂给它</p>
              <div class="fd-foods">${foods}</div>
            </div>`;
    return { body, btn: revealed ? quizNextButton() : "" };
  }

  /* 动物喂食答对：咬一口的“咔嚓”声 + 咀嚼回弹 + Yummy!/爱心飘出（不触发重绘） */
  function playFeedChew() {
    sfx("crunch");
    const box = document.querySelector(".ref-feed-animal");
    if (!box) return;
    box.classList.remove("is-chewing");
    /* 强制回流，保证连续答对时动画能重复播放 */
    void box.offsetWidth;
    box.classList.add("is-chewing");
    box.querySelectorAll(".feed-yummy, .feed-heart").forEach((n) => n.remove());
    const yummy = document.createElement("span");
    yummy.className = "feed-yummy";
    yummy.textContent = "Yummy!";
    const h1 = document.createElement("span");
    h1.className = "feed-heart h1";
    h1.textContent = "❤";
    const h2 = document.createElement("span");
    h2.className = "feed-heart h2";
    h2.textContent = "💛";
    box.append(yummy, h1, h2);
  }

  /* 动物喂食答错：软萌摇头 + 食物弹开 + Nope!/汗滴飘出，延时后再进统一结算 */
  function playFeedWrong({ q, word }) {
    sfx("nope");
    const box = document.querySelector(".ref-feed-animal");
    if (!box) return;
    box.classList.remove("is-chewing", "is-rejecting");
    void box.offsetWidth;
    box.classList.add("is-rejecting");
    box.querySelectorAll(".feed-nope, .feed-sweat, .feed-reject-food").forEach((n) => n.remove());
    const nope = document.createElement("span");
    nope.className = "feed-nope";
    nope.textContent = "Nope!";
    const sweat = document.createElement("span");
    sweat.className = "feed-sweat";
    sweat.textContent = "💧";
    box.append(nope, sweat);
    const picked = q && Array.isArray(q.foods)
      ? q.foods.find((f) => (f.id || f.word) === word)
      : null;
    if (picked) {
      const reject = document.createElement("span");
      reject.className = "feed-reject-food";
      reject.innerHTML = picked.img
        ? `<img src="${picked.img}" alt="">`
        : (picked.emoji || "🍽️");
      box.append(reject);
    }
  }

  T.registry.feed_animal = {
    label: "动物喂食",
    title: "给动物喂它爱吃的食物！",
    prompt: "What does this animal like to eat?",
    build: buildFeedAnimal,
    render: renderFeedAnimal,
    getCorrectValue: (q) => (q && q.correctFood) || "",
    getAnswerMeta(q) {
      const food = (q && q.correctFood) || "";
      return {
        word: food || null,
        zh: (q && q.correctZh) || "",
        phon: (q && q.correctPhon) || "",
        speakText: food || (q && q.word) || "",
        isSentence: false,
      };
    },
    getPromptLines(q) {
      return q && q.word
        ? [`What does the ${q.word} like to eat?`]
        : [this.prompt];
    },
    getFeedbackOpts: (q) => ({ okSfx: "excellent", wrongSfx: "wrong", speakOnOk: (q && q.correctFood) || "" }),
    settleDelay: 720,
    onCorrectFx: playFeedChew,
    wrongSettleDelay: 600,
    onWrongFx: playFeedWrong,
  };
})();

/* ============================================================
   DinoGo · 恐龙英语 — 闯关结算与恐龙进化
   由 chest.js 拆出：结算页 finishQuiz/screenResult/ResultView，进化页 beginEvolution/screenEvolution
   ============================================================ */
(function () {
  "use strict";

  /* 结算页大金星 SVG（立体暖金渐变 + 高光 + 暖棕描边） */
  function bigStarSvg(lit, idx) {
    if (!lit) {
      return `<svg class="rs2-star-svg is-empty" viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 6l7.6 15.8 17.4 2.4-12.7 12.1 3.1 17.3L32 45.2 16.6 53.6l3.1-17.3L7 24.2l17.4-2.4z"
          fill="#E9DEC8" stroke="#CBB998" stroke-width="3.2" stroke-linejoin="round"/>
      </svg>`;
    }
    const gid = `rs2StarG${idx}`;
    return `<svg class="rs2-star-svg is-lit" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFF29C"/>
          <stop offset="52%" stop-color="#FFD045"/>
          <stop offset="100%" stop-color="#F29B26"/>
        </linearGradient>
      </defs>
      <path d="M32 6l7.6 15.8 17.4 2.4-12.7 12.1 3.1 17.3L32 45.2 16.6 53.6l3.1-17.3L7 24.2l17.4-2.4z"
        fill="url(#${gid})" stroke="#A45E12" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M32 13l4.6 9.8 10.6 1.5-7.6 7.3 1.7 9.6L32 36.2"
        fill="none" stroke="rgba(255,255,255,0.62)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  /* 结算页根据成绩决定荣誉横幅、档位样式与恐龙鼓励语 */
  function resultMeta(r) {
    if (r.mode === "daily") {
      if (r.stars >= r.total) return { tier: "perfect", banner: "满分大满贯！", speech: "10 题全对！太强啦！" };
      if (r.stars >= Math.ceil(r.total * 0.8)) return { tier: "great", banner: "太厉害啦！", speech: "今天的你闪闪发光！" };
      return { tier: "good", banner: "挑战完成！", speech: "每天练一练，进步超快！" };
    }
    if (r.bossClear) {
      return {
        tier: "boss",
        banner: "BOSS 终极通关！",
        speech: r.stars >= r.total ? "满星击败 BOSS！王者诞生！" : "太勇敢啦！BOSS 关拿下！",
      };
    }
    if (r.stars >= r.total) {
      return {
        tier: "perfect",
        banner: "满分大满贯！",
        speech: r.replay ? "满星补齐！越来越稳啦！" : "全对拿下！为你欢呼！",
      };
    }
    if (r.stars >= r.total - 1) {
      return { tier: "great", banner: "太棒啦！", speech: "只差 1 颗就满星，冲鸭！" };
    }
    return {
      tier: "good",
      banner: r.replay ? "复习完成！" : "闯关完成！",
      speech: "再挑战一次就能拿更多星！",
    };
  }

  /* 计算给定成长值对应的当前阶段进度百分比（用于进度条增量动画） */
  function growthPctAt(growthVal, stageKey, pending) {
    const st = stageMeta(stageKey);
    const next = nextStage(st.key);
    const atMax = st.key === "super";
    const isUltra = st.key === "ultra";
    const pct = next ? clamp((growthVal - st.min) / (next.min - st.min), 0, 1) : 1;
    const val = isUltra ? 1 : atMax ? clamp(growthVal / ULTRA_MIN, 0, 1) : pending ? 1 : pct;
    return Math.round(val * 100);
  }

  /* ============================================================
     闯关结算
     ============================================================ */
  /* 每日随机挑战结算：完成才消耗当日次数，一题一星，不推进关卡、不计成长值 */
  function finishDailyQuiz() {
    const total = quiz.order.length || 1;
    takeDailyChallenge();
    const correct = Math.min(quiz.correct, total);
    const stars = Math.min((quiz.starIndex || []).length, total);
    const enlighten = Boolean(state.enlighten);
    const seconds = Math.max(1, Math.round((Date.now() - quiz.startedAt) / 1000));
    const wordList = quiz.order.map((q) => ({ word: q.word, ok: quiz.words.indexOf(q.word) >= 0 }));
    state.stars = starBalance() + stars;
    lastResult = {
      mode: "daily",
      level: 0,
      total,
      correct,
      stars,
      starGain: stars,
      best: stars,
      growthGain: 0,
      prevGrowth: state.growth,
      afterGrowth: state.growth,
      accuracy: Math.round((correct / total) * 100),
      seconds,
      enlighten,
      dailyLeft: dailyChallengeLeft(),
      wordList,
      _fxPlayed: false,
    };
    quiz = null;
    save();
    sfx(correct >= 5 ? "win" : correct >= 3 ? "coin" : "answer-right");
    go("result", { replace: true });
  }

  function finishQuiz() {
    if (!quiz) return;
    if (quiz.mode === "daily") { finishDailyQuiz(); return; }
    /* 所有关卡统一 5 道题，答对 1 题奖励 1 颗星（满分 5 ★）；仅最后一关为 BOSS 关 */
    const assessment = isFinalBossLevel(quiz.level);
    const total = quiz.order.length || quizSize(quiz.level);
    const correct = Math.min(quiz.correct, total);
    const accuracy = correct / total;
    const enlighten = Boolean(state.enlighten);
    const stars = correct;
    const prog = themeProgress();
    const completedLevel = quiz.level;
    const prevBest = Math.min(total, prog.stars[completedLevel] || 0);
    const best = Math.max(prevBest, stars);
    const bestGain = Math.max(0, best - prevBest);
    /* 已通关判定：末关通过后 prog.level 不再增长，靠 cleared 标记区分首通与重玩 */
    const alreadyCleared = Boolean(prog.cleared && prog.cleared[completedLevel]);
    const isReplay = alreadyCleared || completedLevel < prog.level;
    /* 按星级增量发放星星与成长值（每关上限 5★ / 120 成长值）：首通全额发放，重玩补星时同步补发对应成长值，满星重玩不重复刷分 */
    const starGain = bestGain;
    const growthGain = bestGain * 24;
    const elapsed = Math.max(5, Math.round((Date.now() - quiz.startedAt) / 1000));
    const prevGrowth = state.growth;
    const prevStage = state.stage;
    const prevLook = displayStage();
    state.growth += growthGain;
    state.stars += starGain;
    if (best > 0) prog.stars[completedLevel] = best;
    /* 完成结算即可推进到下一关，重玩旧关卡不影响进度 */
    if (!isReplay) prog.level = Math.min(levelsPerTheme(), completedLevel + 1);
    prog.cleared[completedLevel] = true;
    /* 单词数由解锁列表决定，同一单词答对多次不会重复计数 */
    state.words = Array.isArray(state.unlocked) ? state.unlocked.length : 0;
    const newUnlocked = [...new Set(quiz.newWords || [])];
    /* 满星收藏只在首次拿到满星（5 ★）时 +1，重玩补到满星同样计入 */
    if (stars >= total && prevBest < total) state.threeStars += 1;
    /* 学习日志记录本次实际获得的星星，重玩不虚增 */
    recordLevel(starGain);
    /* 今日任务按自然日重置并实际发放首次达成奖励 */
    const today = dateKey();
    if (state.tasksDay !== today) {
      state.tasksDay = today;
      state.tasks = { level: false, words: false, streak: false };
    }
    let taskGrowthGain = 0;
    if (!state.tasks.level) {
      state.tasks.level = true;
      state.growth += 60;
      taskGrowthGain += 60;
    }
    if (!state.tasks.words && todayLevels() >= 1) {
      state.tasks.words = true;
      state.growth += 40;
      taskGrowthGain += 40;
    }
    if (!state.tasks.streak && typeof streakDays === "function" && streakDays() >= 3) {
      state.tasks.streak = true;
      state.stars += 10;
    }
    /* 自动进化（egg → baby → teen → super）：达标立即落盘防止中途退出丢进度，结算页播完成长条后自动触发演出 */
    const target = stageForGrowth(state.growth);
    const canEvolve = stageIndex(target.key) > stageIndex(prevStage);
    let evoPending = null;
    if (canEvolve) {
      const fromMeta = stageMeta(prevStage);
      const prevCount = state.dex.length;
      const newDex = dexWithStagesUpTo(state.dex, target.key);
      const addedCount = Math.max(0, newDex.length - prevCount);
      state.stage = target.key;
      state.dinoLook = target.key;
      state.dex = newDex;
      const rewards = grantDexBgRewards(state);
      const dexReward = rewards.length ? rewards.join("、") : null;
      evoPending = { from: fromMeta, to: target, isNew: addedCount > 0, addedCount, dexReward };
    }
    lastResult = {
      level: completedLevel,
      replay: isReplay,
      prevBest,
      best,
      correct,
      total,
      assessment,
      accuracy: Math.round(accuracy * 100),
      stars,
      enlighten,
      growthGain: growthGain + taskGrowthGain,
      prevGrowth,
      afterGrowth: state.growth,
      starGain,
      seconds: elapsed,
      newWords: newUnlocked.length,
      canEvolve,
      targetStage: target.key,
      fromStage: prevStage,
      prevLook,
      evoPending,
      wordList: newUnlocked.slice(0, 5),
      _fxPlayed: false,
    };
    quiz = null;
    save();
    /* 普通关音效交给星光砸落递增音阶，这里只在 0 星时播柔和提示 */
    if (stars <= 0) sfx("coin");

    /* 主题最终 BOSS 关通关标记（用于结算页标题展示） */
    if (isFinalBossLevel(completedLevel)) {
      lastResult.bossClear = true;
    }

    go("result", { replace: true });
  }

  /* 每日挑战趣味探险勋章 */
  function dailyBadgeMeta(r) {
    if (r.stars >= r.total) return { ico: "🏆", text: "满星飞艇王" };
    if (r.accuracy >= 80 && r.seconds <= 60) return { ico: "⚡", text: "极速小恐龙" };
    if (r.accuracy >= 80) return { ico: "🌟", text: "星光探险家" };
    return { ico: "🎈", text: "飞艇小勇士" };
  }

  /* 每日随机挑战结算页：「飞艇星光航线」+ 大星滚数爆发 + 可点读萌趣词条 */
  function screenDailyResult(r) {
    const meta = resultMeta(r);
    const badge = dailyBadgeMeta(r);
    const isPerfect = r.stars >= r.total;
    const pct = Math.round((r.correct / Math.max(1, r.total)) * 100);
    const startPct = r._fxPlayed ? pct : 0;
    const balloonStart = Math.max(8, Math.min(92, startPct));
    const balloonEnd = Math.max(8, Math.min(92, pct));

    const slotLen = 25;
    const slotReel = Array.from({ length: slotLen - 1 }, (_, i) => `<i>${(i + 1) % 10}</i>`).join("") + `<i>${r.correct}</i>`;
    const slotEnd = -((slotLen - 1) * 1.35);
    const confettiPieces = renderConfetti(isPerfect ? 34 : 22, "result");

    const lib = window.DINO_WORD_LIBRARY || {};
    const chips = (r.wordList || []).map((w) => {
      const m = lib[w.word] || {};
      const ico = m.emoji ? `<span class="dv2-chip-ico" aria-hidden="true">${m.emoji}</span>` : "";
      const tag = w.ok
        ? `<span class="dv2-chip-tag" aria-hidden="true">★</span>`
        : `<span class="dv2-chip-tag" aria-hidden="true">${I.speaker(11, "#B06D18")}</span>`;
      return `<button type="button" class="dv2-chip ${w.ok ? "ok" : "retry"}" data-action="speak-word" data-word="${esc(w.word)}" aria-label="朗读 ${w.word}">${ico}<span>${esc(w.word)}</span>${tag}</button>`;
    }).join("");

    const flightText = isPerfect
      ? `🎈 飞艇冲过终点！满载 <b>${r.stars}</b> 颗星光！`
      : `🎈 飞艇航程 <b>${pct}%</b> · 再答对 <b>${Math.max(1, r.total - r.correct)}</b> 题冲过皇冠`;

    const canWheel = starBalance() >= 6 || Number(state.spins) > 0;
    const leftBtn = `<button type="button" class="rs2-btn secondary" data-action="close-quiz">回地图</button>`;
    const rightBtn = r.dailyLeft > 0
      ? `<button type="button" class="rs2-btn primary" data-action="daily-start">再飞一次（剩 ${r.dailyLeft}） ▶</button>`
      : canWheel
        ? `<button type="button" class="rs2-btn primary evolve" data-action="wheel-open">🎡 去抽大转盘 ▶</button>`
        : `<button type="button" class="rs2-btn primary" data-action="home">🦕 回乐园逛逛 ▶</button>`;

    return `<section class="screen result-page result-stage-v2 daily-v2 tier-${meta.tier}" data-screen="result">
    <button class="circle-btn result-close" data-action="close-quiz" aria-label="关闭">${I.close(16)}</button>
    <div class="rs2-rays" aria-hidden="true"></div>
    <div class="rs2-hill" aria-hidden="true"></div>
    <div class="confetti">${confettiPieces}</div>

    <header class="rs2-hero">
      <div class="rs2-ribbon-wrap">
        <div class="rs2-ribbon">
          ${isPerfect ? `<span class="rs2-ribbon-ic">${I.crownMini(18, "#8A4F08")}</span>` : `<span class="rs2-ribbon-ic">🎈</span>`}
          <h1 class="rs2-title">${meta.banner}</h1>
        </div>
        <div class="rs2-sub-pill">每日飞艇 · 答对 ${r.correct}/${r.total}</div>
      </div>

      <div class="dv2-slot${r._fxPlayed ? " is-landed" : ""}${isPerfect && r._fxPlayed ? " is-perfect-done" : ""}" role="img" aria-label="答对 ${r.correct} 题，获得 ${r.correct} 颗星星">
        ${isPerfect ? `<span class="dv2-slot-crown" aria-hidden="true">${I.crownMini(22, "#E59819")}</span>` : ""}
        <span class="dv2-slot-emoji" aria-hidden="true">
          ${bigStarSvg(true, 99)}
          <span class="dv2-slot-ring"></span>
          <span class="dv2-slot-sparks"><i></i><i></i><i></i><i></i><i></i><i></i></span>
        </span>
        <span class="dv2-slot-times" aria-hidden="true">×</span>
        <span class="dv2-slot-window" aria-hidden="true">
          <span class="dv2-slot-reel" style="--dv2-slot-end:${slotEnd}em">${slotReel}</span>
        </span>
      </div>

      <div class="rs2-dino-stage">
        <div class="rs2-halo" aria-hidden="true"></div>
        <div class="rs2-speech" aria-hidden="true">${meta.speech}</div>
        <button type="button" class="rs2-dino" data-action="cheer-result-dino" aria-label="点小恐龙一起欢呼">
          ${dino(displayStage())}
        </button>
      </div>
    </header>

    <div class="rs2-tray-wrap">
      <div class="rs2-tray">
        <div class="rs2-pills">
          <div class="rs2-pill star">
            <span class="rs2-pill-ic">${star(15, "#FFF2A6", "#B56A10")}</span>
            <span class="num">+<em class="rs2-count" data-count-to="${r.starGain}">${r._fxPlayed ? r.starGain : 0}</em> 星星</span>
          </div>
          <div class="rs2-pill daily">
            <span class="rs2-pill-ic">${badge.ico}</span>
            <span class="num">${badge.text}</span>
          </div>
        </div>

        <div class="dv2-flight${isPerfect ? " is-perfect" : ""}">
          <div class="dv2-flight-txt">${flightText}</div>
          <div class="dv2-flight-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
            <div class="dv2-flight-fill" data-to-pct="${pct}" style="width:${startPct}%"></div>
            <span class="dv2-flight-balloon" data-to-left="${balloonEnd}" style="left:${balloonStart}%" aria-hidden="true">🎈</span>
            <span class="dv2-flight-goal${isPerfect ? " is-lit" : ""}" aria-hidden="true">${I.crownMini(14, isPerfect ? "#8A4F08" : "#B9A582")}</span>
          </div>
        </div>

        <div class="dv2-chips-row" aria-label="本局单词，点击可听发音">
          ${chips}
        </div>

        <div class="rs2-actions">
          ${leftBtn}
          ${rightBtn}
        </div>
      </div>
    </div>
  </section>`;
  }

  function screenResult() {
    if (!lastResult) {
      setTimeout(() => go("home", { replace: true }), 0);
      return `<section class="screen"></section>`;
    }
    const r = lastResult;
    if (r.mode === "daily") return screenDailyResult(r);

    const meta = resultMeta(r);
    const pending = Boolean(r.evoPending);
    const stageKeyForBar = pending ? (r.fromStage || state.stage) : state.stage;
    const lookForStage = pending ? (r.prevLook || stageKeyForBar) : displayStage();
    const st = stageMeta(stageKeyForBar);
    const next = nextStage(st.key);
    const target = pending ? r.evoPending.to : null;
    const atMax = st.key === "super";
    const isUltra = st.key === "ultra";
    const ultraOpen = ultraExchangeOpen();

    const growPctNum = growthPctAt(state.growth, stageKeyForBar, pending);
    const prevGrowNum = typeof r.prevGrowth === "number"
      ? growthPctAt(r.prevGrowth, stageKeyForBar, false)
      : growPctNum;
    const startPct = r._fxPlayed ? growPctNum : Math.min(prevGrowNum, growPctNum);
    const headStart = Math.max(8, Math.min(94, startPct));
    const headEnd = Math.max(8, Math.min(94, growPctNum));

    const evoText = isUltra
      ? "究极体已解锁 · 可在图鉴切换形态"
      : atMax
        ? (ultraOpen
            ? `究极体兑换已开放（<b>${ULTRA_PRICE}★/只</b>）`
            : `距 <b>究极体兑换</b> 还差 <b>${Math.max(0, ULTRA_MIN - state.growth)}</b>`)
      : pending
        ? `成长值已满 · 即将进化为 <b>${target.name}</b>！`
        : next
          ? `距 <b>${next.name}</b> 还差 <b>${Math.max(0, next.min - state.growth)}</b>`
          : "已达成最高形态";

    /* 关卡进度与按钮逻辑：完成结算即可进入下一关 */
    const progNow = themeProgress();
    const maxLv = levelsPerTheme();
    const curLevel = Math.min(maxLv, progNow.level || 1);
    const nextLevel = Math.min(maxLv, Math.min(curLevel, r.level + 1));
    const nextCleared = nextLevel < curLevel || Boolean(progNow.cleared && progNow.cleared[nextLevel]);
    const canNext = r.level < maxLv && !nextCleared;
    const canReplay = r.best < r.total;

    /* 5 颗弧形大金星槽位：未播动画前保持待砸落态，由 ResultView.afterRender() 依次点亮 */
    const starCount = Math.max(1, Number(r.total) || 5);
    const starsHtml = Array.from({ length: starCount }, (_, i) => {
      const earned = i < r.stars;
      const alreadyLit = earned && r._fxPlayed;
      const posCls = `pos-${i}`;
      return `<div class="rs2-star-slot ${posCls}${earned ? " is-target" : ""}${alreadyLit ? " is-lit" : ""}" data-star-idx="${i}">
        ${bigStarSvg(false, i)}
        ${earned ? `<span class="rs2-star-pop">
          ${bigStarSvg(true, i)}
          <span class="rs2-star-ring" aria-hidden="true"></span>
          <span class="rs2-star-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
        </span>` : ""}
      </div>`;
    }).join("");

    /* 本关可点读无框动物圆标（最多展示 3 个，点击直接触发全局 speak-word 朗读） */
    const rawWords = r.wordList && r.wordList.length
      ? r.wordList
      : (state.unlocked || []).slice(-3).map((k) => k.slice(k.lastIndexOf(":") + 1));
    const uniqueWords = [...new Set(rawWords)].slice(0, 3);
    const lib = window.DINO_WORD_LIBRARY || {};
    const wordItemsHtml = uniqueWords.map((w, idx) => {
      const metaW = lib[w] || {};
      const imgSrc = metaW.img || wordImgPath(w);
      const emoji = metaW.emoji || "🐾";
      return `<button type="button" class="rs2-word-item" data-action="speak-word" data-word="${esc(w)}" aria-label="朗读 ${w}">
      <span class="rs2-word-pic t${idx % 3}">
        ${wordArtImg(imgSrc, "", emoji, "art-fallback")}
      </span>
      <span class="rs2-word-label"><span>${esc(w)}</span>${I.speaker(15, "#B48A5A")}</span>
    </button>`;
    }).join("");

    const confettiPieces = renderConfetti(r.stars >= r.total ? 34 : 22, "result");

    /* 左侧辅助按钮：未满星可重新挑战，已满星直接返回地图 */
    const leftBtn = canReplay
      ? `<button type="button" class="rs2-btn secondary" data-action="start-quiz" data-level="${r.level}">重新挑战</button>`
      : `<button type="button" class="rs2-btn secondary" data-action="close-quiz">返回地图</button>`;

    /* 右侧主按钮：满足进化条件提示即将进化（支持提前点击跳过等待） */
    const rightBtn = pending
      ? `<button type="button" class="rs2-btn primary evolve" data-action="evolve">✨ 立即进化 ▶</button>`
      : canNext
        ? `<button type="button" class="rs2-btn primary" data-action="start-quiz" data-level="${nextLevel}">继续下一关 ▶</button>`
        : `<button type="button" class="rs2-btn primary" data-action="close-quiz">回地图看看 ▶</button>`;

    const subText = r.bossClear
      ? `最终 BOSS 关 · 答对 ${r.correct}/${r.total}`
      : `第 ${String(r.level).padStart(2, "0")} 关${r.replay ? " · 复习" : ""} · 答对 ${r.correct}/${r.total}`;

    return `<section class="screen result-page result-stage-v2 tier-${meta.tier}" data-screen="result">
    <button class="circle-btn result-close" data-action="close-quiz" aria-label="关闭">${I.close(16)}</button>
    <div class="rs2-rays" aria-hidden="true"></div>
    <div class="rs2-hill" aria-hidden="true"></div>
    <div class="confetti">${confettiPieces}</div>

    <header class="rs2-hero">
      <div class="rs2-ribbon-wrap">
        <div class="rs2-ribbon">
          ${meta.tier === "perfect" || meta.tier === "boss" ? `<span class="rs2-ribbon-ic">${I.crownMini(18, meta.tier === "boss" ? "#FFF2B2" : "#8A4F08")}</span>` : ""}
          <h1 class="rs2-title${r.bossClear ? " is-boss" : ""}">${meta.banner}</h1>
        </div>
        <div class="rs2-sub-pill">${subText}</div>
      </div>

      <div class="rs2-stars-arch${r.stars >= r.total && r._fxPlayed ? " is-perfect-done" : ""}" role="img" aria-label="获得 ${r.stars} 颗星星，满分 ${r.total} 颗">
        ${r.stars >= r.total ? `<span class="rs2-arch-crown" aria-hidden="true">${I.crownMini(22, "#E59819")}</span>` : ""}
        ${starsHtml}
      </div>

      <div class="rs2-dino-stage">
        <div class="rs2-halo" aria-hidden="true"></div>
        <div class="rs2-speech" aria-hidden="true">${meta.speech}</div>
        <button type="button" class="rs2-dino" data-action="cheer-result-dino" aria-label="点小恐龙一起欢呼">
          ${dino(lookForStage)}
        </button>
      </div>
    </header>

    <div class="rs2-tray-wrap">
      <div class="rs2-tray">
        <div class="rs2-pills">
          <div class="rs2-pill star">
            <span class="rs2-pill-ic">${star(15, "#FFF2A6", "#B56A10")}</span>
            <span class="num">+<em class="rs2-count" data-count-to="${r.starGain}">${r._fxPlayed ? r.starGain : 0}</em> 星星</span>
          </div>
          <div class="rs2-pill exp">
            <span class="rs2-pill-ic">${I.leaf(15, "#FFFFFF")}</span>
            <span class="num">+<em class="rs2-count" data-count-to="${r.growthGain}">${r._fxPlayed ? r.growthGain : 0}</em> 成长值</span>
          </div>
        </div>

        <div class="rs2-evo${pending ? " is-ready" : ""}">
          <div class="rs2-evo-txt">${evoText}</div>
          <div class="rs2-evo-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${growPctNum}">
            <div class="rs2-evo-fill" data-to-pct="${growPctNum}" style="width:${startPct}%"></div>
            <span class="rs2-evo-head" data-to-left="${headEnd}" style="left:${headStart}%">
              <img src="${dinoArtSrc(lookForStage, state.ultraSkin)}" alt="">
            </span>
          </div>
        </div>

        <div class="rs2-words" aria-label="本关收获单词">
          ${wordItemsHtml}
        </div>

        <div class="rs2-actions">
          ${leftBtn}
          ${rightBtn}
        </div>
      </div>
    </div>
  </section>`;
  }

  /* ============================================================
     结算页动效编排（阶梯落星 + 递增五声音阶 + 恐龙欢呼 + 成长条增量 + 数值滚涨）
     ============================================================ */
  const STAR_NOTES = [523.25, 587.33, 659.25, 783.99, 1046.5]; /* C5 D5 E5 G5 C6 */

  function playStarChime(idx) {
    if (!state.sound || typeof tone !== "function") return;
    try {
      ensureAudio();
      const freq = STAR_NOTES[Math.min(STAR_NOTES.length - 1, idx)] || 783.99;
      tone(freq, 0.16, "triangle", 0.065);
      tone(freq * 1.5, 0.18, "sine", 0.032, 0.045);
    } catch (e) { /* ignore */ }
  }

  function spawnDinoSparks(btn) {
    const stage = btn && btn.closest ? btn.closest(".rs2-dino-stage") : null;
    if (!stage) return;
    const icons = ["★", "✨", "❤", "⭐", "🎉"];
    for (let i = 0; i < 8; i++) {
      const sp = document.createElement("span");
      sp.className = "rs2-cheer-spark";
      sp.textContent = icons[i % icons.length];
      const ang = (-150 + (i / 7) * 120) * (Math.PI / 180);
      const dist = 58 + Math.random() * 44;
      sp.style.setProperty("--tx", `${(Math.cos(ang) * dist).toFixed(1)}px`);
      sp.style.setProperty("--ty", `${(Math.sin(ang) * dist - 18).toFixed(1)}px`);
      sp.style.setProperty("--rot", `${Math.round(Math.random() * 50 - 25)}deg`);
      stage.appendChild(sp);
      setTimeout(() => sp.remove(), 820);
    }
  }

  function cheerDino(el) {
    const btn = el || $(".rs2-dino");
    if (!btn) return;
    btn.classList.remove("is-cheering");
    void btn.offsetWidth;
    btn.classList.add("is-cheering");
    spawnDinoSparks(btn);
    if (el && typeof sfx === "function") sfx("correct");
  }

  function animateCounters(root) {
    root.querySelectorAll(".rs2-count[data-count-to]").forEach((el) => {
      const target = Math.max(0, Number(el.dataset.countTo) || 0);
      if (target <= 0) { el.textContent = "0"; return; }
      const dur = 580;
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  function afterRender() {
    const page = $(".result-page.result-stage-v2");
    if (!page || !lastResult || lastResult._fxPlayed) return;
    const r = lastResult;
    r._fxPlayed = true;

    const slots = [...page.querySelectorAll(".rs2-star-slot.is-target")];
    const isPerfect = r.stars >= r.total;
    const stepMs = 175;
    const startDelay = 140;

    /* 1. 普通关：5 颗星依次砸落 + 递增五声音阶 */
    slots.forEach((slot, i) => {
      setTimer(() => {
        slot.classList.add("is-lit");
        playStarChime(i);
      }, startDelay + i * stepMs);
    });

    /* 2. 落星/滚数完成后：爆发 + 恐龙欢呼 + 奖励数字滚涨 + 成长条/飞艇航线平滑推进 */
    const settleAt = slots.length
      ? startDelay + slots.length * stepMs + 120
      : (r.mode === "daily" ? 1450 : 320);
    setTimer(() => {
      if (r.mode === "daily") {
        const slot = page.querySelector(".dv2-slot");
        if (slot) {
          slot.classList.add("is-landed");
          if (isPerfect) slot.classList.add("is-perfect-done");
        }
        playStarChime(isPerfect ? 4 : 3);
        const fFill = page.querySelector(".dv2-flight-fill[data-to-pct]");
        const fBalloon = page.querySelector(".dv2-flight-balloon[data-to-left]");
        if (fFill) {
          fFill.classList.add("is-growing");
          fFill.style.width = `${fFill.dataset.toPct}%`;
        }
        if (fBalloon) fBalloon.style.left = `${fBalloon.dataset.toLeft}%`;
      } else if (isPerfect) {
        const arch = page.querySelector(".rs2-stars-arch");
        if (arch) arch.classList.add("is-perfect-done");
        if (typeof sfx === "function") sfx("win");
      }
      cheerDino(page.querySelector(".rs2-dino"));
      animateCounters(page);

      const fill = page.querySelector(".rs2-evo-fill[data-to-pct]");
      const head = page.querySelector(".rs2-evo-head[data-to-left]");
      if (fill) {
        fill.classList.add("is-growing");
        fill.style.width = `${fill.dataset.toPct}%`;
      }
      if (head) head.style.left = `${head.dataset.toLeft}%`;
    }, settleAt);

    /* 3. 成长值达标：成长条涨满后自动进入宝可梦式进化演出 */
    if (r.mode !== "daily" && r.evoPending) {
      setTimer(() => {
        if (current === "result" && lastResult && lastResult.evoPending) {
          enterPendingEvolution();
        }
      }, settleAt + 1050);
    }
  }

  window.ResultView = { afterRender, cheerDino };

  /* ============================================================
     恐龙进化（宝可梦式自动进化：剪影交替闪烁 → 闪白破光 → 新形态揭晓）
     ============================================================ */
  function enterPendingEvolution() {
    if (!lastResult || !lastResult.evoPending) return;
    const info = lastResult.evoPending;
    lastResult.evoPending = null;
    evolutionInfo = { ...info, _fxPlayed: false };
    go("evolution", { replace: true });
  }

  function beginEvolution() {
    if (lastResult && lastResult.evoPending) {
      enterPendingEvolution();
      return;
    }
    const from = stageMeta(state.stage);
    /* 自动进化止步完全体，究极体改为图鉴星星兑换 */
    if (from.key === "super" || from.key === "ultra") {
      toast("已经进化到完全体啦，去图鉴用星星兑换究极体吧");
      go("home", { replace: true });
      return;
    }
    const to = stageForGrowth(state.growth);
    if (stageIndex(to.key) <= stageIndex(from.key)) {
      toast("成长值还不够，再去闯一关吧");
      go("home", { replace: true });
      return;
    }
    const prevCount = state.dex.length;
    const newDex = dexWithStagesUpTo(state.dex, to.key);
    const addedCount = Math.max(0, newDex.length - prevCount);
    state.stage = to.key;
    state.dinoLook = to.key;
    state.dex = newDex;
    const rewards = grantDexBgRewards(state);
    const dexReward = rewards.length ? rewards.join("、") : null;
    save();
    evolutionInfo = { from, to, isNew: addedCount > 0, addedCount, dexReward, _fxPlayed: false };
    go("evolution", { replace: true });
  }

  function screenEvolution() {
    if (!evolutionInfo) {
      setTimeout(() => go("home", { replace: true }), 0);
      return `<section class="screen"></section>`;
    }
    const info = evolutionInfo;
    const alreadyRevealed = Boolean(info._fxPlayed);
    const fromIdx = stageIndex(info.from.key);
    const toIdx = stageIndex(info.to.key);
    const fromSrc = dinoArtSrc(info.from.key, state.ultraSkin);
    const toSrc = dinoArtSrc(info.to.key, state.ultraSkin);
    const subNote = "已收录进图鉴，外形和能力都更强了！";
    const confettiPieces = renderConfetti(28, "result");

    return `<section class="screen" data-screen="evolution" style="background:#FBF3E3">
    <div class="evo-page evo-stage-v2 ${alreadyRevealed ? "is-revealed" : "is-evolving"}">
      <button class="circle-btn result-close" data-action="home" aria-label="回到乐园">${I.close(16)}</button>
      <div class="ev2-rays" aria-hidden="true"></div>
      <div class="ev2-hill" aria-hidden="true"></div>
      <div class="confetti ev2-confetti">${confettiPieces}</div>
      <div class="ev2-flash" aria-hidden="true"></div>

      <header class="ev2-top-wrap">
        <div class="ev2-milestone">${spark(11, "#E9A93C")} MILESTONE ${String(toIdx).padStart(2, "0")} / ${String(EVOLVE_MAX_INDEX).padStart(2, "0")}</div>
        <h1 class="ev2-title ev2-title-pre">咦？${esc(dinoName())}的样子……！</h1>
        <h1 class="ev2-title ev2-title-done">进化成功！</h1>
        <div class="ev2-stages">
          <span class="ev2-st">${info.from.name} · LV.${fromIdx + 1}</span>
          <span class="ev2-st-arr" aria-hidden="true">→</span>
          <span class="ev2-st is-new">${I.crownMini(13, "#8A5B15")} ${info.to.name} · LV.${toIdx + 1}</span>
        </div>
      </header>

      <div class="ev2-hero" data-action="skip-evo">
        <div class="ev2-halo" aria-hidden="true"></div>
        <div class="ev2-orbit" aria-hidden="true"></div>
        <div class="ev2-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div class="ev2-morph">
          <div class="ev2-dino ev2-dino-from">${dino(info.from.key)}</div>
          <div class="ev2-dino ev2-dino-to">${dino(info.to.key)}</div>
        </div>
        <div class="ev2-skip-tip">轻点跳过动画</div>
      </div>

      <div class="ev2-tray-wrap">
        <div class="ev2-tray">
          <div class="ev2-pills">
            <div class="ev2-pill gold">
              <span>✨ 新形态 · ${info.to.name}</span>
            </div>
            <div class="ev2-pill sage">
              <span>${info.isNew ? `+${info.addedCount || 1} 图鉴收录` : "图鉴已收录"}</span>
            </div>
            ${info.dexReward ? `<div class="ev2-pill gold"><span>🎁 解锁「${info.dexReward}」</span></div>` : ""}
          </div>

          <div class="ev2-compare">
            <div class="ev2-avatars" aria-hidden="true">
              <span class="ev2-ava from"><img src="${fromSrc}" alt=""></span>
              <span class="ev2-ava-arr">→</span>
              <span class="ev2-ava to"><img src="${toSrc}" alt=""></span>
            </div>
            <div class="ev2-desc">
              ${subNote}
              <small>首次闯关答对越多，成长值奖励越高</small>
            </div>
          </div>

          <button type="button" class="ev2-cta" data-action="home">太棒了，继续冒险 ▶</button>
        </div>
      </div>
    </div>
  </section>`;
  }

  function revealEvolution(page) {
    if (!page || !page.isConnected || page.classList.contains("is-revealed")) return;
    page.classList.remove("is-evolving");
    page.classList.add("is-flash", "is-revealed");
    if (typeof sfx === "function") sfx("evolve");
    setTimer(() => {
      if (page.isConnected) page.classList.remove("is-flash");
    }, 680);
  }

  function evoAfterRender() {
    const page = $(".evo-page.evo-stage-v2");
    if (!page || !evolutionInfo || evolutionInfo._fxPlayed) return;
    evolutionInfo._fxPlayed = true;
    setTimer(() => {
      if (page.isConnected && page.classList.contains("is-evolving") && typeof sfx === "function") {
        sfx("evolve-charge");
      }
    }, 180);
    setTimer(() => revealEvolution(page), 2250);
  }

  function evoFinishNow() {
    const page = $(".evo-page.evo-stage-v2");
    if (!page || page.classList.contains("is-revealed")) return;
    clearTimers();
    revealEvolution(page);
  }

  window.EvoView = { afterRender: evoAfterRender, finishNow: evoFinishNow };

  /* 结算 / 进化函数由其他模块按全局名调用，这里统一暴露 */
  window.finishQuiz = finishQuiz;
  window.screenResult = screenResult;
  window.beginEvolution = beginEvolution;
  window.screenEvolution = screenEvolution;
})();

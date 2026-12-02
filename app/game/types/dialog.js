/* ============================================================
   题型：情景对话（dialog）
   - 问句关键词高亮、对话构建与渲染、eat 类飞食物特效
   ============================================================ */
(function () {
  "use strict";

  const T = window.DinoGameTypes;

  const _poolAnimalReCache = new WeakMap();
  const _escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function _animalReForPool(pool) {
    if (!pool || typeof pool !== "object") return null;
    if (_poolAnimalReCache.has(pool)) return _poolAnimalReCache.get(pool);
    const animals = new Set();
    pool.forEach((x) => { if (x && x.animal && x.word && x.word.length >= 2) animals.add(x.word); });
    const re = animals.size
      ? new RegExp(`\\b(${[...animals].sort((a, b) => b.length - a.length).map(_escapeRe).join("|")})\\b`, "gi")
      : null;
    _poolAnimalReCache.set(pool, re);
    return re;
  }

  /* 高阶关/终极 BOSS（进度 > 75%，非启蒙）：退坡关闭关键词高亮，训练真正听懂整句 */
  function isAdvancedDialog(task) {
    if (typeof enlightenOn === "function" && enlightenOn()) return false;
    const lv = Number(task && task.level) || 0;
    const total = Number(task && task.totalLevels) || 0;
    return total > 0 && lv / total > 0.75;
  }

  /* 情景对话：只给 A 问句加一处关键词提示；已有动物图片时提示动作词，不再重复提示动物名称 */
  function markDialogWords(dlg, task, pool) {
    if (isAdvancedDialog(task)) return;
    const ask = String(dlg.ask || "");
    if (!ask) return;
    const wrap = (match) => `<span class="ref-dialog-word">${match}</span>`;
    const tryPattern = (re) => {
      if (!re) return false;
      re.lastIndex = 0;
      if (!re.test(ask)) return false;
      re.lastIndex = 0;
      dlg.ask = ask.replace(re, wrap);
      return true;
    };
    /* 1. 已有动物图片：提示 like、eat、look、see 等动作词 */
    if (dlg.askImg) {
      tryPattern(/\b(eat|eats|eating|ate|like|likes|look|see|know|tell)\b/gi);
      return;
    }
    /* 2. 无动物图片：提示句中的动物单词或目标词（按 pool 缓存正则，避免重复编译） */
    if (tryPattern(_animalReForPool(pool))) return;
    if (task.word && task.word.length >= 2) {
      if (tryPattern(new RegExp(`\\b${_escapeRe(task.word)}\\b`, "gi"))) return;
    }
    /* 3. 按食物选动物时，提示句中的食物单词 */
    const food = task.food && task.food.en;
    if (food && food.length >= 2) {
      if (tryPattern(new RegExp(`\\b${_escapeRe(food)}\\b`, "gi"))) return;
    }
    /* 4. 通用问句：提示 animal */
    tryPattern(/\banimals?\b/gi);
  }

  /* 情景对话卡片多套纯 CSS 背景主题，按题轮换且相邻两题不重复 */
  const DIALOG_BG_STYLES = ["meadow", "sky", "sunset", "notebook", "picnic", "starry"];
  let _lastDialogBg = "";
  function pickDialogBg() {
    const candidates = DIALOG_BG_STYLES.filter((id) => id !== _lastDialogBg);
    const list = candidates.length ? candidates : DIALOG_BG_STYLES;
    const picked = list[Math.floor(Math.random() * list.length)];
    _lastDialogBg = picked;
    return picked;
  }

  /* 情景对话 build */
  function buildDialog(task, pool) {
    task.dialogBg = pickDialogBg();
    /* 模板库：按题目来源主题 / 场景收紧对话内容，每日混抽时使用原主题句式 */
    const dlg = window.DialogTemplates
      ? window.DialogTemplates.build(task, pool, { themeId: task.themeId || currentTheme().id, sceneId: task.sceneId || state.scene })
      : null;
    if (dlg) {
      /* 动物园场景：为 A / B 随机安排对话角色（动物、小朋友、饲养员） */
      dlg.cast = window.DialogTemplates.buildCast
        ? window.DialogTemplates.buildCast(task, pool, dlg)
        : null;
      markDialogWords(dlg, task, pool);
      task.dialog = dlg;
      task.answerValue = dlg.answerValue;
      task.answerText = dlg.answerText;
      task.answerZh = dlg.answerZh || "";
      if (dlg.mode === "word") task.options = dlg.options.map((o) => o.value);
      return;
    }
    /* 兜底：改用单句问答 */
    T.threeChoiceBuild(task, pool);
  }

  function renderDialog({ q, quiz, choiceButton, options, artOf }) {
    const revealed = quiz.revealed;
    const selected = quiz.selected;
    const d = q.dialog;
    /* 整句选项的关键词高亮：跳过虚词，突出 Yes/No 与食物、动物等实词 */
    const KEY_STOP = new Set([
      "yes", "no", "it", "is", "a", "an", "the", "does", "doesnt", "isnt", "dont",
      "do", "eats", "eat", "i", "you", "we", "they", "this", "that", "are", "am",
      "not", "of", "on", "in", "my", "your",
    ]);
    const highlightKeys = (label) => {
      if (isAdvancedDialog(q)) return esc(label);
      return String(label).replace(/[A-Za-z']+/g, (token) => {
        const plain = token.toLowerCase().replace(/'/g, "");
        return KEY_STOP.has(plain) ? token : `<span class="dlg-key">${token}</span>`;
      });
    };
    /* 答后勾叉 */
    const optionState = (value) => {
      const ok = value === d.answerValue;
      if (revealed) return ok ? "correct" : (value === selected ? "wrong" : "dim");
      return value === selected ? "sel" : "";
    };
    const markOf = (value) => {
      if (!revealed) {
        return value === selected ? `<span class="mark radio"><i></i></span>` : "";
      }
      if (value === d.answerValue) return `<span class="mark">${I.check(11)}</span>`;
      if (value === selected) return `<span class="mark bad">${I.close(12, "#fff")}</span>`;
      return "";
    };
    const askPic = d && d.askImg
      ? `<span class="ref-dialog-pic">${T.artWithImage(q.img, "ref-dialog-img", q.art())}</span>`
      : "";
    /* 出场角色：动物朋友 / 小朋友 / 饲养员，未配置时回退到 A、B 小朋友 */
    const cast = d && d.cast;
    const personArt = (p) => {
      if (p && p.type === "animal") {
        /* 角色头像用内置纯 SVG，不加载单词素材图片 */
        return QuizUiArt.zooAnimal(p.word) || QuizUiArt.child("boy");
      }
      if (p && p.type === "keeper") return QuizUiArt.zookeeper();
      const gender = p && p.gender === "girl" ? "girl" : "boy";
      return QuizUiArt.child(gender);
    };
    const person = (p, fallbackGender) => {
      const kind = p ? p.type : "child";
      return `<div class="ref-dialog-person person--${kind}">${personArt(p || { type: "child", gender: fallbackGender })}</div>`;
    };
    const nameTag = (p, fallback) => `<span class="ref-dialog-name">${p ? p.name : fallback}</span>`;
    const zooDeco = window.isZooScene && isZooScene()
      ? `<div class="ref-dialog-zoo" aria-hidden="true">
                <svg class="zd-vine" viewBox="0 0 120 92">
                  <path d="M8 88Q34 46 112 10" fill="none" stroke="#3F7E4A" stroke-width="3" stroke-linecap="round"/>
                  <path d="M38 62C22 52 26 28 44 30C52 44 50 56 38 62Z" fill="#8FD07A" stroke="#3F7E4A" stroke-width="2.5" stroke-linejoin="round"/>
                  <path d="M64 42C70 22 92 20 98 34C90 48 76 50 64 42Z" fill="#B6E39A" stroke="#3F7E4A" stroke-width="2.5" stroke-linejoin="round"/>
                  <path d="M86 24C92 10 112 12 114 24C106 34 94 32 86 24Z" fill="#8FD07A" stroke="#3F7E4A" stroke-width="2.5" stroke-linejoin="round"/>
                </svg>
                <svg class="zd-paws" viewBox="0 0 92 50">
                  <g fill="#C79A54" opacity=".45">
                    <g transform="translate(6 16) rotate(-14)">
                      <ellipse cx="14" cy="20" rx="8" ry="7"/>
                      <circle cx="5" cy="9" r="3.2"/><circle cx="12" cy="6" r="3.2"/><circle cx="19" cy="7" r="3.5"/><circle cx="25" cy="12" r="2.8"/>
                    </g>
                    <g transform="translate(48 2) rotate(12)">
                      <ellipse cx="14" cy="20" rx="7" ry="6"/>
                      <circle cx="6" cy="10" r="2.8"/><circle cx="12" cy="7.5" r="2.8"/><circle cx="18" cy="8" r="3"/><circle cx="23" cy="12" r="2.4"/>
                    </g>
                  </g>
                </svg>
                <svg class="zd-grass" viewBox="0 0 74 36">
                  <g fill="none" stroke="#5FA05A" stroke-width="3" stroke-linecap="round">
                    <path d="M10 34Q8 20 2 14"/><path d="M21 34Q21 16 21 7"/>
                    <path d="M32 34Q34 18 42 12"/><path d="M43 34Q47 24 55 20"/>
                  </g>
                </svg>
              </div>`
      : "";
    let askText = q.dlgQ;
    let replyHtml = "";
    if (d) {
      askText = d.ask;
      if (d.replyMode === "sentence") {
        const reply = revealed ? d.answerText : (selected || "＿＿＿");
        replyHtml = `<p class="ref-dialog-reply${revealed ? "" : " pending"}">${reply}</p>`;
      } else {
        replyHtml = `<p>${d.reply.replace("___", `<b class="blank">${revealed ? d.answerValue : "＿＿"}</b>`)}</p>`;
      }
    } else {
      askText = q.dlgQ.replace("{word}", q.word);
      replyHtml = `<p>${q.dlgA.replace("{word}", `<b class="blank">${revealed ? q.word : "＿＿"}</b>`)}</p>`;
    }
    /* 点击 A 的对话气泡直接朗读提问句（去掉高亮标签，避免读出 HTML） */
    const askSoundText = askText.replace(/<[^>]*>/g, "");
    let optionHtml;
    if (!d) {
      optionHtml = `<div class="options one-col ref-dialog-options">${options(q.options)}</div>`;
    } else if (d.mode === "sentence") {
      optionHtml = `<div class="options one-col ref-dialog-options ref-dialog-sentences">${d.options.map((o) => {
        const stateCls = optionState(o.value);
        return `<div class="dlg-sent-row">
                  <button class="option${stateCls ? " " + stateCls : ""}" data-action="select" data-word="${esc(o.value)}">
                    <span class="dlg-sentence">${highlightKeys(o.label)}</span>${markOf(o.value)}
                  </button>
                  <button type="button" class="dlg-opt-say" data-action="speak-text" data-text="${esc(o.label)}" aria-label="朗读选项">${I.speaker(15, "#8D6835")}</button>
                </div>`;
      }).join("")}</div>`;
    } else if (d.mode === "rule") {
      optionHtml = `<div class="ref-dialog-yesno-grid">${d.options.map((o) => {
        const stateCls = optionState(o.value);
        return `<button class="option ref-dialog-yn-btn ref-dialog-rule-btn${stateCls ? " " + stateCls : ""}" data-action="select" data-word="${esc(o.value)}" aria-label="${esc(o.label)} ${esc(o.zh || "")}">
                  <span class="rule-em" aria-hidden="true">${o.emoji || "✨"}</span>
                  <span class="yn-en">${esc(o.label)}</span>
                  ${o.zh ? `<span class="yn-zh">${esc(o.zh)}</span>` : ""}
                  ${markOf(o.value)}
                </button>`;
      }).join("")}</div>`;
    } else if (d.mode === "yesno") {
      optionHtml = `<div class="ref-dialog-yesno-grid">${d.options.map((o) => {
        const stateCls = optionState(o.value);
        const isYes = o.value === "yes";
        return `<button class="option ref-dialog-yn-btn is-${o.value}${stateCls ? " " + stateCls : ""}" data-action="select" data-word="${esc(o.value)}" aria-label="${o.label} ${o.zh || ""}">
                  <span class="yn-icon" aria-hidden="true">${isYes ? I.check(22, "currentColor") : I.close(22, "currentColor")}</span>
                  <span class="yn-en">${o.label}</span>
                  ${o.zh ? `<span class="yn-zh">${o.zh}</span>` : ""}
                  ${markOf(o.value)}
                </button>`;
      }).join("")}</div>`;
    } else if (d.mode === "image") {
      optionHtml = `<div class="ref-dialog-image-grid${d.options.length === 2 ? " two-col" : ""}">${d.options.map((o) => {
        const state = optionState(o.value);
        const cardState = state === "correct" ? "ok" : (state === "wrong" ? "wrong" : (state === "sel" ? "sel" : ""));
        const art = wordArtImg(o.img, "listen-card-img", artOf(o.value)(), "listen-card-emoji");
        return `<button class="ref-listen-card${cardState ? " " + cardState : ""}" data-action="select" data-word="${esc(o.value)}" aria-label="选择 ${o.value}">
                <span class="ref-listen-card-art">${art}</span>
                ${revealed && o.value === d.answerValue ? `<i class="ref-listen-mark">✓</i>` : ""}
                ${revealed && o.value === selected && o.value !== d.answerValue ? `<i class="ref-listen-mark bad">✕</i>` : ""}
              </button>`;
      }).join("")}</div>`;
    } else {
      optionHtml = `<div class="options one-col ref-dialog-options">${options(q.options)}</div>`;
    }
    const storyBanner = q.storyBeat
      ? `<div class="ref-dialog-story"><span class="rds-tag">📖 ${esc(q.storyBeat.title)}</span><span class="rds-step">${q.storyBeat.step}/${q.storyBeat.total} · ${esc(q.storyBeat.label)}</span></div>`
      : "";
    return {
      body: `<div class="ref-dialog-card" data-bg="${esc(q.dialogBg || "meadow")}">
                ${storyBanner}
                ${zooDeco}
                <div class="ref-dialog-row">${person(cast && cast.ask, "boy")}
                  <div class="ref-dialog-bubble ref-dialog-ask" data-action="speak-text" data-text="${esc(askSoundText)}" aria-label="点击朗读 A 的句子">${nameTag(cast && cast.ask, "A")}<p>${askText}</p>${askPic}<span class="ref-dialog-ask-say" aria-hidden="true">${I.speaker(13, "#8D6835")}</span></div></div>
                <div class="ref-dialog-row reply"><div class="ref-dialog-bubble">${replyHtml}</div>
                  <div class="ref-dialog-person person--player"><img class="ref-dialog-dino" src="${dinoArtSrc(typeof displayStage === "function" ? displayStage() : state.stage, state.ultraSkin)}" alt=""></div></div>
              </div>
              ${optionHtml}`,
      btn: choiceButton(),
    };
  }

  /* 情景对话 eat 类答对：食物从选项飞到提问动物身上，并朗读小恐龙的回答（单一音源） */
  function playDialogReply({ q, el }) {
    const d = q && q.dialog;
    if (!d) return;
    const askBox = document.querySelector(".ref-dialog-ask");
    if (d.foodImg && el && askBox) {
      sfx("pop");
      const from = el.getBoundingClientRect();
      const to = askBox.getBoundingClientRect();
      const fly = document.createElement("img");
      fly.className = "dialog-food";
      fly.src = d.foodImg;
      fly.alt = "";
      fly.style.left = `${from.left + from.width / 2}px`;
      fly.style.top = `${from.top + from.height / 2}px`;
      document.body.appendChild(fly);
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      requestAnimationFrame(() => {
        fly.style.transform = `translate(${dx}px, ${dy}px) scale(.55)`;
        fly.style.opacity = "0.15";
      });
      setTimer(() => {
        fly.remove();
        /* 食物抵达：动物轻点头“开吃”，随后随重绘消失 */
        askBox.classList.remove("is-eating");
        void askBox.offsetWidth;
        askBox.classList.add("is-eating");
        setTimer(() => askBox.classList.remove("is-eating"), 900);
      }, 520);
    }
    /* 单一音源：先朗读回答句，弹卡在 settleDelay 后发生 */
    if (d.answerText) speak(d.answerText);
  }

  T.registry.dialog = {
    label: "情景对话",
    title: "读对话，选出正确的答案",
    build: buildDialog,
    render: renderDialog,
    getAnswerMeta(q) {
      const d = q && q.dialog;
      const isSentence = Boolean(d && (d.mode === "sentence" || d.mode === "yesno" || d.mode === "rule"));
      const word = isSentence
        ? q.answerText
        : (d ? d.answerValue : (q && q.options && q.word ? q.word : null));
      const zh = isSentence ? (q.answerZh || "") : ((q && q.zh) || "");
      const phon = word && q && word === q.word ? (q.phon || "") : "";
      const speakText = isSentence ? (q.answerText || q.answerValue || q.word || "") : ((q && q.word) || "");
      return { word, zh, phon, speakText, isSentence };
    },
    getPromptLines(q) {
      const d = q && q.dialog;
      const ask = d && d.ask ? d.ask : ((q && q.dlgQ) || "").replace("{word}", (q && q.word) || "");
      const text = String(ask || "").replace(/<[^>]*>/g, "").trim();
      return text ? [text] : [];
    },
    getFeedbackOpts(q) {
      const d = q && q.dialog;
      const isWordMode = !d || (d.mode !== "sentence" && d.mode !== "image" && d.mode !== "yesno" && d.mode !== "rule");
      if (isWordMode) return T.wordOptionFeedback(q);
      /* eat 类整句题已在 playDialogReply 中朗读回复句，其余子模式答对后补读回答句 */
      const alreadySpoke = Boolean(d && d.mode === "sentence" && d.foodImg);
      const speakOnOk = alreadySpoke ? "" : ((d && d.answerText) || (q && (q.answerText || q.word)) || "");
      return { okSfx: "excellent", wrongSfx: "wrong", speakOnOk };
    },
    /* 仅 eat 类整句题：飞食物 + 读回复，按句长估算弹卡时机 */
    settleDelay: (q) => {
      const d = q && q.dialog;
      if (!d || d.mode !== "sentence" || !d.foodImg) return 0;
      const words = String(d.answerText || "").trim().split(/\s+/).filter(Boolean).length;
      return 800 + words * 200;
    },
    onCorrectFx: playDialogReply,
  };
})();

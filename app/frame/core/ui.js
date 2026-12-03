/* ============================================================
   通用界面：底部导航、状态胶囊、场景、家长设置弹层与提示
   ============================================================ */

/* ------------------------------------------------ common UI */
const TABS = [["home", "乐园", I.home], ["map", "闯关", I.flag], ["words", "词汇", I.book], ["collect", "收藏", I.bag]];
function tabbar(active) {
  return `<nav class="tabbar">${TABS.map(([id, label, ic]) =>
    `<button class="tab ${active === id ? "on" : ""}" data-action="tab" data-screen="${id}" aria-label="${label}">
      <span class="ic">${ic(22)}</span><span>${label}</span>
    </button>`).join("")}</nav>`;
}
function starPill() {
  return `<button class="star-pill" data-action="wheel-open" aria-label="星星幸运大转盘">${star(22)}<span class="num">${fmt(starBalance())}</span></button>`;
}

/* 天空元素（太阳 / 月亮 / 星星 / 云）按真实时间自动切换，背景位图本身不含这些元素 */
function skyPhase() {
  const h = new Date().getHours();
  if (h >= 19 || h < 6) return "night";
  if (h < 9) return "dawn";
  if (h < 16) return "day";
  return "dusk";
}
function skyFx() {
  const phase = skyPhase();
  if (phase === "night") {
    const stars = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<i class="sf-star s${i}"></i>`).join("");
    return `<div class="sky-fx night" aria-hidden="true"><span class="sf-moon"></span>${stars}<span class="sf-cloud c2"></span></div>`;
  }
  return `<div class="sky-fx ${phase}" aria-hidden="true">
    <span class="sf-sun"></span>
    <span class="sf-cloud c1"></span><span class="sf-cloud c2"></span><span class="sf-cloud c3"></span>
  </div>`;
}
/* 场景背景由已购买的背景决定，光线氛围交给 skyFx() */
function heroSkyClass() {
  return `${bgClass(state.bg)} sky-${skyPhase()}`;
}

/* 氛围特效层：纯 CSS/SVG 装饰，pointer-events:none 且层级在恐龙与道具之后，绝不遮挡交互 */
function fxMeta(id) {
  return AMBIENT_FX.find((f) => f.id === id) || AMBIENT_FX[0];
}
function ambientFxLayer(fxId) {
  const id = fxId != null ? fxId : (state && state.fx) || "none";
  if (!id || id === "none") return `<div class="ambient-fx afx-none" aria-hidden="true"></div>`;
  if (id === "sakura") {
    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `<span class="afx-petal p${i}"></span>`).join("");
    return `<div class="ambient-fx afx-sakura" aria-hidden="true">${items}</div>`;
  }
  if (id === "butterfly") {
    const colors = [
      ["#FF9CC2", "#FFD3E5"],
      ["#7FD8FF", "#D4F3FF"],
      ["#FFD36E", "#FFF0BE"],
      ["#C4A6FF", "#ECE0FF"],
      ["#9BE59B", "#DDF9DC"],
    ];
    const items = colors.map(([c1, c2], idx) => `
      <span class="afx-bf b${idx + 1}">
        <svg viewBox="0 0 36 28" aria-hidden="true">
          <ellipse class="bf-w l" cx="11" cy="12" rx="9" ry="7" fill="${c1}"/>
          <ellipse class="bf-w l" cx="12" cy="20" rx="6" ry="5" fill="${c2}"/>
          <ellipse class="bf-w r" cx="25" cy="12" rx="9" ry="7" fill="${c1}"/>
          <ellipse class="bf-w r" cx="24" cy="20" rx="6" ry="5" fill="${c2}"/>
          <rect x="16.7" y="7" width="2.6" height="15" rx="1.3" fill="#6D4C2D"/>
        </svg>
      </span>`).join("");
    return `<div class="ambient-fx afx-butterfly" aria-hidden="true">${items}</div>`;
  }
  if (id === "rainbow") {
    return `<div class="ambient-fx afx-rainbow" aria-hidden="true">
      <div class="afx-rb-arc"></div>
      <span class="afx-rb-spark s1">✦</span><span class="afx-rb-spark s2">✦</span><span class="afx-rb-spark s3">✦</span>
    </div>`;
  }
  if (id === "firefly") {
    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<span class="afx-glow g${i}"></span>`).join("");
    return `<div class="ambient-fx afx-firefly" aria-hidden="true">${items}</div>`;
  }
  if (id === "meteor") {
    const items = [1, 2, 3, 4].map((i) => `<span class="afx-meteor m${i}"></span>`).join("");
    const stars = [1, 2, 3, 4, 5, 6].map((i) => `<span class="afx-twinkle t${i}">✦</span>`).join("");
    return `<div class="ambient-fx afx-meteor" aria-hidden="true">${items}${stars}</div>`;
  }
  return `<div class="ambient-fx afx-none" aria-hidden="true"></div>`;
}

function openOverlay(html) { $("#overlay-root").innerHTML = html; }
function closeOverlay() {
  if (typeof resetVoice === "function") resetVoice();
  if (typeof cleanupRouteSheet === "function") cleanupRouteSheet();
  if (typeof cleanupUltraReveal === "function") cleanupUltraReveal();
  rewardDraft = null;
  rewardIconPickIdx = -1;
  $("#overlay-root").innerHTML = "";
}

/* ------------------------------------------------ parent settings */
let settingsTab = "general";
let rewardDraft = null;
let rewardIconPickIdx = -1;

function ensureRewardDraft() {
  if (!rewardDraft) {
    rewardDraft = window.LuckyWheel && LuckyWheel.getRewards
      ? LuckyWheel.getRewards()
      : [];
  }
  return rewardDraft;
}

function rewardDraftSum() {
  return ensureRewardDraft().reduce((acc, it) => acc + (Math.max(0, Number(it.weight) || 0)), 0);
}

function renderGeneralSettingsTab() {
  const standalone = isStandaloneMode();
  const ava = typeof avatarArtSrc === "function" ? avatarArtSrc() : dinoArtSrc(displayStage(), state.ultraSkin);
  return `
    <div class="set-sec-title">宝宝与伙伴</div>
    <div class="set-card set-profile-card">
      <div class="set-profile-head">
        <span class="set-ava"><img src="${ava}" alt=""></span>
        <div class="set-profile-meta">
          <b>${esc(childName())} &amp; ${esc(dinoName())}</b>
          <span>修改后全站称呼会同步更新</span>
        </div>
        <button type="button" class="set-save-pill" data-action="save-names">保存</button>
      </div>
      <div class="set-name-grid">
        <label class="set-name-box">
          <span>👶 宝宝昵称</span>
          <input id="set-child-name" type="text" maxlength="12" value="${esc(childName())}" placeholder="${DEFAULT_STATE.name}" autocomplete="off">
        </label>
        <label class="set-name-box">
          <span>🦕 恐龙名字</span>
          <input id="set-dino-name" type="text" maxlength="12" value="${esc(dinoName())}" placeholder="${DEFAULT_STATE.dinoName}" autocomplete="off">
        </label>
      </div>
    </div>

    <div class="set-sec-title">声音与朗读</div>
    <div class="set-card">
      <div class="setting-row">
        <div class="s-ic tone-gold">${I.volume(18)}</div>
        <div class="s-txt"><b>音效与发音</b><span>答对 / 答错 / 翻页的互动提示音</span></div>
        <button type="button" class="switch ${state.sound ? "on" : ""}" data-action="toggle-sound" aria-label="音效开关"></button>
      </div>
      <div class="setting-row">
        <div class="s-ic tone-sky">${I.speaker(18)}</div>
        <div class="s-txt"><b>美音童声 Ana</b><span>${state.voice === "standard" ? "已关闭 · 当前为标准系统朗读" : "已开启 · 活泼自然的美音童声"}</span></div>
        <button type="button" class="switch ${state.voice !== "standard" ? "on" : ""}" data-action="toggle-voice" aria-label="美音童声开关"></button>
      </div>
    </div>

    <div class="set-sec-title">应用与数据</div>
    <div class="set-card">
      <div class="setting-row is-link" data-action="install-guide" role="button">
        <div class="s-ic tone-green">${I.share(18)}</div>
        <div class="s-txt"><b>安装到主屏幕</b><span>${standalone ? "已从主屏幕运行" : "全屏运行，像原生 App 一样"}</span></div>
        <span class="s-chev">${I.chevron(12)}</span>
      </div>
      <div class="setting-row is-link" data-action="reset-confirm" role="button">
        <div class="s-ic tone-danger">${I.refresh(18)}</div>
        <div class="s-txt"><b class="is-danger">清空学习数据</b><span>星星、成长值与闯关进度全部归零</span></div>
        <span class="s-chev">${I.chevron(12)}</span>
      </div>
    </div>

    <div class="set-foot-ver">DinoGo · 恐龙英语 · 离线可用</div>`;
}

function renderRewardsSettingsTab() {
  const list = ensureRewardDraft();
  const sum = rewardDraftSum();
  const diff = 100 - sum;
  const statusCls = sum === 100 ? "is-ok" : (sum < 100 ? "is-low" : "is-over");
  const statusText = sum === 100
    ? `总比重 100% ✓`
    : sum < 100
      ? `总比重 ${sum}% · 还差 ${diff}%`
      : `总比重 ${sum}% · 超出 ${-diff}%`;
  const icons = (window.LuckyWheel && LuckyWheel.REWARD_ICONS) || ["🎁", "📚", "📺", "🦕", "🍪", "🧩", "🌙", "🚲", "🎨", "🧸", "🌳", "📖", "🍦", "⭐"];
  const palette = (window.LuckyWheel && LuckyWheel.WHEEL_PALETTE) || [{ color: "#CFE9C8" }];

  const rows = list.map((item, i) => {
    const bg = item.color || palette[i % palette.length].color;
    const showPicker = rewardIconPickIdx === i;
    const pickerHtml = showPicker ? `<div class="rw-icon-picker">${icons.map((ic) =>
      `<button type="button" class="rw-ico-opt${ic === item.icon ? " on" : ""}" data-action="rw-icon-pick" data-idx="${i}" data-icon="${ic}">${ic}</button>`
    ).join("")}</div>` : "";
    return `<div class="rw-item">
      <div class="rw-item-main">
        <button type="button" class="rw-ico" style="background:${bg}" data-action="rw-icon-toggle" data-idx="${i}" aria-label="更换图标">${item.icon || "🎁"}</button>
        <input class="rw-name" type="text" maxlength="16" value="${esc(item.label)}" data-rw-label="${i}" placeholder="输入奖励名称" autocomplete="off">
        <div class="rw-stepper" aria-label="比重调节">
          <button type="button" class="rw-step-btn" data-action="rw-step" data-idx="${i}" data-delta="-1" aria-label="减少比重"${item.weight <= 1 ? " disabled" : ""}>−</button>
          <span class="rw-step-val num">${item.weight}%</span>
          <button type="button" class="rw-step-btn" data-action="rw-step" data-idx="${i}" data-delta="1" aria-label="增加比重"${item.weight >= 99 ? " disabled" : ""}>+</button>
        </div>
        <button type="button" class="rw-del" data-action="rw-del" data-idx="${i}" aria-label="删除奖励"${list.length <= 2 ? " disabled" : ""}>${I.close(12)}</button>
      </div>
      ${pickerHtml}
    </div>`;
  }).join("");

  return `
    <div class="rw-summary ${statusCls}">
      <div class="rw-sum-top">
        <span class="rw-sum-badge">${statusText}</span>
        <div class="rw-sum-ops">
          <button type="button" class="rw-mini-btn" data-action="rw-add">＋ 新增</button>
          <button type="button" class="rw-mini-btn ghost" data-action="rw-reset">恢复默认</button>
        </div>
      </div>
      <div class="rw-sum-bar"><i style="width:${Math.min(100, sum)}%"></i></div>
    </div>

    <div class="rw-list">${rows}</div>

    <div class="rw-footer">
      ${sum !== 100 ? `<button type="button" class="btn ghost rw-balance-btn" data-action="rw-balance">一键配平到 100%</button>` : ""}
      <button type="button" class="btn rw-save-btn" data-action="rw-save"${sum !== 100 ? " disabled" : ""}>${sum === 100 ? "保存转盘配置" : `总比重需满 100%（当前 ${sum}%）`}</button>
    </div>`;
}

function openSettings(opts) {
  if (opts && opts.tab) settingsTab = opts.tab;
  const keepScroll = Boolean(opts && opts.keepScroll);
  if (settingsTab === "rewards") ensureRewardDraft();

  const subText = settingsTab === "rewards" ? "自定义转盘奖品与中奖比重，总和需为 100%" : "管理宝宝档案、声音朗读与应用数据";
  const bodyHtml = settingsTab === "rewards" ? renderRewardsSettingsTab() : renderGeneralSettingsTab();
  const currentSheet = $(".settings-sheet");

  /* 设置页内刷新只更新内容，保留原抽屉，避免重复触发 sheetUp 入场动画 */
  if (currentSheet) {
    const scrollTop = keepScroll ? currentSheet.scrollTop : 0;
    const sub = currentSheet.querySelector(".sheet-sub");
    if (sub) sub.textContent = subText;
    currentSheet.querySelectorAll(".set-seg-btn").forEach((btn) => {
      const active = btn.dataset.tab === settingsTab;
      btn.classList.toggle("on", active);
      btn.setAttribute("aria-selected", String(active));
    });
    const body = currentSheet.querySelector(".set-body");
    if (body) body.innerHTML = bodyHtml;
    currentSheet.scrollTop = scrollTop;
    return;
  }

  openOverlay(`<div class="overlay">
    <div class="sheet settings-sheet">
      <div class="grab"></div>
      <div class="set-head">
        <div>
          <h2>家长设置</h2>
          <div class="sheet-sub">${subText}</div>
        </div>
        <button type="button" class="set-close" data-action="close-overlay" aria-label="关闭设置">${I.close(16)}</button>
      </div>
      <div class="set-seg" role="tablist">
        <button type="button" class="set-seg-btn${settingsTab === "general" ? " on" : ""}" data-action="settings-tab" data-tab="general" role="tab" aria-selected="${settingsTab === "general"}">常规设置</button>
        <button type="button" class="set-seg-btn${settingsTab === "rewards" ? " on" : ""}" data-action="settings-tab" data-tab="rewards" role="tab" aria-selected="${settingsTab === "rewards"}">转盘奖励</button>
      </div>
      <div class="set-body">${bodyHtml}</div>
    </div>
  </div>`);
}

/* 家长设置 · 转盘奖励草稿操作 */
const SettingsRewards = {
  setLabel(idx, val) {
    const list = ensureRewardDraft();
    if (!list[idx]) return;
    list[idx].label = String(val || "").slice(0, 16);
    list[idx].short = list[idx].label.trim().slice(0, 4);
  },
  step(idx, delta) {
    const list = ensureRewardDraft();
    if (!list[idx]) return;
    const next = clamp((Number(list[idx].weight) || 1) + delta, 1, 99);
    if (next === list[idx].weight) return;
    list[idx].weight = next;
    sfx("tap");
    openSettings({ tab: "rewards", keepScroll: true });
  },
  toggleIcon(idx) {
    rewardIconPickIdx = rewardIconPickIdx === idx ? -1 : idx;
    sfx("tap");
    openSettings({ tab: "rewards", keepScroll: true });
  },
  pickIcon(idx, icon) {
    const list = ensureRewardDraft();
    if (list[idx]) list[idx].icon = icon;
    rewardIconPickIdx = -1;
    sfx("tap");
    openSettings({ tab: "rewards", keepScroll: true });
  },
  add() {
    const list = ensureRewardDraft();
    if (list.length >= 16) { toast("最多添加 16 项转盘奖励"); return; }
    const palette = (window.LuckyWheel && LuckyWheel.WHEEL_PALETTE) || [{ color: "#CFE9C8", ink: "#2F5B3A" }];
    const pal = palette[list.length % palette.length];
    const remain = Math.max(1, 100 - rewardDraftSum());
    list.push({
      id: `custom_${Date.now().toString(36)}`,
      label: "新奖励",
      short: "新奖励",
      color: pal.color,
      ink: pal.ink,
      weight: Math.min(10, remain),
      icon: "🎁",
    });
    sfx("tap");
    openSettings({ tab: "rewards", keepScroll: true });
    const sh = $(".settings-sheet");
    if (sh) sh.scrollTop = sh.scrollHeight;
  },
  remove(idx) {
    const list = ensureRewardDraft();
    if (list.length <= 2) { toast("至少保留 2 项转盘奖励"); return; }
    list.splice(idx, 1);
    if (rewardIconPickIdx === idx) rewardIconPickIdx = -1;
    else if (rewardIconPickIdx > idx) rewardIconPickIdx -= 1;
    sfx("tap");
    openSettings({ tab: "rewards", keepScroll: true });
  },
  balance() {
    const list = ensureRewardDraft();
    if (!list.length) return;
    const sum = rewardDraftSum();
    if (sum === 100) return;
    /* 按当前相对比例把总比重配平到精确 100%（每项至少 1%） */
    const baseTotal = sum > 0 ? sum : list.length;
    const raw = list.map((it) => Math.max(1, Math.floor(((it.weight || 1) / baseTotal) * 100)));
    let cur = raw.reduce((a, b) => a + b, 0);
    let i = 0;
    while (cur < 100) { raw[i % raw.length] += 1; cur += 1; i += 1; }
    i = 0;
    while (cur > 100) {
      const idx = i % raw.length;
      if (raw[idx] > 1) { raw[idx] -= 1; cur -= 1; }
      i += 1;
    }
    list.forEach((it, idx) => { it.weight = raw[idx]; });
    sfx("tap");
    openSettings({ tab: "rewards", keepScroll: true });
    toast("已按比例配平到 100%");
  },
  reset() {
    if (window.LuckyWheel && LuckyWheel.resetRewards) LuckyWheel.resetRewards();
    rewardDraft = window.LuckyWheel && LuckyWheel.getDefaultRewards ? LuckyWheel.getDefaultRewards() : [];
    rewardIconPickIdx = -1;
    sfx("tap");
    openSettings({ tab: "rewards", keepScroll: true });
    toast("已恢复默认 12 项转盘奖励");
  },
  save() {
    if (!window.LuckyWheel || !LuckyWheel.saveRewards) return;
    const res = LuckyWheel.saveRewards(ensureRewardDraft());
    if (!res.ok) { toast(res.msg); return; }
    rewardDraft = LuckyWheel.getRewards();
    rewardIconPickIdx = -1;
    sfx("coin");
    openSettings({ tab: "rewards", keepScroll: true });
    toast(res.msg);
  },
};

function openInstallGuide() {
  const ios = isIOSDevice();
  openOverlay(`<div class="overlay">
    <div class="sheet">
      <div class="grab"></div>
      <h2>把 DinoGo 装到主屏幕</h2>
      <div class="sheet-sub">添加后会以全屏方式运行；通过 HTTPS 访问时还支持离线打开。</div>
      ${ios ? `
        <div class="install-step"><span class="n">1</span><p>用 <b>Safari</b> 打开本页（需要是本机或局域网地址，不能是本地文件）。</p></div>
        <div class="install-step"><span class="n">2</span><p>点击底部工具栏的 <b>分享</b> 按钮。</p></div>
        <div class="install-step"><span class="n">3</span><p>向上滑动，选择 <b>添加到主屏幕</b>，再点右上角「添加」。</p></div>
        <div class="install-step"><span class="n">4</span><p>回到主屏幕，点击 DinoGo 图标即可全屏进入。</p></div>
      ` : `
        <div class="install-step"><span class="n">1</span><p>在 Chrome / Edge 中通过 <b>http 或 https</b> 打开本页。</p></div>
        <div class="install-step"><span class="n">2</span><p>点击地址栏右侧的 <b>安装</b> 图标，或菜单里的「安装应用」。</p></div>
        <div class="install-step"><span class="n">3</span><p>安装后可从桌面独立打开，并离线使用。</p></div>
      `}
      <div class="install-note">提示：直接双击本地 HTML 文件时，Safari 不会显示「添加到主屏幕」。请用项目里的 <b>start-ios.ps1</b> 启动本地服务，再用 iPad 访问电脑的局域网地址。局域网 HTTP 下不会启用离线缓存；需要离线请用单文件版，或部署到 HTTPS。</div>
      <div class="sheet-actions"><button class="btn" data-action="close-overlay">知道了</button></div>
    </div>
  </div>`);
}
function openResetConfirm() {
  openOverlay(`<div class="overlay dialog-wrap">
    <div class="dialog">
      <div class="d-ico">${I.refresh(24, "#B4811C")}</div>
      <h3>重置演示进度？</h3>
      <p>成长值、星星、背景和图鉴都会回到初始状态。此操作无法撤销。</p>
      <div class="d-actions">
        <button class="btn ghost" data-action="close-overlay">取消</button>
        <button class="btn" data-action="confirm-reset" style="background:linear-gradient(180deg,#F0796A,#D95848);box-shadow:0 0.3125rem 0 #B84435">确认重置</button>
      </div>
    </div>
  </div>`);
}

/* ------------------------------------------------ toast */
function toast(msg) {
  const root = $("#toast-root");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  root.appendChild(el);
  while (root.children.length > 3) root.removeChild(root.firstChild);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 260); }, 2100);
}

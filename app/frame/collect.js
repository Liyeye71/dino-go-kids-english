/* ============================================================
   DinoGo · 恐龙英语 — 收藏（collect）
   底部 Tab 4：背景 / 图鉴，含背景购买与切换
   ============================================================ */

let collectTab = "bg";
let pendingBuy = null;
let pendingBuyFx = null;
const COLLECT_PREVIEW_LIMIT = 4;
const collectExpanded = { bg: false, fx: false, super: false, ultra: false };

/* 收藏/图鉴排序：使用中 → 已拥有 → 未解锁（同优先级保持原有顺序） */
function sortCollectItems(list, getMeta) {
  return list
    .map((item, idx) => {
      const { using, owned } = getMeta(item);
      const rank = using ? 0 : owned ? 1 : 2;
      return { item, idx, rank };
    })
    .sort((a, b) => (a.rank - b.rank) || (a.idx - b.idx))
    .map((x) => x.item);
}

/* 超过 4 项时默认展示前 4 项，底部附带可切换的收缩展示栏 */
function renderCollapsibleGrid(secKey, items, renderItem, gridClass, unitLabel = "项") {
  const expanded = Boolean(collectExpanded[secKey]);
  const hasMore = items.length > COLLECT_PREVIEW_LIMIT;
  const shown = hasMore && !expanded ? items.slice(0, COLLECT_PREVIEW_LIMIT) : items;
  const rest = items.length - COLLECT_PREVIEW_LIMIT;
  const toggleBtn = hasMore
    ? `<button type="button" class="collect-more-btn${expanded ? " is-open" : ""}" data-action="toggle-collect-sec" data-sec="${secKey}" aria-expanded="${expanded}">
        <span>${expanded ? "收起多余项目" : `展开更多（还有 ${rest} ${unitLabel}）`}</span>
        <span class="cmb-arr" aria-hidden="true">${expanded ? "▴" : "▾"}</span>
      </button>`
    : "";
  return `<div class="${gridClass}">${shown.map(renderItem).join("")}</div>${toggleBtn}`;
}

/* 当前展示的恐龙形态名称（用于收藏页预览区右下角铭牌） */
function currentLookName() {
  const curLook = displayStage();
  if (curLook === "ultra" && typeof ultraFormMeta === "function") return ultraFormMeta(state.ultraSkin).name;
  if (curLook === "super" && typeof superFormMeta === "function") return superFormMeta(state.superSkin).name;
  return stageMeta(curLook).name;
}

/* 换装/点击预览恐龙时的 Q 弹变身动效与星星粒子反馈 */
function triggerCollectDinoPop(withSparks = true) {
  requestAnimationFrame(() => {
    const preview = $(".collect-preview");
    const el = preview && preview.querySelector(".dino");
    if (!el) return;
    el.classList.remove("is-pop");
    void el.offsetWidth;
    el.classList.add("is-pop");
    setTimeout(() => { if (el.isConnected) el.classList.remove("is-pop"); }, 520);
    if (withSparks && preview) {
      const syms = ["✨", "⭐", "💛", "🌟"];
      syms.forEach((sym, i) => {
        const sp = document.createElement("span");
        sp.className = "collect-pop-spark";
        sp.textContent = sym;
        sp.style.setProperty("--sx", `${(i - 1.5) * 34}px`);
        sp.style.animationDelay = `${i * 45}ms`;
        preview.appendChild(sp);
        setTimeout(() => { if (sp.isConnected) sp.remove(); }, 760);
      });
    }
  });
}

function pokeCollectDino() {
  sfx("star");
  triggerCollectDinoPop(true);
}

/* 切换恐龙造型后重绘，同时保持下方列表滚动位置不跳动并触发变身弹跳 */
function renderCollectKeepScrollAndPop() {
  const sc = $(".collect-scroll") || $(".scroll");
  const prevTop = sc ? sc.scrollTop : 0;
  render();
  const nextSc = $(".collect-scroll") || $(".scroll");
  if (nextSc) nextSc.scrollTop = prevTop;
  triggerCollectDinoPop();
}

/* ------------------------------------------------ collect */
function screenCollect() {
  const curLook = displayStage();
  const dinoCls = curLook === "ultra" ? "ultra" : "";
  const stars = starBalance();
  const fxOwned = Array.isArray(state.fxOwned) ? state.fxOwned : ["none"];
  const curFx = state.fx || "none";
  const ownedBgCount = BACKGROUNDS.filter((bg) => state.bgOwned.includes(bg.id) || state.bg === bg.id).length;
  const ownedFxCount = AMBIENT_FX.filter((fx) => fxOwned.includes(fx.id) || curFx === fx.id || fx.price === 0).length;
  const purchasableBgCount = BACKGROUNDS.filter((bg) => bg.price > 0 && stars >= bg.price && !state.bgOwned.includes(bg.id) && state.bg !== bg.id).length;
  const purchasableFxCount = AMBIENT_FX.filter((fx) => fx.price > 0 && stars >= fx.price && !fxOwned.includes(fx.id) && curFx !== fx.id).length;
  const purchasableTotal = purchasableBgCount + purchasableFxCount;
  const tabs = `<div class="collect-tabs" role="tablist">
    <button type="button" class="tab ${collectTab === "bg" ? "on" : ""}" data-action="collect-tab" data-tab="bg" role="tab" aria-selected="${collectTab === "bg"}"><span class="tab-em" aria-hidden="true">🎨</span><span>场景 · 氛围</span>${purchasableTotal ? `<span class="tb">${purchasableTotal}</span>` : ""}</button>
    <button type="button" class="tab ${collectTab === "dex" ? "on" : ""}" data-action="collect-tab" data-tab="dex" role="tab" aria-selected="${collectTab === "dex"}"><span class="tab-em" aria-hidden="true">🦖</span><span>恐龙图鉴</span></button>
  </div>`;
  let panel = "";
  if (collectTab === "bg") {
    const sortedBgs = sortCollectItems(BACKGROUNDS, (bg) => ({
      using: state.bg === bg.id,
      owned: state.bgOwned.includes(bg.id) || state.bg === bg.id,
    }));
    const bgSection = renderCollapsibleGrid("bg", sortedBgs, (bg) => {
      const owned = state.bgOwned.includes(bg.id) || state.bg === bg.id;
      const using = state.bg === bg.id;
      const price = using ? `<span class="price owned">使用中</span>` : owned ? `<span class="price owned">已拥有</span>` : `<span class="price">${star(13)}${bg.price}</span>`;
      return `<button class="bg-item ${using ? "using" : ""}" data-action="${owned ? "equip-bg" : "buy-bg"}" data-id="${bg.id}">
        <div class="bg-thumb ${bg.cls}"></div>
        <div class="bg-info"><b>${bg.name}</b><span>${bg.sub}</span>${price}</div>
        ${using ? `<span class="check-ico">${I.check(12)}</span>` : `<span class="bg-act${owned ? "" : " is-lock"}">${owned ? I.arrow(12) : I.lock(12)}</span>`}
      </button>`;
    }, "bg-grid", "款");
    const sortedFxs = sortCollectItems(AMBIENT_FX, (fx) => ({
      using: curFx === fx.id,
      owned: fxOwned.includes(fx.id) || curFx === fx.id || fx.price === 0,
    }));
    const fxSection = renderCollapsibleGrid("fx", sortedFxs, (fx) => {
      const owned = fxOwned.includes(fx.id) || curFx === fx.id || fx.price === 0;
      const using = curFx === fx.id;
      const price = using ? `<span class="price owned">使用中</span>` : owned ? `<span class="price owned">已拥有</span>` : `<span class="price">${star(13)}${fx.price}</span>`;
      return `<button class="bg-item fx-item ${using ? "using" : ""}" data-action="${owned ? "equip-fx" : "buy-fx"}" data-id="${fx.id}">
        <div class="bg-thumb fx-thumb fx-${fx.id}" aria-hidden="true"><span>${fx.icon}</span></div>
        <div class="bg-info"><b>${fx.name}</b><span>${fx.sub}</span>${price}</div>
        ${using ? `<span class="check-ico">${I.check(12)}</span>` : `<span class="bg-act${owned ? "" : " is-lock"}">${owned ? I.arrow(12) : I.lock(12)}</span>`}
      </button>`;
    }, "bg-grid fx-grid", "款");
    panel = `<div class="collect-sec-head"><b>乐园背景</b><span>已拥有 ${ownedBgCount}/${BACKGROUNDS.length} 款 · 绘本场景自由切换</span></div>
      ${bgSection}
      <div class="collect-sec-head"><b>氛围特效</b><span>已拥有 ${ownedFxCount}/${AMBIENT_FX.length} 款 · 可叠加任意背景</span></div>
      ${fxSection}`;
  } else {
    panel = `<div class="collect-dex">${dexBody()}</div>`;
  }
  return `<section class="screen has-tab collect-screen" data-screen="collect">
    <div class="collect-top">
      <div class="collect-head">
        <div class="t"><h1>我的收藏</h1><p>自由搭配恐龙形象、绘本背景与氛围特效</p></div>${starPill()}
      </div>
      <div class="collect-preview ${bgClass(state.bg)}">
        ${skyFx()}
        ${ambientFxLayer()}
        <div class="wearing">${I.check(9, "#2E8B57")} 今日造型</div>
        <button type="button" class="dino ${dinoCls}" data-action="poke-collect-dino" aria-label="和小恐龙互动">${dino(curLook)}</button>
        <div class="pet">${I.crownMini(12, "#C98B25")} ${esc(dinoName())} · ${esc(currentLookName())} · LV.${stageIndex(state.stage) + 1}</div>
      </div>
      ${tabs}
    </div>
    <div class="scroll collect-scroll">
      ${panel}
    </div>
    ${tabbar("collect")}
  </section>`;
}


function openBuyBg(id) {
  const bg = bgMeta(id);
  if (!bg || bg.price === 0) return;
  if (starBalance() < bg.price) { toast("星星不够啦，再去闯一关吧"); return; }
  pendingBuy = id;
  openOverlay(`<div class="overlay dialog-wrap">
    <div class="dialog">
      <div class="bg-thumb ${bg.cls}" style="width:100%;height:6rem;border-radius:1rem"></div>
      <h3>解锁「${bg.name}」？</h3>
      <p>将花费 ${bg.price} 星星，解锁后会立即应用到恐龙乐园和收藏页。</p>
      <div class="d-actions">
        <button class="btn ghost" data-action="close-overlay">再想想</button>
        <button class="btn" data-action="confirm-buy">花 ${bg.price} 星星解锁</button>
      </div>
    </div>
  </div>`);
}
function confirmBuy() {
  if (!pendingBuy) return;
  const bg = bgMeta(pendingBuy);
  if (state.bgOwned.includes(bg.id)) { state.bg = bg.id; pendingBuy = null; closeOverlay(); render(); return; }
  if (starBalance() < bg.price) { toast("星星不够啦"); return; }
  state.stars = starBalance() - bg.price;
  state.bgOwned.push(bg.id);
  state.bg = bg.id;
  sfx("coin");
  toast(`已解锁「${bg.name}」背景`);
  pendingBuy = null;
  closeOverlay();
  save();
  render();
}
function equipBg(id) {
  if (!state.bgOwned.includes(id)) return;
  if (state.bg === id) return;
  state.bg = id;
  sfx("tap");
  save();
  /* 原地更新预览区与卡片选中态，不重建整页 DOM，避免恐龙与天空动画重置 */
  const preview = $(".collect-preview");
  const grid = $(".bg-grid");
  if (preview && grid) {
    BACKGROUNDS.forEach((b) => preview.classList.remove(`bg-${b.cls}`));
    preview.classList.add(bgClass(id));
    grid.querySelectorAll(".bg-item[data-id]").forEach((item) => {
      const itemId = item.dataset.id;
      const owned = state.bgOwned.includes(itemId) || state.bg === itemId;
      if (!owned) return;
      const using = state.bg === itemId;
      item.classList.toggle("using", using);
      const priceEl = item.querySelector(".price");
      if (priceEl) {
        priceEl.className = "price owned";
        priceEl.textContent = using ? "使用中" : "已拥有";
      }
      const oldIco = item.querySelector(".check-ico, .bg-act, .action");
      if (oldIco) {
        oldIco.outerHTML = using
          ? `<span class="check-ico">${I.check(12)}</span>`
          : `<span class="bg-act">${I.arrow(12)}</span>`;
      }
    });
    triggerCollectDinoPop();
  } else {
    render();
  }
  toast(`场景已切换为「${bgMeta(id).name}」`);
}

/* ------------------------------------------------ ambient fx */
function openBuyFx(id) {
  const fx = fxMeta(id);
  if (!fx || fx.price === 0) return;
  if (starBalance() < fx.price) { toast("星星不够啦，再去闯一关吧"); return; }
  pendingBuyFx = id;
  openOverlay(`<div class="overlay dialog-wrap">
    <div class="dialog">
      <div class="bg-thumb fx-thumb fx-${fx.id}" style="width:100%;height:5.5rem;border-radius:1rem;font-size:2.4rem"><span>${fx.icon}</span></div>
      <h3>解锁「${fx.name}」氛围？</h3>
      <p>将花费 ${fx.price} 星星，解锁后可叠加在任意背景上，首页与收藏页同步生效。</p>
      <div class="d-actions">
        <button class="btn ghost" data-action="close-overlay">再想想</button>
        <button class="btn" data-action="confirm-buy-fx">花 ${fx.price} 星星解锁</button>
      </div>
    </div>
  </div>`);
}
function confirmBuyFx() {
  if (!pendingBuyFx) return;
  const fx = fxMeta(pendingBuyFx);
  if (!Array.isArray(state.fxOwned)) state.fxOwned = ["none"];
  if (state.fxOwned.includes(fx.id)) { state.fx = fx.id; pendingBuyFx = null; closeOverlay(); render(); return; }
  if (starBalance() < fx.price) { toast("星星不够啦"); return; }
  state.stars = starBalance() - fx.price;
  state.fxOwned.push(fx.id);
  state.fx = fx.id;
  sfx("coin");
  toast(`已解锁「${fx.name}」氛围特效`);
  pendingBuyFx = null;
  closeOverlay();
  save();
  render();
}
function equipFx(id) {
  const fxOwned = Array.isArray(state.fxOwned) ? state.fxOwned : ["none"];
  const fx = fxMeta(id);
  if (fx.price > 0 && !fxOwned.includes(id)) return;
  if ((state.fx || "none") === id) return;
  state.fx = id;
  sfx("tap");
  save();
  /* 原地替换预览区氛围层与卡片选中态，不重建整页 DOM */
  const preview = $(".collect-preview");
  const grid = $(".fx-grid");
  if (preview && grid) {
    const oldLayer = preview.querySelector(".ambient-fx");
    if (oldLayer) oldLayer.outerHTML = ambientFxLayer(id);
    else preview.insertAdjacentHTML("afterbegin", ambientFxLayer(id));
    grid.querySelectorAll(".fx-item[data-id]").forEach((item) => {
      const itemId = item.dataset.id;
      const itemMeta = fxMeta(itemId);
      const owned = fxOwned.includes(itemId) || state.fx === itemId || itemMeta.price === 0;
      if (!owned) return;
      const using = state.fx === itemId;
      item.classList.toggle("using", using);
      const priceEl = item.querySelector(".price");
      if (priceEl) {
        priceEl.className = "price owned";
        priceEl.textContent = using ? "使用中" : "已拥有";
      }
      const oldIco = item.querySelector(".check-ico, .bg-act, .action");
      if (oldIco) {
        oldIco.outerHTML = using
          ? `<span class="check-ico">${I.check(12)}</span>`
          : `<span class="bg-act">${I.arrow(12)}</span>`;
      }
    });
    triggerCollectDinoPop();
  } else {
    render();
  }
  toast(id === "none" ? "已关闭氛围特效" : `氛围已切换为「${fx.name}」`);
}

/* ------------------------------------------------ ultra exchange */
let pendingSuperId = "";
let pendingUltraId = "";
let ultraRevealTimer = null;

function cleanupUltraReveal() {
  if (ultraRevealTimer) {
    clearTimeout(ultraRevealTimer);
    ultraRevealTimer = null;
  }
}

function revealUltraPackNow() {
  cleanupUltraReveal();
  const stage = $(".ultra-pack-stage");
  if (!stage || !stage.isConnected || stage.classList.contains("is-opened")) return;
  stage.classList.remove("is-shaking");
  stage.classList.add("is-opened");
  sfx("ultra-unlock");
}

function openUltraReveal(id, rewards) {
  cleanupUltraReveal();
  const meta = ultraFormMeta(id);
  const giftText = Array.isArray(rewards) && rewards.length ? rewards.join("、") : "";
  const confettiPieces = renderConfetti(30, "result");
  openOverlay(`<div class="overlay ultra-pack-overlay">
    <div class="ultra-pack-stage is-shaking" role="dialog" aria-modal="true" aria-label="究极体解锁">
      <div class="up-rays" aria-hidden="true"></div>
      <div class="confetti up-confetti">${confettiPieces}</div>
      <div class="up-flash" aria-hidden="true"></div>

      <button type="button" class="up-capsule-wrap" data-action="open-ultra-pack" aria-label="点击开启究极体胶囊">
        <div class="up-capsule-glow" aria-hidden="true"></div>
        <svg class="up-capsule-svg" viewBox="0 0 180 180" aria-hidden="true">
          <defs>
            <linearGradient id="upCapTop" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#FFE680"/>
              <stop offset="55%" stop-color="#F5A628"/>
              <stop offset="100%" stop-color="#D9731A"/>
            </linearGradient>
            <linearGradient id="upCapBot" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#6B4FD6"/>
              <stop offset="100%" stop-color="#3C2A8A"/>
            </linearGradient>
          </defs>
          <circle cx="90" cy="90" r="70" fill="url(#upCapBot)" stroke="#FFF4C2" stroke-width="6"/>
          <path d="M20 90 A70 70 0 0 1 160 90 Z" fill="url(#upCapTop)" stroke="#FFF4C2" stroke-width="6"/>
          <rect x="18" y="83" width="144" height="14" rx="7" fill="#3B2667" stroke="#FFF4C2" stroke-width="4"/>
          <circle cx="90" cy="90" r="21" fill="#FFFDF5" stroke="#3B2667" stroke-width="6"/>
          <circle cx="90" cy="90" r="10" fill="#FFD045"/>
          <path d="M56 44 Q74 32 96 36" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="6" stroke-linecap="round"/>
        </svg>
        <div class="up-capsule-hint">能量充能中 · 轻点立即开启</div>
      </button>

      <div class="up-reveal">
        <div class="up-badge">${I.crownMini(14, "#6B3C04")} 究极体解锁！</div>
        <div class="up-hero">
          <div class="up-halo" aria-hidden="true"></div>
          <div class="up-dino">${dino("ultra", { skin: id })}</div>
        </div>
        <h2 class="up-name">${esc(meta.name)}</h2>
        <p class="up-sub">${esc(meta.sub)}</p>
        ${giftText ? `<div class="up-gift">🎁 图鉴集齐 · 解锁「${esc(giftText)}」背景</div>` : ""}
        <button type="button" class="btn up-cta" data-action="close-overlay">立即出战 ▶</button>
      </div>
    </div>
  </div>`);
  sfx("coin");
  ultraRevealTimer = setTimeout(() => {
    ultraRevealTimer = null;
    revealUltraPackNow();
  }, 1150);
}

function openBuySuper(id) {
  const key = normalizeSuperId(id);
  const meta = superFormMeta(key);
  if (superSkinOwned(key)) { equipSuper(key); return; }
  if (!superExchangeOpen()) { toast(`成长值达到 ${SUPER_MIN} 后开放完全体兑换`); return; }
  if (starBalance() < SUPER_PRICE) { toast("星星不够啦，再去闯一关吧"); return; }
  pendingSuperId = key;
  openOverlay(`<div class="overlay dialog-wrap">
    <div class="dialog">
      <div class="dlg-dino">${dino("super", { skin: key })}</div>
      <h3>兑换「${meta.name}」？</h3>
      <p>将花费 ${SUPER_PRICE} 星星，兑换后立即成为${esc(dinoName())}的新形象，并收录进完全体图鉴。</p>
      <div class="d-actions">
        <button class="btn ghost" data-action="close-overlay">再想想</button>
        <button class="btn" data-action="confirm-super">花 ${SUPER_PRICE} 星星兑换</button>
      </div>
    </div>
  </div>`);
}

function confirmBuySuper() {
  const key = pendingSuperId;
  if (!key) return;
  if (superSkinOwned(key)) { pendingSuperId = ""; closeOverlay(); equipSuper(key); return; }
  if (!superExchangeOpen()) { toast(`成长值达到 ${SUPER_MIN} 后开放完全体兑换`); return; }
  if (starBalance() < SUPER_PRICE) { toast("星星不够啦"); return; }
  state.stars = starBalance() - SUPER_PRICE;
  state.superOwned = [...new Set([...(state.superOwned || []), key])];
  state.dex = dexWithStagesUpTo(state.dex, "super");
  grantDexBgRewards(state);
  state.dinoLook = "super";
  state.superSkin = key;
  setSuperSkin(key);
  pendingSuperId = "";
  closeOverlay();
  sfx("evolve");
  toast(`已兑换「${superFormMeta(key).name}」`);
  save();
  render();
}

function equipSuper(id) {
  const key = normalizeSuperId(id);
  if (!superSkinOwned(key)) return;
  state.dinoLook = "super";
  state.superSkin = key;
  setSuperSkin(key);
  sfx("tap");
  toast(`已切换为「${superFormMeta(key).name}」`);
  save();
  renderCollectKeepScrollAndPop();
}

function openBuyUltra(id) {
  const key = normalizeUltraId(id);
  const meta = ultraFormMeta(key);
  if (ultraSkinOwned(key)) { equipUltra(key); return; }
  if (!ultraExchangeOpen()) { toast(`成长值达到 ${ULTRA_MIN} 后开放究极体兑换`); return; }
  if (starBalance() < ULTRA_PRICE) { toast("星星不够啦，再去闯一关吧"); return; }
  pendingUltraId = key;
  openOverlay(`<div class="overlay dialog-wrap">
    <div class="dialog">
      <div class="dlg-dino">${dino("ultra", { skin: key })}</div>
      <h3>兑换「${meta.name}」？</h3>
      <p>将花费 ${ULTRA_PRICE} 星星，兑换后立即成为${esc(dinoName())}的新形象，并收录进究极体图鉴。</p>
      <div class="d-actions">
        <button class="btn ghost" data-action="close-overlay">再想想</button>
        <button class="btn" data-action="confirm-ultra">花 ${ULTRA_PRICE} 星星兑换</button>
      </div>
    </div>
  </div>`);
}

function confirmBuyUltra() {
  const key = pendingUltraId;
  if (!key) return;
  if (ultraSkinOwned(key)) { pendingUltraId = ""; closeOverlay(); equipUltra(key); return; }
  if (!ultraExchangeOpen()) { toast(`成长值达到 ${ULTRA_MIN} 后开放究极体兑换`); return; }
  if (starBalance() < ULTRA_PRICE) { toast("星星不够啦"); return; }
  state.stars = starBalance() - ULTRA_PRICE;
  state.ultraOwned = [...new Set([...(state.ultraOwned || []), key])];
  /* 兑换任意究极体同时补齐所有前置图鉴收录，并补发对应的背景奖励 */
  state.dex = dexWithStagesUpTo(state.dex, "ultra");
  const rewards = grantDexBgRewards(state);
  state.stage = "ultra";
  state.dinoLook = "ultra";
  state.ultraSkin = key;
  setUltraSkin(key);
  pendingUltraId = "";
  save();
  render();
  openUltraReveal(key, rewards);
}

function equipStage(key) {
  if (!key || !STAGES.some((s) => s.key === key)) return;
  if (key === "ultra") {
    const skin = ultraSkinOwned(state.ultraSkin) ? state.ultraSkin : ((state.ultraOwned || [])[0] || "");
    if (!skin) { toast("先在图鉴里兑换一只究极体吧"); return; }
    equipUltra(skin);
    return;
  }
  if (!Array.isArray(state.dex) || !state.dex.includes(key)) return;
  if (displayStage() === key) { sfx("star"); triggerCollectDinoPop(true); return; }
  state.dinoLook = key;
  sfx("tap");
  toast(`已切换为「${stageMeta(key).name}」`);
  save();
  renderCollectKeepScrollAndPop();
}

function equipUltra(id) {
  const key = normalizeUltraId(id);
  if (!ultraSkinOwned(key)) return;
  state.stage = "ultra";
  state.dinoLook = "ultra";
  state.ultraSkin = key;
  setUltraSkin(key);
  sfx("tap");
  toast(`已切换为「${ultraFormMeta(key).name}」`);
  save();
  renderCollectKeepScrollAndPop();
}

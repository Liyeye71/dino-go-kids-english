/* ============================================================
   DinoGo · 恐龙英语 — 收藏（collect）
   底部 Tab 4：背景 / 图鉴，含背景购买与切换
   ============================================================ */

let collectTab = "bg";
let pendingBuy = null;

/* ------------------------------------------------ collect */
function screenCollect() {
  const curLook = displayStage();
  const dinoCls = curLook === "ultra" ? "ultra" : "";
  const stars = starBalance();
  const purchasableBgCount = BACKGROUNDS.filter((bg) => bg.price > 0 && stars >= bg.price && !state.bgOwned.includes(bg.id) && state.bg !== bg.id).length;
  const tabs = `<div class="collect-tabs">
    <button class="tab ${collectTab === "bg" ? "on" : ""}" data-action="collect-tab" data-tab="bg">背景${purchasableBgCount ? `<span class="tb">${purchasableBgCount}</span>` : ""}</button>
    <button class="tab ${collectTab === "dex" ? "on" : ""}" data-action="collect-tab" data-tab="dex">图鉴</button>
  </div>`;
  let panel = "";
  if (collectTab === "bg") {
    panel = `<div class="bg-grid">${BACKGROUNDS.map((bg) => {
      const owned = state.bgOwned.includes(bg.id) || state.bg === bg.id;
      const using = state.bg === bg.id;
      const price = using ? `<span class="price owned">使用中</span>` : owned ? `<span class="price owned">已拥有</span>` : `<span class="price">${star(13)}${bg.price}</span>`;
      return `<button class="bg-item ${using ? "using" : ""}" data-action="${owned ? "equip-bg" : "buy-bg"}" data-id="${bg.id}">
        <div class="bg-thumb ${bg.cls}"></div>
        <div class="bg-info"><b>${bg.name}</b><span>${bg.sub}</span>${price}</div>
        ${using ? `<span class="check-ico">${I.check(12)}</span>` : `<span class="action" style="width:1.625rem;height:1.625rem;border-radius:0.5625rem;background:${owned ? "#2E8B57" : "#F4EFE3"};color:${owned ? "#fff" : "#B4811C"};display:grid;place-items:center">${owned ? I.arrow(12) : I.lock(12)}</span>`}
      </button>`;
    }).join("")}</div>`;
  } else {
    panel = `<div class="collect-dex">${dexBody()}</div>`;
  }
  const head = collectTab === "dex"
    ? `<div class="t"><h1>恐龙图鉴</h1><p>每一次进化，都会被记录在这里</p></div><div class="dex-count"><b class="num">${state.dex.length}</b><span>/ ${STAGES.length}</span></div>`
    : `<div class="t"><h1>我的收藏</h1><p>用星星给恐龙乐园换个背景</p></div>${starPill()}`;
  return `<section class="screen has-tab" data-screen="collect">
    <div class="scroll">
      <div class="collect-head">
        ${head}
      </div>
      ${collectTab === "dex" ? "" : `<div class="collect-preview ${bgClass(state.bg)}">
        ${skyFx()}
        <div class="wearing">${I.check(9, "#2E8B57")} 今日造型</div>
        <div class="dino ${dinoCls}">${dino(curLook)}</div>
        <div class="pet">${I.crownMini(12, "#C98B25")} ${esc(dinoName())} · LV.${stageIndex(state.stage) + 1}</div>
      </div>`}
      ${tabs}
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
      const oldIco = item.querySelector(".check-ico, .action");
      if (oldIco) {
        oldIco.outerHTML = using
          ? `<span class="check-ico">${I.check(12)}</span>`
          : `<span class="action" style="width:1.625rem;height:1.625rem;border-radius:0.5625rem;background:#2E8B57;color:#fff;display:grid;place-items:center">${I.arrow(12)}</span>`;
      }
    });
  } else {
    render();
  }
  toast(`场景已切换为「${bgMeta(id).name}」`);
}

/* ------------------------------------------------ ultra exchange */
let pendingUltraId = 0;

function openBuyUltra(id) {
  const n = Number(id);
  const meta = ultraFormMeta(n);
  if (ultraSkinOwned(n)) { equipUltra(n); return; }
  if (!ultraExchangeOpen()) { toast(`成长值达到 ${ULTRA_MIN} 后开放究极体兑换`); return; }
  if (starBalance() < ULTRA_PRICE) { toast("星星不够啦，再去闯一关吧"); return; }
  pendingUltraId = n;
  openOverlay(`<div class="overlay dialog-wrap">
    <div class="dialog">
      <div class="dlg-dino">${dino("ultra", { skin: n })}</div>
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
  const n = pendingUltraId;
  if (!n) return;
  const meta = ultraFormMeta(n);
  if (ultraSkinOwned(n)) { pendingUltraId = 0; closeOverlay(); equipUltra(n); return; }
  if (!ultraExchangeOpen()) { toast(`成长值达到 ${ULTRA_MIN} 后开放究极体兑换`); return; }
  if (starBalance() < ULTRA_PRICE) { toast("星星不够啦"); return; }
  state.stars = starBalance() - ULTRA_PRICE;
  state.ultraOwned = [...new Set([...(state.ultraOwned || []), n])];
  /* 兑换任意究极体同时补齐所有前置图鉴收录，并补发对应的背景奖励 */
  state.dex = dexWithStagesUpTo(state.dex, "ultra");
  const rewards = grantDexBgRewards(state);
  const gift = rewards.length ? `，解锁「${rewards.join("」「")}」背景` : "";
  state.stage = "ultra";
  state.dinoLook = "ultra";
  state.ultraSkin = n;
  setUltraSkin(n);
  sfx("coin");
  toast(`已兑换「${meta.name}」${gift}`);
  pendingUltraId = 0;
  closeOverlay();
  save();
  render();
}

function equipStage(key) {
  if (!key || !STAGES.some((s) => s.key === key)) return;
  if (key === "ultra") {
    const skin = ultraSkinOwned(state.ultraSkin) ? state.ultraSkin : ((state.ultraOwned || [])[0] || 0);
    if (!skin) { toast("先在图鉴里兑换一只究极体吧"); return; }
    equipUltra(skin);
    return;
  }
  if (!Array.isArray(state.dex) || !state.dex.includes(key)) return;
  if (displayStage() === key) return;
  state.dinoLook = key;
  sfx("tap");
  toast(`已切换为「${stageMeta(key).name}」`);
  save();
  render();
}

function equipUltra(id) {
  const n = Number(id);
  if (!ultraSkinOwned(n)) return;
  state.stage = "ultra";
  state.dinoLook = "ultra";
  state.ultraSkin = n;
  setUltraSkin(n);
  sfx("tap");
  toast(`已切换为「${ultraFormMeta(n).name}」`);
  save();
  render();
}

/* ============================================================
   DinoGo · 恐龙英语 — 通用横向绘本长卷路线图抽屉（RouteSheet）
   - 纯配置驱动：按主题关卡数自动生成横向路线，零静态底图依赖
   - 三大主题差异化：
     1. animal（神奇动物园）：双频大起伏探险山路 + 泥土小径/极地冰桥 + 草原→密林→冰川渐变地貌
     2. school（上学了）：轻快跳房子台阶曲线 + 操场跑道/彩点路径 + 天空彩虹/笑脸太阳/校园操场
     3. travel（去旅行）：公路爬坡起飞弧线 + 火车枕木铁轨→蓝天航线 + 雪山远峰/海面波浪/纸飞机
   - 满星 5 ★ 展示金色徽章；当前关展示小恐龙主角头像；末关为 BOSS 关
   ============================================================ */

const ROUTE_STEP_GAP = 114;
const ROUTE_PAD_LEFT = 90;
const ROUTE_PAD_RIGHT = 118;
const ROUTE_SVG_H = 330;
const ROUTE_SAFE_MIN_Y = 128;
const ROUTE_SAFE_MAX_Y = 206;

/* 满星金色徽章 SVG（缎带 + 金质圆章 + 高光星芒） */
const GOLD_BADGE_SVG = `<svg class="rs-gold-badge" viewBox="0 0 40 40" fill="none" aria-hidden="true">
  <path d="M13 24 L9 37 L15.5 33.8 L19 37.5 L20 26 Z" fill="#E86A42" stroke="#9B3C1E" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M27 24 L31 37 L24.5 33.8 L21 37.5 L20 26 Z" fill="#F28157" stroke="#9B3C1E" stroke-width="1.6" stroke-linejoin="round"/>
  <circle cx="20" cy="17.5" r="12.5" fill="#FFCA3A" stroke="#B7750E" stroke-width="2"/>
  <circle cx="20" cy="17.5" r="9.2" fill="#FFE584" stroke="#FFF8D2" stroke-width="1.4"/>
  <path d="M20 11.2 L21.9 15.1 L26.2 15.7 L23.1 18.7 L23.8 23 L20 20.9 L16.2 23 L16.9 18.7 L13.8 15.7 L18.1 15.1 Z" fill="#D9820B"/>
  <circle cx="14.5" cy="11.5" r="1.4" fill="#FFFFFF" opacity="0.85"/>
</svg>`;

function routeViewportEl() {
  return document.querySelector(".rs-viewport");
}

function routeFocusLevel(level, smooth = false) {
  const viewport = routeViewportEl();
  if (!viewport) return;
  const selector = level ? `.rs-node[data-level="${level}"]` : ".rs-node.current, .rs-node.boss";
  const node = viewport.querySelector(selector) || viewport.querySelector(".rs-node");
  if (!node) return;
  const target = node.offsetLeft - viewport.clientWidth / 2;
  const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
  const left = Math.max(0, Math.min(maxScroll, target));
  if (smooth && typeof viewport.scrollTo === "function") {
    viewport.scrollTo({ left, behavior: "smooth" });
  } else {
    viewport.scrollLeft = left;
  }
}

/* 桌面端辅助：鼠标拖拽横滑 + 垂直滚轮转为横向滚动（用 AbortController 避免重复打开抽屉泄漏 window 监听） */
let _routeScrollAbort = null;
function cleanupRouteSheet() {
  if (_routeScrollAbort) {
    _routeScrollAbort.abort();
    _routeScrollAbort = null;
  }
}
function bindRouteScrollInteractions() {
  const viewport = routeViewportEl();
  if (!viewport || viewport.dataset.scrollBound) return;
  if (_routeScrollAbort) _routeScrollAbort.abort();
  _routeScrollAbort = new AbortController();
  const { signal } = _routeScrollAbort;
  viewport.dataset.scrollBound = "1";

  let dragging = false;
  let moved = false;
  let startX = 0;
  let startLeft = 0;

  viewport.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startLeft = viewport.scrollLeft;
    viewport.classList.add("is-dragging");
  }, { signal });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 5) moved = true;
    viewport.scrollLeft = startLeft - dx;
  }, { signal });

  window.addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false;
    viewport.classList.remove("is-dragging");
  }, { signal });

  viewport.addEventListener("click", (e) => {
    if (moved) {
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    }
  }, { capture: true, signal });

  viewport.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      viewport.scrollLeft += e.deltaY;
    }
  }, { passive: false, signal });
}

window.RouteSheetView = {
  focusCurrent(smooth = false) { routeFocusLevel(0, smooth); },
  focusLevel: routeFocusLevel,
};

/* ============================================================
   1. 路径曲折算法（各主题不同节奏，均限制在安全纵坐标带内）
   ============================================================ */
function buildRoutePoints(total, style) {
  const clampY = (y) => Math.round(Math.max(ROUTE_SAFE_MIN_Y, Math.min(ROUTE_SAFE_MAX_Y, y)));
  const hopPattern = [26, 6, -24, -4, 24, -14, -32, -6, 18, -16];

  return Array.from({ length: total }, (_, i) => {
    const x = ROUTE_PAD_LEFT + i * ROUTE_STEP_GAP;
    let y = 168;
    if (style === "school") {
      /* 轻快跳房子台阶：错落跳跃感 */
      y = 168 + hopPattern[i % hopPattern.length];
    } else if (style === "travel") {
      /* 公路爬坡 → 起飞翱翔 → 平稳降落 BOSS 站 */
      const t = total > 1 ? i / (total - 1) : 0;
      if (t < 0.45) {
        y = 194 - Math.sin(t * Math.PI * 2.2) * 14;
      } else if (t < 0.88) {
        const u = (t - 0.45) / 0.43;
        y = 192 - Math.sin(u * Math.PI * 0.85) * 60;
      } else {
        y = 156;
      }
    } else {
      /* animal / 默认：双频大起伏探险山路 */
      y = 168 + Math.sin(i * 0.76 - 0.4) * 32 + Math.cos(i * 1.48) * 10;
    }
    return { level: i + 1, x, y: clampY(y) };
  });
}

/* 构造平滑三次贝塞尔曲线路径 */
function buildSmoothPath(points) {
  if (!points.length) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const cx = ((p1.x + p2.x) / 2).toFixed(1);
    d += ` C ${cx} ${p1.y}, ${cx} ${p2.y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

/* 构造连绵柔和的绘本山丘路径 */
function buildHillsPath(width, baseY, amp, step, phase) {
  let d = `M 0 ${ROUTE_SVG_H} L 0 ${baseY}`;
  for (let x = 0; x < width + step; x += step) {
    const xMid = x + step / 2;
    const xEnd = x + step;
    const yPeak = baseY - amp * (0.55 + 0.45 * Math.sin(x * 0.012 + phase));
    d += ` Q ${xMid} ${yPeak.toFixed(1)} ${xEnd} ${baseY}`;
  }
  d += ` L ${width} ${ROUTE_SVG_H} Z`;
  return d;
}

/* 构造尖顶山峰/冰川轮廓 */
function buildPeaksPath(startX, endX, baseY, minH, maxH, step) {
  let d = `M ${startX} ${ROUTE_SVG_H} L ${startX} ${baseY}`;
  let idx = 0;
  for (let x = startX; x < endX; x += step) {
    const nextX = Math.min(endX, x + step);
    const midX = (x + nextX) / 2;
    const h = minH + ((idx * 37) % Math.max(1, maxH - minH));
    d += ` L ${midX.toFixed(1)} ${(baseY - h).toFixed(1)} L ${nextX.toFixed(1)} ${baseY}`;
    idx += 1;
  }
  d += ` L ${endX} ${ROUTE_SVG_H} Z`;
  return d;
}

/* ============================================================
   2. 背景地貌与天空氛围（各主题专属）
   ============================================================ */
function buildBackdropSvg(style, canvasW, rt, uid) {
  /* 通用天空云朵 */
  let cloudsSvg = "";
  for (let cx = 80; cx < canvasW - 40; cx += 235) {
    const cy = 30 + ((cx * 7) % 20);
    const sc = 0.76 + ((cx % 3) * 0.12);
    cloudsSvg += `<g transform="translate(${cx},${cy}) scale(${sc.toFixed(2)})" opacity="0.82">
      <ellipse cx="0" cy="6" rx="26" ry="10" fill="#FFFFFF"/>
      <circle cx="-10" cy="0" r="10" fill="#FFFFFF"/>
      <circle cx="4" cy="-3" r="13" fill="#FFFFFF"/>
      <circle cx="16" cy="2" r="9" fill="#FFFFFF"/>
    </g>`;
  }

  if (style === "school") {
    /* 校园主题：绘本彩虹 + 微笑小太阳 + 操场双层草坪 */
    const rbX = Math.round(canvasW * 0.44);
    const rainbow = `<g opacity="0.42">
      <path d="M ${rbX - 150} 170 A 150 130 0 0 1 ${rbX + 150} 170" fill="none" stroke="#FF9B85" stroke-width="10"/>
      <path d="M ${rbX - 140} 170 A 140 120 0 0 1 ${rbX + 140} 170" fill="none" stroke="#FFD670" stroke-width="10"/>
      <path d="M ${rbX - 130} 170 A 130 110 0 0 1 ${rbX + 130} 170" fill="none" stroke="#9EE09E" stroke-width="10"/>
      <path d="M ${rbX - 120} 170 A 120 100 0 0 1 ${rbX + 120} 170" fill="none" stroke="#9AD5F5" stroke-width="10"/>
    </g>`;
    const sun = `<g transform="translate(${canvasW - 92}, 48)">
      <circle cx="0" cy="0" r="22" fill="#FFE07D" opacity="0.4"/>
      <circle cx="0" cy="0" r="15" fill="#FFCE4F" stroke="#E5A229" stroke-width="1.8"/>
      <circle cx="-4.5" cy="-2" r="1.4" fill="#8C5912"/>
      <circle cx="4.5" cy="-2" r="1.4" fill="#8C5912"/>
      <path d="M -4 3.5 Q 0 7 4 3.5" fill="none" stroke="#8C5912" stroke-width="1.4" stroke-linecap="round"/>
    </g>`;
    const farHills = buildHillsPath(canvasW, 148, 30, 210, 0.8);
    const nearHills = buildHillsPath(canvasW, 198, 22, 170, 2.3);
    /* 操场淡白边线弧 */
    const fieldLines = `<path d="M 0 248 Q ${canvasW * 0.5} 234 ${canvasW} 248" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="12 10" opacity="0.55"/>`;
    return `${rainbow}${sun}${cloudsSvg}
      <path d="${farHills}" fill="${rt.hillFar}"/>
      <path d="${nearHills}" fill="${rt.hillNear}"/>
      <rect x="0" y="232" width="${canvasW}" height="${ROUTE_SVG_H - 232}" fill="${rt.ground}" opacity="0.72"/>
      ${fieldLines}`;
  }

  if (style === "travel") {
    /* 旅行主题：远方雪山峰 + 海面波浪带 + 纸飞机虚线轨迹 */
    const peaks = buildPeaksPath(0, Math.round(canvasW * 0.62), 165, 36, 74, 130);
    const farHills = buildHillsPath(canvasW, 178, 26, 170, 1.4);
    const seaStart = Math.round(canvasW * 0.46);
    const seaBand = `<g>
      <path d="M ${seaStart} 206 Q ${seaStart + 80} 194 ${seaStart + 160} 206 T ${canvasW} 206 L ${canvasW} ${ROUTE_SVG_H} L ${seaStart} ${ROUTE_SVG_H} Z" fill="#9BD7F5" opacity="0.88"/>
      <path d="M ${seaStart + 24} 236 q 18 -6 36 0 t 36 0 t 36 0" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
      <path d="M ${seaStart + 180} 260 q 18 -6 36 0 t 36 0 t 36 0" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity="0.65"/>
    </g>`;
    const planeX = Math.round(canvasW * 0.54);
    const paperPlane = `<g>
      <path d="M ${planeX - 90} 82 Q ${planeX - 45} 42 ${planeX - 4} 58" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-dasharray="5 6" opacity="0.85"/>
      <g transform="translate(${planeX}, 54) rotate(-14)">
        <path d="M -12 4 L 14 -4 L -4 10 Z" fill="#FFFFFF" stroke="#6B8BAE" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M -4 10 L -1 3 L 14 -4" fill="none" stroke="#9BB6D3" stroke-width="1.2"/>
      </g>
    </g>`;
    return `${cloudsSvg}${paperPlane}
      <path d="${peaks}" fill="#C7DFEC" opacity="0.85"/>
      <path d="${farHills}" fill="${rt.hillNear}"/>
      <rect x="0" y="226" width="${canvasW}" height="${ROUTE_SVG_H - 226}" fill="${rt.ground}" opacity="0.65"/>
      ${seaBand}`;
  }

  /* animal / 默认：草原 → 密林 → 极地海洋 三段渐进地貌 + 极地冰峰 */
  const biomeGradId = `rs-biome-${uid}`;
  const farHills = buildHillsPath(canvasW, 136, 40, 185, 0.3);
  const nearHills = buildHillsPath(canvasW, 190, 28, 150, 2.0);
  const polarStart = Math.round(canvasW * 0.68);
  const polarPeaks = buildPeaksPath(polarStart, canvasW, 186, 30, 62, 110);
  const sun = `<g transform="translate(150, 46)">
    <circle cx="0" cy="0" r="22" fill="#FFE694" opacity="0.45"/>
    <circle cx="0" cy="0" r="14" fill="#FFD35C"/>
  </g>`;

  return `<defs>
      <linearGradient id="${biomeGradId}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#D4E8B6"/>
        <stop offset="45%" stop-color="#A8CF92"/>
        <stop offset="72%" stop-color="#B9E1D6"/>
        <stop offset="100%" stop-color="#C8E8F8"/>
      </linearGradient>
    </defs>
    ${sun}${cloudsSvg}
    <path d="${farHills}" fill="url(#${biomeGradId})" opacity="0.78"/>
    <path d="${polarPeaks}" fill="#E6F5FC" opacity="0.9"/>
    <path d="${nearHills}" fill="url(#${biomeGradId})"/>
    <rect x="0" y="226" width="${canvasW}" height="${ROUTE_SVG_H - 226}" fill="url(#${biomeGradId})" opacity="0.62"/>`;
}

/* ============================================================
   3. 道路材质渲染（各主题差异化，彻底告别统一公路）
   ============================================================ */
function buildRoadSvg(points, level, style, rt) {
  const fullPath = buildSmoothPath(points);
  const unlockedPts = points.slice(0, Math.min(points.length, level));
  const progressPath = unlockedPts.length > 1 ? buildSmoothPath(unlockedPts) : "";

  if (style === "school") {
    /* 校园操场跑道 / 彩虹点状步道 */
    return `
      <path d="${fullPath}" fill="none" stroke="#D98B63" stroke-width="36" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${fullPath}" fill="none" stroke="#FCE2CC" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${fullPath}" fill="none" stroke="#FFFFFF" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>
      <path d="${fullPath}" fill="none" stroke="#F6C8A4" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${fullPath}" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-dasharray="2 14" stroke-linecap="round"/>
      ${progressPath ? `<path d="${progressPath}" fill="none" stroke="${rt.accent}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.65"/>` : ""}`;
  }

  if (style === "travel") {
    /* 前半段：小火车枕木铁轨；后半段：蓝天云端航线 */
    const splitIdx = Math.max(1, Math.floor(points.length / 2));
    const railPts = points.slice(0, splitIdx + 1);
    const airPts = points.slice(splitIdx);
    const railPath = buildSmoothPath(railPts);
    const airPath = buildSmoothPath(airPts);
    return `
      <!-- 前半段：枕木铁轨 -->
      <path d="${railPath}" fill="none" stroke="#D9CBB5" stroke-width="34" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>
      <path d="${railPath}" fill="none" stroke="#B68A59" stroke-width="24" stroke-dasharray="5 13" stroke-linecap="butt" stroke-linejoin="round"/>
      <path d="${railPath}" fill="none" stroke="#6E849B" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${railPath}" fill="none" stroke="#EAEFF4" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- 后半段：云端航线 -->
      <path d="${airPath}" fill="none" stroke="#FFFFFF" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>
      <path d="${airPath}" fill="none" stroke="#5A9BD5" stroke-width="4.5" stroke-dasharray="8 10" stroke-linecap="round" stroke-linejoin="round"/>
      ${progressPath ? `<path d="${progressPath}" fill="none" stroke="${rt.accent}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.58"/>` : ""}`;
  }

  /* animal / 默认：前半段泥土探险小径 + 小脚印圆点，后段极地冰蓝冰桥 */
  const splitIdx = Math.max(1, Math.floor(points.length * 0.68));
  const trailPts = points.slice(0, splitIdx + 1);
  const icePts = points.slice(splitIdx);
  const trailPath = buildSmoothPath(trailPts);
  const icePath = buildSmoothPath(icePts);
  return `
    <!-- 草原/密林探险小径 -->
    <path d="${trailPath}" fill="none" stroke="#BA8F52" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${trailPath}" fill="none" stroke="#F4DFB4" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${trailPath}" fill="none" stroke="#C89E63" stroke-width="4.5" stroke-dasharray="1 18" stroke-linecap="round" opacity="0.7"/>
    <!-- 极地海洋冰桥 -->
    <path d="${icePath}" fill="none" stroke="#76B4D9" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${icePath}" fill="none" stroke="#E4F6FF" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${icePath}" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="10 12" stroke-linecap="round" opacity="0.9"/>
    ${progressPath ? `<path d="${progressPath}" fill="none" stroke="${rt.accent}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.58"/>` : ""}`;
}

/* ============================================================
   4. 主题童趣 SVG 场景小景（置于底部草地/天空边角，不遮挡关卡节点）
   ============================================================ */
function buildThemePropsSvg(style, canvasW) {
  const groundY = ROUTE_SVG_H - 12;
  const props = [];

  if (style === "school") {
    /* 1. 幼儿园小屋（左下） */
    props.push(`<g transform="translate(54, ${groundY - 58})">
      <rect x="6" y="22" width="52" height="36" rx="4" fill="#FFF3D6" stroke="#8C6239" stroke-width="2.2"/>
      <path d="M0 24 L32 2 L64 24 Z" fill="#F07C58" stroke="#8C6239" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="25" y="38" width="14" height="20" rx="3" fill="#C98A55" stroke="#8C6239" stroke-width="1.8"/>
      <circle cx="32" cy="14" r="4.5" fill="#FFFDF7" stroke="#8C6239" stroke-width="1.5"/>
      <path d="M32 14 L32 11.5 M32 14 L34.2 14" stroke="#8C6239" stroke-width="1.4" stroke-linecap="round"/>
      <rect x="11" y="29" width="9" height="9" rx="2" fill="#A6DCF4" stroke="#8C6239" stroke-width="1.5"/>
      <rect x="44" y="29" width="9" height="9" rx="2" fill="#A6DCF4" stroke="#8C6239" stroke-width="1.5"/>
    </g>`);

    /* 2. 滑滑梯（中段草地） */
    const slideX = Math.round(canvasW * 0.34);
    props.push(`<g transform="translate(${slideX}, ${groundY - 52})">
      <path d="M10 50 L18 14 L30 14 L30 50" fill="none" stroke="#D98B3A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M13 40 L29 40 M15 30 L29 30 M17 21 L29 21" stroke="#D98B3A" stroke-width="2" stroke-linecap="round"/>
      <path d="M29 14 C44 14, 52 44, 70 48" fill="none" stroke="#FF7E67" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M29 14 C44 14, 52 44, 70 48" fill="none" stroke="#FFD0B8" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="15" y="8" width="18" height="8" rx="3" fill="#FFE07D" stroke="#B67A1E" stroke-width="1.8"/>
    </g>`);

    /* 3. 秋千架（后段草地） */
    const swingX = Math.round(canvasW * 0.64);
    props.push(`<g transform="translate(${swingX}, ${groundY - 54})">
      <path d="M4 52 L16 8 L58 8 L70 52" fill="none" stroke="#6E9E75" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M28 8 L26 36 M46 8 L48 36" stroke="#A67D4F" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="22" y="35" width="30" height="5.5" rx="2.7" fill="#FFB84D" stroke="#9B6218" stroke-width="1.6"/>
      <circle cx="16" cy="8" r="3" fill="#FFE07D" stroke="#6E9E75" stroke-width="1.5"/>
      <circle cx="58" cy="8" r="3" fill="#FFE07D" stroke="#6E9E75" stroke-width="1.5"/>
    </g>`);

    /* 4. 操场小红旗与灌木（终点附近） */
    const flagX = Math.max(220, canvasW - 140);
    props.push(`<g transform="translate(${flagX}, ${groundY - 46})">
      <line x1="16" y1="44" x2="16" y2="4" stroke="#8C6239" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M17 6 L40 13 L17 21 Z" fill="#FF8552" stroke="#9E421B" stroke-width="1.6" stroke-linejoin="round"/>
      <ellipse cx="16" cy="43" rx="16" ry="6" fill="#95C47B"/>
    </g>`);
  } else if (style === "travel") {
    /* 1. 天空热气球 */
    const b1x = Math.round(canvasW * 0.28);
    const b2x = Math.round(canvasW * 0.78);
    [b1x, b2x].forEach((bx, idx) => {
      const by = idx === 0 ? 22 : 26;
      const c1 = idx === 0 ? "#FF8A5B" : "#64B5F6";
      const c2 = idx === 0 ? "#FFD766" : "#FFF3B0";
      props.push(`<g transform="translate(${bx}, ${by}) scale(0.76)" opacity="0.92">
        <path d="M16 36 L18 44 M28 36 L26 44" stroke="#8C6232" stroke-width="1.8"/>
        <ellipse cx="22" cy="19" rx="15" ry="17" fill="${c1}" stroke="#6B4A23" stroke-width="2"/>
        <ellipse cx="22" cy="19" rx="7" ry="16.5" fill="${c2}" stroke="#6B4A23" stroke-width="1.5"/>
        <rect x="15" y="43" width="14" height="9" rx="2.5" fill="#C89B63" stroke="#6B4A23" stroke-width="1.8"/>
      </g>`);
    });

    /* 2. 迷你交通灯（左下） */
    props.push(`<g transform="translate(58, ${groundY - 52})">
      <line x1="14" y1="50" x2="14" y2="26" stroke="#687A8C" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="6" y="4" width="16" height="28" rx="5" fill="#526477" stroke="#364454" stroke-width="1.8"/>
      <circle cx="14" cy="11" r="3.2" fill="#FF6B5A"/>
      <circle cx="14" cy="18" r="3.2" fill="#FFD35A"/>
      <circle cx="14" cy="25" r="3.2" fill="#63C776"/>
    </g>`);

    /* 3. 露营帐篷（中段草地） */
    const tentX = Math.round(canvasW * 0.32);
    props.push(`<g transform="translate(${tentX}, ${groundY - 44})">
      <path d="M4 42 L28 6 L52 42 Z" fill="#FFAD5A" stroke="#8D5524" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M20 42 L28 22 L36 42 Z" fill="#7D5233"/>
      <line x1="28" y1="6" x2="28" y2="1" stroke="#8D5524" stroke-width="2"/>
      <path d="M28 1 L38 4 L28 7 Z" fill="#E86A42"/>
    </g>`);

    /* 4. 海面小帆船（后段海域） */
    const seaX = Math.round(canvasW * 0.65);
    props.push(`<g transform="translate(${seaX}, ${groundY - 44})">
      <path d="M24 31 L48 31 L43 37 L29 37 Z" fill="#D97343" stroke="#7A3E1D" stroke-width="1.5"/>
      <line x1="36" y1="31" x2="36" y2="10" stroke="#7A3E1D" stroke-width="1.8"/>
      <path d="M36 12 L50 28 L36 28 Z" fill="#FFFDF7" stroke="#7A3E1D" stroke-width="1.4" stroke-linejoin="round"/>
    </g>`);

    /* 5. 海滨灯塔（终点右侧） */
    const lhX = Math.max(240, canvasW - 124);
    props.push(`<g transform="translate(${lhX}, ${groundY - 56})">
      <path d="M12 54 L17 16 L29 16 L34 54 Z" fill="#FFFDF7" stroke="#6B7D90" stroke-width="2"/>
      <path d="M15.5 28 L30.5 28 L32 37 L14 37 Z" fill="#F06A52"/>
      <rect x="16" y="10" width="14" height="7" rx="2" fill="#FFE07D" stroke="#6B7D90" stroke-width="1.6"/>
      <path d="M13 11 L23 3 L33 11 Z" fill="#F06A52" stroke="#6B7D90" stroke-width="1.6" stroke-linejoin="round"/>
    </g>`);
  } else {
    /* animal / 默认主题：动物园木栅栏、草原合欢树、探险帐篷、极地冰山 */
    props.push(`<g transform="translate(46, ${groundY - 34})">
      <rect x="4" y="12" width="56" height="4.5" rx="2" fill="#C9965B" stroke="#7D5529" stroke-width="1.5"/>
      <rect x="4" y="22" width="56" height="4.5" rx="2" fill="#C9965B" stroke="#7D5529" stroke-width="1.5"/>
      <rect x="8" y="4" width="7" height="28" rx="2.5" fill="#DDA96B" stroke="#7D5529" stroke-width="1.5"/>
      <rect x="28" y="4" width="7" height="28" rx="2.5" fill="#DDA96B" stroke="#7D5529" stroke-width="1.5"/>
      <rect x="48" y="4" width="7" height="28" rx="2.5" fill="#DDA96B" stroke="#7D5529" stroke-width="1.5"/>
    </g>`);

    for (let tx = 270; tx < canvasW - 420; tx += 540) {
      props.push(`<g transform="translate(${tx}, ${groundY - 56})">
        <path d="M24 54 L26 24 M26 32 L16 22 M26 30 L36 22" stroke="#9C6D41" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="26" cy="18" rx="24" ry="10" fill="#7FB869" stroke="#538242" stroke-width="1.8"/>
        <ellipse cx="16" cy="15" rx="11" ry="6" fill="#98CD7C"/>
      </g>`);
    }

    const safariX = Math.round(canvasW * 0.48);
    props.push(`<g transform="translate(${safariX}, ${groundY - 44})">
      <path d="M4 42 L28 8 L52 42 Z" fill="#F4D38B" stroke="#8C6232" stroke-width="2" stroke-linejoin="round"/>
      <path d="M21 42 L28 24 L35 42 Z" fill="#7D5734"/>
      <path d="M28 8 L28 2 L38 5 L28 8" fill="#529E63" stroke="#356E42" stroke-width="1.4"/>
    </g>`);

    const iceX = Math.max(300, canvasW - 240);
    props.push(`<g transform="translate(${iceX}, ${groundY - 48})">
      <ellipse cx="52" cy="40" rx="50" ry="11" fill="#9BD7F5" stroke="#62B0DC" stroke-width="1.8"/>
      <path d="M24 38 L42 10 L56 26 L66 15 L80 38 Z" fill="#F2FAFF" stroke="#7CB6D9" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M42 10 L48 38 L56 26 Z" fill="#D5EEFC"/>
    </g>`);
  }

  return `<g class="rs-theme-props" aria-hidden="true">${props.join("")}</g>`;
}

function defaultRouteTheme(theme, scene, total) {
  const half = Math.floor(total / 2);
  return {
    style: (theme && theme.id) || "default",
    skyTop: "#E6F4FC",
    skyBottom: "#FCF5E4",
    hillFar: "#D7E8C2",
    hillNear: "#BEDA9E",
    ground: "#DCECC6",
    accent: "#4F9E62",
    zones: [
      { name: "启程探索", emoji: (scene && scene.emoji) || "🌱", from: 1, to: Math.max(1, half), deco: [] },
      { name: "进阶挑战", emoji: "⭐", from: Math.min(total, half + 1), to: total, deco: [] },
    ],
  };
}

function renderRouteSheet(theme, scene, prog) {
  const themeId = (theme && theme.id) || state.theme;
  const total = scene.levelCount || (scene.levels || []).length || 10;
  const fullStar = window.STARS_PER_LEVEL || 5;
  const level = Math.min(total, Math.max(1, prog.level || 1));
  const stars = themeStars(prog, total);
  const starMax = themeStarMax(themeId, total);
  const emoji = scene.emoji || (theme && theme.emoji) || "🗺️";
  const allDone = Boolean(prog.cleared && prog.cleared[total]);
  const rt = scene.routeTheme || defaultRouteTheme(theme, scene, total);
  const style = rt.style || themeId;
  const zones = Array.isArray(rt.zones) && rt.zones.length ? rt.zones : defaultRouteTheme(theme, scene, total).zones;

  const canvasW = ROUTE_PAD_LEFT + Math.max(1, total - 1) * ROUTE_STEP_GAP + ROUTE_PAD_RIGHT;
  const points = buildRoutePoints(total, style);
  const uid = `${esc(themeId)}-${esc(scene.id)}`;

  const bgSvg = `<svg class="rs-bg-svg" viewBox="0 0 ${canvasW} ${ROUTE_SVG_H}" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="rs-sky-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${rt.skyTop}"/>
        <stop offset="60%" stop-color="${rt.skyBottom}"/>
        <stop offset="100%" stop-color="${rt.ground}"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="${canvasW}" height="${ROUTE_SVG_H}" fill="url(#rs-sky-${uid})"/>
    ${buildBackdropSvg(style, canvasW, rt, uid)}
    ${buildRoadSvg(points, level, style, rt)}
    ${buildThemePropsSvg(style, canvasW)}
  </svg>`;

  /* 区域路牌 + 精简单词贴纸（每区域最多 2 枚，放在两关正中点上方空旷处，避免重叠） */
  const wordMap = new Map((scene.words || []).map((w) => [w.word, w]));
  let sceneryHtml = "";
  zones.forEach((z) => {
    const zFrom = Math.max(1, z.from || 1);
    const zTo = Math.min(total, z.to || total);
    const startPt = points[zFrom - 1];
    if (startPt) {
      sceneryHtml += `<div class="rs-zone-sign" style="left:${startPt.x}px">
        <span>${z.emoji || "🚩"} ${esc(z.name)}</span>
      </div>`;
    }
    const decoList = (Array.isArray(z.deco) ? z.deco : []).slice(0, 2);
    const span = Math.max(1, zTo - zFrom);
    decoList.forEach((wordKey, idx) => {
      const w = wordMap.get(wordKey);
      if (!w) return;
      const frac = decoList.length === 1 ? 0.5 : (idx === 0 ? 0.3 : 0.72);
      const baseIdx = Math.min(total - 2, Math.max(0, zFrom - 1 + Math.floor(span * frac)));
      const ptA = points[baseIdx];
      const ptB = points[baseIdx + 1] || ptA;
      const midX = Math.round((ptA.x + ptB.x) / 2);
      const midY = Math.round((ptA.y + ptB.y) / 2);
      /* 贴近两关之间道路上方草坡，既自然融入场景又不遮挡两侧关卡或小恐龙 */
      const topY = Math.max(86, midY - 44);
      sceneryHtml += `<div class="rs-sticker" style="left:${midX}px;top:${topY}px" aria-hidden="true">
        ${wordArtImg(w.img || wordImgPath(w.word, themeId), "rs-sticker-img", w.emoji || "✨", "rs-sticker-fb")}
      </div>`;
    });
  });

  /* 关卡节点 */
  const dinoSrc = typeof avatarArtSrc === "function" ? avatarArtSrc() : "";
  const nodesHtml = points.map((pt) => {
    const lv = pt.level;
    const isBoss = lv === total;
    const locked = lv > level;
    const done = lv < level || Boolean(prog.cleared && prog.cleared[lv]);
    const best = Math.min(fullStar, (prog.stars && prog.stars[lv]) || 0);
    const isCurrent = lv === level && !done;
    const full = done && best >= fullStar;
    const cls = [
      "rs-node",
      isBoss ? "boss" : "",
      done ? "done" : "",
      full ? "is-full" : "",
      isCurrent ? "current" : "",
      locked ? "locked" : "",
    ].filter(Boolean).join(" ");

    const stateText = done
      ? (full ? `，已获得金色徽章 ${fullStar}/${fullStar}，可重玩复习` : `，已通关 ${best}/${fullStar} 星，可重玩补星`)
      : (isCurrent ? "，当前关卡" : "，未解锁");

    const inner = full
      ? `${GOLD_BADGE_SVG}<span class="rs-node-num-mini">${isBoss ? "BOSS" : lv}</span>`
      : isBoss
        ? `<span class="rs-node-boss-ico">👑</span><span class="rs-node-boss-tag">BOSS</span>`
        : `<span class="rs-node-num">${locked ? "🔒" : lv}</span>`;

    const badge = done
      ? `<span class="rs-node-badge${full ? " full" : ""}">${full ? "🏅 满星" : `★ ${best}/${fullStar}`}</span>`
      : isCurrent
        ? `<span class="rs-node-badge cur">${isBoss ? "终极挑战" : "出发!"}</span>`
        : isBoss
          ? `<span class="rs-node-badge boss-lock">第 ${lv} 关</span>`
          : "";

    const avatar = isCurrent && dinoSrc
      ? `<span class="rs-dino-pin" aria-hidden="true"><img src="${dinoSrc}" alt=""></span>`
      : "";

    return `<div class="rs-node-wrap" style="left:${pt.x}px;top:${pt.y}px">
      ${avatar}
      <button type="button" class="${cls}"
        data-action="route-node" data-theme="${esc(themeId)}" data-scene="${esc(scene.id)}" data-level="${lv}"
        title="第 ${lv} 关${isBoss ? " · 最终 BOSS" : ""}${done ? ` · ★${best}/${fullStar}` : ""}"
        aria-label="第 ${lv} 关${isBoss ? " 最终 BOSS" : ""}${stateText}"
        ${locked ? "disabled" : ""}>
        ${inner}
      </button>
      ${badge}
    </div>`;
  }).join("");

  /* 顶部区域快速定位胶囊 */
  const zoneTabsHtml = zones.length > 1
    ? `<div class="rs-zones" role="navigation" aria-label="区域快捷跳转">
      ${zones.map((z) => {
        const active = level >= (z.from || 1) && level <= (z.to || total);
        return `<button type="button" class="rs-zone-pill${active ? " on" : ""}" data-action="route-zone" data-from="${z.from || 1}">
          <span>${z.emoji || "🚩"}</span><b>${esc(z.name)}</b><em>${z.from}-${z.to}</em>
        </button>`;
      }).join("")}
    </div>`
    : "";

  return `<div class="overlay">
    <section class="sheet route-scroll-sheet theme-${esc(style)}" style="--rs-accent:${rt.accent}" role="dialog" aria-modal="true" aria-label="${esc(scene.name)}闯关路线">
      <div class="grab"></div>
      <div class="rs-head">
        <div class="rs-title">
          <strong>${emoji} ${esc(scene.name)}</strong>
          <small>${allDone ? "全部通关" : `第 ${level} / ${total} 关`} · ★ ${stars} / ${starMax}</small>
        </div>
        <button type="button" class="rs-close" data-action="close-overlay" aria-label="关闭路线图">×</button>
      </div>
      ${zoneTabsHtml}
      <div class="rs-stage">
        <div class="rs-viewport">
          <div class="rs-canvas" style="width:${canvasW}px">
            ${bgSvg}
            <div class="rs-scenery">${sceneryHtml}</div>
            <div class="rs-nodes">${nodesHtml}</div>
          </div>
        </div>
      </div>
      <div class="rs-foot-tip">👈 左右滑动浏览绘本长卷 · 答对 1 题得 1 ★ · 满星点亮金色徽章</div>
    </section>
  </div>`;
}

/* 打开任意带路线图的主题场景抽屉，并自动定位到当前关 */
function openThemeScene(themeId, sceneId) {
  const theme = THEME_BY_ID.get(themeId) || currentTheme();
  const scenes = (theme && theme.scenes) || [];
  if (!scenes.length) return false;
  const scene = scenes.find((s) => s.id === sceneId) || scenes[0];
  state.theme = theme.id;
  state.scene = scene.id;
  save();
  openOverlay(renderRouteSheet(theme, scene, sceneProgress(theme.id, scene.id)));
  setTimeout(() => {
    bindRouteScrollInteractions();
    RouteSheetView.focusCurrent(false);
  }, 50);
  return true;
}

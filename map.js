// خريطة السيرة: رسم الجزيرة العربية، والتكبير، والأماكن والطرق
import { PLACES, REGIONS, ROUTES } from "./map-data.js?v=6";
// خط الساحل (١٠٥ ك.ب) وطبقة المدينتين تُحمَّلان فقط عند فتح الخريطة؛ أسماء الأماكن وروابطها لا تحتاجهما
const GEO = { L0: 24, A1: 40, S: 40, C: 0.92050, W: 1326, H: 1320 };   // نسخة من map-geo.js
let LAND = "", COAST = "", cityLayer = () => "", CITY_DEFS = "", loading = null;
export const ready = () => !!LAND;
export const load = () => loading || (loading = Promise.all([import("./map-geo.js?v=2"), import("./map-city.js?v=6")]).then(([g, c]) => { LAND = g.LAND; COAST = g.COAST; cityLayer = c.cityLayer; CITY_DEFS = c.CITY_DEFS; }).catch(e => { loading = null; throw e; }));

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = t => String(t || "").replace(/[ً-ْٰـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").trim();
const proj = (la, lo) => [(lo - GEO.L0) * GEO.S * GEO.C, (GEO.A1 - la) * GEO.S];

export const KIND = { city: ["مدينة", "#E8C46A"], battle: ["غزوة", "#D9826A"], site: ["موضع", "#B8AC96"], kaaba: ["معلم", "#E8C46A"], mark: ["معلم", "#E8C46A"], mount: ["جبل", "#B08B5E"], area: ["منطقة", "#9C8F7A"], house: ["دار", "#D9B877"], gate: ["مدخل", "#C9A65E"], lane: ["زقاق", "#A8987A"] };
const TIER = [0, 2.2, 7, 45, 700, 5200];   // مستويات التكبير (مضاعفات تكبير البداية)
const HOUSES = 1000;                       // تظهر بيوت البلدة الكثيفة من هذا التكبير فأقرب
const LX = { kaaba: 0, mark: 0, area: 0, lane: 0, city: 10, house: 9, site: 8, gate: 9 };
const NOMK = { area: 1, lane: 1 };          // أسماء بلا علامة (المناطق والأزقّة)   // بعد الاسم عن العلامة
const TOP = { kaaba: 18, mark: 13 };        // أسماء المعالم الكبرى فوق علامتها في الوسط
export const PL = {}, RT = {};
for (const [id, n, la, lo, o] of PLACES) { const [x, y] = proj(la, lo); PL[id] = { id, n, x, y, raw: [la, lo], ...o }; }
for (const [id, n, pts, o] of ROUTES) RT[id] = { id, n, pts: pts.map(p => proj(p[0], p[1])), raw: pts, ...o };
export const routeList = () => Object.values(RT);

// منحنى ناعم يمر بالنقاط (Catmull-Rom)
const smooth = p => {
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)},${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)},${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`;
  }
  return d;
};
const near = (r, p) => p.z <= 2 && r.pts.some(q => Math.hypot(q[0] - p.x, q[1] - p.y) < .3);

export function search(q) {
  q = norm(q); if (!q) return [];
  return [...Object.values(PL), ...Object.values(RT)].filter(x => norm(x.n + " " + (x.alt || "")).includes(q)).slice(0, 8);
}

// ===== ربط أسماء الأماكن داخل نص الحلقة =====
const DIAC = "[\\u064B-\\u0652\\u0670\\u0640]*", LET = "\\u0621-\\u064A";
const AL = {};
for (const id in PL) for (const a of PL[id].a || []) AL[norm(a)] = id;
const pat = a => [...a].map(ch => ch === " " ? "\\s+" : (/[اأإآ]/.test(ch) ? "[اأإآ]" : /[ةه]/.test(ch) ? "[ةه]" : ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) + DIAC).join("");
const RX = new RegExp(`(^|[^${LET}])([وفبل]${DIAC})?(${Object.keys(AL).sort((a, b) => b.length - a.length).map(pat).join("|")})(?![${LET}\\u064B-\\u0652])`, "g");
export function linkify(html) {
  const used = new Set(); let inBtn = 0;
  return html.split(/(<[^>]+>)/).map(seg => {
    if (seg.startsWith("<")) { if (/^<button/.test(seg)) inBtn++; else if (/^<\/button/.test(seg)) inBtn--; return seg; }
    if (inBtn) return seg;
    return seg.replace(RX, (m, pre, pfx, name) => {
      const id = AL[norm(name).replace(/\s+/g, " ")];
      if (!id || used.has(id)) return m;
      used.add(id);
      return `${pre}${pfx || ""}<button class="pn pl" type="button" data-pl="${id}">${name}</button>`;
    });
  }).join("");
}

export function card(id, epTitle, mini) {
  const x = PL[id] || RT[id]; if (!x) return "";
  const isR = !!RT[id], kd = isR ? ["طريق", "#C9A65E"] : KIND[x.k];
  const src = x.s === "sh" ? `صحيح${x.r ? " · " + esc(x.r) : ""}` : x.s === "az" ? "أخبار مكة · الأزرقي" : x.s === "sm" ? "وفاء الوفا · السمهودي" : x.s === "mu" ? "مخطط متحف السيرة" : x.s === "ap" ? "رسم تقريبي" : "ابن هشام";
  const enter = id === "makka" || id === "madina" ? `<button class="btn tfull" type="button" data-min="${id}">ادخل ${esc(x.n)} وشاهد معالمها</button>` : "";
  // حلقات لم تُنشر بعد: تظهر مقفلة بلا رابط
  const eps = (x.e || []).map(e => { const i = epTitle(e); if (!i) return ""; return i.open ? `<button class="tc" type="button" data-ep="${e}" style="--cc:#C9A65E">${esc(i.t)}</button>` : `<span class="tc lk" style="--cc:#3B352E">${esc(i.t)} <small>· قريباً</small></span>`; }).join("");
  const rts = isR ? "" : Object.values(RT).filter(r => near(r, x)).map(r => `<button class="tc" type="button" data-mr="${r.id}" style="--cc:#C9A65E">${esc(r.n)}</button>`).join("");
  const stops = isR ? Object.values(PL).filter(p => near(x, p)).map(p => `<button class="tc" type="button" data-mp="${p.id}" style="--cc:${KIND[p.k][1]}">${esc(p.n)}</button>`).join("") : "";
  return `<div class="tsh-h"><span class="tdot" style="--cc:${kd[1]}"></span><div><h3>${esc(x.n)}</h3>${x.alt ? `<small>${esc(x.alt)}</small>` : ""}</div><button class="ib tx" type="button" aria-label="إغلاق">✕</button></div>
  <div class="tmeta"><span class="chip" style="border-color:${kd[1]};color:${kd[1]}">${kd[0]}</span><span class="chip ${x.s === "sh" ? "s-sh" : "s-ih"}">${src}</span></div>
  ${mini ? `<div class="pmini" id="pmini"></div>` : ""}
  ${x.d ? `<p class="tnote">${esc(x.d)}</p>` : ""}
  ${stops ? `<div class="trow"><span>يمر بـ</span>${stops}</div>` : ""}
  ${rts ? `<div class="trow"><span>طرق</span>${rts}</div>` : ""}
  ${eps ? `<div class="trow"><span>الحلقات</span>${eps}</div>` : ""}
  ${mini ? `<a class="btn on tfull" href="#map:${id}">افتح في الخريطة</a>` : enter}`;
}

// دوائر خفيفة لنطاق المدينة والمسجد عند التكبير
const area = (id, deg, c) => { const p = PL[id]; return `<circle class="area ${c}" cx="${p.x}" cy="${p.y}" r="${deg * GEO.S}"/>`; };
export function mount(el, { onSelect } = {}) {
  const ns = "http://www.w3.org/2000/svg";
  let h = `<svg class="mv" xmlns="${ns}">${CITY_DEFS}<g class="vp">
    <rect x="${-GEO.W}" y="${-GEO.H}" width="${GEO.W * 3}" height="${GEO.H * 3}" class="sea"/>
    <path class="land" d="${LAND}"/><path class="coast" d="${COAST}"/>${cityLayer()}
    ${area("makka", .028, "zc")}${area("madina", .03, "zc")}${area("kaaba", .0013, "zh")}${area("masjid", .0006, "zh")}<g class="rg">`;
  for (const [n, la, lo, t] of REGIONS) { const [x, y] = proj(la, lo); h += `<g class="lb t${t}" data-x="${x}" data-y="${y}"><text>${esc(n)}</text></g>`; }
  h += `</g><g class="rt">`;
  for (const r of Object.values(RT)) h += `<path data-r="${r.id}" class="${r.night ? "night" : ""}" d="${smooth(r.pts)}"/>`;
  h += `</g><g class="pl">`;
  let lab = "";
  for (const p of Object.values(PL)) {
    const mk = p.k === "kaaba" ? `<rect class="mkb" x="-11" y="-11" width="22" height="22" rx="1.5"/><path class="mkbb" d="M-11,-5H11"/><rect class="mkbd" x="-3" y="2" width="6" height="9"/>`
      : p.k === "mark" ? `<rect class="mk" x="-6" y="-6" width="12" height="12" rx="2.5"/>`
      : p.k === "battle" ? `<rect class="mk" x="-4.6" y="-4.6" width="9.2" height="9.2" transform="rotate(45)"/>`
      : p.k === "mount" ? `<path class="mk" d="M-6,4L0,-6L6,4Z"/>`
      : NOMK[p.k] ? `` : p.k === "gate" ? `<path class="mk" d="M-5,5V-1A5,5 0 0 1 5,-1V5H2.2V0A2.2,2.2 0 0 0 -2.2,0V5Z"/>` : p.k === "house" ? `<path class="mk" d="M-4.5,4.5V-1L0,-5L4.5,-1V4.5Z"/>` : `<circle class="mk" r="${p.k === "city" ? 5.5 : 3.8}"/>`;
    h += `<g class="pm z${p.z} k-${p.k}" data-id="${p.id}" role="button" tabindex="0" aria-label="${esc(p.n + "، " + KIND[p.k][0])}" data-x="${p.x}" data-y="${p.y}" data-z="${p.z}"><circle class="hit" r="${NOMK[p.k] ? 20 : 17}"/><circle class="ring" r="11"/>${mk}</g>`;
    lab += `<g class="plb z${p.z} k-${p.k}" data-lid="${p.id}" data-x="${p.x}" data-y="${p.y}" data-z="${p.z}"><text x="${LX[p.k] ?? 10}" dy="${TOP[p.k] ? -TOP[p.k] : 5}">${esc(p.n)}</text></g>`;
  }
  h += `</g><g class="plt">${lab}`;
  el.innerHTML = h + `</g></g></svg>`;
  const svg = el.firstChild, vp = svg.querySelector(".vp");
  // كل علامة: [العنصر، x، y، مستوى الظهور]؛ أسماء الأقاليم مستواها 0
  const marks = [...svg.querySelectorAll("[data-x]")].map(g => [g, +g.dataset.x, +g.dataset.y, +(g.dataset.z || 0)]);
  // ترتيب أولوية الأسماء: المحدد، ثم النوع، ثم ما له حلقات، ثم الأقل مستوى
  const RANK = { kaaba: 0, city: 1, mark: 1, battle: 2, site: 3, gate: 3, mount: 4, house: 5, area: 6, lane: 7 };
  const cv = document.createElement("canvas").getContext("2d");
  const FS = { city: 18, kaaba: 18, mark: 18, battle: 16, site: 15, gate: 14, mount: 14, area: 14, house: 14, lane: 12 };
  const wcache = {};
  const textW = p => {
    if (wcache[p.id]) return wcache[p.id];
    cv.font = `700 ${FS[p.k] || 15}px "Markazi Text", serif`;
    const w = cv.measureText(p.n).width + 6;
    return wcache[p.id] = w;
  };
  document.fonts?.addEventListener?.("loadingdone", () => { for (const i in wcache) delete wcache[i]; declutter(); });
  const pms = Object.values(PL).map(p => ({ p, g: svg.querySelector(`[data-lid="${p.id}"]`), m: svg.querySelector(`[data-id="${p.id}"]`), lf: false, r: RANK[p.k] * 10 + (p.e ? 0 : 3) + p.z * .1 }))
    .sort((a, b) => a.r - b.r);
  const regs = [...svg.querySelectorAll(".rg .lb")].map(g => ({ g, x: +g.dataset.x, y: +g.dataset.y, w: g.textContent.length * 8 + 10, t: [...g.classList].find(c => /^t\d/.test(c)) }));
  const minor = { house: 1, site: 1, area: 1, gate: 1, lane: 1 };
  const hit = (b, kept) => kept.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  // إخفاء الأسماء المتداخلة: الأهم أولاً، مع تجربة الجهة الأخرى للعلامة قبل الإخفاء
  // العملية لا تتأثر بالسحب (الإزاحة)، فلا تُعاد إلا عند تغيّر التكبير
  const declutter = () => {
    // أزرار التكبير فوق الخريطة: لا نضع تحتها أسماء (تُحسب مرة واحدة، وعند تغيّر حجم النافذة)
    if (!obs) { const sr = svg.getBoundingClientRect(); VW = sr.width || VW; obs = [...el.parentElement.querySelectorAll(".tzm")].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left - sr.left - 4, r.top - sr.top - 4, r.right - sr.left + 4, r.bottom - sr.top + 4]); }
    const kept = [...obs];
    const tier = tierOf(k), list = sel ? [...pms].sort((a, b) => (b.p.id === sel) - (a.p.id === sel)) : pms;
    for (const L of list) {
      const { p, g, m } = L;
      if (p.z > tier || (tier >= 3 && (p.id === "makka" || p.id === "madina"))) { g.classList.add("nl"); continue; }
      const sx = p.x * k + tx, sy = p.y * k + ty;
      if ((sx < -2 || sx > VW + 2) && p.id !== sel) { g.classList.add("nl"); continue; }   // علامته خارج الشاشة
      const w = textW(p), lx = LX[p.k] ?? 10, mb = NOMK[p.k] ? null : p.k === "kaaba" ? [sx - 12, sy - 12, sx + 12, sy + 12] : [sx - 6, sy - 6, sx + 6, sy + 6];
      let b, lf = false;
      if (NOMK[p.k]) b = [sx - w / 2, sy - 10, sx + w / 2, sy + 9];
      else if (TOP[p.k]) b = [sx - w / 2, sy - TOP[p.k] - 17, sx + w / 2, sy - TOP[p.k] + 4];
      else {
        b = [sx + lx - 2, sy - 10, sx + lx + w, sy + 9];
        const b2 = [sx - lx - w, sy - 10, sx - lx + 2, sy + 9];
        // الجهة الأخرى إن كان الاسم يتداخل أو يخرج من الشاشة
        if (p.id !== sel || b[2] > VW) if ((b[2] > VW && b2[0] > 0) || (p.id !== sel && b2[0] > 0 && (hit(b, kept) || (mb && hit(mb, kept))) && !hit(b2, kept))) { b = b2; lf = true; }
      }
      const show = p.id === sel || (!hit(b, kept) && !(mb && minor[p.k] && hit(mb, kept)));
      g.classList.toggle("nl", !show);
      if (lf !== L.lf) { L.lf = lf; g.classList.toggle("lf", lf); g.firstChild.setAttribute("x", lf ? -lx : lx); }
      m.classList.toggle("nm", !show && !!minor[p.k] && p.id !== sel);
      if (show) { kept.push(b); if (mb) kept.push(mb); } else if (mb && !minor[p.k]) kept.push(mb);
    }
    if (tier < 3) for (const R of regs) {
      if (R.t === "t1" && tier < 1) continue;
      const sx = R.x * k + tx, sy = R.y * k + ty, b = [sx - R.w / 2 - 4, sy - 19, sx + R.w / 2 + 4, sy + 8];
      const show = !hit(b, kept); R.g.style.display = show ? "" : "none"; if (show) kept.push(b);
    }
  };
  const r0 = svg.getBoundingClientRect();
  // تكبير البداية: الجزيرة العربية كاملة
  const [ax, ay] = proj(32, r0.width / Math.max(r0.height, 1) > .8 ? 29 : 34), [bx, by] = proj(12, 56);
  const KB = Math.min(r0.width / (bx - ax), r0.height / (by - ay)) || 1;
  const tierOf = v => TIER.filter(t => v >= KB * t).length - 1;
  let obs = null, VW = r0.width, k = KB, tx = 0, ty = 0, raf = 0, sel = null, lastK = 0, lastDK = 0, lastTier = -1, pend = 0, idle = 0;
  const clampK = v => Math.max(KB * .6, r0.width / GEO.W, r0.height / GEO.H, Math.min(KB * 26000, v));
  // الرسم: يُجمع في إطار واحد لكل تحديث شاشة
  // لا نُظهر ما وراء حدود بيانات الساحل (حواف مستقيمة)
  const clampT = () => {
    const r = svg.getBoundingClientRect(), W = GEO.W * k, H = GEO.H * k;
    tx = W <= r.width ? (r.width - W) / 2 : Math.min(0, Math.max(r.width - W, tx));
    ty = H <= r.height ? (r.height - H) / 2 : Math.min(0, Math.max(r.height - H, ty));
  };
  const draw = (final) => {
    pend = 0; clampT();
    vp.setAttribute("transform", `translate(${tx.toFixed(2)},${ty.toFixed(2)}) scale(${k})`);
    const tier = tierOf(k);
    if (k !== lastK) {
      // العلامات تبقى بحجم ثابت: لا يلزم تحديثها إلا إذا تغيّر التكبير، ولا تُحدَّث المخفية منها
      const s = 1 / k, all = tier !== lastTier;
      for (const [g, x, y, z] of marks) if (all || z <= tier) g.setAttribute("transform", `translate(${x},${y}) scale(${s})`);
      if (tier !== lastTier) TIER.forEach((t, i) => i && svg.classList.toggle(`z${i}on`, i <= tier));
      svg.classList.toggle("far", k >= KB * 5); svg.classList.toggle("zh", k >= KB * HOUSES);
      lastK = k;
    }
    if (final || tier !== lastTier || Math.abs(Math.log(k / lastDK)) > .12) { lastDK = k; declutter(); }
    lastTier = tier;
    // بعد توقف الحركة: ترتيب نهائي للأسماء
    clearTimeout(idle); if (!final) idle = setTimeout(() => { lastDK = k; declutter(); }, 140);
  };
  const apply = () => { if (!pend) pend = requestAnimationFrame(() => draw()); };
  const zoomAt = (f, cx, cy) => { const nk = clampK(k * f); tx = cx - (cx - tx) * nk / k; ty = cy - (cy - ty) * nk / k; k = nk; apply(); };
  const anim = (k2, tx2, ty2) => {
    cancelAnimationFrame(raf); const k1 = k, x1 = tx, y1 = ty, t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / 480), e = 1 - Math.pow(1 - p, 3); k = k1 + (k2 - k1) * e; tx = x1 + (tx2 - x1) * e; ty = y1 + (ty2 - y1) * e; cancelAnimationFrame(pend); draw(p >= 1); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  const fitBox = (x0, y0, x1, y1, yFrac = .5, now) => {
    const r = svg.getBoundingClientRect(), pad = 60;
    const k2 = clampK(Math.min((r.width - pad) / Math.max(x1 - x0, 1e-4), (r.height * .62) / Math.max(y1 - y0, 1e-4)));
    const t2 = [r.width / 2 - (x0 + x1) / 2 * k2, r.height * yFrac - (y0 + y1) / 2 * k2];
    if (now) { k = k2; [tx, ty] = t2; draw(true); } else anim(k2, ...t2);
  };
  const fit = now => fitBox(ax, ay, bx, by, .5, now);
  const focus = (id, kk, yFrac = .4, now) => {
    const p = PL[id]; if (!p) return; const r = svg.getBoundingClientRect();
    const k2 = clampK(kk || Math.max(k, KB * (id === "kaaba" ? 1500 : id === "masjid" ? 15000 : id.startsWith("q_") ? 1200 : [1.4, 3, 9, 300, 1400, 15000][p.z])));
    const t2 = [r.width / 2 - p.x * k2, r.height * yFrac - p.y * k2];
    if (now) { k = k2; [tx, ty] = t2; draw(true); } else anim(k2, ...t2);
  };
  const select = (id, o = {}) => {
    sel = id;
    svg.querySelectorAll(".on,.sel").forEach(e => e.classList.remove("on", "sel"));
    svg.classList.toggle("dimr", !!RT[id]);
    const mark = (pid, c) => svg.querySelectorAll(`[data-id="${pid}"],[data-lid="${pid}"]`).forEach(e => e.classList.add(c));
    if (RT[id]) {
      const r = RT[id]; svg.querySelector(`[data-r="${id}"]`)?.classList.add("on");
      Object.values(PL).filter(p => near(r, p)).forEach(p => mark(p.id, "on"));
      const xs = r.pts.map(p => p[0]), ys = r.pts.map(p => p[1]);
      fitBox(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), o.y ?? .36, o.now);
    } else if (PL[id]) {
      mark(id, "sel");
      focus(id, o.k, o.y ?? .36, o.now);
    }
    if (!o.silent && onSelect && id) onSelect(id);
  };

  // اللمس: سحب بإصبع، وتكبير بإصبعين أو بعجلة الفأرة
  const pts = new Map(); let start = null, pinch = null;
  svg.addEventListener("pointerdown", e => {
    svg.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) start = { x: e.clientX, y: e.clientY, tx, ty, t: e.target, moved: false };
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k }; start && (start.moved = true); }
    cancelAnimationFrame(raf);
  });
  svg.addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    const r = svg.getBoundingClientRect();
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      zoomAt(pinch.k * d / pinch.d / k, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
    } else if (start) {
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) start.moved = true;
      if (start.moved && pts.size === 1) { tx = start.tx + dx; ty = start.ty + dy; apply(); }
    }
  });
  const up = e => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (!pts.size && start) {
      if (!start.moved) { const g = start.t.closest && start.t.closest("[data-id],[data-r]"); if (g) select(g.dataset.id || g.dataset.r); }
      start = null;
    } else if (pts.size === 1) { const [p] = [...pts.values()]; start = { x: p[0], y: p[1], tx, ty, t: svg, moved: true }; }
  };
  svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
  svg.addEventListener("keydown", e => { const g = e.target.closest && e.target.closest("[data-id]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(g.dataset.id); } });
  svg.addEventListener("wheel", e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .0018), e.clientX - r.left, e.clientY - r.top); }, { passive: false });

  addEventListener("resize", () => { obs = null; });
  fit(true);
  return {
    enter: id => {
      select(null, { silent: true });
      const c = PL[id === "makka" ? "kaaba" : "masjid"], dlat = id === "makka" ? .013 : .0085, dlon = id === "makka" ? .012 : .0085;
      const [x0, y0] = proj(c.raw[0] + dlat, c.raw[1] - dlon), [x1, y1] = proj(c.raw[0] - dlat, c.raw[1] + dlon);
      fitBox(x0, y0, x1, y1, .45);
    },
    select, fit: () => { select(null, { silent: true }); svg.classList.remove("dimr"); fit(); }, focus,
    zoom: f => { const r = svg.getBoundingClientRect(); const k2 = clampK(k * f), cx = r.width / 2, cy = r.height / 2; anim(k2, cx - (cx - tx) * k2 / k, cy - (cy - ty) * k2 / k); }
  };
}

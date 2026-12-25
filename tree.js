// شجرة أنساب السيرة: الرسم، والتكبير، والبحث، وربط الأسماء داخل الحلقات
import { P, LINKS, CLANS, TRIBES } from "./tree-data.js?v=14";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DIAC = "[\\u064B-\\u0652\\u0670\\u0640]*";
const LET = "\\u0621-\\u064A";
export const norm = t => String(t || "").replace(/[ً-ْٰـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();

// ===== بناء الشجرة =====
export const N = {};
const ROOT = { id: "_", kids: [], depth: 0 };
for (const [id, n, pid, o] of P) N[id] = { id, n, pid, ...o, kids: [] };
for (const id in N) { const x = N[id]; x.par = x.pid ? N[x.pid] : ROOT; x.par.kids.push(x); }
for (const id in N) { let x = N[id]; while (!x.c && x.par !== ROOT) x = x.par; N[id].c = N[id].c || x.c || "quraysh"; }
const partners = id => LINKS.filter(l => l[0] === id || l[1] === id).map(l => ({ id: l[0] === id ? l[1] : l[0], t: l[2] }));
const anc = (x, R = ROOT) => { const a = []; while (x && x !== R) { a.push(x); x = x.par; } return a; };
const PROPHET = N.muhammad;

// ===== شجرة القبائل =====
export const TN = {};
const TROOT = { id: "_t", kids: [], depth: 0 };
for (const [id, n, pid, o] of TRIBES) TN[id] = { id, n, pid, ...o, t: o.sub, anchor: o.a, kids: [] };
for (const id in TN) { const x = TN[id]; x.par = x.pid ? TN[x.pid] : TROOT; x.par.kids.push(x); }
const T_OF = {}; for (const id in TN) T_OF[TN[id].anchor] = id;           // عقدة الشخص ← القبيلة
export const isAnchor = id => !!T_OF[id];
export const tribeOf = pid => { let x = N[pid]; while (x && x !== ROOT) { if (T_OF[x.id]) return T_OF[x.id]; x = x.par; } return null; };
function members(tid) {                                                   // أبرز الأشخاص في القبيلة نفسها (لا فروعها)
  const out = [], walk = x => { for (const k of x.kids) { if (T_OF[k.id]) continue; if (k.d && !k.t) out.push(k); walk(k); } };
  const a = N[TN[tid].anchor]; if (a) walk(a); return out;
}
const PG = { N, ROOT, F: PROPHET, links: id => partners(id), grid: false };
const TG = { N: TN, ROOT: TROOT, F: TN.t_hashim, links: () => [], grid: true };

// ===== التخطيط: من الأعلى إلى الأسفل، والإخوة من اليمين إلى اليسار =====
const COL = 190, ROW = 92, GAP = 14;
const mctx = document.createElement("canvas").getContext("2d");
const tw = (t, w) => { mctx.font = `${w} 16px "Markazi Text", serif`; return mctx.measureText(t).width; };
function layout(g) {
  const big = g === TG;
  for (const id in g.N) { const x = g.N[id]; x.w = big ? Math.max(128, Math.ceil(Math.max(tw(x.n, 700), tw(x.t || "", 600) * .8)) + 30) : Math.min(COL - 18, Math.ceil(Math.max(tw(x.n, 700), x.t ? tw(x.t, 600) * .8 : 0)) + 22); }
  let edge = 0;                         // الحافة اليسرى لآخر ورقة وُضعت (نتحرك نحو اليسار)
  const lay = (x, d, y0) => {
    x.depth = d; x.y = y0;
    // فروع كثيرة بلا أبناء: شبكة من أربعة أعمدة بدل صف طويل
    if (g.grid && x.kids.length > 5 && x.kids.every(k => !k.kids.length)) {
      const cols = 4, cw = Math.max(...x.kids.map(k => k.w)) + GAP, wid = cols * cw;
      x.kids.forEach((k, i) => { const r = Math.floor(i / cols), c = i % cols; k.depth = d + 1; k.grid = 1; k.y = y0 + ROW + r * ROW * .72; k.x = edge - c * cw - cw / 2; });
      x.x = edge - wid / 2 + GAP / 2; edge -= wid + GAP; return;
    }
    if (!x.kids.length) { x.x = edge - x.w / 2; edge -= x.w + GAP; }
    else {
      x.kids.forEach((k, i) => { lay(k, d + 1, y0 + ROW); if (k.kids.length && i < x.kids.length - 1) edge -= GAP * 2; });
      x.x = (x.kids[0].x + x.kids[x.kids.length - 1].x) / 2;
    }
  };
  if (g === TG) {                       // شجرة القبائل: الأصول الكبرى فوق بعضها، لا جنب بعض
    let yOff = 0, cx = null;
    const sub = r => { const a = [], w = x => { a.push(x); x.kids.forEach(w); }; w(r); return a; };
    for (const r of g.ROOT.kids) {
      edge = 0; lay(r, 1, yOff);
      const ns = sub(r), mn = Math.min(...ns.map(n => n.x - n.w / 2)), mx = Math.max(...ns.map(n => n.x + n.w / 2));
      if (cx === null) cx = (mn + mx) / 2; else { const d = cx - (mn + mx) / 2; ns.forEach(n => n.x += d); }
      yOff = Math.max(...ns.map(n => n.y)) + ROW * 1.7;
    }
  } else g.ROOT.kids.forEach(r => { lay(r, 1, 0); edge -= GAP * 6; });
  g.ROOT.laid = 1;
}

// ===== صلة القرابة بالنبي ﷺ =====
const ORD = ["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر"];
const ordn = n => ORD[n] || "رقم " + String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const SPECIAL = {
  amina: "أم النبي ﷺ", wahb: "جد النبي ﷺ لأمه", abdmanafz: "من أجداد النبي ﷺ لأمه", zuhra: "أخوال النبي ﷺ، ومنهم أمه آمنة",
  salma: "أم جده عبد المطلب", hasan: "سبط النبي ﷺ، ابن ابنته فاطمة", husayn: "سبط النبي ﷺ، ابن ابنته فاطمة",
  najjar: "أخوال جده عبد المطلب", halima: "مرضعة النبي ﷺ", shayma: "أخت النبي ﷺ من الرضاعة", sadbakr: "استُرضع فيهم النبي ﷺ"
};
export function relation(id) {
  const x = N[id]; if (!x || x === PROPHET) return "";
  if (SPECIAL[id]) return SPECIAL[id];
  const ln = LINKS.find(l => (l[0] === "muhammad" && l[1] === id));
  if (ln) return ln[2] === "زوجته" ? "زوجة النبي ﷺ · أم المؤمنين" : ln[2] + " للنبي ﷺ";
  const pa = anc(PROPHET), xa = anc(x);
  const lca = xa.find(a => pa.includes(a));
  if (!lca) return "ليس من نسب النبي ﷺ";
  const up = pa.indexOf(lca), dn = xa.indexOf(lca), f = x.f;
  if (lca === x) return up === 1 ? "والد النبي ﷺ" : up === 2 ? "جد النبي ﷺ" : `جد النبي ﷺ ${ordn(up)}`;
  if (lca === PROPHET) return dn === 1 ? (f ? "بنت النبي ﷺ" : "ابن النبي ﷺ") : "من ذرية النبي ﷺ";
  if (lca === N.abdmuttalib) return dn === 1 ? (f ? "عمة النبي ﷺ" : "عم النبي ﷺ") : dn === 2 ? (f ? "بنت عم النبي ﷺ" : "ابن عم النبي ﷺ") : "من أبناء عمومة النبي ﷺ";
  if (lca.c === "anbiya") return `يلتقي مع النبي ﷺ في ${lca.n}`;
  return `يلتقي مع النبي ﷺ في ${lca.n}، جدّه ${ordn(up)}`;
}

// ===== البحث: الاسم المطابق أولاً، ثم ما يبدأ بالكلمة كاملة، ثم ما يبدأ بها، ثم ما يحويها =====
export function search(q) {
  q = norm(q); if (!q) return [];
  const hit = [], wre = new RegExp(`(^| )${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`);
  for (const id in N) {
    const x = N[id], n = norm(x.n), s = norm([x.n, x.alt, x.t, (x.a || []).join(" ")].join(" "));
    if (!s.includes(q)) continue;
    const r = n === q || (x.a || []).some(a => norm(a) === q) ? 0 : n.startsWith(q + " ") ? 1 : wre.test(n) ? 2 : n.startsWith(q) ? 3 : wre.test(s) ? 4 : 5;
    hit.push([r, x.d ? 0 : 1, x.n.length, x]);
  }
  return hit.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).slice(0, 10).map(h => h[3]);
}

export function searchTribes(q) {
  q = norm(q); if (!q) return [];
  return Object.values(TN).filter(x => norm(x.n + " " + (x.sub || "")).includes(q)).slice(0, 6);
}

// ===== ربط الأسماء داخل نص الحلقة =====
const AL = {};
for (const id in N) for (const a of N[id].a || []) {
  AL[norm(a)] = id;
  if (a.startsWith("أبو ")) { AL[norm("أبي " + a.slice(4))] = id; AL[norm("أبا " + a.slice(4))] = id; }
}
const pat = a => [...a].map(ch => ch === " " ? "\\s+" : (/[اأإآ]/.test(ch) ? "[اأإآ]" : /[ةه]/.test(ch) ? "[ةه]" : ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) + DIAC).join("");
const KEYS = Object.keys(AL).sort((a, b) => b.length - a.length);
const RX = new RegExp(`(^|[^${LET}])([وفبل]${DIAC})?(${KEYS.map(pat).join("|")})(?![${LET}\\u064B-\\u0652])`, "g");
export function linkify(html) {
  const used = new Set();
  return html.replace(RX, (m, pre, pfx, name, off, all) => {
    const k = norm(name), id = AL[k];
    if (!id || used.has(id)) return m;
    if (!/ بن|بنت/.test(k) && /^\s+(بن|بنت|ابن)\s/.test(all.slice(off + m.length, off + m.length + 7))) return m;
    used.add(id);
    return `${pre}${pfx || ""}<button class="pn" type="button" data-tp="${id}">${name}</button>`;
  });
}

// ===== موقعه في الشجرة: سلسلة تلتقي عند الجد المشترك مع النبي ﷺ =====
function pathHTML(id) {
  const x = N[id], pa = anc(PROPHET), xa = anc(x), lca = xa.find(a => pa.includes(a));
  const node = (y, cls = "") => `<button type="button" class="tpn ${cls} ${y === x ? "me" : ""} ${y === PROPHET ? "pr" : ""}" data-tp="${y.id}" style="--cc:${(CLANS[y.c] || CLANS.quraysh)[1]}">${esc(y.n)}</button>`;
  const col = list => {
    if (list.length > 6) list = [...list.slice(0, 2), { more: list.length - 4 }, ...list.slice(-2)];
    return list.map(y => y.more ? `<span class="tpm">⋯ ${String(y.more).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d])} آباء</span>` : (y.g ? `<span class="tpm">⋯</span>` : "") + node(y)).join("");
  };
  if (x === PROPHET) return "";
  if (!lca) return `<div class="tpath"><div class="tpc solo">${col(xa.reverse())}</div></div>`;
  const left = xa.slice(0, xa.indexOf(lca)).reverse(), right = pa.slice(0, pa.indexOf(lca)).reverse();
  if (!left.length || !right.length) return `<div class="tpath"><div class="tpc solo">${node(lca)}${col(left.length ? left : right)}</div></div>`;
  return `<div class="tpath">${node(lca, "top")}<div class="tpcs"><div class="tpc">${col(right)}</div><div class="tpc">${col(left)}</div></div></div>`;
}

// ===== بطاقة الشخص =====
export function card(id, withMini) {
  const x = N[id]; if (!x) return "";
  const cl = CLANS[x.c] || CLANS.quraysh, rel = relation(id);
  const src = x.s === "sh" ? `صحيح${x.r ? " · " + esc(x.r) : ""}` : "ابن هشام";
  const chip = y => `<button class="tc" type="button" data-tp="${y.id}" style="--cc:${(CLANS[y.c] || cl)[1]}">${esc(y.n)}</button>`;
  const pts = partners(id), kids = x.kids, par = x.par !== ROOT ? x.par : null;
  return `<div class="tsh-h"><span class="tdot" style="--cc:${cl[1]}"></span><div><h3>${esc(x.n)}</h3>${x.alt ? `<small>${esc(x.alt)}</small>` : ""}</div><button class="ib tx" type="button" aria-label="إغلاق">✕</button></div>
  ${rel ? `<div class="trel">${esc(rel)}</div>` : ""}
  <div class="tmeta"><span class="chip" style="border-color:${cl[1]};color:${cl[1]}">${esc(x.t || cl[0])}</span><span class="chip ${x.s === "sh" ? "s-sh" : "s-ih"}">${src}</span></div>
  ${withMini ? pathHTML(id) : ""}
  ${x.d ? `<p class="tnote">${esc(x.d)}</p>` : ""}
  <div class="trow">${par ? `<span>${x.g ? "من ذرية" : x.f ? "أبوها" : "أبوه"}</span>${chip(par)}` : ""}</div>
  ${pts.length ? `<div class="trow"><span>صلات</span>${pts.map(p => chip(N[p.id])).join("")}</div>` : ""}
  ${kids.length ? `<div class="trow"><span>${x.t || x.c === "yahud" ? "منهم" : x.f ? "أبناؤها" : "أبناؤه"}</span>${kids.map(chip).join("")}</div>` : ""}
  ${withMini ? `<a class="btn on tfull" href="#tree:${id}">افتح الشجرة كاملة</a>` : ""}`;
}

// ===== بطاقة القبيلة =====
export function tribeRel(id) {
  const x = TN[id], H = TN.t_hashim; if (!x) return "";
  if (x === H) return "قوم النبي ﷺ";
  const pa = anc(H, TROOT), xa = anc(x, TROOT), lca = xa.find(a => pa.includes(a));
  if (!lca) return "ليست من ولد عدنان";
  if (lca === x) return "من أصول نسب النبي ﷺ";
  return `تلتقي مع قوم النبي ﷺ في ${lca.n}`;
}
export function tcard(id) {
  const x = TN[id]; if (!x) return "";
  const cl = CLANS[x.c] || CLANS.quraysh, rel = tribeRel(id), ms = members(id);
  const tchip = y => `<button class="tc" type="button" data-tt="${y.id}" style="--cc:${(CLANS[y.c] || cl)[1]}">${esc(y.n)}</button>`;
  const pchip = y => `<button class="tc" type="button" data-tp="${y.id}" style="--cc:${(CLANS[y.c] || cl)[1]}">${esc(y.n)}</button>`;
  return `<div class="tsh-h"><span class="tdot" style="--cc:${cl[1]}"></span><div><h3>${esc(x.n)}</h3><small>${esc(x.sub || "")}</small></div><button class="ib tx" type="button" aria-label="إغلاق">✕</button></div>
  ${rel ? `<div class="trel">${esc(rel)}</div>` : ""}
  <div class="tmeta"><span class="chip s-ih">ابن هشام</span></div>
  ${x.d ? `<p class="tnote">${esc(x.d)}</p>` : ""}
  ${x.par !== TROOT ? `<div class="trow"><span>من</span>${tchip(x.par)}</div>` : ""}
  ${x.kids.length ? `<div class="trow"><span>فروعها</span>${x.kids.map(tchip).join("")}</div>` : ""}
  ${ms.length ? `<div class="trow"><span>أعلامها</span>${ms.map(pchip).join("")}</div>` : ""}
  <a class="btn on tfull" href="#tree:${x.anchor}">اعرضها في شجرة الأشخاص</a>`;
}

// ===== الرسم مع التكبير والتحريك =====
export function mount(el, { onSelect, tribes } = {}) {
  const g = tribes ? TG : PG, { N, ROOT } = g, PROPHET = g.F, partners = g.links;
  if (!ROOT.laid) layout(g);
  const ns = "http://www.w3.org/2000/svg";
  const all = Object.values(N);
  const minX = Math.min(...all.map(n => n.x - n.w / 2)) - 40, maxX = Math.max(...all.map(n => n.x + n.w / 2)) + 40;
  const maxY = Math.max(...all.map(n => n.y)) + ROW;
  let h = `<svg class="tv ${tribes ? "tt" : ""}" xmlns="${ns}"><g class="vp"><g class="lk">`;
  for (const x of all) if (x.par !== ROOT) {
    const p = x.par, y1 = p.y + (p.t ? 22 : 15), y2 = x.y - (x.t ? 22 : 15), my = (y1 + y2) / 2;
    if (x.grid) h += `<path data-l="${x.id}" d="M${p.x},${y1}V${y2 - 12}H${x.x}V${y2}"/>`;   // خطوط متعامدة للشبكة
    else h += `<path data-l="${x.id}" class="${x.g ? "gap" : ""}" d="M${p.x},${y1}C${p.x},${my} ${x.x},${my} ${x.x},${y2}"/>`;
  }
  h += `</g><g class="ex"></g><g class="nd">`;
  for (const x of all) {
    const col = (CLANS[x.c] || CLANS.quraysh)[1];
    h += `<g class="n ${x.f ? "f" : ""} ${x === PROPHET ? "pr" : ""}" data-id="${x.id}" role="button" tabindex="0" aria-label="${esc(x.n + (x.t ? "، " + x.t : ""))}" transform="translate(${x.x},${x.y})" style="--cc:${col}">
      <rect x="${-x.w / 2}" y="${x.t ? -22 : -15}" width="${x.w}" height="${x.t ? 44 : 30}" rx="${x.f ? 15 : 8}"/>${x.t ? `<text dy="-1">${esc(x.n)}</text><text class="cap" dy="15">${esc(x.t)}</text>` : `<text dy="5">${esc(x.n)}</text>`}</g>`;
  }
  el.innerHTML = h + `</g></g></svg>`;
  const svg = el.firstChild, vp = svg.firstChild, ex = vp.children[1];
  let k = .8, tx = 0, ty = 0, raf = 0, sel = null;
  const apply = () => vp.setAttribute("transform", `translate(${tx},${ty}) scale(${k})`);
  const clampK = v => Math.max(.12, Math.min(2.6, v));
  const zoomAt = (f, cx, cy) => { const nk = clampK(k * f); tx = cx - (cx - tx) * nk / k; ty = cy - (cy - ty) * nk / k; k = nk; apply(); };
  const anim = (k2, tx2, ty2) => {
    cancelAnimationFrame(raf); const k1 = k, x1 = tx, y1 = ty, t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / 420), e = 1 - Math.pow(1 - p, 3); k = k1 + (k2 - k1) * e; tx = x1 + (tx2 - x1) * e; ty = y1 + (ty2 - y1) * e; apply(); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  const focus = (id, kk, yFrac = .5, now) => {
    const x = N[id]; if (!x) return; const r = svg.getBoundingClientRect();
    const k2 = kk || Math.max(k, .85), tx2 = r.width / 2 - x.x * k2, ty2 = r.height * yFrac - x.y * k2;
    if (now) { k = k2; tx = tx2; ty = ty2; apply(); } else anim(k2, tx2, ty2);
  };
  const fit = () => {
    const r = svg.getBoundingClientRect(), y0 = Math.min(...all.map(n => n.y)) - 40, y1 = maxY - ROW + 40;
    const k2 = clampK(Math.min(r.width / (maxX - minX), r.height / (y1 - y0)));
    anim(k2, r.width / 2 - (minX + maxX) / 2 * k2, r.height / 2 - (y0 + y1) / 2 * k2);
  };

  // التظليل: مسار الصلة بالنبي ﷺ + الصلات بالزواج
  const select = (id, o = {}) => {
    sel = id; const x = N[id];
    svg.querySelectorAll(".on,.sel").forEach(e => e.classList.remove("on", "sel"));
    ex.innerHTML = "";
    if (!x) { svg.classList.remove("dim"); return; }
    const pa = anc(PROPHET, ROOT), xa = anc(x, ROOT), lca = xa.find(a => pa.includes(a));
    const path = lca ? [...xa.slice(0, xa.indexOf(lca) + 1), ...pa.slice(0, pa.indexOf(lca))] : [x];
    for (const p of path) {
      svg.querySelector(`[data-id="${p.id}"]`)?.classList.add("on");
      if (p !== lca) svg.querySelector(`[data-l="${p.id}"]`)?.classList.add("on");
    }
    let eh = "";
    for (const pt of partners(id)) {
      const y = N[pt.id]; svg.querySelector(`[data-id="${y.id}"]`)?.classList.add("on");
      const bend = Math.max(70, Math.abs(x.x - y.x) * .12), by = Math.max(x.y, y.y) + bend;
      eh += `<path d="M${x.x},${x.y + 15}C${x.x},${by} ${y.x},${by} ${y.x},${y.y + 15}"/>`;
    }
    ex.innerHTML = eh;
    svg.querySelector(`[data-id="${id}"]`)?.classList.add("sel", "on");
    svg.classList.add("dim");
    focus(id, o.k, o.y ?? .5, o.now);
    if (!o.silent && onSelect) onSelect(id);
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
      if (!start.moved) { const g = start.t.closest && start.t.closest("[data-id]"); if (g) select(g.dataset.id, { y: .32 }); }
      start = null;
    } else if (pts.size === 1) { const [p] = [...pts.values()]; start = { x: p[0], y: p[1], tx, ty, t: svg, moved: true }; }
  };
  svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
  svg.addEventListener("keydown", e => { const g = e.target.closest && e.target.closest("[data-id]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(g.dataset.id, { y: .32 }); } });
  svg.addEventListener("wheel", e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top); }, { passive: false });

  apply();
  return {
    select, focus, fit, get sel() { return sel; },
    zoom: f => { const r = svg.getBoundingClientRect(); const k2 = clampK(k * f), cx = r.width / 2, cy = r.height / 2; anim(k2, cx - (cx - tx) * k2 / k, cy - (cy - ty) * k2 / k); },
    clan: c => {
      svg.querySelectorAll(".on,.sel").forEach(e => e.classList.remove("on", "sel")); ex.innerHTML = "";
      if (!c) { svg.classList.remove("dim"); return; }
      const xs = all.filter(n => n.c === c);
      xs.forEach(n => { svg.querySelector(`[data-id="${n.id}"]`)?.classList.add("on"); if (xs.includes(n.par)) svg.querySelector(`[data-l="${n.id}"]`)?.classList.add("on"); });
      svg.classList.add("dim");
      const r = svg.getBoundingClientRect();
      const x0 = Math.min(...xs.map(n => n.x - n.w / 2)) - 30, x1 = Math.max(...xs.map(n => n.x + n.w / 2)) + 30, y0 = Math.min(...xs.map(n => n.y)) - ROW / 2, y1 = Math.max(...xs.map(n => n.y)) + ROW / 2;
      const k2 = clampK(Math.min(r.width / (x1 - x0), r.height * .8 / (y1 - y0), 1.1));
      anim(k2, r.width / 2 - (x0 + x1) / 2 * k2, r.height * .45 - (y0 + y1) / 2 * k2);
    }
  };
}
export { CLANS };

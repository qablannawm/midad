// خريطة السيرة: رسم الجزيرة العربية، والتكبير، والأماكن والطرق
import { GEO, LAND } from "./map-geo.js?v=1";
import { PLACES, REGIONS, ROUTES } from "./map-data.js?v=1";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = t => String(t || "").replace(/[ً-ْٰـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").trim();
const proj = (la, lo) => [(lo - GEO.L0) * GEO.S * GEO.C, (GEO.A1 - la) * GEO.S];

export const KIND = { city: ["مدينة", "#E8C46A"], battle: ["غزوة", "#D9826A"], site: ["موضع", "#B8AC96"] };
export const PL = {}, RT = {};
for (const [id, n, la, lo, o] of PLACES) { const [x, y] = proj(la, lo); PL[id] = { id, n, x, y, ...o }; }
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
const near = (r, p) => r.pts.some(q => Math.hypot(q[0] - p.x, q[1] - p.y) < .3);

export function search(q) {
  q = norm(q); if (!q) return [];
  return [...Object.values(PL), ...Object.values(RT)].filter(x => norm(x.n + " " + (x.alt || "")).includes(q)).slice(0, 8);
}

export function card(id, epTitle) {
  const x = PL[id] || RT[id]; if (!x) return "";
  const isR = !!RT[id], kd = isR ? ["طريق", "#C9A65E"] : KIND[x.k];
  const eps = (x.e || []).map(e => `<button class="tc" type="button" data-ep="${e}" style="--cc:#C9A65E">${esc(epTitle(e) || e)}</button>`).join("");
  const rts = isR ? "" : Object.values(RT).filter(r => near(r, x)).map(r => `<button class="tc" type="button" data-mr="${r.id}" style="--cc:#C9A65E">${esc(r.n)}</button>`).join("");
  const stops = isR ? Object.values(PL).filter(p => near(x, p)).map(p => `<button class="tc" type="button" data-mp="${p.id}" style="--cc:${KIND[p.k][1]}">${esc(p.n)}</button>`).join("") : "";
  return `<div class="tsh-h"><span class="tdot" style="--cc:${kd[1]}"></span><div><h3>${esc(x.n)}</h3>${x.alt ? `<small>${esc(x.alt)}</small>` : ""}</div><button class="ib tx" type="button" aria-label="إغلاق">✕</button></div>
  <div class="tmeta"><span class="chip" style="border-color:${kd[1]};color:${kd[1]}">${kd[0]}</span><span class="chip s-ih">ابن هشام</span></div>
  ${x.d ? `<p class="tnote">${esc(x.d)}</p>` : ""}
  ${stops ? `<div class="trow"><span>يمر بـ</span>${stops}</div>` : ""}
  ${rts ? `<div class="trow"><span>طرق</span>${rts}</div>` : ""}
  ${eps ? `<div class="trow"><span>الحلقات</span>${eps}</div>` : ""}`;
}

export function mount(el, { onSelect } = {}) {
  const ns = "http://www.w3.org/2000/svg";
  let h = `<svg class="mv" xmlns="${ns}"><g class="vp">
    <rect x="${-GEO.W}" y="${-GEO.H}" width="${GEO.W * 3}" height="${GEO.H * 3}" class="sea"/>
    <path class="land" d="${LAND}"/><g class="rg">`;
  for (const [n, la, lo, t] of REGIONS) { const [x, y] = proj(la, lo); h += `<g class="lb t${t}" data-x="${x}" data-y="${y}"><text>${esc(n)}</text></g>`; }
  h += `</g><g class="rt">`;
  for (const r of Object.values(RT)) h += `<path data-r="${r.id}" class="${r.night ? "night" : ""}" d="${smooth(r.pts)}"/>`;
  h += `</g><g class="pl">`;
  let lab = "";
  for (const p of Object.values(PL)) {
    const c = KIND[p.k][1];
    const mk = p.k === "battle" ? `<rect x="-5" y="-5" width="10" height="10" transform="rotate(45)" fill="${c}"/>` : `<circle r="${p.k === "city" ? 5.5 : 4}" fill="${c}"/>`;
    h += `<g class="pm z${p.z} k-${p.k}" data-id="${p.id}" data-x="${p.x}" data-y="${p.y}"><circle class="hit" r="16"/><circle class="ring" r="11"/>${mk}</g>`;
    lab += `<g class="plb z${p.z} k-${p.k}" data-lid="${p.id}" data-x="${p.x}" data-y="${p.y}"><text x="11" dy="5">${esc(p.n)}</text></g>`;
  }
  h += `</g><g class="plt">${lab}`;
  el.innerHTML = h + `</g></g></svg>`;
  const svg = el.firstChild, vp = svg.firstChild;
  const marks = [...svg.querySelectorAll("[data-x]")].map(g => [g, +g.dataset.x, +g.dataset.y]);
  const pms = Object.values(PL).map(p => [svg.querySelector(`[data-lid="${p.id}"]`), p, p.n.length * (p.k === "city" ? 9.5 : 8.5) + 6]);
  // إخفاء الأسماء المتداخلة: الأهم أولاً (ترتيب القائمة)
  const declutter = () => {
    const kept = [], z1 = k >= KB * 2.2, z2 = k >= KB * 7;
    for (const [g, p, w] of pms) {
      if ((p.z === 2 && !z2)) continue;
      const sx = p.x * k + tx, sy = p.y * k + ty, b = [sx - 7, sy - 9, sx + 13 + w, sy + 9];
      const show = (p.z < 1 || z1) && (p.id === sel || !kept.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]));
      g.classList.toggle("nl", !show); if (show) kept.push(b);
    }
  };
  const r0 = svg.getBoundingClientRect();
  // تكبير البداية: الجزيرة العربية كاملة
  const [ax, ay] = proj(32, 34), [bx, by] = proj(12, 56);
  const KB = Math.min(r0.width / (bx - ax), r0.height / (by - ay));
  let k = KB, tx = 0, ty = 0, raf = 0, sel = null;
  const clampK = v => Math.max(KB * .6, Math.min(KB * 45, v));
  const apply = () => {
    vp.setAttribute("transform", `translate(${tx},${ty}) scale(${k})`);
    const s = 1 / k;
    for (const [g, x, y] of marks) g.setAttribute("transform", `translate(${x},${y}) scale(${s})`);
    svg.classList.toggle("z1on", k >= KB * 2.2); svg.classList.toggle("z2on", k >= KB * 7); svg.classList.toggle("far", k >= KB * 5);
    declutter();
  };
  const zoomAt = (f, cx, cy) => { const nk = clampK(k * f); tx = cx - (cx - tx) * nk / k; ty = cy - (cy - ty) * nk / k; k = nk; apply(); };
  const anim = (k2, tx2, ty2) => {
    cancelAnimationFrame(raf); const k1 = k, x1 = tx, y1 = ty, t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / 480), e = 1 - Math.pow(1 - p, 3); k = k1 + (k2 - k1) * e; tx = x1 + (tx2 - x1) * e; ty = y1 + (ty2 - y1) * e; apply(); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  const fitBox = (x0, y0, x1, y1, yFrac = .5, now) => {
    const r = svg.getBoundingClientRect(), pad = 60;
    const k2 = clampK(Math.min((r.width - pad) / Math.max(x1 - x0, 1), (r.height * .62) / Math.max(y1 - y0, 1)));
    const t2 = [r.width / 2 - (x0 + x1) / 2 * k2, r.height * yFrac - (y0 + y1) / 2 * k2];
    if (now) { k = k2; [tx, ty] = t2; apply(); } else anim(k2, ...t2);
  };
  const fit = now => fitBox(ax, ay, bx, by, .5, now);
  const focus = (id, kk, yFrac = .4, now) => {
    const p = PL[id]; if (!p) return; const r = svg.getBoundingClientRect();
    const k2 = clampK(kk || Math.max(k, KB * (p.z === 2 ? 9 : p.z === 1 ? 3 : 1.4)));
    const t2 = [r.width / 2 - p.x * k2, r.height * yFrac - p.y * k2];
    if (now) { k = k2; [tx, ty] = t2; apply(); } else anim(k2, ...t2);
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
  svg.addEventListener("wheel", e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .0018), e.clientX - r.left, e.clientY - r.top); }, { passive: false });

  fit(true);
  return {
    select, fit: () => { select(null, { silent: true }); svg.classList.remove("dimr"); fit(); }, focus,
    zoom: f => { const r = svg.getBoundingClientRect(); const k2 = clampK(k * f), cx = r.width / 2, cy = r.height / 2; anim(k2, cx - (cx - tx) * k2 / k, cy - (cy - ty) * k2 / k); }
  };
}

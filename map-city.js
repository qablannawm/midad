// تفاصيل داخل مكة والمدينة: الوديان والجبال والحرّات والبيوت والنخيل
// رسم تقريبي توضيحي، الإحداثيات بالأمتار من مركز كل مدينة
import { GEO } from "./map-geo.js?v=2";

const P = (la, lo) => [(lo - GEO.L0) * GEO.S * GEO.C, (GEO.A1 - la) * GEO.S];
// نقطة من مركز (la0, lo0) بإزاحة شرقاً dx وشمالاً dy بالأمتار
const at = (la0, lo0) => (dx, dy) => P(la0 + dy / 111320, lo0 + dx / (111320 * Math.cos(la0 * Math.PI / 180)));
const U = GEO.S / 111320; // وحدة رسم لكل متر تقريباً
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const f = n => n.toFixed(4);
const poly = pts => "M" + pts.map(p => f(p[0]) + "," + f(p[1])).join("L") + "Z";
// منحنى ناعم مغلق أو مفتوح يمر بالنقاط
const curve = (p, closed) => {
  const n = p.length, g = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2);
    d += `C${f(b[0] + (c[0] - a[0]) / 6)},${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)},${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])},${f(c[1])}`;
  }
  return d + (closed ? "Z" : "");
};
// كتلة غير منتظمة (جبل أو حرّة)
function blobPts(o, cx, cy, rx, ry, rot = 0, n = 16, j = .22) {
  const pts = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, r = 1 - j / 2 + rnd() * j;
    const x = Math.cos(a) * rx * r, y = Math.sin(a) * ry * r;
    pts.push(o(cx + x * c - y * s, cy + x * s + y * c));
  }
  return pts;
}
const blob = (...a) => curve(blobPts(...a), true);
// جبل بخطوط كنتور وظلال تهشير على جهته الجنوبية الشرقية
function mountain(o, cx, cy, rx, ry, rot = 0) {
  const sd = seed, outer = blobPts(o, cx, cy, rx, ry, rot, 18, .18);
  let h = `<path class="mt" d="${curve(outer, true)}"/>`;
  [[.7, .1], [.45, .17], [.22, .22]].forEach(([k, off], i) => { seed = sd + i * 7; h += `<path class="mtc" d="${blob(o, cx + rx * off * .5, cy + ry * off * .5, rx * k, ry * k, rot, 14, .2)}"/>`; });
  // تهشير الظل
  let hh = "";
  const ctr = o(cx, cy);
  for (let i = 0; i < 18; i++) {
    const p = outer[i];
    const vx = p[0] - ctr[0], vy = p[1] - ctr[1];
    if (vx * .6 - vy * .8 > 0) continue;            // الجهة المضاءة (شمال غرب) بلا تهشير
    hh += `M${f(p[0])},${f(p[1])}L${f(ctr[0] + vx * .55)},${f(ctr[1] + vy * .55)}`;
  }
  return h + `<path class="mth" d="${hh}"/>`;
}
const road = (o, pts) => `<path class="rd" d="${curve(pts.map(p => o(...p)))}"/>`;
// شريط وادٍ يمر بنقاط (dx, dy)
function wadi(o, pts, w) {
  const L = [], R = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w;
    L.push(o(pts[i][0] + nx, pts[i][1] + ny)); R.unshift(o(pts[i][0] - nx, pts[i][1] - ny));
  }
  return curve([...L, ...R], true);
}
const line = (o, pts) => "M" + pts.map(p => o(...p)).map(p => f(p[0]) + "," + f(p[1])).join("L");
// بيوت صغيرة متناثرة حول خط
function houses(o, pts, spread, n, avoid = []) {
  let h = "";
  for (let i = 0; i < n; i++) {
    const t = rnd() * (pts.length - 1), k = Math.floor(t), u = t - k;
    const a = pts[k], b = pts[Math.min(k + 1, pts.length - 1)];
    const x = a[0] + (b[0] - a[0]) * u + (rnd() - .5) * spread * 2, y = a[1] + (b[1] - a[1]) * u + (rnd() - .5) * spread * 2;
    if (avoid.some(([ax, ay, r]) => Math.hypot(x - ax, y - ay) < r)) continue;
    const [px, py] = o(x, y), w = (10 + rnd() * 12) * U, d = (8 + rnd() * 10) * U;
    h += `<rect x="${f(px - w / 2)}" y="${f(py - d / 2)}" width="${f(w)}" height="${f(d)}"/>`;
  }
  return `<g class="hs">${h}</g>`;
}
function palms(o, cx, cy, r, n) {
  let h = "";
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r, [px, py] = o(cx + Math.cos(a) * d, cy + Math.sin(a) * d * .8);
    h += `<use href="#palm" transform="translate(${f(px)},${f(py)}) scale(${f(U * (38 + rnd() * 18))})"/>`;
  }
  return `<g class="pa">${h}</g>`;
}

function makka() {
  seed = 11;
  const o = at(21.4225, 39.8262);
  const spine = [[-700, -2200], [-350, -1300], [-120, -500], [0, 0], [180, 650], [220, 1250], [520, 1900], [1100, 2500]];
  let h = `<path class="wd" d="${wadi(o, spine, 320)}"/><path class="wd2" d="${curve(spine.map(p => o(...p)))}"/>`;
  // الطرق: إلى منى وعرفات شرقاً، وإلى المدينة شمالاً، وإلى جدة غرباً، وإلى اليمن جنوباً
  h += road(o, [[150, 300], [900, 700], [2200, 900], [3800, 300], [5600, -600], [7000, -1000]]);
  h += road(o, [[300, 1300], [-400, 2400], [-1700, 3800], [-3200, 5200]]);
  h += road(o, [[-150, -300], [-1200, -400], [-2600, -100], [-4500, 200]]);
  h += road(o, [[-500, -1800], [-300, -3200], [600, -4800], [2000, -5800]]);
  h += mountain(o, 620, -40, 380, 520, .2);      // أبو قبيس
  h += mountain(o, -720, 280, 470, 640, -.25);   // قعيقعان
  h += mountain(o, 900, -1150, 520, 420, .5);    // جبل خندمة
  h += mountain(o, -800, -1300, 420, 380, .1);   // جبل كُدي
  h += mountain(o, -500, 1550, 380, 300, .3);
  h += mountain(o, 1000, 1100, 420, 360, -.3);
  const h2 = at(21.4575, 39.858); h += mountain(h2, 0, 0, 520, 420, .4);   // حراء
  const h3 = at(21.377, 39.85); h += mountain(h3, 0, 0, 700, 520, -.2);    // ثور
  const mi = at(21.4133, 39.8933); h += `<path class="wd" d="${wadi(mi, [[-1600, 300], [0, 0], [1600, -350]], 260)}"/>` + mountain(mi, 0, 900, 1400, 420, -.1) + mountain(mi, 200, -800, 1400, 380, -.15);
  h += houses(o, spine, 330, 420, [[0, 0, 95]]);
  // صحن الكعبة
  const [kx, ky] = o(0, 0);
  h += `<circle class="mtf" cx="${f(kx)}" cy="${f(ky)}" r="${f(70 * U)}"/><circle class="mtf2" cx="${f(kx)}" cy="${f(ky)}" r="${f(38 * U)}"/>`;
  return `<g class="city c-mk">${h}</g>`;
}

function madina() {
  seed = 23;
  const o = at(24.4672, 39.6111);
  let h = "";
  // الحرّتان: الشرقية (واقم) والغربية (الوبرة)
  h += `<path class="hr" d="${blob(o, 4200, -800, 2700, 4600, .1, 22, .3)}"/>`;
  h += `<path class="hr" d="${blob(o, -4600, -400, 2600, 4800, -.05, 22, .3)}"/>`;
  // الأودية: العقيق غرباً، بطحان ورانوناء وقناة
  h += `<path class="wd" d="${wadi(o, [[-2600, -7000], [-2900, -3000], [-2500, 0], [-1900, 2600], [-900, 4400], [600, 5200]], 160)}"/>`;
  h += `<path class="wd" d="${wadi(o, [[-300, -6000], [-700, -3000], [-800, -800], [-1100, 1400], [-1800, 2700]], 90)}"/>`;
  h += `<path class="wd" d="${wadi(o, [[2600, -1000], [2000, 2000], [900, 3300], [-400, 4300]], 90)}"/>`;
  // النخيل: قباء والعوالي وحول المدينة
  h += palms(o, 400, -3100, 900, 70) + palms(o, 2300, -2900, 900, 60) + palms(o, 300, -5000, 800, 45) + palms(o, -1200, -1500, 700, 35) + palms(o, 1500, 600, 700, 30) + palms(o, -600, 900, 500, 15);
  // الطرق: إلى مكة جنوباً عبر قباء، وإلى الشام شمالاً، وإلى خيبر شمال شرق
  h += road(o, [[0, -200], [300, -1500], [400, -3100], [200, -5200], [-600, -8000]]);
  h += road(o, [[-100, 300], [-500, 1500], [-1300, 2600], [-2400, 4200], [-3200, 6500]]);
  h += road(o, [[200, 300], [1200, 1800], [2600, 3600], [4200, 5600]]);
  // أحد وعينين وسلع وعَير
  h += mountain(o, 200, 4100, 1900, 650, .05);
  h += mountain(o, 200, 3300, 260, 140, 0);
  h += mountain(o, -1180, 810, 650, 330, .5);
  h += mountain(o, -2200, -8200, 1500, 500, .2);
  // الخندق: من طرف الحرة الغربية إلى الشرقية شمال المدينة
  h += `<path class="kh" d="${line(o, [[-2900, 1500], [-2100, 2000], [-1200, 2050], [-300, 2350], [700, 2250], [1600, 1900]])}"/>`;
  h += houses(o, [[-500, -600], [0, 0], [400, 500]], 600, 300, [[0, 0, 60]]);
  h += houses(o, [[200, -3300], [500, -2800]], 350, 60) + houses(o, [[2000, -3200], [2600, -2600]], 400, 60);
  const [mx, my] = o(0, 0), w = 35 * U, d = 30 * U;
  h += `<rect class="msj" x="${f(mx - w / 2)}" y="${f(my - d / 2)}" width="${f(w)}" height="${f(d)}"/><rect class="msj2" x="${f(mx - w / 2 + w * .15)}" y="${f(my - d / 2 + d * .15)}" width="${f(w * .7)}" height="${f(d * .55)}"/>`;
  return `<g class="city c-md">${h}</g>`;
}

export const CITY_DEFS = `<defs>
<g id="palm"><path d="M0,0.15V-0.35" stroke="#5B4A2E" stroke-width="0.12"/><path d="M0,-0.35C-0.3,-0.55 -0.6,-0.45 -0.8,-0.2M0,-0.35C0.3,-0.55 0.6,-0.45 0.8,-0.2M0,-0.35C-0.2,-0.7 -0.4,-0.8 -0.55,-0.75M0,-0.35C0.2,-0.7 0.4,-0.8 0.55,-0.75M0,-0.35C0,-0.7 0.05,-0.85 0.1,-0.9" stroke="#6F8F4E" stroke-width="0.16" fill="none" stroke-linecap="round"/></g>
<pattern id="lava" width="${f(60 * U)}" height="${f(60 * U)}" patternUnits="userSpaceOnUse"><rect width="${f(60 * U)}" height="${f(60 * U)}" fill="#1A1613"/><circle cx="${f(15 * U)}" cy="${f(15 * U)}" r="${f(9 * U)}" fill="#2A221D"/><circle cx="${f(45 * U)}" cy="${f(40 * U)}" r="${f(7 * U)}" fill="#0F0C0A"/></pattern>
</defs>`;
export const cityLayer = () => makka() + madina();

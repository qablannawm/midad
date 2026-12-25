// تفاصيل داخل مكة والمدينة: الوديان والجبال والحرّات والبيوت والنخيل
// رسم تقريبي توضيحي، الإحداثيات بالأمتار من مركز كل مدينة
import { GEO } from "./map-geo.js?v=2";

const P = (la, lo) => [(lo - GEO.L0) * GEO.S * GEO.C, (GEO.A1 - la) * GEO.S];
// نقطة من مركز (la0, lo0) بإزاحة شرقاً dx وشمالاً dy بالأمتار
const at = (la0, lo0) => (dx, dy) => P(la0 + dy / 111320, lo0 + dx / (111320 * Math.cos(la0 * Math.PI / 180)));
const U = GEO.S / 111320; // وحدة رسم لكل متر تقريباً
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const f = n => n.toFixed(5);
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
// إطار محلي بالأمتار: يختصر أرقام المسارات الكثيفة (البيوت والنخيل) إلى أعداد صحيحة
const frame = o => { const a = o(0, 0), b = o(1, 0), c = o(0, 1); return `transform="matrix(${(b[0] - a[0]).toExponential(6)},0,0,${(c[1] - a[1]).toExponential(6)},${f(a[0])},${f(a[1])})"`; };
const m1 = v => Math.round(v * 2) / 2;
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
    h += `M${f(px - w / 2)},${f(py - d / 2)}h${f(w)}v${f(d)}h${f(-w)}Z`;
  }
  return `<path class="hs" d="${h}"/>`;
}
// نخيل: رمز مملوء صغير، كلها في مسار واحد (أخف بكثير من عناصر use)
function palms(o, cx, cy, r, n) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, dd = Math.sqrt(rnd()) * r, px = cx + Math.cos(a) * dd, py = cy + Math.sin(a) * dd * .8, s = 16 + rnd() * 8;
    // خمس سعفات حول نقطة
    for (let j = 0; j < 5; j++) {
      const t = j / 5 * Math.PI * 2 + rnd() * .5, ex = px + Math.cos(t) * s, ey = py + Math.sin(t) * s * .8, nx = -Math.sin(t) * s * .22, ny = Math.cos(t) * s * .22;
      d += `M${Math.round(px)},${Math.round(py)}L${Math.round(ex + nx)},${Math.round(ey + ny)}L${Math.round(ex - nx)},${Math.round(ey - ny)}Z`;
    }
  }
  return `<path class="pa" ${frame(o)} d="${d}"/>`;
}


// ===== بلدة كثيفة: بيوت متلاصقة تفصلها أزقّة، على نمط مجسّمات المتاحف =====
// streets: خطوط الأزقّة بالأمتار، inside(x,y): هل النقطة داخل العمران، step: كثافة البيوت
function segDist(px, py, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / l2));
  const qx = a[0] + vx * t - px, qy = a[1] + vy * t - py;
  return [Math.hypot(qx, qy), Math.atan2(vy, vx)];
}
const TILE = 260;   // تقسيم البيوت إلى مربعات ليتجاهل المتصفح ما هو خارج الشاشة
function town(o, { streets, inside, step = 22, gap = 6, x0, x1, y0, y1, court = .14, base = 0 }) {
  const H = {}, C = {};
  const segs = []; for (const st of streets) for (let i = 0; i < st.length - 1; i++) segs.push([st[i], st[i + 1], st.w || gap]);
  for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += step) {
    const cx = x + (rnd() - .5) * step * .2, cy = y + (rnd() - .5) * step * .2;
    const dens = inside(cx, cy); if (!dens || rnd() > dens) continue;
    let best = [1e9, 0], bw = gap;
    for (const [a, b, w] of segs) { const d = segDist(cx, cy, a, b); if (d[0] < best[0]) { best = d; bw = w; } }
    if (best[0] < bw + 4) continue;                           // الزقاق نفسه فارغ
    // البيت يوازي الزقاق القريب، بلا بيوت مائلة كالمعيّنات: زاوية الزقاق تُطوى إلى ربع دورة
    let sa = best[1] - base; sa -= Math.round(sa / (Math.PI / 2)) * (Math.PI / 2);
    const ang = base + (best[0] < 34 && Math.abs(sa) < .45 ? sa : 0) + (rnd() - .5) * .08;
    const w = step * (.7 + rnd() * .1), d = step * (.62 + rnd() * .16), c = Math.cos(ang), sn = Math.sin(ang);
    const corner = (u, v) => [m1(cx + u * c - v * sn), m1(cy + u * sn + v * c)];
    const key = Math.floor(cx / TILE) + "_" + Math.floor(cy / TILE);
    H[key] = (H[key] || "") + "M" + [corner(-w / 2, -d / 2), corner(w / 2, -d / 2), corner(w / 2, d / 2), corner(-w / 2, d / 2)].map(p => p[0] + "," + p[1]).join("L") + "Z";
    if (rnd() < court) { const k = .42; C[key] = (C[key] || "") + "M" + [corner(-w * k / 2, -d * k / 2), corner(w * k / 2, -d * k / 2), corner(w * k / 2, d * k / 2), corner(-w * k / 2, d * k / 2)].map(p => p[0] + "," + p[1]).join("L") + "Z"; }
  }
  return `<g class="tw" ${frame(o)}>${Object.values(H).map(d => `<path d="${d}"/>`).join("")}</g><g class="twc" ${frame(o)}>${Object.values(C).map(d => `<path d="${d}"/>`).join("")}</g>`;
}
// دار معروفة: مستطيل مذهّب بفناء
function dar(o, x, y, w, d, ang = 0) {
  const c = Math.cos(ang), sn = Math.sin(ang), corner = (u, v) => o(x + u * c - v * sn, y + u * sn + v * c);
  const r = (k) => "M" + [corner(-w * k / 2, -d * k / 2), corner(w * k / 2, -d * k / 2), corner(w * k / 2, d * k / 2), corner(-w * k / 2, d * k / 2)].map(p => f(p[0]) + "," + f(p[1])).join("L") + "Z";
  return `<path class="dar" d="${r(1)}"/><path class="dar-c" d="${r(.45)}"/>`;
}
const well = (o, x, y, r = 4) => { const [px, py] = o(x, y); return `<circle class="wl" cx="${f(px)}" cy="${f(py)}" r="${f(r * U)}"/>`; };
const rectM = (o, x, y, w, d) => { const a = o(x - w / 2, y + d / 2), b = o(x + w / 2, y - d / 2); return [a[0], a[1], b[0] - a[0], b[1] - a[1]]; };
const R = (o, cls, x, y, w, d) => { const [a, b, ww, dd] = rectM(o, x, y, w, d); return `<rect class="${cls}" x="${f(a)}" y="${f(b)}" width="${f(ww)}" height="${f(dd)}"/>`; };

// المسعى بالأمتار من الكعبة (شرقاً، شمالاً): من الصفا جنوباً إلى المروة شمالاً، في بطن الوادي شرقي المسجد
const MASA = [[130, -72], [124, 20], [116, 130], [109, 239]];
function makka() {
  seed = 11;
  const o = at(21.4225, 39.8262);
  const spine = [[-700, -2200], [-350, -1300], [-120, -500], [0, 0], [180, 650], [220, 1250], [520, 1900], [1100, 2500]];
  let h = `<path class="wd" d="${wadi(o, spine, 320)}"/><path class="twa" d="${wadi(o, spine.slice(1, 7), 430)}"/><path class="wd2" d="${curve(spine.map(p => o(...p)))}"/>`;
  // الطرق: إلى منى وعرفات شرقاً، وإلى المدينة شمالاً، وإلى جدة غرباً، وإلى اليمن جنوباً
  h += road(o, [[150, 300], [900, 700], [2200, 900], [3800, 300], [5600, -600], [7000, -1000]]);
  h += road(o, [[300, 1300], [-400, 2400], [-1700, 3800], [-3200, 5200]]);
  h += road(o, [[-150, -300], [-1200, -400], [-2600, -100], [-4500, 200]]);
  h += road(o, [[-500, -1800], [-300, -3200], [600, -4800], [2000, -5800]]);
  h += mountain(o, 400, -175, 270, 340, .2);     // أبو قبيس: يطلّ على الكعبة من الشرق، والصفا في سفحه
  h += mountain(o, -720, 280, 470, 640, -.25);   // قعيقعان
  h += mountain(o, 900, -1150, 520, 420, .5);    // جبل خندمة
  h += mountain(o, -800, -1300, 420, 380, .1);   // جبل كُدي
  h += mountain(o, -500, 1550, 380, 300, .3);
  h += mountain(o, 1000, 1100, 420, 360, -.3);
  const h2 = at(21.4575, 39.858); h += mountain(h2, 0, 0, 520, 420, .4);   // حراء
  const h3 = at(21.377, 39.85); h += mountain(h3, 0, 0, 700, 520, -.2);    // ثور
  const mi = at(21.4133, 39.8933); h += `<path class="wd" d="${wadi(mi, [[-1600, 300], [0, 0], [1600, -350]], 260)}"/>` + mountain(mi, 0, 900, 1400, 420, -.1) + mountain(mi, 200, -800, 1400, 380, -.15);
  // أزقّة مكة تتفرّع من صحن الكعبة على امتداد الوادي ونحو الشعاب
  const mkSt = [
    [[0, 60], [60, 300], [150, 650], [220, 1250]], [[0, -60], [-60, -320], [-140, -700], [-330, -1250]],
    [[60, 0], [260, 40], [480, 120], [700, 260]], [[-60, 0], [-260, -40], [-420, -120]],
    [[40, 40], [220, 260], [420, 420]], [[-40, 40], [-200, 230], [-300, 480]], [[40, -40], [240, -200], [420, -420], [560, -700]],
    [[-40, -40], [-220, -220], [-260, -520]], [[150, 650], [-60, 820], [-260, 1000]], [[220, 1250], [420, 1150], [640, 1050]],
    [[-140, -700], [80, -760], [300, -900]], [[-330, -1250], [-560, -1100]], [[150, 420], [330, 520]], [[-60, -320], [-250, -360]],
    Object.assign([...MASA], { w: 13 }),                        // المسعى: طريق مفتوح بين الصفا والمروة تصطفّ البيوت على جانبيه
    [[55, 20], [118, 20]], [[50, -40], [126, -55]], [[60, 110], [115, 140]]   // أزقّة من صحن الكعبة إلى المسعى
  ];
  const mtns = [[400, -175, 240, 310], [-720, 280, 420, 590], [900, -1150, 470, 370], [-800, -1300, 370, 330], [-500, 1550, 330, 250], [1000, 1100, 370, 310]];
  const inMt = (x, y) => mtns.some(([mx, my, rx, ry]) => ((x - mx) / rx) ** 2 + ((y - my) / ry) ** 2 < 1);
  h += town(o, {
    streets: mkSt, step: 24, base: 1.32, x0: -900, x1: 900, y0: -1500, y1: 1500,
    inside: (x, y) => {
      const r = Math.hypot(x, y); if (r < 62 || inMt(x, y)) return 0;
      let dm = 1e9; for (let i = 0; i < spine.length - 1; i++) dm = Math.min(dm, segDist(x, y, spine[i], spine[i + 1])[0]);
      const core = Math.max(0, 1 - r / 1500);
      return dm < 420 ? Math.min(1, .35 + core * .9) : dm < 620 ? core * .35 : 0;
    }
  });
  // المسعى بين الصفا والمروة، وهما رابيتان صغيرتان في طرفيه
  h += `<path class="masa" d="${wadi(o, MASA, 11)}"/><path class="masl" d="${curve(MASA.map(p => o(...p)))}"/>`;
  h += mountain(o, 132, -86, 24, 17, .1) + mountain(o, 108, 252, 22, 16, -.1);
  // آبار مكة القديمة
  h += well(o, -380, 260) + well(o, 300, -380) + well(o, -150, -820) + well(o, 260, 900) + well(o, 520, 300);
  // الدُّور المعروفة (مواضع تقريبية)
  h += dar(o, 230, 210, 30, 24, .3) + dar(o, 320, 170, 22, 18, .2) + dar(o, 180, 330, 32, 26, .4) + dar(o, 190, 90, 26, 20, .25) + dar(o, -200, -120, 24, 20, -.2) + dar(o, 40, -380, 28, 22, .1) + dar(o, 207, -100, 26, 22, .2) + dar(o, -52, 67, 30, 26, .1) + dar(o, -330, -180, 26, 22, -.15);   // آخرها دار عمر (تقريبي)
  // صحن الكعبة
  const [kx, ky] = o(0, 0);
  h += `<circle class="mtf" cx="${f(kx)}" cy="${f(ky)}" r="${f(58 * U)}"/><circle class="mtf2" cx="${f(kx)}" cy="${f(ky)}" r="${f(30 * U)}"/>`;
  // الكعبة وحِجر إسماعيل والمقام وزمزم
  { const c = Math.cos(.18), sn = Math.sin(.18), cr = (u, v) => o(u * c - v * sn, u * sn + v * c);
    h += `<path class="kb" d="M${[cr(-6, -5), cr(6, -5), cr(6, 5), cr(-6, 5)].map(p => f(p[0]) + "," + f(p[1])).join("L")}Z"/>`;
    const a = cr(-6, 5), b = cr(6, 5), m = cr(0, 16);
    h += `<path class="hj" d="M${f(a[0])},${f(a[1])}Q${f(m[0] * 2 - (a[0] + b[0]) / 2)},${f(m[1] * 2 - (a[1] + b[1]) / 2)} ${f(b[0])},${f(b[1])}"/>`;
    h += well(o, 16, 9, 1.6).replace('class="wl"', 'class="mq"') + well(o, 24, -10, 2.2); }
  return `<g class="city c-mk">${h}</g>`;
}


// دور الصحابة حول المسجد [x, y, عرض, عمق] بالأمتار (مواضع تقريبية)، ومنها دار عمر غربي المسجد قرب خوخة أبي بكر
const DARS_MD = [[0, -44, 14, 10], [-34, -46, 12, 9], [-52, -40, 11, 9], [-68, -44, 12, 10], [-84, -40, 12, 10], [-46, 0, 10, 8], [-48, -17, 13, 10], [-66, 8, 12, 9], [-66, 22, 12, 9], [-92, -4, 14, 11], [-96, 16, 14, 11],
   [72, -24, 20, 16], [88, -46, 14, 12], [64, -62, 12, 10], [100, -70, 14, 11], [84, 18, 12, 9], [100, 34, 12, 9], [118, 10, 14, 10], [70, 44, 12, 9],
   [22, 44, 13, 9], [56, 56, 14, 11], [4, 54, 16, 11], [-22, 56, 13, 10], [-42, 56, 13, 10], [-70, 48, 13, 10], [-96, 48, 13, 10], [-136, 62, 14, 11], [40, 86, 14, 11]
  ];

// مخطط المسجد النبوي والحجرات ودور الصحابة حوله (رسم تقريبي)
// المسجد مربع نحو مئة ذراع، القبلة جنوباً، والحجرات في الجهة الشرقية
function madinaPlan(o) {
  let h = R(o, "msj", 0, 0, 50, 50);
  h += R(o, "msj-r", 0, -19, 50, 12);                          // الظُّلّة جهة القبلة
  for (let x = -21; x <= 21; x += 6) for (const y of [-23, -17]) h += well(o, x, y, .55).replace('class="wl"', 'class="pl1"');   // سواري جذوع النخل
  h += R(o, "msj-r", 0, 22, 18, 5);                            // الصُّفّة
  h += R(o, "door", 25, -6, 1.6, 3) + R(o, "door", -25, -6, 1.6, 3) + R(o, "door", 0, 25, 3, 1.6);   // باب عثمان (جبريل)، باب الرحمة، باب الشمال
  // الحجرات (عن مخطط متحف السيرة): كل حجرة بيت مسقوف نحو ٥٫٨×٤ م وأمامه فناء ٤×٤ م من جهة الغرب.
  // حجرة عائشة وحدها ملاصقة لجدار المسجد الشرقي (وفيها القبور الثلاثة)، وحفصة جنوبها بفاصل ضيق،
  // وفاطمة شمالها بفاصل، وسودة شرقها، وبقية الحجرات بيوت منفصلة شرقي المسجد بينها وبين جداره طريق
  const room = (xw, y, w = 5.76, d = 4, cls = "hjr") => R(o, "hjr-y", xw + 2, y, 4, d) + R(o, cls, xw + 4 + w / 2, y, w, d);   // xw: الحافة الغربية للفناء
  h += room(25, -22.8, 6.17, 4.37, "hjr hjr-a");               // عائشة
  h += room(25, -27.8);                                        // حفصة
  h += room(26.3, -16.9);                                      // فاطمة
  h += room(40, -22.8);                                        // سودة
  for (let y = -9; y <= 21; y += 6.5) h += room(36, y);        // بقية حجرات أمهات المؤمنين
  h += R(o, "qbr", 33.2, -24.3, 2, .5) + R(o, "qbr", 33.6, -23.7, 2, .5) + R(o, "qbr", 34, -23.1, 2, .5);   // قبر النبي ﷺ ثم أبي بكر ثم عمر
  // مصلّى الجنائز
  h += R(o, "sq", 60, -2, 16, 24);
  // دور الصحابة حول المسجد
  DARS_MD.forEach(([x, y, w, d]) => h += R(o, x === 22 && y === 44 ? "hjr" : "dar2", x, y, w, d));   // دار أم حبيبة شمال المسجد
  h += well(o, 18, 86, 3);                                     // بئر حاء
  return `<g class="mplan">${h}</g>`;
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
  const mdSt = [
    [[30, 0], [300, -20], [700, 60]], [[-30, 0], [-300, 30], [-700, 80]], [[0, 30], [20, 300], [-60, 700]], [[0, -30], [30, -300], [120, -700]],
    [[30, 30], [260, 260], [500, 380]], [[-30, 30], [-260, 240], [-480, 420]], [[30, -30], [250, -250], [380, -560]], [[-30, -30], [-240, -260], [-420, -520]],
    [[-300, 30], [-330, 300]], [[300, -20], [330, -300]], [[20, 300], [300, 330]], [[30, -300], [-280, -330]]
  ];
  const salM = [-1180, 810, 600, 300];
  const edge = a => 560 + 120 * Math.sin(a * 3 + 1) + 60 * Math.cos(a * 5);
  { const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = edge(a) + 25; pts.push(o(Math.cos(a) * r / .9, Math.sin(a) * r)); } h = `<path class="twa" d="${curve(pts, true)}"/>` + h; }
  const keep = [[-6, 0, 80, 66], [60, -2, 22, 30], [38, -12, 32, 44], [34, 8, 16, 36], ...DARS_MD.map(([x, y, w, d]) => [x, y, w + 9, d + 9])];   // المسجد ومصلى الجنائز والدور المعروفة
  h += town(o, {
    streets: mdSt, step: 22, x0: -760, x1: 760, y0: -760, y1: 760, court: .22,
    inside: (x, y) => {
      if (keep.some(([kx, ky, w, d]) => Math.abs(x - kx) < w / 2 + 9 && Math.abs(y - ky) < d / 2 + 9)) return 0;
      if (((x - salM[0]) / salM[2]) ** 2 + ((y - salM[1]) / salM[3]) ** 2 < 1) return 0;
      const r = Math.hypot(x * .9, y), e = edge(Math.atan2(y, x));
      return r < e ? Math.min(1, .5 + (1 - r / e) * .8) : 0;
    }
  });
  // نخيل يحيط بالعمران كما في مجسّم المدينة
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, rr = 720 + rnd() * 160; h += palms(o, Math.cos(a) * rr, Math.sin(a) * rr * 1.05, 190, 9); }
  h += well(o, 15, 85, 3.5) + well(o, -260, 420) + well(o, 380, -200) + well(o, -420, -300);
  h += madinaPlan(o);
  h += houses(o, [[200, -3300], [500, -2800]], 350, 60) + houses(o, [[2000, -3200], [2600, -2600]], 400, 60);
  return `<g class="city c-md">${h}</g>`;
}

export const CITY_DEFS = "";
let cache = "";
export const cityLayer = () => cache || (cache = makka() + madina());

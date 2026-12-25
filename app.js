// مداد السيرة — منطق التطبيق
const C = window.MIDAD_CONFIG || {};
const DEMO = !C.url || !C.key;
let sb = null;
if (!DEMO) {
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  sb = createClient(C.url, C.key);
}

import * as T from "./tree.js?v=15";
import * as M from "./map.js?v=7";
const $ = id => document.getElementById(id);

// ===== علامة ﷺ: خط Markazi لا يحويها، فنضعها في عنصر بخطٍّ يحويها حتى لا ينكسر تشكيل ما قبلها =====
const SAW = "\uFDFA", SVGNS = "http://www.w3.org/2000/svg";
function sawText(n) {
  const p = n.parentNode; if (!p || (p.classList && p.classList.contains("saw"))) return;
  const parts = n.data.split(SAW), f = document.createDocumentFragment();
  parts.forEach((t, i) => {
    if (t) f.append(t);
    if (i < parts.length - 1) { const sp = p.namespaceURI === SVGNS ? document.createElementNS(SVGNS, "tspan") : document.createElement("span"); sp.setAttribute("class", "saw"); sp.textContent = SAW; f.append(sp); }
  });
  p.replaceChild(f, n);
}
function sawWrap(root) {
  if (!root) return;
  if (root.nodeType === 3) { if (root.data.includes(SAW)) sawText(root); return; }
  if (root.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(root.nodeName)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.data.includes(SAW) && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName) && !(n.parentNode.classList && n.parentNode.classList.contains("saw")) ? 1 : 2 });
  const L = []; while (w.nextNode()) L.push(w.currentNode); L.forEach(sawText);
}
new MutationObserver(ms => { for (const m of ms) for (const a of m.addedNodes) sawWrap(a); }).observe(document.body, { childList: true, subtree: true });
sawWrap(document.body);
const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const PARTS = ["قبل النبي ﷺ", "الطفولة والشباب", "البعثة ومكة", "الطريق إلى المدينة", "المدينة وبدر", "سنوات الابتلاء", "الفتح", "السنوات الأخيرة"];
const SRC = { ih: "ابن هشام", sh: "صحيح", po: "شعر", cx: "سياق" };

// الحالة المحفوظة على جهاز المستخدم
const store = {
  get(k, d) { try { const v = localStorage.getItem("midad:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("midad:" + k, JSON.stringify(v)); } catch {} }
};
let mode = store.get("mode", "adult");          // adult | kids
let fs = store.get("fs2", 21);
let EPS = store.get("eps", []);                  // قائمة الحلقات
let admin = false;
// تطبيقات المتجر: لا توجد لوحة تحكم إطلاقاً، الإدارة من الويب فقط
const STORE_APP = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); setTimeout(() => el.classList.remove("on"), 2200); }

// ===== البيانات =====
let seed = null;
async function loadSeed() { if (!seed) seed = await (await fetch("seed/episodes.json")).json(); return seed; }

async function fetchEpisodes() {
  try {
    if (DEMO) {
      const s = await loadSeed();
      EPS = s.episodes.map((e, i) => ({ ...e, published: i < 3 }));   // في التجربة: أول ٣ حلقات مفتوحة
    } else {
      const { data, error } = await sb.from("episodes").select("*").order("ord");
      if (error) throw error;
      EPS = data;
    }
    store.set("eps", EPS); SIDX = null;
  } catch (e) { if (!EPS.length) throw e; }
}

async function fetchBeats(id) {
  const key = "beats:" + id;
  try {
    let rows;
    if (DEMO) rows = (await loadSeed()).beats.filter(b => b.episode_id === id);
    else {
      const cols = admin ? "*" : "episode_id,idx,icon,src,title,body,quote,ref,words,age,kid_title,kid_body,kid_image";
      const { data, error } = await sb.from("beats").select(cols).eq("episode_id", id).order("idx");
      if (error) throw error;
      rows = data;
    }
    store.set(key, rows);
    return rows;
  } catch { return store.get(key, []); }
}

// ===== الواجهة =====
function syncMode() {
  document.body.classList.toggle("kids", mode === "kids");
  for (const [b, m] of [["mA", "adult"], ["mK", "kids"]]) { $(b).classList.toggle("on", mode === m); $(b).setAttribute("aria-pressed", mode === m); }
}
function setMode(m) { mode = m; store.set("mode", m); syncMode(); route(); }
const FS_MIN = 17, FS_MAX = 29;
function setFs(v) {
  fs = Math.max(FS_MIN, Math.min(FS_MAX, v)); store.set("fs2", fs); document.documentElement.style.setProperty("--fs", fs + "px");
  const a = $("fsm"), b = $("fsp"); if (a) a.disabled = fs <= FS_MIN; if (b) b.disabled = fs >= FS_MAX;
}
const fsCtl = () => `<span class="fsz" role="group" aria-label="حجم الخط"><button class="ib" id="fsm" type="button" aria-label="تصغير الخط" ${fs <= FS_MIN ? "disabled" : ""}>أ−</button><button class="ib" id="fsp" type="button" aria-label="تكبير الخط" ${fs >= FS_MAX ? "disabled" : ""}>أ+</button></span>`;

const icon = n => `<svg aria-hidden="true"><use href="#i-${esc(n || "book")}"/></svg>`;
const paras = t => esc(t).split("\n").map(l => l.trim() === "⸻" ? "<hr>" : l.trim() ? `<p>${l}</p>` : "").join("");

const ageChip = e => e.age_a == null ? "" : e.age_a < 0 ? "قبل<br>المولد" : e.age_a === 0 ? "المولد" : `<b>${AR(e.age_a)}</b>سنة`;
const cover = e => `img/${e.id}-cover.webp`;
let Q = "", CAT = "all";
const norm = t => String(t || "").replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").toLowerCase();
const epNum = () => { let n = 0; const m = {}; for (const e of EPS) { if (!e.optional) n++; m[e.id] = e.optional ? null : n; } return m; };
const ageTxt = e => e.age_a == null ? "" : e.age_a < 0 ? "قبل المولد" : e.age_a === 0 ? "عام المولد" : `عمره ${AR(e.age_a)} ${e.age_a > 10 ? "سنة" : e.age_a > 2 ? "سنوات" : "سنة"}`;

function timelineHTML() {
  const seen = new Set(store.get("seen", []));
  const nums = epNum();
  const nx = nextEp(), cur = nx || pathEps().slice(-1)[0] || null;
  const head = !nx ? (cur ? "أتممتَ كل الحلقات المنشورة" : "ابدأ رحلتك في السيرة") : doneSet().size ? "الحلقة التالية: " + AR(nums[nx.id] || "") : "ابدأ رحلتك في السيرة";
  let h = `<div class="tl" aria-label="خطّ السيرة"><div class="tlh"><b>${head}</b><small>${cur ? esc(ageTxt(cur)) : ""}</small></div><div class="tls" id="tls"><div class="tlr">`;
  let part = -1, prevLab = null;
  for (const e of EPS) {
    if (e.part !== part) { part = e.part; h += `<span class="tlp">${esc(PARTS[part] || "")}</span>`; }
    const open = e.published || admin;
    const cls = [open ? "" : "lk", seen.has(e.id) ? "sn" : "", cur && cur.id === e.id ? "cur" : "", e.optional ? "op" : ""].join(" ");
    let lab = e.age_a == null ? "" : e.age_a < 0 ? "قبل المولد" : e.age_a === 0 ? "المولد" : AR(e.age_a);
    const show = lab !== prevLab; prevLab = lab; if (lab === "قبل المولد") lab = "قبل";
    h += `<button class="tld ${cls}" ${open ? `data-ep="${e.id}"` : "disabled"} type="button" title="${esc(e.title)}" aria-label="${esc((e.optional ? "حلقة إضافية" : "الحلقة " + AR(nums[e.id])) + ": " + e.title)}"><i></i><small>${show ? lab : "&nbsp;"}</small></button>`;
  }
  return h + `</div></div></div>`;
}


// ===== الرحلة: قفل ناعم، حلقة بعد حلقة =====
const DK = () => mode === "kids" ? "done:kids" : "done";
const doneSet = () => new Set(store.get(DK(), []));
const pathEps = () => EPS.filter(e => e.published && !e.optional && (mode !== "kids" || e.kids_ready));
const nextEp = () => { const d = doneSet(); return pathEps().find(e => !d.has(e.id)) || null; };
const upcomingEp = () => EPS.find(e => !e.optional && !(e.published && (mode !== "kids" || e.kids_ready))) || null;
function isSoft(e) {
  if (admin || e.optional || !e.published) return false;
  const P = pathEps(), nx = nextEp(); if (!nx) return false;
  const i = P.indexOf(e); return i > P.indexOf(nx);
}
function markDone(id) { const d = store.get(DK(), []); if (!d.includes(id)) { d.push(id); store.set(DK(), d); } }
function journeyHTML() {
  const P = pathEps(); if (!P.length) return "";
  const d = doneSet(), n = P.filter(e => d.has(e.id)).length, nx = nextEp(), nums = epNum();
  const bar = `<span class="jbar"><i style="width:${Math.round(n / P.length * 100)}%"></i></span><small>أتممتَ ${AR(n)} من ${AR(P.length)}</small>`;
  if (nx) {
    const last = store.get("last", null), mid = last && last.id === nx.id && last.b;
    return `<button class="cont jr" data-ep="${nx.id}" ${mid ? `data-b="${last.b}"` : ""} type="button"><span class="n"><svg class="ic" aria-hidden="true"><use href="#i-play"/></svg></span><span><b>${n ? "تابع رحلتك" : "ابدأ رحلتك"} · الحلقة ${AR(nums[nx.id])}</b><small>${esc(nx.title)}</small>${bar}</span></button>`;
  }
  const up = upcomingEp();
  return `<div class="cont jr" style="cursor:default"><span class="n">✓</span><span><b>أحسنت! وصلتَ لآخر حلقة منشورة</b><small>${up ? "الحلقة التالية: " + esc(up.title) + " · تُنشر قريباً" : "أتممتَ السيرة كلها"}</small>${bar}</span></div>`;
}
function jModal(html) {
  let m = $("jm"); if (!m) { m = document.createElement("div"); m.id = "jm"; m.className = "jm"; document.body.appendChild(m); }
  m.innerHTML = `<div class="jbox">${html}</div>`; m.classList.add("on");
}
function jClose() { const m = $("jm"); if (m) m.classList.remove("on"); }
const JX = `<button class="ib jx" type="button" data-jx aria-label="إغلاق">✕</button>`;
const ORN = `<div class="jcel"><svg aria-hidden="true"><use href="#i-orn"/></svg></div>`;
function softPrompt(e) {
  const nx = nextEp(), nums = epNum();
  jModal(`${JX}<div class="jlk"><svg class="ic" aria-hidden="true"><use href="#i-lock"/></svg></div><h3>لم تصل لهذه الحلقة بعد</h3>
  <p>رحلتك الآن عند الحلقة ${AR(nums[nx.id])}: ${esc(nx.title)}</p>
  <button class="btn on" type="button" data-jgo="${nx.id}">انتقل إلى الحلقة ${AR(nums[nx.id])}</button>
  <button class="btn" type="button" data-jgo="${e.id}">اقرأها على أي حال</button>`);
}
function finishEp(id) {
  markDone(id);
  const nx = nextEp(), nums = epNum();
  const pl = Object.values(M.PL).find(p => (p.e || []).includes(id));
  const explore = `<div class="row2">${pl ? `<a class="btn" href="#map:${pl.id}"><svg class="ic" aria-hidden="true"><use href="#i-map"/></svg> مواضع الحلقة على الخريطة</a>` : ""}<a class="btn" href="#tree"><svg class="ic" aria-hidden="true"><use href="#i-tree"/></svg> شجرة الأنساب</a></div>`;
  if (nx) return jModal(`${JX}${ORN}<h3>أحسنت! أتممتَ الحلقة</h3><p>الحلقة التالية في رحلتك</p>
    <button class="cont" type="button" data-jgo="${nx.id}"><span class="n"><svg class="ic" aria-hidden="true"><use href="#i-play"/></svg></span><span><b>الحلقة ${AR(nums[nx.id])} · ${esc(nx.title)}</b><small>${esc(nx.when_txt || "")}</small></span></button>
    <button class="btn" type="button" data-jgo="">العودة للرئيسية</button>`);
  const up = upcomingEp();
  jModal(`${JX}${ORN}<h3>أحسنت! وصلتَ لآخر حلقة منشورة</h3>
    <p>${up ? "الحلقة التالية: <b>" + esc(up.title) + "</b> تُنشر قريباً" : "أتممتَ السيرة كلها، جزاك الله خيراً"}</p>
    <p style="margin-bottom:6px">إلى أن تُنشر، استكشف أماكن الحلقة وأشخاصها:</p>${explore}
    ${pushBox().replace("نبّهني بكل حلقة جديدة", "نبّهني عند النشر")}
    <button class="btn" type="button" data-jgo="">العودة للرئيسية</button>`);
}

function renderHome() {
  const last = store.get("last", null);
  const lastEp = last && EPS.find(e => e.id === last.id && e.published);
  let h = timelineHTML();
  h += `<div class="hero"><img src="img/${mode === "kids" ? "banner-kids" : "banner"}.webp" alt="مداد السيرة" width="1200" height="780" onerror="if(!this.dataset.r){this.dataset.r=1;this.src='https://qablannawm.github.io/midad/'+this.getAttribute('src')}"><p>${mode === "kids" ? "قصة النبي ﷺ مصوَّرةً للأطفال" : "سيرة النبي ﷺ كما رواها ابن هشام"}</p></div>`;
  h += journeyHTML();
  const nx0 = nextEp();
  if (lastEp && !doneSet().has(lastEp.id) && (!nx0 || nx0.id !== lastEp.id)) h += `<button class="cont" data-ep="${lastEp.id}" data-b="${last.b}" type="button"><span class="n"><svg class="ic" aria-hidden="true"><use href="#i-play"/></svg></span><span><b>تابع من حيث توقفت</b><small>${esc(lastEp.title)}</small></span></button>`;
  h += pushBox();
  if (admin) h += `<div class="adm"><b>لوحة التحكم</b> · مسجّل كمشرف<div class="row"><button class="btn" id="imp" type="button">استيراد المحتوى من seed</button><button class="btn" id="out" type="button">خروج</button></div></div>`;
  const parts = [...new Set(EPS.map(e => e.part))];
  const cats = [["all", "الكل"], ["open", "المتاحة"], ...(mode === "kids" ? [["kids", "مصوّرة للأطفال"]] : []), ...parts.map(p => ["p" + p, PARTS[p] || ""])];
  h += `<div class="srow"><div class="srch"><svg aria-hidden="true"><use href="#i-search"/></svg><input id="q" type="search" placeholder="ابحث عن حدث أو شخص…" value="${esc(Q)}" autocomplete="off"></div><button class="sic ${EMB === "tree" ? "on" : ""}" type="button" data-emb="tree" aria-label="شجرة الأنساب" aria-pressed="${EMB === "tree"}"><svg class="ic" aria-hidden="true"><use href="#i-tree"/></svg></button><button class="sic ${EMB === "map" ? "on" : ""}" type="button" data-emb="map" aria-label="خريطة السيرة" aria-pressed="${EMB === "map"}"><svg class="ic" aria-hidden="true"><use href="#i-map"/></svg></button></div>
  <div id="emb" class="emb ${EMB ? "open" : ""}"></div>
  <div class="cats" id="chips">${cats.map(([k, t]) => `<button class="chip2 ${CAT === k ? "on" : ""}" data-cat="${k}" type="button">${esc(t)}</button>`).join("")}</div>
  <div id="list"></div>`;
  $("app").innerHTML = h;
  renderList();
  openEmb(EMB);
  const t = $("tls"), c = t && t.querySelector(".cur");
  if (c) c.scrollIntoView({ block: "nearest", inline: "center" });
}

// فهرس بحث في نصوص كل الحلقات المنشورة (يُجلب مرة عند أول بحث)
let SIDX = null, SIDXING = false, UPX = false, HLQ = "";
async function loadSearchIndex() {
  if (SIDX || SIDXING) return; SIDXING = true;
  try {
    let rows;
    const ids = EPS.filter(e => e.published || admin).map(e => e.id);
    if (DEMO) rows = (await loadSeed()).beats.filter(b => ids.includes(b.episode_id));
    else { const { data, error } = await sb.from("beats").select("episode_id,idx,title,body,kid_title,kid_body").in("episode_id", ids); if (error) throw error; rows = data; }
    SIDX = {}; for (const b of rows) (SIDX[b.episode_id] = SIDX[b.episode_id] || []).push(b);
    if (Q.trim()) renderList();
  } catch { } finally { SIDXING = false; }
}
const beatsOf = id => (SIDX && SIDX[id]) || store.get("beats:" + id, []);
// يبحث عن الكلمة متجاهلاً التشكيل والهمزات، ويعيد موضعها في النص الأصلي
function findN(text, q) {
  text = String(text || ""); if (!q) return null;
  let n = "", map = [];
  for (let i = 0; i < text.length; i++) { const c = norm(text[i]); for (const ch of c) { n += ch; map.push(i); } }
  const k = n.indexOf(q); if (k < 0) return null;
  return [map[k], map[k + q.length - 1] + 1];
}
function hitIn(e, q) {
  const kids = mode === "kids";
  for (const b of beatsOf(e.id)) {
    const fields = kids ? [b.kid_title, b.kid_body, b.title, b.body] : [b.title, b.body];
    for (const f of fields) { const r = findN(f, q); if (r) return { b, f: String(f), r }; }
  }
  return null;
}
function snippet(h) {
  const t = h.f.replace(/\s+/g, " "), r = findN(t, HLQn());
  if (!r) return "";
  const s0 = Math.max(0, r[0] - 38), s1 = Math.min(t.length, r[1] + 46);
  return `<span class="snip"><i>${esc((mode === "kids" ? h.b.kid_title : "") || h.b.title)} · </i>${s0 ? "…" : ""}${esc(t.slice(s0, r[0]))}<mark>${esc(t.slice(r[0], r[1]))}</mark>${esc(t.slice(r[1], s1))}${s1 < t.length ? "…" : ""}</span>`;
}
const HLQn = () => norm(Q.trim());
function renderList() {
  const q = norm(Q.trim());
  const nums = epNum();
  const hits = {};
  const match = e => {
    if (CAT === "open" && !(e.published || admin)) return false;
    if (CAT === "kids" && !(e.published && e.kids_ready)) return false;
    if (CAT[0] === "p" && e.part !== +CAT.slice(1)) return false;
    if (!q) return true;
    if (norm([e.title, e.hook, e.when_txt, PARTS[e.part]].join(" ")).includes(q)) return true;
    if (!(e.published || admin)) return false;
    const h = hitIn(e, q); if (h) { hits[e.id] = h; return true; }
    return false;
  };
  const list = EPS.filter(match);
  const seen = new Set(store.get("seen", []));
  const lastId = (store.get("last", null) || {}).id;
  const reachIdx = Math.max(-1, ...EPS.map((e, i) => (seen.has(e.id) || e.id === lastId) ? i : -1));
  if (!list.length) { $("list").innerHTML = q ? emptySearch() : `<p class="empty">لا توجد حلقات هنا بعد.</p>`; return; }
  // الحلقات غير المنشورة: صفوف مدمجة، وتُطوى بعد أولها إلا عند البحث أو التصفية
  const closed = list.filter(e => !(e.published || admin));
  const fold = !q && CAT !== "open" && !UPX && closed.length > 1;
  const hidden = fold ? new Set(closed.slice(1).map(e => e.id)) : new Set();
  let h = `<div class="life" id="life">`;
  let part = -1;
  for (const e of list) {
    if (hidden.has(e.id)) continue;
    if (e.part !== part) { part = e.part; h += `<div class="part">${esc(PARTS[part] || "")}</div>`; }
    const open = e.published || admin;
    const label = `${e.optional ? "حلقة إضافية" : "الحلقة " + AR(nums[e.id])} · ${esc(e.title)}`;
    if (!open) {
      h += `<div class="uprow"><span class="age">${ageChip(e)}</span><svg class="ic" aria-hidden="true"><use href="#i-lock"/></svg><span class="t">${label}</span><small>تُنشر قريباً</small></div>`;
      if (fold && e === closed[0]) h += `<button class="upmore" type="button" id="upx">+${AR(closed.length - 1)} حلقة قادمة <span aria-hidden="true">⌄</span></button>`;
      continue;
    }
    const tag = admin && !e.published ? "مسودة" : mode === "kids" && e.published && !e.kids_ready ? "للكبار فقط الآن" : "";
    const ahead = EPS.indexOf(e) > reachIdx;
    const soft = isSoft(e), done = doneSet().has(e.id), hit = hits[e.id];
    h += `<button class="card ${soft ? "soft" : ""} ${done ? "done" : ""} ${ahead ? "ahead" : "reached"} ${e.optional ? "opt" : ""}" data-ep="${e.id}" ${hit ? `data-b="${hit.b.idx}" data-hl="1"` : ""} ${soft && !hit ? "data-soft" : ""} type="button">
      <span class="age">${ageChip(e)}</span>
      <span class="cimg">${`<img src="${cover(e)}" alt="" loading="lazy" onerror="if(!this.dataset.r&&!/^http/.test(this.getAttribute('src'))){this.dataset.r=1;this.src='https://qablannawm.github.io/midad/'+this.getAttribute('src')}else{this.remove()}">`}<span class="ph">${!soft ? "" : `<svg class="ic" aria-hidden="true"><use href="#i-lock"/></svg>`}</span>${done ? `<span class="dn">✓</span>` : ""}</span>
      <span class="ctx"><b>${label}</b>
      <small>${soft ? "لم تصل إليها بعد" : esc(e.when_txt)}</small>${tag ? `<em>${tag}</em>` : ""}${hit ? snippet(hit) : ""}</span></button>`;
  }
  if (UPX && !q && closed.length > 1) h += `<button class="upmore" type="button" id="upx">إخفاء الحلقات القادمة <span aria-hidden="true">⌃</span></button>`;
  $("list").innerHTML = h + `</div>`;
  requestAnimationFrame(() => {
    const life = $("life"); if (!life) return;
    const r = [...life.querySelectorAll(".card.reached")].pop();
    life.style.setProperty("--fill", r ? (r.offsetTop + 40) + "px" : "0px");
  });
}
function emptySearch() {
  const raw = Q.trim();
  const ppl = T.search(raw).filter(x => !T.isAnchor(x.id)).slice(0, 4), pls = M.search(raw).filter(x => M.PL[x.id]).slice(0, 4);
  const sug = [...ppl.map(x => `<button class="tc" type="button" data-tp="${x.id}" style="--cc:${(T.CLANS[x.c] || [])[1]}">${esc(x.n)}</button>`), ...pls.map(x => `<button class="tc" type="button" data-pl="${x.id}" style="--cc:${M.KIND[x.k][1]}">${esc(x.n)}</button>`)].join("");
  return `<div class="sempty"><b>لم نجد «${esc(raw)}» في الحلقات المنشورة</b>${sug ? `<div class="sugh">لكن وجدناه في شجرة الأنساب والخريطة:</div><div class="sugg">${sug}</div>` : `جرّب اسماً أقصر أو كلمة أخرى، أو ابحث في <a class="pn" href="#tree">شجرة الأنساب</a> و<a class="pn pl" href="#map">الخريطة</a>.`}</div>`;
}
document.addEventListener("input", ev => { if (ev.target.id === "q") { Q = ev.target.value; if (Q.trim()) loadSearchIndex(); renderList(); } });

const SKEL = `<div class="skel"><i style="height:30px;width:60%"></i><i style="height:18px;width:40%"></i><i style="height:64px"></i><i style="height:220px"></i><p class="empty sr">جارٍ التحميل…</p></div>`;
async function renderEpisode(id, focus) {
  const e = EPS.find(x => x.id === id);
  if (!e || !(e.published || admin)) { location.hash = ""; return; }
  $("app").innerHTML = SKEL;
  const beats = await fetchBeats(id);
  const kids = mode === "kids";
  const list = kids ? beats.filter(b => b.kid_body || admin) : beats;
  const yt = /^https:\/\//.test(e.yt || "") ? `<a class="btn yt" href="${esc(e.yt)}" target="_blank" rel="noopener" ${kids ? "data-gate" : ""}><svg class="ic" aria-hidden="true"><use href="#i-play"/></svg> شاهد الحلقة</a>` : "";
  let h = `<h2 class="eh">${esc(e.title)}</h2><div class="when">${esc(e.when_txt)}</div>
  ${kids ? "" : `<p class="hook">${esc(e.hook)}</p>`}
  <div class="acts">${kids && !list.length ? "" : yt}${list.length ? fsCtl() : ""}</div>`;
  if (admin) h += `<div class="adm"><b>إعدادات الحلقة</b>
    <div class="row"><button class="btn ${e.published ? "on" : ""}" id="pub" type="button">${e.published ? "✓ منشورة" : "انشر الحلقة"}</button>
    ${e.published ? `<button class="btn" id="ntf" type="button">📣 أرسل تنبيهاً للمتابعين</button>` : ""}
    <button class="btn ${e.kids_ready ? "on" : ""}" id="kr" type="button">${e.kids_ready ? "✓ نسخة الأطفال جاهزة" : "نسخة الأطفال غير جاهزة"}</button></div>
    <label>رابط يوتيوب</label><input id="yt" type="url" value="${esc(e.yt)}"><div class="row"><button class="btn" id="ytS" type="button">حفظ الرابط</button></div></div>`;
  if (kids && !list.length) h += `<div class="empty"><div class="lock"><svg class="ic" aria-hidden="true"><use href="#i-lock"/></svg></div>النسخة المصوّرة للأطفال من هذه الحلقة لم تجهز بعد.<br><button class="btn on kad" type="button" id="toAdult">اقرأها بنسخة الكبار</button></div>`;
  if (kids && list.length) h += kidsPager(list);
  else { let prev = {}; h += list.map((b, i) => { const x = beatHTML(b, kids, prev, list[i + 1]); prev = b; return x; }).join(""); }
  if (list.length) { const dn = doneSet().has(id); h += `<div class="fin"><button class="btn ${dn ? "" : "on"}" id="fin" type="button">${dn ? "✓ أتممتَ هذه الحلقة" : "أتممتُ الحلقة ✓"}</button></div>`; }
  $("app").innerHTML = h;
  if (kids) bindPager();
  store.set("last", { id, b: focus ?? 0 });
  { const seen = store.get("seen", []); if (!seen.includes(id)) { seen.push(id); store.set("seen", seen); } }
  const hq = HLQ; HLQ = "";
  if (focus != null) {
    const d = document.querySelector(`[data-i="${focus}"]`);
    if (d) {
      const m = hq ? markIn(d.querySelector(".body") || d, hq) : null;
      if (d.tagName === "DETAILS") { d.open = true; if (m) m.scrollIntoView({ block: "center" }); else { d.scrollIntoView({ block: "start" }); scrollBy(0, -(hh() + 8)); } }
      else { d.scrollIntoView({ block: "nearest", inline: "start" }); if (m) setTimeout(() => m.scrollIntoView({ block: "center" }), 350); }
    }
  } else { const d = document.querySelector("details.beat"); if (d) d.open = true; scrollTo(0, 0); }
  readProg();
}
const hh = () => document.querySelector("header").offsetHeight;
// تظليل كلمة البحث داخل الفقرة
function markIn(el, q) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let first = null;
  const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  for (const n of nodes) {
    const r = findN(n.data, q); if (!r) continue;
    const mk = document.createElement("mark"); const mid = n.splitText(r[0]); mid.splitText(r[1] - r[0]);
    mid.parentNode.replaceChild(mk, mid); mk.append(mid); if (!first) first = mk;
  }
  return first;
}
// شريط تقدّم القراءة (داخل الحلقة فقط)
function readProg() {
  const id = location.hash.slice(1).split(":")[0];
  const on = !!id && !document.body.classList.contains("treepage") && id !== "admin";
  document.body.classList.toggle("inep", on);
  const bar = document.querySelector("#rprog i"); if (!bar || !on) return;
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + "%";
}
addEventListener("scroll", () => {
  readProg();
  const tl = document.querySelector(".tl"); if (tl) tl.classList.toggle("mini", scrollY > 30);
}, { passive: true });

function kidsPager(list) {
  return `<div class="book" id="book">${list.map((b, i) => `<section class="page" data-i="${b.idx}">
    ${b.kid_image ? `<img class="kimg" src="${esc(b.kid_image)}" alt="" loading="${i < 2 ? "eager" : "lazy"}" onerror="if(!this.dataset.r&&!/^http/.test(this.getAttribute('src'))){this.dataset.r=1;this.src='https://qablannawm.github.io/midad/'+this.getAttribute('src')}else{this.remove()}">` : `<div class="kph">${icon(b.icon)}</div>`}
    <h3>${esc(b.kid_title || b.title)}</h3><div class="body">${M.linkify(T.linkify(paras(b.kid_body)))}</div>
    ${admin ? `<div class="adm"><button class="btn" type="button" data-edit="${b.idx}">✎ تعديل</button><div class="edbox" id="ed${b.idx}"></div></div>` : ""}
  </section>`).join("")}</div>
  <div class="pnav"><button class="btn" id="pv" type="button" aria-label="الصفحة السابقة">→ السابق</button><span class="dots" id="dots" role="group" aria-label="الصفحات">${list.map((_, i) => `<button type="button" class="${i ? "" : "on"}" data-pg="${i}" aria-label="صفحة ${AR(i + 1)}" ${i ? "" : `aria-current="true"`}><i></i></button>`).join("")}</span><button class="btn" id="nx" type="button" aria-label="الصفحة التالية">التالي ←</button></div>`;
}
function bindPager() {
  const bk = $("book"); if (!bk) return;
  const pages = [...bk.children], dots = [...$("dots").children];
  const cur = () => Math.round(Math.abs(bk.scrollLeft) / bk.clientWidth);
  const rtl = getComputedStyle(bk).direction === "rtl";
  const go = i => { i = Math.max(0, Math.min(pages.length - 1, i)); bk.scrollTo({ left: (rtl ? -1 : 1) * i * bk.clientWidth, behavior: "smooth" }); scrollTo({ top: bk.offsetTop - 70, behavior: "smooth" }); };
  bk.addEventListener("scroll", () => { const i = cur(); dots.forEach((d, k) => { d.classList.toggle("on", k === i); if (k === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); }); const id = location.hash.slice(1).split(":")[0]; store.set("last", { id, b: +pages[i].dataset.i }); }, { passive: true });
  $("nx").onclick = () => go(cur() + 1); $("pv").onclick = () => go(cur() - 1);
  dots.forEach((d, k) => d.onclick = () => go(k));
}

const QLAB = { sh: "نصّ الحديث الصحيح", po: "من الشعر كما رواه ابن هشام" };
function beatHTML(b, kids, prev = {}, next) {
  const title = kids ? (b.kid_title || b.title) : b.title;
  let body;
  if (kids) {
    body = (b.kid_image ? `<img class="kimg" src="${esc(b.kid_image)}" alt="" loading="lazy" onerror="if(!this.dataset.r&&!/^http/.test(this.getAttribute('src'))){this.dataset.r=1;this.src='https://qablannawm.github.io/midad/'+this.getAttribute('src')}else{this.remove()}">` : `<div class="kph">${icon(b.icon)}</div>`) + M.linkify(T.linkify(paras(b.kid_body)));
  } else {
    body = M.linkify(T.linkify(paras(b.body))) +
      (b.quote ? `<div class="qlab">${QLAB[b.src] || "نصّ ابن هشام"}</div><div class="q">«${esc(b.quote)}»</div>` : "") +
      (b.ref ? `<div class="ref">${esc(b.ref)}</div>` : "") +
      (b.words && b.words.length ? `<div class="words"><h4>كلمات من القصة</h4>${b.words.map(w => `<div><b>${esc(w[0])}</b>: ${esc(w[1])}</div>`).join("")}</div>` : "");
  }
  // الشارات تظهر فقط حين تختلف عن الفقرة السابقة
  const srcChip = b.src && b.src !== "cx" && b.src !== prev.src ? `<span class="chip s-${esc(b.src)}">${SRC[b.src] || ""}</span>` : "";
  const ageC = b.age && b.age !== prev.age ? `<span class="chip">${esc(b.age)}</span>` : "";
  const chips = kids || !(srcChip || ageC) ? "" : `<div class="chips">${srcChip}${ageC}</div>`;
  const ed = admin ? `<div class="adm"><button class="btn" type="button" data-edit="${b.idx}">✎ تعديل هذا الموضوع</button><div class="edbox" id="ed${b.idx}"></div></div>` : "";
  const nb = next ? `<button class="nextb" type="button" data-nextb="${next.idx}">الفقرة التالية: ${esc(kids ? (next.kid_title || next.title) : next.title)} <span aria-hidden="true">↓</span></button>` : "";
  return `<details class="beat" data-i="${b.idx}"><summary class="bs"><span class="ico">${icon(b.icon)}</span><span class="bt"><h3>${esc(title)}</h3>${chips}</span><span class="chev">⌄</span></summary><div class="body">${body}${ed}${nb}</div></details>`;
}

function editorHTML(b) {
  return `<label>العنوان (كبار)</label><input data-f="title" value="${esc(b.title)}">
  <label>النص (كبار)</label><textarea data-f="body">${esc(b.body)}</textarea>
  <label>عنوان الأطفال</label><input data-f="kid_title" value="${esc(b.kid_title)}">
  <label>نص الأطفال</label><textarea data-f="kid_body">${esc(b.kid_body)}</textarea>
  <label>وصف الصورة (للتوليد)</label><textarea data-f="kid_prompt" style="min-height:60px">${esc(b.kid_prompt)}</textarea>
  <label>صورة الأطفال (اسم الملف داخل مجلد img في GitHub، مثل img/e1-0.webp)</label><input data-f="kid_image" value="${esc(b.kid_image)}" dir="ltr">${b.kid_image ? `<img class="kimg" src="${esc(b.kid_image)}" alt="">` : ""}
  <div class="row"><button class="btn on" type="button" data-save="${b.idx}">حفظ</button></div>`;
}

// ===== حارس الوالدين: لا يُفتح يوتيوب من نسخة الأطفال إلا بعد سؤال حسابي =====
let GATE = "";
function parentGate(url) {
  GATE = url;
  const a = 3 + Math.floor(Math.random() * 6), b = 4 + Math.floor(Math.random() * 5), ans = a + b;
  const opts = [...new Set([ans, ans + 1, ans - 2, ans + 3])].sort(() => Math.random() - .5);
  jModal(`${JX}<div class="jlk"><svg class="ic" aria-hidden="true"><use href="#i-lock"/></svg></div><h3>للوالدين</h3>
  <p>سيُفتح يوتيوب خارج التطبيق. كم حاصل ${AR(a)} + ${AR(b)}؟</p>
  <div class="pg">${opts.map(o => `<button type="button" data-pgv="${o === ans ? 1 : 0}">${AR(o)}</button>`).join("")}</div>`);
}
function showErr() { $("app").innerHTML = `<div class="err"><div class="lock"><svg class="ic" aria-hidden="true"><use href="#i-wind"/></svg></div>تعذّر الاتصال. تأكد من الإنترنت.<br><button class="btn on" id="retry" type="button">أعد المحاولة</button></div>`; }

// ===== التنقّل =====
function route() {
  const [id, b] = location.hash.slice(1).split(":");
  closeSheet(); jClose();
  document.body.classList.toggle("treepage", id === "tree" || id === "tribes" || id === "map");
  TREE = MAP = null;
  readProg();
  if (id === "tree" || id === "tribes") return renderTree(b, id === "tribes");
  if (id === "map") return renderMap(b);
  if (id === "admin") { if (STORE_APP) { location.hash = ""; return renderHome(); } return renderLogin(); }
  if (id) renderEpisode(id, b != null && b !== "" ? +b : null); else renderHome();
}
function renderLogin() {
  if (DEMO) { $("app").innerHTML = `<p class="empty">لوحة التحكم تحتاج ربط Supabase في config.js</p>`; return; }
  if (admin) { location.hash = ""; return; }
  $("app").innerHTML = `<div class="adm"><b>دخول المشرف</b>
  <label>البريد</label><input id="em" type="email" autocomplete="username">
  <label>كلمة المرور</label><input id="pw" type="password" autocomplete="current-password">
  <div class="row"><button class="btn on" id="lg" type="button">دخول</button></div></div>`;
}

async function checkAdmin() {
  if (DEMO || STORE_APP) { admin = false; return; }
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { admin = false; return; }
  const { data } = await sb.from("admins").select("uid").eq("uid", session.user.id).maybeSingle();
  admin = !!data;
}

// ===== الأحداث =====
document.addEventListener("click", async ev => {
  if (treeClick(ev)) return;
  const ch = ev.target.closest("[data-cat]");
  if (ch) { CAT = ch.dataset.cat; document.querySelectorAll("[data-cat]").forEach(b => b.classList.toggle("on", b === ch)); renderList(); return; }
  const t = ev.target;
  const jg = t.closest("[data-jgo]");
  if (jg) { jClose(); location.hash = jg.dataset.jgo; if (!jg.dataset.jgo) route(); return; }
  if (t.closest("[data-jx]") || (t.closest("#jm") && !t.closest(".jbox"))) return jClose();
  if (t.closest("#jm a[href]")) { jClose(); return; }
  const pgv = t.closest("[data-pgv]");
  if (pgv) { const ok = pgv.dataset.pgv === "1"; jClose(); if (ok) window.open(GATE, "_blank", "noopener"); else toast("الإجابة غير صحيحة"); return; }
  const gt = t.closest("a[data-gate]");
  if (gt) { ev.preventDefault(); return parentGate(gt.href); }
  if (t.closest("#upx")) { UPX = !UPX; renderList(); return; }
  if (t.closest("#retry")) { $("app").innerHTML = SKEL; try { await fetchEpisodes(); route(); } catch { showErr(); } return; }
  if (t.closest("#toAdult")) return setMode("adult");
  const nb = t.closest("[data-nextb]");
  if (nb) {
    const cur = nb.closest("details"), nxt = document.querySelector(`details.beat[data-i="${nb.dataset.nextb}"]`);
    if (nxt) { if (cur) cur.open = false; nxt.open = true; requestAnimationFrame(() => { scrollTo({ top: nxt.getBoundingClientRect().top + scrollY - hh() - 6, behavior: "smooth" }); }); }
    return;
  }
  if (t.closest("#fin")) return finishEp(location.hash.slice(1).split(":")[0]);
  const ep = t.closest("[data-ep]");
  if (ep && ep.hasAttribute("data-soft")) { const e = EPS.find(x => x.id === ep.dataset.ep); if (e && isSoft(e)) return softPrompt(e); }
  if (ep) { HLQ = ep.dataset.hl ? norm(Q.trim()) : ""; location.hash = ep.dataset.ep + (ep.dataset.b ? ":" + ep.dataset.b : ""); return; }
  if (t.closest("#home") || t.closest("#bk") || t.closest("#hb")) { location.hash = ""; return; }
  if (t.closest("#mA")) return setMode("adult");
  if (t.closest("#mK")) return setMode("kids");
  const fz = t.closest("#fsm,#fsp");
  if (fz) { setFs(fs + (fz.id === "fsp" ? 2 : -2)); toast("حجم الخط " + AR(fs) + (fs >= FS_MAX ? " · الأكبر" : fs <= FS_MIN ? " · الأصغر" : "")); return; }

  // المشرف
  if (t.closest("#lg")) {
    const { error } = await sb.auth.signInWithPassword({ email: $("em").value.trim(), password: $("pw").value });
    if (error) return toast("تعذّر الدخول");
    await checkAdmin(); toast(admin ? "أهلاً بك" : "هذا الحساب ليس مشرفاً");
    await fetchEpisodes(); location.hash = ""; route(); return;
  }
  if (t.closest("#out")) { await sb.auth.signOut(); admin = false; await fetchEpisodes(); renderHome(); return; }
  if (t.closest("#imp")) return importSeed();
  if (t.closest("#push")) return enablePush();
  if (t.closest("#ntf")) {
    const eid = location.hash.slice(1).split(":")[0];
    if (!window.confirm("إرسال تنبيه لكل المشتركين عن هذه الحلقة؟")) return;
    toast("جارٍ الإرسال…");
    const { data, error } = await sb.functions.invoke("notufy", { body: { episode_id: eid } });
    if (error || data?.error) return toast("لم يُرسل: " + (data?.error || error.message));
    return toast("وصل التنبيه إلى " + AR(data.sent) + " جهاز");
  }
  const id = location.hash.slice(1).split(":")[0];
  if (t.closest("#pub") || t.closest("#kr")) {
    const e = EPS.find(x => x.id === id);
    const patch = t.closest("#pub") ? { published: !e.published, published_at: !e.published ? new Date().toISOString() : e.published_at } : { kids_ready: !e.kids_ready };
    const { error } = await sb.from("episodes").update(patch).eq("id", id);
    if (error) return toast("لم يُحفظ");
    Object.assign(e, patch); store.set("eps", EPS); toast("تم"); renderEpisode(id); return;
  }
  if (t.closest("#ytS")) {
    const u = $("yt").value.trim();
    if (u && !/^https:\/\//.test(u)) return toast("الرابط يبدأ بـ https://");
    const { error } = await sb.from("episodes").update({ yt: u }).eq("id", id);
    if (error) return toast("لم يُحفظ");
    EPS.find(x => x.id === id).yt = u; toast("تم"); return;
  }
  const edb = t.closest("[data-edit]");
  if (edb) {
    const box = $("ed" + edb.dataset.edit);
    if (box.innerHTML) { box.innerHTML = ""; return; }
    const b = store.get("beats:" + id, []).find(x => x.idx === +edb.dataset.edit);
    box.innerHTML = editorHTML(b); return;
  }
  const sv = t.closest("[data-save]");
  if (sv) {
    const idx = +sv.dataset.save, box = $("ed" + idx), patch = { updated_at: new Date().toISOString() };
    box.querySelectorAll("[data-f]").forEach(f => patch[f.dataset.f] = f.value);
    const { error } = await sb.from("beats").update(patch).eq("episode_id", id).eq("idx", idx);
    if (error) return toast("لم يُحفظ");
    toast("حُفظ، وظهر للمتابعين"); renderEpisode(id, idx);
  }
});

// تذكّر آخر موضوع فُتح
document.addEventListener("toggle", ev => {
  const d = ev.target; if (!d.matches || !d.matches("details.beat") || !d.open) return;
  const id = location.hash.slice(1).split(":")[0]; store.set("last", { id, b: +d.dataset.i });
}, true);

async function importSeed() {
  if (!confirm("سيُستبدل كل المحتوى في قاعدة البيانات بمحتوى seed. متأكد؟")) return;
  let s;
  try { seed = null; s = await loadSeed(); } catch { return toast("ملف seed غير موجود بعد. انتظر دقيقة وحاول."); }
  toast("جارٍ الاستيراد…");
  // نحافظ على حالة النشر الموجودة
  const cur = Object.fromEntries(EPS.map(e => [e.id, e]));
  const eps = s.episodes.map(e => ({ ...e, published: cur[e.id]?.published ?? false, yt: cur[e.id]?.yt || e.yt }));
  let { error } = await sb.from("episodes").upsert(eps);
  if (error) return toast("خطأ: " + error.message);
  for (let i = 0; i < s.beats.length; i += 50) {
    ({ error } = await sb.from("beats").upsert(s.beats.slice(i, i + 50)));
    if (error) return toast("خطأ: " + error.message);
  }
  await fetchEpisodes(); renderHome(); toast("تم استيراد " + AR(s.beats.length) + " موضوعاً");
}

// ===== شجرة الأنساب =====
let TREE = null, TMODE = false, MAP = null, EMB = null;
const TON = () => !!(TREE && $("tcv"));
const MON = () => !!(MAP && $("mcv"));
function sheetEls() {
  let sh = $("tsh");
  if (!sh) {
    document.body.insertAdjacentHTML("beforeend", `<div class="tbd" id="tbd"></div><div class="tsh" id="tsh" role="dialog" aria-modal="true"></div>`);
    sh = $("tsh");
  }
  return sh;
}
// في اللوحة المضمّنة: نرفع اللوحة لأعلى الشاشة حتى لا تغطيها الورقة
function embTop() {
  const e = $("emb"); if (!e || !e.classList.contains("open") || document.body.classList.contains("treepage")) return;
  const hh = document.querySelector("header").offsetHeight;
  scrollTo({ top: e.getBoundingClientRect().top + scrollY - hh - 6, behavior: "smooth" });
}
function showSheet(id, mini) {
  const sh = sheetEls();
  sh.innerHTML = T.card(id, mini);
  sh.classList.toggle("intree", !mini);
  sh.classList.add("on"); $("tbd").classList.toggle("on", mini); sh.scrollTop = 0; if (!mini) embTop();
}
function closeSheet() {
  const sh = $("tsh"); if (!sh) return;
  sh.classList.remove("on"); $("tbd").classList.remove("on");
}
function showTribe(id) {
  const sh = sheetEls();
  sh.innerHTML = T.tcard(id); sh.classList.add("intree", "on"); $("tbd").classList.remove("on"); sh.scrollTop = 0; embTop();
}
const fullBtn = href => `<a class="sic sm" href="${href}" aria-label="ملء الشاشة"><svg class="ic" aria-hidden="true"><use href="#i-max"/></svg></a>`;
function renderTree(focus, tribes, box = $("app"), emb = false) {
  TMODE = tribes; MAP = null;
  const cl = Object.entries(T.CLANS);
  box.innerHTML = `<div class="tpage ${emb ? "inemb" : ""}">
    ${emb ? "" : `<div class="tbar"><button class="back" id="bk" type="button">→ رجوع</button>
      <div class="srch"><svg aria-hidden="true"><use href="#i-search"/></svg><input id="tq" type="search" placeholder="ابحث عن ${tribes ? "قبيلة" : "شخص أو قبيلة"}…" autocomplete="off"></div></div>
    <div class="tres" id="tres"></div>`}
    <div class="tmrow"><div class="tmode" role="tablist"><button type="button" role="tab" data-tmode="1" class="${tribes ? "on" : ""}">القبائل</button><button type="button" role="tab" data-tmode="0" class="${tribes ? "" : "on"}">الأشخاص</button></div>
    ${tribes ? `<p class="thint">اكبس على قبيلة لتعرف أعلامها</p>` : `<div class="cats tcl">${cl.map(([k, [t, c]]) => `<button class="chip2" type="button" data-tcl="${k}" style="--cc:${c}"><i></i>${t}</button>`).join("")}</div>`}${emb ? fullBtn(tribes ? "#tribes" : "#tree") : ""}</div>
    <div class="tcv" id="tcv"></div>
    <div class="tzm"><button class="ib" type="button" data-z="1.35" aria-label="تكبير">+</button><button class="ib" type="button" data-z="0.74" aria-label="تصغير">−</button><button class="ib" type="button" id="tpr" aria-label="النبي ﷺ">ﷺ</button><button class="ib" type="button" id="tfit" aria-label="الشجرة كاملة">⤢</button></div>
    <div class="tsrc">${tribes ? "المصدر: سيرة ابن هشام" : emb ? "ابن هشام والأحاديث الصحيحة" : "المصدر: سيرة ابن هشام والأحاديث الصحيحة · الخط المتقطع: بينهما آباء لم يُذكروا"}</div></div>`;
  const ov = () => emb && $("tcv").insertAdjacentHTML("beforeend", embOv(tribes ? "#tribes" : "#tree", "افتح الشجرة", "max"));
  if (tribes) {
    TREE = T.mount($("tcv"), { tribes: true, onSelect: showTribe }); ov();
    if (focus && T.TN[focus]) { TREE.select(focus, { y: .32, now: true, k: .85 }); showTribe(focus); }
    else TREE.focus("t_quraysh", emb ? .6 : .72, .42, true);
    return;
  }
  TREE = T.mount($("tcv"), { onSelect: id => showSheet(id, false) }); ov();
  if (focus && T.N[focus]) TREE.select(focus, { y: .32, now: true, k: .95 });
  else TREE.focus("muhammad", emb ? .7 : .9, .45, true);
}
const epInfo = id => { const e = EPS.find(x => x.id === id); return e ? { t: e.title, open: !!(e.published || admin) } : null; };
const embOv = (href, txt, ic) => `<a class="embov" href="${href}" aria-label="${txt}"><span><svg class="ic" aria-hidden="true"><use href="#i-${ic}"/></svg>${txt}</span></a>`;
function showPlace(id) {
  const sh = sheetEls();
  sh.innerHTML = M.card(id, epInfo); sh.classList.add("intree", "on"); $("tbd").classList.remove("on"); sh.scrollTop = 0; embTop();
}
function showPlaceMini(id) {
  const sh = sheetEls();
  sh.innerHTML = M.card(id, epInfo, true);
  sh.classList.remove("intree"); sh.classList.add("on"); $("tbd").classList.add("on"); sh.scrollTop = 0;
  M.load().then(() => requestAnimationFrame(() => { if (!$("pmini")) return; const m = M.mount($("pmini")); m.select(id, { now: true, silent: true, y: .5 }); }));
}
async function renderMap(focus, box = $("app"), emb = false) {
  TREE = null;
  if (!M.ready()) { box.innerHTML = `<div class="tpage ${emb ? "inemb" : ""}"><div class="skel" style="padding:16px"><i style="height:100%;min-height:200px"></i></div></div>`; await M.load(); if (!box.isConnected || (emb ? EMB !== "map" : location.hash.slice(1).split(":")[0] !== "map")) return; }
  box.innerHTML = `<div class="tpage mpage ${emb ? "inemb" : ""}">
    ${emb ? "" : `<div class="tbar"><button class="back" id="bk" type="button">→ رجوع</button>
      <div class="srch"><svg aria-hidden="true"><use href="#i-search"/></svg><input id="mq" type="search" placeholder="ابحث عن مكان أو رحلة…" autocomplete="off"></div></div>
    <div class="tres" id="mres"></div>`}
    <div class="tmrow"><div class="cats tcl">${M.routeList().map(r => `<button class="chip2" type="button" data-mr="${r.id}" style="--cc:#C9A65E"><i></i>${esc(r.n)}</button>`).join("")}</div>${emb ? fullBtn("#map") : ""}</div>
    <div class="tcv" id="mcv"></div>
    <div class="tzm"><button class="ib" type="button" data-mz="1.5" aria-label="تكبير">+</button><button class="ib" type="button" data-mz="0.67" aria-label="تصغير">−</button><button class="ib" type="button" id="mmk" aria-label="مكة">⌂</button><button class="ib" type="button" id="mfit" aria-label="الخريطة كاملة">⤢</button></div>
    <div class="tsrc"><span style="color:#E8C46A">●</span> مدينة · <span style="color:#D9826A">◆</span> غزوة · <span style="color:#B8AC96">●</span> موضع · <span style="color:#D9B877">⌂</span> دار · المواقع تقريبية</div></div>`;
  MAP = M.mount($("mcv"), { onSelect: showPlace });
  if (emb) $("mcv").insertAdjacentHTML("beforeend", embOv("#map", "افتح الخريطة", "max"));
  if (focus && (M.PL[focus] || M.RT[focus])) { MAP.select(focus, { now: true }); showPlace(focus); }
}
function openEmb(x) {
  EMB = x; const box = $("emb"); if (!box) return;
  document.querySelectorAll("[data-emb]").forEach(b => { b.classList.toggle("on", b.dataset.emb === x); b.setAttribute("aria-pressed", b.dataset.emb === x); });
  box.classList.toggle("open", !!x); closeSheet();
  if (!x) { box.innerHTML = ""; TREE = MAP = null; return; }
  if (x === "map") renderMap(null, box, true); else renderTree(null, TMODE, box, true);
  requestAnimationFrame(() => box.scrollIntoView({ block: "nearest", behavior: "smooth" }));
}
function treeClick(ev) {
  const t = ev.target;
  const pl = t.closest("[data-pl]");
  if (pl) { ev.preventDefault(); if (MON()) MAP.select(pl.dataset.pl); else showPlaceMini(pl.dataset.pl); return true; }
  const mi = t.closest("[data-min]");
  if (mi && MON()) { closeSheet(); MAP.enter(mi.dataset.min); return true; }
  const eb = t.closest("[data-emb]");
  if (eb) { openEmb(EMB === eb.dataset.emb ? null : eb.dataset.emb); return true; }
  const tm = t.closest("[data-tmode]");
  if (tm) {
    const tribes = tm.dataset.tmode === "1"; closeSheet();
    if (document.body.classList.contains("treepage")) location.hash = tribes ? "#tribes" : "#tree";
    else renderTree(null, tribes, $("emb"), true);
    return true;
  }
  const mp = t.closest("[data-mp],[data-mr]");
  if (mp) {
    ev.preventDefault(); const id = mp.dataset.mp || mp.dataset.mr;
    if (MON()) { const r = $("mres"); if (r) r.innerHTML = ""; const q = $("mq"); if (q) { q.value = ""; q.blur(); } document.querySelectorAll("[data-mr]").forEach(b => b.classList.toggle("on", b.dataset.mr === id)); MAP.select(id); }
    else location.hash = "#map:" + id;
    return true;
  }
  if (MON()) {
    if (t.closest(".tx") || t.closest("#tbd")) { closeSheet(); return true; }
    const z = t.closest("[data-mz]"); if (z) { MAP.zoom(+z.dataset.mz); return true; }
    if (t.closest("#mmk")) { MAP.select("makka"); return true; }
    if (t.closest("#mfit")) { closeSheet(); document.querySelectorAll("[data-mr]").forEach(b => b.classList.remove("on")); MAP.fit(); return true; }
  }
  if (t.closest(".tx") || t.closest("#tbd")) { closeSheet(); if (TON()) TREE.select(null); return true; }
  const tt = t.closest("[data-tt]");
  if (tt) {
    ev.preventDefault(); const id = tt.dataset.tt;
    if (TON() && TMODE) { if ($("tres")) $("tres").innerHTML = ""; const q = $("tq"); if (q) { q.value = ""; q.blur(); } TREE.select(id, { y: .32 }); }
    else location.hash = "#tribes:" + id;
    return true;
  }
  const tp = t.closest("[data-tp]");
  if (tp && TMODE && TON()) { ev.preventDefault(); location.hash = "#tree:" + tp.dataset.tp; return true; }
  if (tp) {
    ev.preventDefault();
    const id = tp.dataset.tp;
    if (TON()) { if ($("tres")) $("tres").innerHTML = ""; const q = $("tq"); if (q) { q.value = ""; q.blur(); } TREE.select(id, { y: .32 }); }
    else showSheet(id, true);
    return true;
  }
  if (!TON()) return false;
  const z = t.closest("[data-z]"); if (z) { TREE.zoom(+z.dataset.z); return true; }
  if (t.closest("#tpr")) { closeSheet(); TREE.select(TMODE ? "t_hashim" : "muhammad", { y: .32 }); return true; }
  if (t.closest("#tfit")) { closeSheet(); TREE.select(null); TREE.fit(); return true; }
  const c = t.closest("[data-tcl]");
  if (c) {
    const on = !c.classList.contains("on");
    document.querySelectorAll("[data-tcl]").forEach(b => b.classList.toggle("on", on && b === c));
    closeSheet(); TREE.clan(on ? c.dataset.tcl : null); return true;
  }
  return false;
}
document.addEventListener("input", ev => {
  if (ev.target.id === "mq") {
    const r = M.search(ev.target.value);
    $("mres").innerHTML = r.map(x => `<button type="button" ${M.RT[x.id] ? "data-mr" : "data-mp"}="${x.id}"><span class="tdot" style="--cc:${M.RT[x.id] ? "#C9A65E" : M.KIND[x.k][1]}"></span><b>${esc(x.n)}</b><small>${M.RT[x.id] ? "طريق" : M.KIND[x.k][0]}</small></button>`).join("") || (ev.target.value.trim() ? `<p class="empty" style="padding:14px">لا نتائج</p>` : "");
    return;
  }
  if (ev.target.id !== "tq") return;
  const tr = T.searchTribes(ev.target.value), r = TMODE ? [] : T.search(ev.target.value);
  $("tres").innerHTML = r.filter(x => !T.isAnchor(x.id)).map(x => `<button type="button" data-tp="${x.id}"><span class="tdot" style="--cc:${(T.CLANS[x.c] || [])[1]}"></span><b>${esc(x.n)}</b><small>${esc(T.relation(x.id) || x.t || "")}</small></button>`).join("") + tr.map(x => `<button type="button" data-tt="${x.id}"><span class="tdot" style="--cc:${(T.CLANS[x.c] || [])[1]}"></span><b>${esc(x.n)}</b><small>قبيلة · ${esc(x.sub || "")}</small></button>`).join("") || (ev.target.value.trim() ? `<p class="empty" style="padding:14px">لا نتائج</p>` : "");
});

// ===== اسحب للأسفل للتحديث =====
// الشريط العلوي وخط السيرة ثابتان؛ المحتوى تحتهما ينزل ويظهر المؤشر في الفراغ
(() => {
  const ind = document.createElement("div"); ind.className = "ptr"; ind.innerHTML = `<span>↓</span>`; document.body.append(ind);
  const TH = 70; let y0 = null, d = 0, busy = false, top = 0;
  const blocked = t => busy || document.body.classList.contains("treepage") || t.closest(".emb,.tsh,.tv,.mv,.tl,input,textarea") || $("tsh")?.classList.contains("on");
  const parts = () => [...$("app").children].filter(c => !c.classList.contains("tl"));
  const move = (v, anim) => {
    for (const c of parts()) { c.style.transition = anim ? "transform .25s ease" : "none"; c.style.transform = v ? `translateY(${v}px)` : ""; }
    ind.style.transition = anim ? "all .25s ease" : "none";
    ind.style.top = top + Math.max(v - 44, 6) / 2 + "px";
    ind.style.opacity = Math.min(v / TH, 1);
    ind.style.transform = `translateX(-50%) rotate(${busy ? 0 : Math.min(v / TH, 1) * 180}deg)`;
    ind.classList.toggle("ready", v >= TH);
  };
  addEventListener("touchstart", e => {
    y0 = scrollY <= 0 && !blocked(e.target) && e.touches.length === 1 ? e.touches[0].clientY : null; d = 0;
    if (y0 !== null) { const tl = $("app").querySelector(".tl"); top = (tl || document.querySelector("header")).getBoundingClientRect().bottom; }
  }, { passive: true });
  addEventListener("touchmove", e => { if (y0 === null) return; d = Math.min((e.touches[0].clientY - y0) * .5, 120); if (d > 2 && scrollY <= 0) move(d); else if (d <= 0) { y0 = null; move(0); } }, { passive: true });
  addEventListener("touchend", async () => {
    if (y0 === null) return; y0 = null;
    if (d < TH) { move(0, true); return; }
    busy = true; ind.classList.add("spin"); move(56, true);
    try { await fetchEpisodes(); await route(); } catch {}
    move(56);
    setTimeout(() => { busy = false; ind.classList.remove("spin", "ready"); move(0, true); setTimeout(() => parts().forEach(c => { c.style.transition = ""; c.style.transform = ""; }), 300); }, 400);
  });
})();

// ===== التنبيهات =====
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
// داخل تطبيق المتجر (Capacitor) نستخدم التنبيهات الأصلية بدل تنبيهات الويب
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const FM = NATIVE ? window.Capacitor.Plugins.FirebaseMessaging : null;
function pushBox() {
  if (store.get("push", false)) return "";
  if (NATIVE) return FM ? `<button class="cont" id="push" type="button"><span class="n"><svg class="ic" aria-hidden="true"><use href="#i-bell"/></svg></span><span><b>نبّهني بكل حلقة جديدة</b><small>تنبيه واحد فقط عند نزول كل حلقة</small></span></button>` : "";
  if (!C.firebase || !C.vapidKey) return "";
  if (isIOS && !standalone)
    return `<div class="cont" style="cursor:default"><span class="n"><svg class="ic" aria-hidden="true"><use href="#i-bell"/></svg></span><span><b>أتودّ أن يصلك تنبيه بكل حلقة جديدة؟</b><small>اضغط زر المشاركة في Safari، ثم «إضافة إلى الشاشة الرئيسية»، وافتح التطبيق من هناك.</small></span></div>`;
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return "";
  if (Notification.permission === "denied") return "";
  return `<button class="cont" id="push" type="button"><span class="n"><svg class="ic" aria-hidden="true"><use href="#i-bell"/></svg></span><span><b>نبّهني بكل حلقة جديدة</b><small>تنبيه واحد فقط عند نزول كل حلقة</small></span></button>`;
}
async function enablePush() {
  if (NATIVE) return enableNativePush();
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return toast("لم تُفعَّل التنبيهات");
    const reg = await navigator.serviceWorker.ready;
    const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
    const { getMessaging, getToken } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js");
    const token = await getToken(getMessaging(initializeApp(C.firebase)), { vapidKey: C.vapidKey, serviceWorkerRegistration: reg });
    if (!token) throw new Error("no token");
    if (sb) await sb.from("push_tokens").upsert({ token, platform: isIOS ? "ios-web" : "web" }, { ignoreDuplicates: true });
    store.set("push", true); toast("تم! سننبّهك بكل حلقة جديدة"); renderHome();
  } catch (e) { toast("تعذّر تفعيل التنبيهات"); }
}

async function enableNativePush() {
  try {
    const { receive } = await FM.requestPermissions();
    if (receive !== "granted") return toast("لم تُفعَّل التنبيهات");
    const { token } = await FM.getToken();
    if (!token) throw new Error("no token");
    if (sb) await sb.from("push_tokens").upsert({ token, platform: isIOS ? "ios-app" : "android-app" }, { ignoreDuplicates: true });
    store.set("push", true); toast("تم! سننبّهك بكل حلقة جديدة"); renderHome();
  } catch (e) { toast("تعذّر تفعيل التنبيهات"); }
}
// الضغط على التنبيه يفتح الحلقة
if (FM) FM.addListener("notificationActionPerformed", (ev) => {
  const ep = ev?.notification?.data?.ep;
  if (ep) location.hash = ep;
});

// ===== البداية =====
addEventListener("hashchange", route);
if (DEMO) $("demo").innerHTML = `<div class="demo">وضع التجربة: البيانات من الملف المحلي</div>`;
setFs(fs);
const setHH = () => document.documentElement.style.setProperty("--hh", document.querySelector("header").offsetHeight + "px");
setHH(); addEventListener("resize", setHH);
syncMode();
let bootOk = true;
try { await checkAdmin(); await fetchEpisodes(); } catch { bootOk = false; showErr(); }
if (bootOk) route();
// شاشات الترحيب تُحمّل فقط عند أول فتح
try { if (localStorage.getItem("midad:onb1") !== "1" && !/admin/.test(location.hash)) import("./onboarding.js?v=4").then(o => o.maybeShow(m => { location.hash = "#e1"; if (m !== mode) setMode(m); })); } catch { }
if (!NATIVE && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

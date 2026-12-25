// شاشات الترحيب: تظهر مرة واحدة فقط عند أول فتح للتطبيق
const KEY = "midad:onb1";
const seen = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return true; } };
const mark = () => { try { localStorage.setItem(KEY, "1"); } catch { } };

const CSS = `
.onb{position:fixed;inset:0;z-index:9999;background:#14120F;color:#F1EADB;display:flex;flex-direction:column;direction:rtl;
  padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);animation:onbIn .35s ease}
@keyframes onbIn{from{opacity:0}to{opacity:1}}
.onb.out{opacity:0;transition:opacity .3s ease}
.onb-skip{position:absolute;top:calc(env(safe-area-inset-top) + 14px);left:16px;z-index:2;background:none;border:0;color:#A3998A;font-family:inherit;font-size:17px;font-weight:600;padding:10px;cursor:pointer}
.onb-track{flex:1;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}
.onb-track::-webkit-scrollbar{display:none}
.onb-s{flex:0 0 100%;scroll-snap-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:56px 28px 8px;box-sizing:border-box;text-align:center;min-width:0}
.onb-v{width:100%;max-width:360px;height:min(46vh,380px);position:relative;margin-bottom:28px;display:flex;align-items:center;justify-content:center}
.onb-s h2{font-size:clamp(28px,7.6vw,34px);line-height:1.35;margin:0 0 10px;color:#c9b27a;font-weight:700}
.onb-s p{font-size:19px;line-height:1.7;margin:0;color:#CFC5B4;max-width:320px}
.onb-ban{width:100%;height:100%;object-fit:cover;border-radius:24px;box-shadow:0 22px 50px -18px rgba(0,0,0,.7);border:1.5px solid #c9b27a55}
.onb-fan img{position:absolute;width:46%;aspect-ratio:3/4;object-fit:cover;border-radius:16px;border:2px solid #c9b27a;box-shadow:0 18px 40px -14px rgba(0,0,0,.8);top:50%;left:50%}
.onb-fan img:nth-child(1){transform:translate(-105%,-46%) rotate(-10deg)}
.onb-fan img:nth-child(2){transform:translate(-50%,-56%);z-index:2}
.onb-fan img:nth-child(3){transform:translate(5%,-46%) rotate(10deg)}
.onb-fan .lk{position:absolute;z-index:3;bottom:14%;left:50%;transform:translateX(-50%);background:#2A2520;border:1.5px solid #c9b27a;color:#c9b27a;border-radius:999px;padding:7px 16px;font-size:14px;white-space:nowrap}
.onb-tm{width:100%;height:100%;border-radius:24px;background:radial-gradient(circle at 30% 20%,#2A251F,#1C1915 70%);border:1.5px solid #c9b27a55;display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:22px;box-sizing:border-box}
.onb-tm .c{background:#272320;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#c9b27a;font-size:15px;font-weight:700}
.onb-tm svg{width:54px;height:54px}
.onb-tm .w{grid-column:1/-1;background:#272320;border-radius:18px;padding:14px 16px;font-size:16px;line-height:2;color:#F1EADB;text-align:right}
.onb-tm .w b{color:#c9b27a;border-bottom:1.5px solid #c9b27a;font-weight:700}
.onb-tm .w i{font-style:normal;color:#8FB3C9;border-bottom:1.5px dashed #8FB3C9}
.onb-ft{display:flex;flex-direction:column;align-items:center;gap:18px;padding:12px 28px 26px}
.onb-dots{display:flex;gap:8px}
.onb-dots i{width:8px;height:8px;border-radius:99px;background:#3B352E;transition:all .25s}
.onb-dots i.on{width:26px;background:#c9b27a}
.onb-go{width:100%;max-width:360px;height:54px;border:0;border-radius:16px;background:#c9b27a;color:#14120F;font-family:inherit;font-size:20px;font-weight:700;cursor:pointer}
.onb-btns{display:flex;gap:10px;width:100%;max-width:360px}.onb-btns .onb-go{flex:1.3}.onb-btns .onb-kid{flex:1;background:#2A2520;color:#c9b27a;border:1.5px solid #c9b27a}
@media (prefers-reduced-motion:reduce){.onb{animation:none}.onb-dots i{transition:none}}
.onb-v{overflow:hidden;border-radius:24px}
.onb-ban{transform:scale(1.08);transition:transform 6s ease-out}
.onb-s.on .onb-ban{transform:scale(1)}
.onb-k{position:absolute;top:14px;right:14px;background:rgba(20,18,15,.78);color:#c9b27a;border:1px solid #c9b27a66;border-radius:999px;padding:6px 14px;font-size:14px;font-weight:700;backdrop-filter:blur(4px)}
.onb-tags{position:absolute;bottom:14px;left:0;right:0;display:flex;justify-content:center;gap:10px}
.onb-tags b{display:flex;align-items:center;gap:6px;background:rgba(20,18,15,.85);color:#c9b27a;border:1px solid #c9b27a;border-radius:999px;padding:7px 14px;font-size:14px}
.onb-tags svg{width:18px;height:18px}
.onb-s h2,.onb-s p{opacity:0;transform:translateY(10px);transition:opacity .5s ease .15s,transform .5s ease .15s}
.onb-s.on h2,.onb-s.on p{opacity:1;transform:none}
.onb-s.on p{transition-delay:.3s}
@media (prefers-reduced-motion:reduce){.onb-ban,.onb-s h2,.onb-s p{transition:none;transform:none}}
.onb-svg{direction:ltr;width:100%;height:100%;border-radius:24px;background:radial-gradient(circle at 30% 20%,#2A251F,#1C1915 75%);border:1.5px solid #c9b27a55;font-family:inherit}
.onb-svg text{text-anchor:middle;font-weight:700}
.onb-svg .ln{fill:none;stroke:#3B352E;stroke-width:2.5}
.onb-svg .hl{stroke:#c9b27a;stroke-width:3;stroke-dasharray:420;stroke-dashoffset:420}
.onb-s.on .onb-svg .hl{animation:draw 1.6s ease .5s forwards}
@keyframes draw{to{stroke-dashoffset:0}}
.onb-svg .nd rect{fill:#272320;stroke:#c9b27a88;stroke-width:1.5}.onb-svg .nd text{fill:#F1EADB;font-size:17px}
.onb-svg .me rect{fill:#c9b27a;stroke:none}.onb-svg .me text{fill:#1C1915;font-size:18px}
.onb-svg .tap rect{stroke:#c9b27a;stroke-width:2.5}.onb-svg .tap text{fill:#c9b27a}
.onb-svg .rip,.onb-svg .rip2{fill:none;stroke:#fff;stroke-width:3;opacity:0;transform-box:fill-box;transform-origin:center}
.onb-s.on .rip,.onb-s.on .rip2{animation:rip 1.8s ease-out .3s infinite}
@keyframes rip{0%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:scale(2.4)}}
.onb-svg .bub{opacity:0}.onb-s.on .bub{animation:fade .5s ease 1.8s forwards}
@keyframes fade{to{opacity:1}}
.onb-svg .bub rect{fill:#c9b27a}.onb-svg .bub text{fill:#1C1915;font-size:16px}
.mp .sea{fill:#101417}.mp .land{fill:#2b261f;stroke:#c9b27a;stroke-width:.8}
.mp .hj{fill:none;stroke:#c9b27a;stroke-width:2;stroke-dasharray:5 4}
.mp .pb{fill:#c9b27a}.mp .ps{fill:#A3998A}
.mp .pt{fill:#CFC5B4;font-size:12px;text-anchor:end}.mp .pt.b{fill:#F1EADB;font-size:14px}
.mp .call{opacity:0}.onb-s.on .mp .call{animation:fade .5s ease 1.4s forwards}
.mp .call rect,.mp .call path{fill:#c9b27a}.mp .ct{fill:#14120F;font-size:15px;text-anchor:end}.mp .cs{fill:#1C1915;font-size:12px;font-weight:600;text-anchor:end}
@media (prefers-reduced-motion:reduce){.onb-s .hl{stroke-dashoffset:0}.onb-svg .bub,.mp .call{opacity:1}.onb-s.on .rip,.onb-s.on .rip2{animation:none}}
`;

// أربع بطاقات: افتتاحية القصة، الشجرة، الخريطة، ونسخة الأطفال مع البداية
const TREE = `<svg class="onb-svg" viewBox="0 0 360 380">
  <path class="ln" d="M180 78V112M90 112H270M90 112V150M270 112V150M90 196V236M270 196V236"/>
  <path class="ln hl" d="M180 78V112H90V150M90 196V236M180 112H270V150M270 196V236"/>
  <g class="nd"><rect x="115" y="34" width="130" height="44" rx="22"/><text x="180" y="62">عبد المطلب</text></g>
  <g class="nd"><rect x="30" y="150" width="120" height="46" rx="23"/><text x="90" y="179">عبد الله</text></g>
  <g class="nd"><rect x="210" y="150" width="120" height="46" rx="23"/><text x="270" y="179">أبو طالب</text></g>
  <g class="nd me"><rect x="22" y="236" width="136" height="50" rx="25"/><text x="90" y="268">محمد ﷺ</text></g>
  <g class="nd tap"><rect x="210" y="236" width="120" height="50" rx="25"/><text x="270" y="268">علي</text><circle class="rip" cx="300" cy="276" r="10"/></g>
  <g class="bub"><rect x="95" y="314" width="170" height="44" rx="14"/><text x="180" y="342">ابن عمّه وزوج ابنته</text></g>
</svg>`;
const P = (la, lo) => [((lo - 24) * 36.82).toFixed(1), ((40 - la) * 40).toFixed(1)];
const PINS = [["مكة", 21.42, 39.83, 1], ["المدينة", 24.47, 39.61, 1], ["بدر", 23.78, 38.79], ["الطائف", 21.27, 40.42, 0, 1], ["خيبر", 25.7, 39.29], ["تبوك", 28.38, 36.57, 0, 1]];
const [mx, my] = P(21.42, 39.83), [dx, dy] = P(24.47, 39.61);
const MAP = LAND => `<svg class="onb-svg mp" viewBox="425 430 320 370">
  <rect x="425" y="430" width="320" height="370" class="sea"/><path class="land" d="${LAND}"/>
  <path class="hj" d="M${mx},${my} C${+mx - 40},${+my - 50} ${+dx - 30},${+dy + 50} ${dx},${dy}"/>
  ${PINS.map(([n, la, lo, big, r]) => { const [x, y] = P(la, lo); return `<circle class="${big ? "pb" : "ps"}" cx="${x}" cy="${y}" r="${big ? 5 : 3.5}"/><text class="pt${big ? " b" : ""}" x="${r ? +x + 9 : +x - 9}" y="${+y + 5}"${r ? ` style="text-anchor:start"` : ""}>${n}</text>`; }).join("")}
  <circle class="rip2" cx="${dx}" cy="${dy}" r="8"/>
  <g class="call"><path d="M${+dx + 8},${dy} L${+dx + 22},${+dy - 8} L${+dx + 22},${+dy + 8}Z"/><rect x="${+dx + 21}" y="${+dy - 28}" width="140" height="56" rx="12"/><text x="${+dx + 151}" y="${+dy - 6}" class="ct">المدينة</text><text x="${+dx + 151}" y="${+dy + 16}" class="cs">إليها هاجر النبي</text></g>
</svg>`;
const SLIDES = [
  { img: "img/e2-cover.webp", k: "قبل أكثر من ١٤٠٠ عام",
    t: "في وادٍ غير ذي زرع…", p: "بدأت قصةٌ غيّرت وجه العالم. سيرة النبي ﷺ كما رواها ابن هشام، حلقةً بعد حلقة." },
  { v: TREE, k: "شجرة الأنساب",
    t: "من هو؟ وما صلته بالنبي؟", p: "اضغط على أي اسم في القصة، فتظهر لك صلة قرابته بالنبي ﷺ في شجرة الأنساب." },
  { v: "MAP", k: "خريطة السيرة",
    t: "أين وقعت الأحداث؟", p: "اضغط على أي مكان في القصة، فيأخذك إلى موقعه في الجزيرة العربية ويحكي لك ما جرى فيه." },
  { img: "img/banner-kids.webp", k: "لك ولأطفالك", last: 1,
    t: "والقصة تبدأ من هنا", p: "نسخة للكبار بالنص الأصلي، ونسخة مبسّطة للأطفال تُحكى قبل النوم." },
];

export async function maybeShow(onStart) {
  if (seen() || /admin/.test(location.hash)) return;
  let land = ""; try { land = (await import("./map-geo.js?v=2")).LAND; } catch { }
  const st = document.createElement("style"); st.textContent = CSS; document.head.append(st);
  const el = document.createElement("div"); el.className = "onb"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "مرحباً");
  el.innerHTML = `<button class="onb-skip">تخطّي</button>
    <div class="onb-track">${SLIDES.map(s => `<section class="onb-s"><div class="onb-v">${s.img ? `<img class="onb-ban" src="${s.img}" alt="">` : s.v === "MAP" ? MAP(land) : s.v}<span class="onb-k">${s.k}</span></div><h2>${s.t}</h2><p>${s.p}</p></section>`).join("")}</div>
    <div class="onb-ft"><div class="onb-dots">${SLIDES.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div><div class="onb-btns"><button class="onb-go">التالي</button><button class="onb-go onb-kid" hidden>للأطفال</button></div></div>`;
  document.body.append(el);
  const tr = el.querySelector(".onb-track"), dots = [...el.querySelectorAll(".onb-dots i")], go = el.querySelector(".onb-go"), kid = el.querySelector(".onb-kid"), slides = [...el.querySelectorAll(".onb-s")];
  let cur = 0; slides[0].classList.add("on");
  const close = () => { mark(); el.classList.add("out"); setTimeout(() => { el.remove(); st.remove(); }, 320); };
  const sync = () => {
    const w = tr.clientWidth || 1; cur = Math.min(SLIDES.length - 1, Math.max(0, Math.round(Math.abs(tr.scrollLeft) / w)));
    dots.forEach((d, i) => d.classList.toggle("on", i === cur));
    const last = cur === SLIDES.length - 1;
    go.textContent = last ? "ابدأ (كبار)" : "التالي"; kid.hidden = !last;
    slides.forEach((x, i) => x.classList.toggle("on", i === cur));
  };
  tr.addEventListener("scroll", () => requestAnimationFrame(sync), { passive: true });
  const start = m => { close(); if (onStart) onStart(m); else location.hash = "#e1"; };
  kid.onclick = () => start("kids");
  go.onclick = () => cur === SLIDES.length - 1 ? start("adult") : slides[cur + 1].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  el.querySelector(".onb-skip").onclick = close;
  addEventListener("keydown", function k(e) { if (!el.isConnected) return removeEventListener("keydown", k);
    if (e.key === "Escape") close(); if (e.key === "ArrowLeft") go.click(); if (e.key === "ArrowRight" && cur) slides[cur - 1].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); });
}

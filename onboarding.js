// شاشات الترحيب: تظهر مرة واحدة فقط عند أول فتح للتطبيق
const KEY = "midad:onb1";
const seen = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return true; } };
const mark = () => { try { localStorage.setItem(KEY, "1"); } catch { } };

const CSS = `
.onb{position:fixed;inset:0;z-index:9999;background:#15141f;color:#ece6d6;display:flex;flex-direction:column;direction:rtl;
  padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);animation:onbIn .35s ease}
@keyframes onbIn{from{opacity:0}to{opacity:1}}
.onb.out{opacity:0;transition:opacity .3s ease}
.onb-skip{position:absolute;top:calc(env(safe-area-inset-top) + 14px);left:16px;z-index:2;background:none;border:0;color:#a7a2b8;font:600 15px/1 inherit;font-family:inherit;padding:10px;cursor:pointer}
.onb-track{flex:1;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}
.onb-track::-webkit-scrollbar{display:none}
.onb-s{flex:0 0 100%;scroll-snap-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:56px 28px 8px;box-sizing:border-box;text-align:center;min-width:0}
.onb-v{width:100%;max-width:360px;height:min(46vh,380px);position:relative;margin-bottom:28px;display:flex;align-items:center;justify-content:center}
.onb-s h2{font-size:clamp(24px,6.6vw,30px);line-height:1.35;margin:0 0 10px;color:#c9b27a;font-weight:800}
.onb-s p{font-size:17px;line-height:1.8;margin:0;color:#c8c2d6;max-width:320px}
.onb-ban{width:100%;height:100%;object-fit:cover;border-radius:24px;box-shadow:0 22px 50px -18px rgba(0,0,0,.7);border:1.5px solid #c9b27a55}
.onb-fan img{position:absolute;width:46%;aspect-ratio:3/4;object-fit:cover;border-radius:16px;border:2px solid #c9b27a;box-shadow:0 18px 40px -14px rgba(0,0,0,.8);top:50%;left:50%}
.onb-fan img:nth-child(1){transform:translate(-105%,-46%) rotate(-10deg)}
.onb-fan img:nth-child(2){transform:translate(-50%,-56%);z-index:2}
.onb-fan img:nth-child(3){transform:translate(5%,-46%) rotate(10deg)}
.onb-fan .lk{position:absolute;z-index:3;bottom:14%;left:50%;transform:translateX(-50%);background:#28263b;border:1.5px solid #c9b27a;color:#c9b27a;border-radius:999px;padding:7px 16px;font-size:14px;white-space:nowrap}
.onb-tm{width:100%;height:100%;border-radius:24px;background:radial-gradient(circle at 30% 20%,#2a2840,#1c1b2e 70%);border:1.5px solid #c9b27a55;display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:22px;box-sizing:border-box}
.onb-tm .c{background:#24223a;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#c9b27a;font-size:15px;font-weight:700}
.onb-tm svg{width:54px;height:54px}
.onb-tm .w{grid-column:1/-1;background:#24223a;border-radius:18px;padding:14px 16px;font-size:16px;line-height:2;color:#ece6d6;text-align:right}
.onb-tm .w b{color:#c9b27a;border-bottom:1.5px solid #c9b27a;font-weight:700}
.onb-tm .w i{font-style:normal;color:#8fb3d9;border-bottom:1.5px dashed #8fb3d9}
.onb-ft{display:flex;flex-direction:column;align-items:center;gap:18px;padding:12px 28px 26px}
.onb-dots{display:flex;gap:8px}
.onb-dots i{width:8px;height:8px;border-radius:99px;background:#4a4760;transition:all .25s}
.onb-dots i.on{width:26px;background:#c9b27a}
.onb-go{width:100%;max-width:360px;height:54px;border:0;border-radius:16px;background:#c9b27a;color:#1c1b2e;font:800 17px/1 inherit;font-family:inherit;cursor:pointer}
@media (prefers-reduced-motion:reduce){.onb{animation:none}.onb-dots i{transition:none}}
.onb-v{overflow:hidden;border-radius:24px}
.onb-ban{transform:scale(1.08);transition:transform 6s ease-out}
.onb-s.on .onb-ban{transform:scale(1)}
.onb-k{position:absolute;top:14px;right:14px;background:rgba(21,20,31,.78);color:#c9b27a;border:1px solid #c9b27a66;border-radius:999px;padding:6px 14px;font-size:14px;font-weight:700;backdrop-filter:blur(4px)}
.onb-tags{position:absolute;bottom:14px;left:0;right:0;display:flex;justify-content:center;gap:10px}
.onb-tags b{display:flex;align-items:center;gap:6px;background:rgba(21,20,31,.85);color:#c9b27a;border:1px solid #c9b27a;border-radius:999px;padding:7px 14px;font-size:14px}
.onb-tags svg{width:18px;height:18px}
.onb-s h2,.onb-s p{opacity:0;transform:translateY(10px);transition:opacity .5s ease .15s,transform .5s ease .15s}
.onb-s.on h2,.onb-s.on p{opacity:1;transform:none}
.onb-s.on p{transition-delay:.3s}
@media (prefers-reduced-motion:reduce){.onb-ban,.onb-s h2,.onb-s p{transition:none;transform:none}}
`;

// قصة قصيرة على خمس بطاقات: كل بطاقة مشهد، وتنتهي بدعوة لبدء الحلقة الأولى
const SLIDES = [
  { img: "img/e2-cover.webp", k: "قبل أكثر من ١٤٠٠ عام",
    t: "في وادٍ غير ذي زرع…", p: "بين جبال مكة السوداء، بئرٌ مدفونة، وقبائل تتنازع، وقصةٌ ستغيّر وجه العالم." },
  { img: "img/e3-cover.webp", k: "عام الفيل",
    t: "وُلد يتيماً في مكة", p: "ورأت أمه حين حملت به نوراً أضاءت له قصور بُصرى من أرض الشام." },
  { img: "img/e5-cover.webp", k: "في غار حراء", tm: 1,
    t: "ثم جاءه الوحي: اقرأ", p: "تابع الأسماء والأماكن بنفسك: اضغط أي اسم أو مكان في القصة، فتراه في شجرة الأنساب أو على الخريطة." },
  { img: "img/banner-kids.webp", k: "لأطفالك",
    t: "وتُحكى القصة قبل النوم", p: "نسخة مبسّطة برسوم جميلة. بدّل بين «كبار» و«أطفال» من أعلى الشاشة." },
  { img: "img/banner.webp", k: "الحلقة الأولى", last: 1,
    t: "والقصة تبدأ من هنا", p: "سيرة النبي ﷺ كما رواها ابن هشام، حلقةً بعد حلقة." },
];

export function maybeShow() {
  if (seen() || /admin/.test(location.hash)) return;
  const st = document.createElement("style"); st.textContent = CSS; document.head.append(st);
  const el = document.createElement("div"); el.className = "onb"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "مرحباً");
  el.innerHTML = `<button class="onb-skip">تخطّي</button>
    <div class="onb-track">${SLIDES.map(s => `<section class="onb-s"><div class="onb-v"><img class="onb-ban" src="${s.img}" alt=""><span class="onb-k">${s.k}</span>${s.tm ? `<span class="onb-tags"><b><svg><use href="#i-tree"/></svg>الشجرة</b><b><svg><use href="#i-map"/></svg>الخريطة</b></span>` : ""}</div><h2>${s.t}</h2><p>${s.p}</p></section>`).join("")}</div>
    <div class="onb-ft"><div class="onb-dots">${SLIDES.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div><button class="onb-go">التالي</button></div>`;
  document.body.append(el);
  const tr = el.querySelector(".onb-track"), dots = [...el.querySelectorAll(".onb-dots i")], go = el.querySelector(".onb-go"), slides = [...el.querySelectorAll(".onb-s")];
  let cur = 0; slides[0].classList.add("on");
  const close = () => { mark(); el.classList.add("out"); setTimeout(() => { el.remove(); st.remove(); }, 320); };
  const sync = () => {
    const w = tr.clientWidth || 1; cur = Math.min(SLIDES.length - 1, Math.max(0, Math.round(Math.abs(tr.scrollLeft) / w)));
    dots.forEach((d, i) => d.classList.toggle("on", i === cur));
    go.textContent = cur === SLIDES.length - 1 ? "ابدأ الحلقة الأولى" : "التالي";
    slides.forEach((x, i) => x.classList.toggle("on", i === cur));
  };
  tr.addEventListener("scroll", () => requestAnimationFrame(sync), { passive: true });
  go.onclick = () => cur === SLIDES.length - 1 ? (close(), location.hash = "#e1") : slides[cur + 1].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  el.querySelector(".onb-skip").onclick = close;
  addEventListener("keydown", function k(e) { if (!el.isConnected) return removeEventListener("keydown", k);
    if (e.key === "Escape") close(); if (e.key === "ArrowLeft") go.click(); if (e.key === "ArrowRight" && cur) slides[cur - 1].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); });
}

// عامل الخدمة: يحفظ ملفات التطبيق ليشتغل بدون إنترنت
// غيّر رقم النسخة كل ما عدّلت index.html أو app.js حتى يحدّث المتابعون
const V = "midad-v33";
const SHELL = ["./", "index.html", "app.js", "tree.js", "tree-data.js", "map.js", "map-data.js", "map-geo.js", "map-city.js", "onboarding.js", "config.js", "manifest.json",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-180.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // بيانات Supabase: الشبكة أولاً (التطبيق نفسه يحفظ نسخة)
  if (u.hostname.endsWith("supabase.co") && u.pathname.startsWith("/rest/")) return;
  // ملفات التطبيق: الشبكة أولاً حتى تصل التحديثات، لكن إن تأخرت الشبكة أكثر من ثانيتين نعرض المحفوظ فوراً
  // (ويكمل الطلب في الخلفية ليحدّث المحفوظ للمرة القادمة)
  if (u.origin === location.origin) {
    const net = fetch(e.request, e.request.mode === "navigate" ? { cache: "no-store" } : {}).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); }
      return r;
    });
    const cached = () => caches.match(e.request, { ignoreSearch: true });
    e.respondWith(new Promise(res => {
      let done = false; const fin = r => { if (!done && r) { done = true; res(r); } };
      const t = setTimeout(() => cached().then(fin), 2000);
      net.then(r => { clearTimeout(t); fin(r); }).catch(() => { clearTimeout(t); cached().then(h => h ? fin(h) : fin(Response.error())); });
    }));
    e.waitUntil(net.catch(() => {}));
    return;
  }
  // الخطوط والمكتبات الخارجية: من الحفظ أولاً
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok && /fonts|esm\.sh|gstatic/.test(u.href)) { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); }
    return r;
  })));
});

// التنبيهات: نعرض التنبيه القادم من Firebase
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch {}
  const n = d.notification || {}, data = d.data || {};
  e.waitUntil(self.registration.showNotification(n.title || "مداد السيرة", {
    body: n.body || "", icon: "icons/icon-192.png", badge: "icons/icon-192.png",
    data: { link: data.link || (d.fcmOptions && d.fcmOptions.link) || "./" }, lang: "ar", dir: "rtl"
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const link = (e.notification.data && e.notification.data.link) || "./";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    for (const w of ws) if (w.url.includes("/midad/")) { w.navigate(link); return w.focus(); }
    return clients.openWindow(link);
  }));
});

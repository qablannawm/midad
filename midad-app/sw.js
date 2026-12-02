// عامل الخدمة: يحفظ ملفات التطبيق ليشتغل بدون إنترنت
// غيّر رقم النسخة كل ما عدّلت index.html أو app.js حتى يحدّث المتابعون
const V = "midad-v1";
const SHELL = ["./", "index.html", "app.js", "config.js", "manifest.json",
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
  // الباقي: من الحفظ أولاً، ثم الشبكة، ونحفظ الجديد
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok && (u.origin === location.origin || /fonts|esm\.sh|supabase\.co\/storage/.test(u.href))) {
      const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy));
    }
    return r;
  }).catch(() => hit)));
});

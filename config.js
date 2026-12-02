// ضع هنا بيانات مشروعك من Supabase → Project Settings → API
// المفتاح العام (anon / publishable) آمن للنشر، لأن الصلاحيات محمية في قاعدة البيانات.
// لو تركتهما فارغين، يشتغل التطبيق في "وضع التجربة" من ملف seed/episodes.json
window.MIDAD_CONFIG = {
  url: "https://aqjrjynlqllimsioqhpr.supabase.co",
  key: "sb_publishable_ru8S7W23tbEMiSfKMnWpUQ_3T9DPVsn",
  // Firebase → Project settings → General → Your apps (Web) + Cloud Messaging → Web Push certificates
  firebase: null,   // { apiKey, authDomain, projectId, messagingSenderId, appId }
  vapidKey: ""
};

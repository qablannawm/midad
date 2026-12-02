// ضع هنا بيانات مشروعك من Supabase → Project Settings → API
// المفتاح العام (anon / publishable) آمن للنشر، لأن الصلاحيات محمية في قاعدة البيانات.
// لو تركتهما فارغين، يشتغل التطبيق في "وضع التجربة" من ملف seed/episodes.json
window.MIDAD_CONFIG = {
  url: "https://aqjrjynlqllimsioqhpr.supabase.co",
  key: "sb_publishable_ru8S7W23tbEMiSfKMnWpUQ_3T9DPVsn",
  // Firebase → Project settings → General → Your apps (Web) + Cloud Messaging → Web Push certificates
  firebase: {
    apiKey: "AIzaSyDtRxC8hsGEuCuFIDIPz_f3jgWTS5-Vhbw",
    authDomain: "midad-eed2b.firebaseapp.com",
    projectId: "midad-eed2b",
    storageBucket: "midad-eed2b.firebasestorage.app",
    messagingSenderId: "132675789606",
    appId: "1:132675789606:web:df6b45bc26f4110bfe17e7"
  },
  vapidKey: "BPCL14tx4MBLqwG6ZdTgqsiGKdk8kVGfOGVUPaS59Xo8xKGqdzBrsBCBWHG7k4HGEvii-52B9BiYD5zHsZP8V-s"
};

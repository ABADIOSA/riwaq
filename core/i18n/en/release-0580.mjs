/**
 * English for 0.58: the window after a minimise, sleep or lock (issue #162,
 * core/window-life.mjs, electron/main.mjs, electron/diagnose.mjs) and the
 * player's chapter list (issue #163, src/components/PlayerBar.jsx). Keyed by
 * the Arabic the code shows.
 */
export default {
  // Issue #162: main's dialogs and notices.
  "واجهة رِواق لا تستجيب": "Riwaq's interface is not responding",
  "قد تعود وحدها بعد لحظات. إعادة تحميل الواجهة لا توقف المشاهدة ولا التنزيلات، وكل بياناتك محفوظة.":
    "It may come back by itself in a moment. Reloading the interface does not stop playback or downloads, and all your data is kept.",
  انتظر: "Wait",
  "أعد تحميل الواجهة": "Reload the interface",
  "توقفت واجهة رِواق أكثر من مرة": "Riwaq's interface stopped more than once",
  "تعذّرت إعادة تحميل واجهة رِواق": "Riwaq's interface could not be reloaded",
  "أعد تشغيل رِواق. إن تكرر ذلك، شغّل «تشخيص كامل» من الإعدادات وأرسل لنا التقرير.":
    "Restart Riwaq. If it happens again, run “Full diagnostic” from Settings and send us the report.",
  "أعد تشغيل رِواق": "Restart Riwaq",
  // MPV's window reported hung: a diagnostic and the viewer's own key.
  "نافذة المشغل لا تستجيب. إن لم تصل نقراتك إلى رِواق، اضغط {key} لإعادة تشغيله من نفس اللحظة كما كان.":
    "The player's window is not responding. If your clicks do not reach Riwaq, press {key} to restart it from the same moment, as it was.",
  "أعدنا تشغيل المشغل من نفس اللحظة، بنفس حالة الإيقاف والسرعة والمسارات.":
    "We restarted the player from the same moment, with the same pause, speed and tracks.",
  // Issue #162: the error log (sanitized, local).
  "الواجهة لم تستجب خلال خمس ثوانٍ بعد استعادة النافذة":
    "The interface did not respond within five seconds of restoring the window",
  "توقفت صفحة رِواق ({name})": "Riwaq's page stopped ({name})",
  "توقفت عملية الرسوميات ({name})": "The graphics process stopped ({name})",
  "صفحة رِواق لا تستجيب": "Riwaq's page is not responding",
  "نافذة MPV لا تستجيب منذ تسع ثوانٍ على الأقل":
    "MPV's window has not responded for at least nine seconds",
  // Issue #162: the full diagnostic's check.
  "الاستجابة بعد التصغير": "Responsiveness after minimising",
  "واجهة رِواق لا تستجيب الآن": "Riwaq's interface is not responding now",
  "{n1} تصغير و{n2} استعادة": "{n1} minimised and {n2} restored",
  "أطول استجابة لدورة الرسم بعد الاستعادة {n} ms":
    "Slowest frame callback after a restore {n} ms",
  "{n} استعادة أجابت فيها الصفحة بلا دورة رسم":
    "{n} restores where the page answered without a frame callback",
  "{n} استعادة لم تُقَس وحدها": "{n} restores not measured on their own",
  "{n} مرة أُخفيت فيها أدوات المشغل بعد الاستعادة":
    "Player controls hidden after a restore {n} times",
  "{n} استعادة لم تستجب خلالها الواجهة":
    "{n} restores during which the interface did not respond",
  "{n} مرة توقفت فيها الواجهة عن الاستجابة":
    "The interface stopped responding {n} times",
  "{n} مرة توقفت فيها صفحة رِواق": "Riwaq's page stopped {n} times",
  "{n} مرة تعذّرت فيها إعادة تحميل الواجهة":
    "The interface could not be reloaded {n} times",
  "{n} مرة توقفت فيها عملية الرسوميات":
    "The graphics process stopped {n} times",
  "{n} مرة توقفت فيها نافذة MPV": "MPV's window stopped responding {n} times",
  // Issue #163: the chapter list beside the counter.
  "اعرض قائمة الفصول": "Show the chapter list",
  "الفصل الحالي: {name}. اعرض قائمة الفصول":
    "Current chapter: {name}. Show the chapter list",
  الآن: "Now",
};

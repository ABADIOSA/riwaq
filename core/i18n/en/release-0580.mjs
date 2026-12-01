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
  "أعد تشغيل رِواق. إن تكرر ذلك، شغّل «تشخيص كامل» من الإعدادات وأرسل لنا التقرير.":
    "Restart Riwaq. If it happens again, run “Full diagnostic” from Settings and send us the report.",
  "أعد تشغيل رِواق": "Restart Riwaq",
  "المشغل توقف عن الاستجابة، فأعدنا تشغيله من نفس اللحظة.":
    "The player stopped responding, so we restarted it from the same moment.",
  "المشغل توقف عن الاستجابة مرة ثانية، فأوقفنا المشاهدة. موضعك محفوظ.":
    "The player stopped responding again, so we stopped playback. Your position is saved.",
  // Issue #162: the error log (sanitized, local).
  "الواجهة لم تستجب خلال خمس ثوانٍ بعد استعادة النافذة":
    "The interface did not respond within five seconds of restoring the window",
  "توقفت صفحة رِواق ({name})": "Riwaq's page stopped ({name})",
  "توقفت عملية الرسوميات ({name})": "The graphics process stopped ({name})",
  "صفحة رِواق لا تستجيب": "Riwaq's page is not responding",
  "نافذة MPV توقفت عن الاستجابة، وكانت تحجز نقرات رِواق":
    "MPV's window stopped responding and was holding Riwaq's clicks",
  // Issue #162: the full diagnostic's check.
  "الاستجابة بعد التصغير": "Responsiveness after minimising",
  "واجهة رِواق لا تستجيب الآن": "Riwaq's interface is not responding now",
  "{n1} تصغير و{n2} استعادة": "{n1} minimised and {n2} restored",
  "أطول رسم بعد الاستعادة {n} ms": "Slowest first frame after a restore {n} ms",
  "{n} مرة أُخفيت فيها أدوات المشغل بعد الاستعادة":
    "Player controls hidden after a restore {n} times",
  "{n} استعادة لم تستجب خلالها الواجهة":
    "{n} restores during which the interface did not respond",
  "{n} مرة توقفت فيها الواجهة عن الاستجابة":
    "The interface stopped responding {n} times",
  "{n} مرة توقفت فيها صفحة رِواق": "Riwaq's page stopped {n} times",
  "{n} مرة توقفت فيها عملية الرسوميات":
    "The graphics process stopped {n} times",
  "{n} مرة توقفت فيها نافذة MPV": "MPV's window stopped responding {n} times",
  // Issue #163: the chapter list beside the counter.
  "اعرض قائمة الفصول": "Show the chapter list",
  "الفصل الحالي: {name}. اعرض قائمة الفصول":
    "Current chapter: {name}. Show the chapter list",
  الآن: "Now",
};

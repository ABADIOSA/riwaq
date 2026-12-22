/**
 * English for issue #170: Letterboxd through the Stremboxd address the viewer
 * pastes from stremboxd.com (core/stremboxd.mjs, core/integrations.mjs, the
 * Letterboxd card in src/components/SettingsStudio.jsx and the Home notice in
 * src/App.jsx). Riwaq no longer builds the address. Keyed by the Arabic the
 * code shows.
 */
export default {
  // core/stremboxd.mjs: checking a pasted address.
  "هذا رابط Stremboxd قديم بناه رِواق من اسم المستخدم، وأوقفه مطوّر Stremboxd. احصل على رابط إضافتك من stremboxd.com والصقه.":
    "This is an old Stremboxd address Riwaq built from a user name, and the Stremboxd developer has stopped it. Get your addon address from stremboxd.com and paste it.",
  "الصق رابط الإضافة من stremboxd.com":
    "Paste the addon address from stremboxd.com",
  "رابط Stremboxd غير صالح": "Invalid Stremboxd address",
  "استخدم رابط Stremboxd الآمن (HTTPS) كما أعطاك إياه الموقع":
    "Use the secure (HTTPS) Stremboxd address the site gave you",
  "هذا ليس رابط إضافة من Stremboxd. لإضافات أخرى استخدم صفحة الإضافات.":
    "This is not a Stremboxd addon address. For other addons, use the Addons page.",
  "هذا ليس رابط إضافة. في stremboxd.com اختر قوائمك ثم انسخ رابط التثبيت.":
    "This is not an addon address. On stremboxd.com, choose your lists, then copy the install address.",
  // core/integrations.mjs.
  "رِواق لا يطلب اسم مستخدم Letterboxd. احصل على رابط إضافتك من stremboxd.com والصقه.":
    "Riwaq does not ask for a Letterboxd user name. Get your addon address from stremboxd.com and paste it.",
  "لا يوجد ما يُحفظ لـ Letterboxd": "There is nothing to save for Letterboxd",
  "قوائم Letterboxd تأتي من إضافة Stremboxd نفسها. لتغييرها احصل على رابط جديد من stremboxd.com والصقه.":
    "Letterboxd lists come from the Stremboxd addon itself. To change them, get a new address from stremboxd.com and paste it.",
  // The Letterboxd card in Settings.
  "قوائمك من Letterboxd عبر إضافة Stremboxd التي يصدر رابطها موقع stremboxd.com، أو استيراد ملفات CSV الرسمية.":
    "Your Letterboxd lists through the Stremboxd addon, whose address stremboxd.com issues, or by importing the official CSV files.",
  "أوقف مطوّر Stremboxd روابط الإضافة التي كان رِواق يبنيها من اسم مستخدم Letterboxd، لأن روابطها تصدر من موقعه فقط، فأزالها رِواق. احصل على رابطك من stremboxd.com والصقه هنا لتعود قوائمك.":
    "The Stremboxd developer stopped the addon addresses Riwaq used to build from a Letterboxd user name, because its addresses are issued only on its own site, so Riwaq removed them. Get your address from stremboxd.com and paste it here to bring your lists back.",
  "إخفاء التنبيه": "Hide this notice",
  "رابط إضافة Stremboxd": "Stremboxd addon address",
  "افتح stremboxd.com بزر «فتح stremboxd.com» واختر قوائمك هناك.":
    "Open stremboxd.com with the “Open stremboxd.com” button and choose your lists there.",
  "انسخ رابط تثبيت الإضافة الذي يعطيك إياه الموقع، وينتهي بـ":
    "Copy the addon install address the site gives you, which ends in",
  "الصقه هنا واضغط «تثبيت الإضافة».":
    "Paste it here and press “Install addon”.",
  "لا يبني رِواق رابط Stremboxd ولا يطلب اسم مستخدم Letterboxd أو كلمة مروره. يتصل فقط بالرابط الذي لصقته، كأي إضافة، ويحفظه مع إضافاتك. لنقل الرابط، استخدم نسخة احتياطية مشفّرة تشمل الأسرار أو فعّل مزامنة الأسرار في حساب رِواق.":
    "Riwaq keeps the address you paste with your other addons. To transfer it, use an encrypted backup that includes secrets or turn on secret sync in your Riwaq account. You can link it without entering a Letterboxd username or password in Riwaq.",
  "اختر إضافة Stremboxd التي تريد إزالتها من صفحة الإضافات.":
    "To remove a Stremboxd addon, select it on the Addons page.",
  "جاري التثبيت…": "Installing…",
  "تثبيت الإضافة": "Install addon",
  "تم تثبيت إضافة Stremboxd": "Stremboxd addon installed",
  "إزالة إضافة Stremboxd": "Remove the Stremboxd addon",
  "إضافة Stremboxd مثبتة مع إضافاتك. لتغيير القوائم أزلها، ثم احصل على رابط جديد من stremboxd.com والصقه هنا. إزالتها لا تحذف قوائم CSV المستوردة.":
    "The Stremboxd addon is installed with your addons. To change the lists, remove it, then get a new address from stremboxd.com and paste it here. Removing it does not delete imported CSV lists.",
  // The Home notice.
  "أعد تثبيت إضافة Stremboxd لقوائم Letterboxd.":
    "Reinstall the Stremboxd addon for your Letterboxd lists.",
  "روابطها تصدر من stremboxd.com فقط، فأزال رِواق الرابط الذي كان يبنيه من اسم المستخدم. احصل على رابطك من الموقع والصقه في الإعدادات.":
    "Its addresses are issued only on stremboxd.com, so Riwaq removed the one it used to build from your user name. Get your address from the site and paste it in Settings.",
  "إعادة التثبيت": "Reinstall",
  "إخفاء تنبيه Stremboxd": "Hide the Stremboxd notice",
};

<p align="center">
  <img src="assets/icon.png" width="128" height="128" alt="شعار رِواق — Riwaq logo">
</p>

<h1 align="center">رِواق · Riwaq</h1>

<p align="center">
  <b>مساحة للحكاية</b> — عميل عربي لإضافات Stremio على ويندوز والويب<br>
  <b>A space for stories</b> — an Arabic-first Stremio addon client for Windows and the web
</p>

<p align="center">
  <a href="https://github.com/ABADIOSA/riwaq/releases"><img alt="Release" src="https://img.shields.io/github/v/release/ABADIOSA/riwaq?include_prereleases&label=release&color=e7b66e"></a>
  <img alt="Windows x64" src="https://img.shields.io/badge/Windows-x64-15191e">
  <a href="https://abadiosa.github.io/riwaq/"><img alt="Web" src="https://img.shields.io/badge/web-abadiosa.github.io%2Friwaq-15191e"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-15191e"></a>
</p>

<p align="center"><a href="#العربية">العربية</a> · <a href="#english">English</a></p>

---

<div dir="rtl">

## العربية

رِواق يجمع إضافات Stremio في واجهة عربية من اليمين لليسار، مع مشغّل MPV داخل نافذة التطبيق، ومحرّك مصادر يشرح ليش رتّب المصادر كذا، وبث مباشر بدليل برامج، وملفات شخصية بحماية أبوية. رِواق ما يوفّر أي محتوى: كل شي يجي من إضافاتك واشتراكاتك.

### التنزيل

| النسخة                         | الملف                                                         |
| ------------------------------ | ------------------------------------------------------------- |
| المثبّت (يتحدّث من داخل رِواق) | `Riwaq-Setup-<version>-win-x64.exe`                            |
| النسخة المحمولة                | `Riwaq-<version>-win-x64.exe`                                  |
| من المتصفح بدون تحميل          | [abadiosa.github.io/riwaq](https://abadiosa.github.io/riwaq/) |

اختر أحدث إصدار منشور من [صفحة الإصدارات](https://github.com/ABADIOSA/riwaq/releases)، واستخدم `SHA256SUMS.txt` للتحقق من البصمة. الملف غير موقّع بشهادة ناشر ويندوز، فقد يظهر تنبيه SmartScreen.

### الإصلاح العاجل 0.58.1 · تجريبي

احصل على رابط إضافة Letterboxd من [Stremboxd](https://stremboxd.com)، والصقه في الإعدادات ← الحسابات والربط ← Letterboxd. يظهر تنبيه إعادة الربط لمن استخدم طريقة الربط القديمة. تبقى الروابط الرسمية المثبّتة وقوائم CSV المستوردة.

### الجديد في 0.58.0 · تجريبي

- **استعادة النافذة بعد التصغير** تحسّنت عودة أدوات المشغّل، وتوفّر الواجهة خيار التعافي عند تعليقها.
- **فصول أوضح:** أُزيل شريط أسماء الفصول تحت شريط التقديم، ويظهر اسم الفصل يمين الوقت تحت المعاينة، واسم الفصل الحالي زر يفتح قائمة كل الفصول بوقت بدايتها (#163).
- **زجاج أدق:** حافة علوية يلمسها الضوء وظل خفيف أسفلها، وحافة لامعة للقوائم والنوافذ، وحالات موحّدة لأزرار شريط المشغل (#158).
- **خط اسم رِواق:** يظهر الاسم بجوار الشعار بخط سينمائي بالعربية والإنجليزية ويعمل دون اتصال (#159).

يحسّن هذا الإصدار التجريبي التصغير والاستعادة وأدوات التشغيل والتعافي في ويندوز. أُجّلت اختبارات التصغير المطوّل والتحقّق بعد السكون أو قفل الشاشة. سبق أن فقدت الواجهة الاستجابة للإدخال بعد بقائها مصغّرة مدة طويلة. لم يُحسم سبب المشكلة أو حلّها. إذا تكرّرت معك، أبلغنا عبر [قضية GitHub رقم 162](https://github.com/ABADIOSA/riwaq/issues/162).

إذا رغبت في الإبلاغ، اذكر إصدار رِواق وإصدار ويندوز، والمدة التقريبية للتصغير، وما إذا كان الفيديو يعمل أو كان متوقفًا مؤقتًا، وما إذا كان المشغّل مضمّنًا أو في نافذة HDR منفصلة، وما إذا استعدت رِواق بعد السكون أو القفل، وهل عملت النقرة الأولى وهل أعاد F8 أدوات التحكّم. يمكنك إرفاق تقرير تشخيص بعد تنقيحه. احذف بيانات الدخول وسجلّ المشاهدة وأي معلومات شخصية من البلاغ والمرفقات.

الإصدارات السابقة في [سجل الإصدارات](docs/CHANGELOG.md).

### أبرز ما فيه

- **مشغّل داخل النافذة:**
  - الترجمة والصوت في لوحة جنب الصورة.
  - تخطي المقدمة، ومعاينة على شريط التقديم.
  - RTX وHDR والشيدرات، ومؤقت نوم.
- **محرّك مصادر يشرح قراراته:** كل استبعاد وكل نقطة لها سبب ظاهر، والترجمة العربية والدبلجة كلٌّ في مكانه.
- **رئيسية واكتشف بتصنيف رِواق:** مجموعات ومجلدات مثل نوفيو، و«جلسة اليوم» على قد وقتك.
- **بث مباشر:** قوائم M3U واشتراكات Xtream تملكها، مع دليل البرامج.
- **ربط ومزامنة:**
  - Trakt وSimkl وAniList وLetterboxd.
  - حساب رِواق اختياري مشفّر بين أجهزتك والموقع.
  - نسخ احتياطي مشفّر بعبارة مرور.
- **ملفات شخصية:** حتى ستة، مع رمز حماية وأقسام تنقفل.
- **موسيقى:** أغانيك المحلية، والتحكم بـ Spotify، وأغنية كل عمل.
- **أوقات الصلاة:** تنحسب على جهازك، بدون إنترنت.
- **بالعربي أو بالإنجليزي:** واجهة عربية من اليمين لليسار، أو إنجليزية من اليسار لليمين.

### البدء

1. افتح **حساب ستريميو** وسجّل دخولك من صفحة ستريميو الرسمية، فيستورد رِواق إضافاتك ومكتبتك ومواضع مشاهدتك. أو أضف روابط `manifest.json` بنفسك.
2. اختر عملاً، ثم الحلقة والمصدر. الفيديو يشتغل داخل رِواق.
3. من **الإعدادات ← المصادر والمكتبة ← مزوّدو البيانات الوصفية** أضف مفاتيحك (TMDB وغيره) لو تبغى أوصافاً عربية وصوراً أكثر.
4. من **الإعدادات ← الحسابات والربط ← الخدمات المرتبطة** اربط Trakt أو Simkl أو AniList، ومن **حساب رِواق** أنشئ حسابك.
5. مصادر التورنت تحتاج محركاً: **المحرك المدمج** من **الإعدادات ← المصادر والمكتبة ← محرك P2P**، أو **Stremio Service** شغّال على جهازك. الروابط المباشرة ما تحتاج شي.

### الخصوصية والحدود

- [سياسة الخصوصية 1.5](PRIVACY.ar.md) ([English](PRIVACY.md)) تشرح ما يبقى على جهازك وما يُرسل ولمن. تجدها أيضاً في **الإعدادات ← النظام والتشخيص ← الخصوصية**.
- مفاتيحك وحساباتك تنحفظ مشفّرة على جهازك. رِواق ما يطلب كلمات مرور المنصات، وما يرسل سجل مشاهدتك إلا للمنصات اللي تفعّل التسجيل فيها.
- صندوق الإشعارات يقرأ ملف الإشعارات العام من GitHub عند فتح رِواق وكل 15 دقيقة، بدون أي بيانات عنك. تقدر توقفه من نافذة الإشعارات.
- إحصاءات استخدام اختيارية ومعطلة افتراضياً، ترسل معرّف جهاز عشوائياً والإصدار ونوع التطبيق فقط. لا تُرسل سجل المشاهدة أو الحساب، والموافقة لا تتزامن. [التفاصيل والتفعيل للأدمن](docs/ADMIN.md#usage-dashboard).
- استيراد Stremio باتجاه واحد إلى رِواق.
- اختبارات الحسابات الخارجية استخدمت المحاكاة. اختُبر MPV والواجهة العربية والإنجليزية على ويندوز بمصادر محلية، والتورنت بسرب محلي. لم يُختبر HDR الحقيقي على جهاز المستخدم أو توفر التورنت العام أو شيدرات GPU. [ما اختُبر فعلاً وما لم يُختبر](VERIFICATION.md).

### البناء من المصدر

ابنِ على ويندوز x64 مع Node.js 24. البناء من Linux أو macOS ينتج نسخة ما يشتغل فيها سطح الفيديو.

```powershell
npm ci
node scripts/fetch-mpv.mjs
npm test
npm run build
npm start
npm run package   # المثبّت والنسخة المحمولة في release/
```

نسخة الويب: `npm run build:web` ثم `node scripts/test-web.mjs`. التفاصيل في [CLAUDE.md](CLAUDE.md) و[البنية](docs/ARCHITECTURE.md) و[الويب](docs/WEB.md) و[الحسابات](docs/ACCOUNTS.md) و[التحديثات](docs/UPDATES.md).

رِواق مستقل وغير تابع لـ Stremio أو Harbor أو Nuvio. الرخصة MIT، وتراخيص الأطراف الأخرى في [THIRD-PARTY.md](THIRD-PARTY.md).

</div>

---

## English

Riwaq brings Stremio addons into a right-to-left Arabic interface, also available in English. It has an MPV player embedded in its own window and a source engine that explains how it ranks streams. It also offers live TV with a programme guide and profiles with parental locks. Riwaq supplies no content: everything comes from your own addons and subscriptions.

### Download

| Edition                               | File                                                          |
| ------------------------------------- | ------------------------------------------------------------- |
| Installer (updates itself from Riwaq) | `Riwaq-Setup-<version>-win-x64.exe`                            |
| Portable                              | `Riwaq-<version>-win-x64.exe`                                  |
| In the browser, nothing to install    | [abadiosa.github.io/riwaq](https://abadiosa.github.io/riwaq/) |

Choose the newest published release from the [releases page](https://github.com/ABADIOSA/riwaq/releases) and use `SHA256SUMS.txt` to verify the files. The files carry no Windows publisher signature, so SmartScreen may warn.

### 0.58.1 hotfix · Beta

Get your Letterboxd addon address from [Stremboxd](https://stremboxd.com) and paste it under Settings → Accounts & linking → Letterboxd. Riwaq prompts affected users to reinstall the addon. Installed addresses from Stremboxd and imported CSV lists are preserved.

### What's new in 0.58.0 · Beta

- **Window restore after minimising** improves how the player controls return. Recovery options are available when the interface becomes unresponsive.
- **Clearer chapters:** the strip of chapter names under the timeline is gone, the chapter's name shows right of the time under the preview, and the current chapter's name is a button that opens every chapter with its start time (#163).
- **Finer glass:** a top edge that catches the light with a faint shade at its foot, a bright rim on menus and dialogs, and one set of states for the player bar's controls (#158).
- **Riwaq wordmark:** the name beside the mark uses a cinematic typeface in Arabic and English, bundled for offline use (#159).

This Beta improves minimise and restore behaviour, native playback controls and recovery on Windows. Extended testing while minimised and qualification after sleep or screen lock were deferred. A previously observed loss of input after a long period minimised remains unresolved, and its cause is unconfirmed. Please report any recurrence through [GitHub issue #162](https://github.com/ABADIOSA/riwaq/issues/162).

If you choose to report it, include your Riwaq and Windows versions, the approximate time minimised, whether playback was active or paused, whether it used embedded playback or separate HDR mode, whether Riwaq was restored after sleep or screen lock, whether the first click worked, and whether F8 restored the controls. A sanitised diagnostic report is optional. Remove account credentials, viewing history and personal information from the report and attachments.

Earlier releases are in the [changelog](docs/CHANGELOG.md).

### Highlights

- **A player inside the window:**
  - Subtitles and audio in a side panel.
  - Intro skipping and seek previews.
  - RTX, HDR, shaders and a sleep timer.
- **An explainable source engine:** every rejection and score has a visible reason, and Arabic subtitles and Arabic dubs are kept apart.
- **Home and Discover arranged by Riwaq:** Nuvio-style collections and folders, and "Today's session" sized to your time.
- **Live TV:** your own M3U playlists and Xtream subscriptions, with a programme guide.
- **Accounts and sync:**
  - Trakt, Simkl, AniList and Letterboxd.
  - An optional end-to-end encrypted Riwaq account across your devices and the web.
  - Passphrase-encrypted backups.
- **Profiles:** up to six, with a PIN and lockable rooms.
- **Music:** your local songs, Spotify control, and each title's theme song.
- **Prayer times:** computed on your machine, offline.
- **Arabic or English:** a right-to-left Arabic interface, or a left-to-right English one.

### Getting started

1. For English, open **Settings → Appearance & interface → Interface language** and choose English.
2. Open **Stremio account** and sign in on Stremio's own page. Riwaq imports your addons, library and progress, or you can add `manifest.json` links yourself.
3. Pick a title, then an episode and a source. The video plays inside Riwaq.
4. In **Settings → Sources & library → Metadata providers**, add keys such as TMDB for Arabic descriptions and more artwork.
5. In **Settings → Accounts & linking → Linked services**, connect Trakt, Simkl or AniList; **Riwaq account** creates an account.
6. Torrent sources need an engine: the **built-in engine** in **Settings → Sources & library → P2P engine**, or **Stremio Service** running on your PC. Direct links need neither.

### Privacy and limits

- The [privacy policy 1.5](PRIVACY.md) ([العربية](PRIVACY.ar.md)) explains what stays on your device, what is sent and to whom. It is also in **Settings → System & diagnostics → Privacy**.
- Keys and accounts are stored encrypted on your machine. Riwaq never asks for platform passwords. It sends your viewing history only to platforms where you turn tracking on.
- The notification inbox reads Riwaq's public notice file from GitHub when Riwaq opens and every 15 minutes, sending nothing about you. You can turn it off in the notifications window.
- Optional usage counts are off by default. They send a random device identifier, app version and platform only; no viewing history or account. Consent never syncs. [Admin setup and limits](docs/ADMIN.md#usage-dashboard).
- Stremio import is one-way, into Riwaq.
- External-account tests use mocks. MPV and Arabic/English UI were exercised on Windows with local sources; torrents used a local swarm. Real HDR output on the reported device, public torrent availability and GPU shaders were not verified. See [what was and was not tested](VERIFICATION.md).

### Building from source

Build on Windows x64 with Node.js 24. A build made on Linux or macOS produces a copy whose video surface does not work.

```powershell
npm ci
node scripts/fetch-mpv.mjs
npm test
npm run build
npm start
npm run package   # installer and portable copy in release/
```

Web edition: `npm run build:web`, then `node scripts/test-web.mjs`. More in [CLAUDE.md](CLAUDE.md), [architecture](docs/ARCHITECTURE.md), [web](docs/WEB.md), [accounts](docs/ACCOUNTS.md) and [updates](docs/UPDATES.md).

Riwaq is independent and not affiliated with Stremio, Harbor or Nuvio. MIT licensed; third-party licences are in [THIRD-PARTY.md](THIRD-PARTY.md).

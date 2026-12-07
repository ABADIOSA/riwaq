# رِواق 0.58.0 Beta — تسليم التحقق الأصلي للجولة الثامنة إلى Codex

**ما المطلوب منك:** التحقق على Windows من معالجة الجولة السابعة.

- لم يُشغَّل شيء منها على Windows، فلا يُعدّ أي عيب محلولًا قبل تحققك.
- الحكم الحالي: **GO للتحقق المستقل فقط، وNO-GO للإصدار**.
- التعليل الكامل في [تقرير النتيجة](Riwaq-v0.58.0-Claude-Remediation-Round7-Result-AR.md).

**المراجع.**

- **الفرع:** `claude/inspiring-edison-cyfo7h` في [PR #164](https://github.com/ABADIOSA/riwaq/pull/164). لا تنشئ PR جديدًا.
- **مرشّح التحقق:** `52f7c5defd8d357f529b1b525b6ccfe48025c516` (الشجرة `3b3365d361fb9895a025070e75696ec1453df5de`)، آخر التزام يغيّر شفرة أو أداة.
- **آخر التزام يغيّر الإنتاج:** `257e8c73680094339538d4f55228feddcb2c23a8` (الشجرة `4d533e4bc17ca9d5b3f19f441a58987876011d07`). يغيّر السجل وحده؛ آخر تغيير سلوكي `a42ac2e`.
- **مرجع «قبل»:** رأس الفرع الذي سلّمته، `d4aef43e59427d7150c19095eb624a35d4113279` (الشجرة `d6b3275c7436fa22b3c4fe1e13f1c6191663ff61`)، وفيه تصحيحك `94fb5ad` وأداة D5 `a3b42bc`.
- **التزام الوثائق:** فوق المرشّح، ولا يغيّر شيئًا يُبنى أو يُختبر.

## 1. التغييرات بدقة

| الالتزام | الملفات | المضمون |
| --- | --- | --- |
| `a42ac2e` | `core/window-life.mjs` (`frontFor`، و`unknown-front` في `hudPolicy`)، `core/transition.mjs` (`mpvMayActivate`)، `electron/main.mjs` (`hudFront`)، `electron/player.mjs` (السجل)، `electron/diagnose.mjs`، `core/i18n/en/main.mjs`، `CLAUDE.md` | **سلوك:** قراءة Win32 الفاشلة `unknown` ولا ترجع إلى أعلام Electron؛ `none` و`unknown` لا يأذنان بتفعيل MPV؛ `unknown` يسحب الـHUD عن نافذة MPV |
| `d1eef44` | `scripts/fixtures/foreground-observer-child.mjs` و`scripts/fixtures/foreground-trace.mjs` (جديدان) | المراقب المستقل وحكمه وتصنيف الاستعادة |
| `257e8c7` | `core/transition.mjs` (النوع `window`، و`focusFront` و`handoffFront` في `runPlacement`)، `electron/main.mjs` (`windowTransition` و`placeHud(origin)`)، `scripts/test-hud-order-native.mjs`، `scripts/native-fixture.mjs` (`windowClass`) | **سجل فقط:** مدخلات `window`، و`front` و`origin` على `focus` و`handoff`. الأداة: المراقب في كل أثر، والصيغ 3a–3f، و`BLOCKED` |
| `231c617` | `scripts/fixtures/dialog-button.mjs` (جديد)، `scripts/native-fixture.mjs` (`dialogDescendants` و`windowAt`)، `scripts/test-hud-order-native.mjs` (`findWaitButton` و`pressWait`) | زر Wait من ذرية الحوار، والضغط المحروس |
| `472a806` | `scripts/fixtures/long-verdict.mjs` (جديد)، `scripts/test-long-minimized.mjs`، `scripts/native-fixture.mjs` (`sessionFacts`) | `--dedicated`، والحكم بـ`seen`، و`failed` |
| `efd9a37` و`7c39059` و`52f7c5d` | اختبار وتعليقات و`CLAUDE.md` | تنسيق، وملاحظات للمساهمين، وفحص `GetDlgItem` |

**الملفات التي لم تتغير:**

- `package.json` و`package-lock.json`، و`assets/` و`web/` و`server/` و`src/`؛
- `electron/page-recovery.mjs` و`electron/hud-order.mjs` و`electron/video-host.mjs`؛
- `scripts/test-player-hud.mjs` و`scripts/test-mpv-activation-native.mjs`؛
- سياسة الخصوصية (1.5)؛
- MPV المثبّت (`mpv-v0.41.0-x86_64-w64-mingw32.zip`، و`mpv.exe` ‏`3ad8364b…`).

## 2. افتراضات حساسة للتأكيد

| # | الافتراض | ما يثبته أو ينفيه |
| --- | --- | --- |
| W1 | `ShowWindow(SW_SHOWNOACTIVATE)` من عملية أخرى على نافذة رِواق المصغّرة لا يفعّلها، وأي تفعيل يُرى مصدره Windows أو Chromium، لا سياسة رِواق | السيناريو 3 وتصنيفه (القسم 4) |
| W2 | أزرار TaskDialog في Electron 44.9.3 عناصر `Button` تحت `DirectUIHWND` → `CtrlNotifySink`، يعدّها `EnumChildWindows`، ومعرّف زر Wait فيها 100 | `button.source: "native descendant HWND"` و`button.by: "id-and-label"` في D2–D4 |
| W3 | `WindowFromPoint` في مركز الزر يعيد مقبض الزر نفسه | `buttonChildHit` يساوي `button.hwnd`؛ وإلا `refused: "button-not-hit"` |
| W4 | خطاف WinEvent خارج السياق في عملية مستقلة بمضختها ينقل كل `EVENT_SYSTEM_FOREGROUND` دون فجوة نبض أكثر من 400 ms | `observer.complete: true`، ولا `heartbeat-gap` |
| W5 | `GetForegroundWindow` لا يفشل في التشغيل العادي، و`unknown` لا يظهر في السجل | لا `unknown` في `start` و`mpv-shown` و`window` |
| W6 | لا يقع `none` في قراءة التقديم إلا نادرًا | عدّ `front:none` في `mpv-shown`. إن تكرر فسجّل الصفوف |

## 3. أوامر إعادة الإنتاج

على جلسة Windows مخصصة، لا جلسة المالك، لأن الأدوات تحرّك المؤشر وتنقر وتصغّر.

### «بعد» (المرشّح)

```bash
git fetch origin claude/inspiring-edison-cyfo7h
```

```bash
git checkout --detach 52f7c5defd8d357f529b1b525b6ccfe48025c516
```

```bash
npm ci
```

```bash
node scripts/fetch-mpv.mjs
```

```bash
npm run build
```

```bash
npm test
```

### الـHUD والحوارات، النمطان، المصدر

```bash
node scripts/test-hud-order-native.mjs
```

```bash
HUD_ORDER_ONLY=embedded node scripts/test-hud-order-native.mjs
```

```bash
HUD_ORDER_ONLY=separate node scripts/test-hud-order-native.mjs
```

12f داخل فاصل التقديم:

```bash
HUD_ORDER_PRESENT_DELAY_MS=1500 node scripts/test-hud-order-native.mjs
```

النتيجة في `.cache/hud-order-native/result.json`.

### الحزمة

```bash
npm run package
```

```bash
RIWAQ_PACKAGED_EXE=release\win-unpacked\Riwaq.exe node scripts/test-hud-order-native.mjs
```

```bash
RIWAQ_PACKAGED_EXE=release\win-unpacked\Riwaq.exe HUD_ORDER_PRESENT_DELAY_MS=1500 node scripts/test-hud-order-native.mjs
```

```bash
node scripts/test-packaged.mjs release/Riwaq-0.58.0-win-x64.exe
```

- النسخة غير المثبّتة فقط، ولا تثبيت فوق نسخة المالك.
- `--publish never` باقٍ في `npm run package`.

### MPV وحده

```bash
node scripts/test-mpv-activation-native.mjs
```

### «قبل» (`d4aef43`)

شغّل سكربت المرشّح نفسه ومجلد العمل في نسخة مبنية من `d4aef43`:

```bash
node <المرشّح>/scripts/test-hud-order-native.mjs
```

- لا مدخلات `window` في «قبل»، فيُصنَّف السيناريو 3 من أثر المراقب وحده.
- `none` في «قبل» يأذن بالتفعيل، فقد يختلف 12g بين الاثنين.

## 4. تسلسل الأحداث المتوقع

**السيناريو 3 وصيغه (المدمج).** لكل صف: `trace.observer` و`transitions` (منذ التصغير) و`classification` و`precondition`.

| التصنيف | الأثر | السجل | المعنى |
| --- | --- | --- | --- |
| `stayed-inactive` (المطلوب) | البرنامج المستقل وحده | `window minimize front:other`، ثم `window restore front:other`، ولا `window focus`، ولا `focus taken` | نجاح |
| `main-then-hud` | `main` ثم `hud` | `window focus front:main`، ثم `focus taken front:main origin:focus` (أو `restore`) | H1: فعّل Windows الرئيسية، ونقل رِواق التركيز |
| `main-only` | `main` | `window focus front:main` بلا نقل | فعّل Windows الرئيسية وحدها |
| `hud-direct` | `hud` أولًا | لا `focus taken` | H2: فعّل Windows أو Chromium الـHUD |
| `hud-by-riwaq-unseen-main` | `hud` أولًا | `focus taken front:main` | فاتت المراقبَ لحظة الرئيسية؛ يُقرأ كـH1 |
| `mpv-direct` | `mpv` | — | لا يُتوقع في المدمج |

- **`precondition`:** `riwaqClicks` و`mpvClicks` قبل الصف. 3a و3f بلا نقرات.
- **`blocked: "click-point-covered"`:** نافذة غريبة غطّت نقطة النقر. يُذكر صنفها وعمليتها، ويُعاد التشغيل بعد إغلاقها.

**12f.**

- `observer.complete: true` من tick الطلب إلى ما بعد النقرة؛
- لا `mpv` في الخط الزمني قبل نقرة المغادرة؛
- `mpv-shown` بـ`shown` و`front:other` و`activate:false`.

**12g.** `mpv-shown activated` مرة واحدة. إن كانت القراءة الثانية `none` فالنتيجة `shown` دون تفعيل؛ هذا قرار الجولة (W6)، فسجّله ولا تعدّه انتزاعًا.

**D2–D4.**

- `button.source: "native descendant HWND"`، و`button.by: "id-and-label"`؛
- `buttonHit` الحوار، و`buttonChildHit` يساوي `button.hwnd`؛
- `buttonClick.sent: true`، ثم `delivered: true` (الاستجابة 0)، ثم `dismissed: true`.
- إن جاء `button.error`، فاحفظ `button.tree` (عدد الذرية والأزرار وسبب الرفض).

## 5. معايير القبول

- **السيناريو 3 وصيغه الست في المدمج والمنفصل:** `stayed-inactive`، ونقرة البرنامج المستقل تصله. صف `BLOCKED` لا يُقبل ولا يُرفض؛ يُعاد.
- **12a–12g في النمطين، دون التأخير ومعه، من المصدر والحزمة:** كما في الجولة السابعة، وأثر كل صف `observer.complete: true`.
- **D2–D4:** نقرة أصلية على Wait وصلت وأغلقت الحوار، بالشروط في القسم 4.
- **D5:** كما في الجولة السابعة.
- **التشخيص:** لا `unknown-front` في تشغيل عادي.

## 6. الانحدار

- F8 وأول نقرة على Stop في النمطين: `node scripts/test-player-hud.mjs`، مرتين على الأقل.
- `node scripts/test-minimize-restore.mjs`.
- `node scripts/test-page-recovery-native.mjs`.
- `node scripts/test-mpv-hang-f8.mjs`.
- الدخان الأصلي: `RIWAQ_SMOKE=1` مع `RIWAQ_DATA_DIR` جديد تحت `.cache`، ثم `npm start`.
- التشغيل العادي لا يكتب `exit-trace.json`.
- `npm audit --omit=dev`: المدخلات الأربعة نفسها في سلسلة `ip`، دون `--force`.

## 7. المدة الطويلة والتثبيت: الجلسة المخصصة

### الجلسة

- جلسة Windows محلية على وحدة التحكم، لا RDP، في حساب منفصل أو آلة افتراضية بلقطة.
- لا يلمسها أحد من بدء التشغيل حتى نهايته.
- أغلق كل برنامج يرسل أوامر نوافذ، وأطفئ النوم وقفل الشاشة وشاشة التوقف، وفعّل «عدم الإزعاج».
- إن لم تتوفر جلسة كهذه فاكتب «لم يُشغَّل»، ولا تقبل ولا ترفض.

### التشغيلات الستة (60 دقيقة لكل منها، على التوالي)

صار `--dedicated` مطلوبًا من عشر دقائق: إقرارك بأن الجلسة مخصصة ومأذونة. بدونه تخرج الأداة بالرمز 2 قبل تشغيل أي شيء.

```bash
node scripts/test-long-minimized.mjs --mode browse --minutes 60 --dedicated
```

```bash
node scripts/test-long-minimized.mjs --mode paused --minutes 60 --dedicated
```

```bash
node scripts/test-long-minimized.mjs --mode paused-separate --minutes 60 --dedicated
```

```bash
node scripts/test-long-minimized.mjs --mode browse --minutes 60 --foreign --dedicated
```

```bash
node scripts/test-long-minimized.mjs --mode paused --minutes 60 --foreign --dedicated
```

```bash
node scripts/test-long-minimized.mjs --mode paused --minutes 60 --no-trace --dedicated
```

**القبول.** `pass: true` و`failed: []` في الستة. في المشاهدة المتتبعة يُشترط `seen` من الـHUD نفسها والوثيقة نفسها.

**أسماء الفشل في `failed`:**

| الاسم | المعنى |
| --- | --- |
| `first-press-not-sent` | لم تُرسل النقرة؛ الإصابة لم تكن النافذة المقصودة |
| `first-press-missed-window` | أُرسلت إلى غير النافذة المقصودة |
| `first-press-did-not-act` | لم يحدث الفعل |
| `page-missing` | تقرير أحدث لم يعدّ الضغط: الفقد بين النافذة ومُصيّرها |
| `page-unreported` | لا تقرير أحدث: لا فقد مثبت، أعد التشغيل |
| `hud-changed` و`hud-page-reloaded` | تغيّرت الـHUD أو أُعيد تحميل صفحتها؛ الطبقة غير قابلة للحكم |
| `unexpected-restore` و`unexpected-event` | استعادة أو حدث لم تطلبه الأداة؛ يُقرأ `classification.restorePaths` |
| `independent-lost-foreground` | البرنامج المستقل فقد المقدّمة أثناء المدة |
| `window-events-unavailable` | خطاف الأحداث لم يعمل |
| `not-paused-after-restore` و`viewing-ended` | حالة المشاهدة تغيّرت |

`environment` يحفظ `dedicated` ورقم الجلسة ورقم جلسة وحدة التحكم و`remote`. إن كان `remote: true` أو اختلف الرقمان فالجلسة ليست محلية.

**النوم والقفل.** على الجلسة المخصصة وبإذن مكتوب فقط. الأداة لا تنوّم ولا تقفل؛ المشغّل يفعل ذلك أثناء المدة، والنتيجة تسجّل الفجوة.

### تثبيت NSIS وترقيته وإزالته

في حساب Windows جديد أو آلة افتراضية بلقطة، لا فوق نسخة المالك.

1. **التحقق من الغياب (PowerShell):**

   ```powershell
   Get-ChildItem HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall | Get-ItemProperty | Where-Object DisplayName -like 'Riwaq*' | Select-Object DisplayName, DisplayVersion, InstallLocation
   ```

   ```powershell
   Test-Path "$env:APPDATA\Riwaq"
   ```

   يجب ألا يظهر شيء، وأن يكون الجواب `False`.

2. **الإصدار السابق:** ثبّت آخر إصدار منشور (0.57.x) بالمعالج للمستخدم الحالي، وشغّله، وأنشئ ملفًا شخصيًا ومفضلة وإضافة محلية، ثم أغلقه. دوّن بصمة `%APPDATA%\Riwaq\profile.bin` (SHA-256).
3. **الترقية:** شغّل `release\Riwaq-Setup-0.58.0-win-x64.exe` بالمعالج نفسه. تحقق من:
   - `DisplayVersion` يساوي 0.58.0؛
   - الإصدار في الإعدادات 0.58.0، والملف الشخصي والمفضلة والإضافة باقية؛
   - مشاهدة محلية، وF8، وأول نقرة على Stop.
4. **التشغيل بعد الانتهاء والاختصارات:** `runAfterFinish` يفتح رِواق، واختصارا سطح المكتب وقائمة ابدأ يعملان.
5. **الإزالة:** من «التطبيقات المثبتة». تحقق من غياب مفتاح الإزالة ومجلد البرنامج، وبقاء `%APPDATA%\Riwaq` (`deleteAppDataOnUninstall: false`).
6. **لكل المستخدمين (اختياري):** الخيار «Anyone who uses this computer» قابل للاختيار، والتثبيت تحت Program Files بعد موافقة UAC يدوية من صاحب الجلسة. لا موافقة آلية.
7. **الحفظ:** الرموز والإصدارات والبصمات ولقطات المعالج، دون بيانات اعتماد ولا سجل مشاهدة.

`scripts/test-installer-options.mjs` و`scripts/test-upgrade.mjs` و`scripts/test-packaged.mjs` تكمل الإجراء ولا تقوم مقامه.

## 8. مهام صغيرة مأذون بها لـCodex

**مأذون بها دون الرجوع إلى Claude، داخل أدوات الاختبار:**

- نقل `scripts/test-mpv-activation-native.mjs` إلى المراقب المستقل (`startForegroundObserver`)؛ ما زال يستعمل خطافه داخل العملية.
- إن قبل `pickDialogButton` زرًا بـ`by: "label"` أو `by: "id"` وحده، يُقبل ذلك ويُسجَّل. إن لم يجد زرًا والشجرة تبيّن السبب (صنف آخر غير `Button` مثلًا)، يجوز توسيع الصنف المقبول في `scripts/fixtures/dialog-button.mjs` مع اختباره في `tests/dialog-button.test.mjs`.
- تعديل `MAX_GAP_MS` أو `READY_MS` في `scripts/fixtures/foreground-trace.mjs` إن ثبت أن الحمل يؤخر النبض دون فقد أحداث، مع تسجيل القيم.
- تصحيح محدّدات أو توقيتات أو انتظارات في أدوات `scripts/`، بشرط ألا ترفع الأداة الـHUD أو نافذة MPV أو تركّزها، ولا تجبر رِواق على المقدّمة، ولا تحقن نقرة في الإنتاج، ولا تستعمل Invoke أو Enter بدل الضغط الحقيقي في D2–D4.

**غير مأذون به:**

- أي تغيير في سلوك الإنتاج (`core/` و`electron/` و`src/`)؛ ويشمل ذلك تصحيح السيناريو 3. يعود إلى جولة معالجة مع تصنيفه وأثره.
- تغيير `--ontop`، أو إضافة تفعيل قسري، أو استبدال MPV المثبّت.

## 9. الهويات النهائية

| البند | القيمة |
| --- | --- |
| مرشّح التحقق | `52f7c5defd8d357f529b1b525b6ccfe48025c516` / `3b3365d361fb9895a025070e75696ec1453df5de` |
| آخر التزام يغيّر الإنتاج | `257e8c73680094339538d4f55228feddcb2c23a8` / `4d533e4bc17ca9d5b3f19f441a58987876011d07` |
| آخر التزام سلوكي | `a42ac2e02c4ed629120e38ae92fcac2f40dba859` / `26a452f2018a1fe5d4704a9ad96a2a6d6b763b4d` |
| مرجع «قبل» | `d4aef43e59427d7150c19095eb624a35d4113279` / `d6b3275c7436fa22b3c4fe1e13f1c6191663ff61` |

**التزام الوثائق.** فوق المرشّح مباشرة، وهو رأس الفرع البعيد بعد الدفع:

```bash
git rev-parse origin/claude/inspiring-edison-cyfo7h
```

تحقق أنه لا يمس إلا `VERIFICATION.md` و`docs/`:

```bash
git diff 52f7c5d..origin/claude/inspiring-edison-cyfo7h --stat
```

لا دمج، ولا وسوم، ولا إصدار، ولا إغلاق لمسائل، ولا نشر، ولا تغيير في Cloudflare أو D1.

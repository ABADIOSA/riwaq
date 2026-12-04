# رِواق 0.58.0 Beta — تسليم التحقق الأصلي للجولة السابعة إلى Codex

**ما المطلوب منك:** التحقق على Windows من معالجة الجولة السادسة.

- لم يُشغَّل شيء منها على Windows، فلا يُعدّ أي عيب محلولًا قبل تحققك.
- الحكم الحالي: **GO للتحقق المستقل فقط، وNO-GO للإصدار**.
- التعليل الكامل في [تقرير النتيجة](Riwaq-v0.58.0-Claude-Remediation-Round6-Result-AR.md).

**المراجع.**

- **الفرع:** `claude/inspiring-edison-cyfo7h` في [PR #164](https://github.com/ABADIOSA/riwaq/pull/164). لا تنشئ PR جديدًا.
- **مرشّح التحقق:** `d85281f0a589418d3264950420f6d1ee2978d651` (الشجرة `2debf99173414353d0a75feb9e7767c7f43fce72`)، وهو آخر التزام يغيّر الشفرة أو أدوات الاختبار.
- **آخر التزام يغيّر سلوك الإنتاج:** `a2540b000c66e727b08f5d00722332edf4b110db` (الشجرة `8c477d897f332258c27b2e8bdc7eff9cd17b512e`).
- **التزام الوثائق:** فوق المرشّح، ولا يغيّر شيئًا يُبنى أو يُختبر.
- **مرجع «قبل»:** وقت التشغيل الذي أهّلته في الجولة السادسة، `4c0a59462ec58b8931e143327d9c890bbbd0a2d1` (الشجرة `086aedff7f478cf4d242e9b8e241ad814a54672f`)، مع أدواتك `90f2d75`.

## 1. التغييرات بدقة

| الالتزام | الملفات | المضمون |
| --- | --- | --- |
| `4e7fbeb` | `electron/player.mjs` (`playerArgs` و`start` و`presentAtStart` و`presentStep` و`presentationLive` و`keepShown` و`query`)، `electron/video-host.mjs` (`mpvWindowState` و`presentMpvWindow` و`activateMpvWindow` و`setForeground`)، `core/transition.mjs` (`presentAction` و`mpvMayActivate`)، `electron/main.mjs` (خيارات المشغّل) | بدء MPV المنفصل مصغّرًا وتقديمه من رِواق قبل `loadfile`. التفعيل عند التقديم فقط، وملكية الأجيال |
| `42e7adc` | `scripts/test-mpv-activation-native.mjs` (جديد)، `scripts/test-hud-order-native.mjs`، `scripts/native-fixture.mjs` (`RIWAQ_PACKAGED_EXE`) | أداة MPV المستقلة (V0 إلى V8)، و12f داخل فاصل التقديم، و`RIWAQ_PRESENT_DELAY_MS` |
| `1bf8de9` | `core/transition.mjs` (`dialogPlan` بدل `dialogLift`)، `electron/video-host.mjs` (`foregroundWindow` و`dialogState` و`GetClassNameW`)، `electron/main.mjs` (`followDialog` و`liftedDialogs`)، الأداة (D5) | هوية الحوار بالمقبض، ومتابعة كل حوار مرفوع حتى يُقرأ منخفضًا |
| `a2540b0` | `core/exit-trace.mjs`، `electron/main.mjs`، `src/lib/input-probe.js`، `core/transition.mjs` (`cleanInputReport`)، `scripts/test-long-minimized.mjs` | وسوم `sys-restore` و`second-instance` و`own-show`، و`seq` و`ageMs` لتقرير HUD، و`verdict` و`restorePaths` في الأداة |
| `d210d37` | `CLAUDE.md` | الثوابت فقط |
| `d85281f` | `scripts/test-hud-order-native.mjs` | D5 يعود إلى رِواق بنقرة حقيقية قبل السؤال C |

**الملفات التي لم تتغير:**

- `package.json` و`package-lock.json`، و`assets/` و`web/` و`server/`؛
- `electron/page-recovery.mjs` و`core/window-life.mjs` و`electron/hud-order.mjs`؛
- `scripts/test-player-hud.mjs` و`scripts/fixtures/`؛
- سياسة الخصوصية (1.5)؛
- MPV المثبّت (`mpv-v0.41.0-x86_64-w64-mingw32.zip`، و`mpv.exe` ‏`3ad8364b…`).

## 2. افتراضات Win32 المطلوب تأكيدها

| # | الافتراض | ما يثبته أو ينفيه |
| --- | --- | --- |
| B1 | MPV 0.41.0 مع `--window-minimized=yes` و`windowsHide` لا يأخذ المقدّمة عند البدء، فإظهاره الأول `SW_SHOWMINNOACTIVE` | V2 في الأداة المستقلة: لا حدث مقدّمة لـMPV |
| B2 | `ShowWindow(SW_SHOWNOACTIVATE)` من عملية رِواق على نافذة MPV المصغّرة يستعيدها دون تفعيل، وتعود ملء الشاشة | V3 وV4: ظاهرة، غير مصغّرة، topmost، تغطي الشاشة، والمقدّمة لم تتغير |
| B3 | بعد أن تصير النافذة ظاهرة لا يعود MPV إلى `SW_SHOW` في التهيئات التالية، ومنها `loadfile` | العينات حتى نهاية V3 والصفوف 12a إلى 12e |
| B4 | `SetForegroundWindow` من عملية رِواق، وهي تملك المقدّمة، يقدّم نافذة MPV | V5، و`mpv-shown` بنتيجة `activated` في 12g |
| B5 | قفل المقدّمة يرفض `SetForegroundWindow` حين يملك برنامج آخر المقدّمة وتلقّى آخر إدخال | V8، وهو للرصد فقط |
| B6 | أسئلة رِواق (`dialog.showMessageBox`) صنفها `#32770`، ومالكها النافذة الرئيسية أو لا مالك لها | `dialog-lift` في D2 وD4 وD5 |
| B7 | `SetWindowPos(HWND_NOTOPMOST)` مع الإدراج بعد النافذة الأمامية يُطفئ `WS_EX_TOPMOST` خلال متابعات قليلة | `dialog-lower` بالحالة `lowered` وعدد الطلبات، و`topmost: false` في D5 |
| B8 | `idle-active` يرد بعد أن صنع MPV نافذته المصغّرة | `mpv-shown` ليس `missing` ولا `unconfirmed`، و`ms` قصير |

## 3. أوامر إعادة الإنتاج

### «بعد» (المرشّح)

```bash
git fetch origin claude/inspiring-edison-cyfo7h
```

```bash
git checkout --detach d85281f0a589418d3264950420f6d1ee2978d651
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

### أولًا: MPV وحده

على جلسة Windows معزولة، لا جلسة المالك، لأن الأداة تحرّك المؤشر وتنقر.

```bash
node scripts/test-mpv-activation-native.mjs
```

النتيجة في `.cache/mpv-activation-native/result.json`.

لإعادة متغيرات بعينها:

```bash
MPV_ACTIVATION_ONLY=V3,V6 node scripts/test-mpv-activation-native.mjs
```

### P1 والحوارات (النمطان)

```bash
node scripts/test-hud-order-native.mjs
```

```bash
HUD_ORDER_ONLY=separate node scripts/test-hud-order-native.mjs
```

12f داخل فاصل التقديم. يمرّر الأمر `RIWAQ_PRESENT_DELAY_MS` إلى رِواق في هذا التشغيل وحده:

```bash
HUD_ORDER_PRESENT_DELAY_MS=1500 node scripts/test-hud-order-native.mjs
```

### الحزمة

```bash
npm run package
```

```bash
RIWAQ_PACKAGED_EXE=release\win-unpacked\Riwaq.exe node scripts/test-hud-order-native.mjs
```

```bash
node scripts/test-packaged.mjs release/Riwaq-0.58.0-win-x64.exe
```

- شغّل النسخة غير المثبّتة فقط، لا نسخة مثبّتة، ولا تثبّت فوق نسخة المالك.
- تحقق أن الحزمة لا تضبط `RIWAQ_INPUT_TRACE` ولا `RIWAQ_EXIT_TRACE` ولا `RIWAQ_PRESENT_DELAY_MS`.
- تحقق أن التشغيل العادي لا يكتب `exit-trace.json`.

### الانحدار

```bash
node scripts/test-player-hud.mjs
```

```bash
node scripts/test-minimize-restore.mjs
```

```bash
node scripts/test-page-recovery-native.mjs
```

```bash
node --test tests/page-recovery.test.mjs
```

```bash
node scripts/test-mpv-hang-f8.mjs
```

الدخان الأصلي: `RIWAQ_SMOKE=1` مع `RIWAQ_DATA_DIR` جديد تحت `.cache`، ثم:

```bash
npm start
```

### «قبل» (`4c0a594`)

شغّل سكربت المرشّح نفسه ومجلد العمل في نسخة مبنية من `4c0a594`. السكربت يشغّل رِواق من مجلد العمل:

```bash
node <المرشّح>/scripts/test-hud-order-native.mjs --baseline
```

- يُتوقع في «قبل» أن يفشل صف أو أكثر من 12a إلى 12f بانتزاع MPV، كما في دليلك.
- `RIWAQ_PRESENT_DELAY_MS` لا يقرؤه «قبل»، فلا تشغّل الصف المؤخَّر عليه.
- V0 في الأداة المستقلة يعيد بدء «قبل» وحده، دون رِواق.

## 4. تسلسل الأحداث المتوقع

**بدء منفصل خلف برنامج (12a إلى 12f).** في `controls.transitions.recent`:

1. `start` بالقيم:
   - `mode: separate`؛
   - `origin: play`، أو `restart` لإعادة تشغيل داخلية؛
   - `front: other`؛
   - `activate: false`. القيمة دائمًا `false` للبدء المنفصل على Windows، لأن القرار صار عند التقديم.
2. `mpv-shown` قبل تحميل الملف، بالقيم:
   - `result: shown`؛
   - `activate: false`؛
   - `front: other`؛
   - `ms`؛
   - `count`، وهو عدد طلبات الإظهار، وعادة 1.
3. لا عينة مقدّمة لغير البرنامج من الطلب حتى نهاية الصف.
4. `placement` بالقيمتين `show: false` و`reason: other-front`.
5. بعد العودة بنقرة على صورة MPV:
   1. `placement` بالقيمة `show: true`؛
   2. ثم `focus` بالنتيجة `taken`؛
   3. ثم أول نقرة على Play تبدّل الإيقاف.

**12f مع `HUD_ORDER_PRESENT_DELAY_MS`.** يُطلب البدء من رِواق، ثم ينقر المشاهد البرنامج بعد ظهور نافذة MPV الجديدة مصغّرة وقبل التقديم:

- `held.minimisedAfterClick: true`.
- `mpv-shown` بالقيم `result: shown` و`activate: false` و`front: other`.
- لا `activated`.

**بدء من رِواق (12g).**

1. `start` بالقيمتين `front: main` أو `hud`، و`activate: false`.
2. `mpv-shown` بالقيم `result: activated` و`activate: true`.
3. تأخذ نافذة MPV المقدّمة من رِواق، وهذا مسموح.
4. ثم `placement` و`focus` فوقها.

نتيجة `refused` في 12g تعني أن Windows رفض الطلب، فسجّلها مع العينات. الصف يشترط `activated`.

**حوار مفتوح قبل البدء (D4).**

1. `start` بالقيمتين `front: riwaq` و`activate: false`.
2. `mpv-shown` بالقيمتين `shown` و`activate: false`.
3. `dialog-lift` بالحالة `requested`.
4. إصابة مركز الحوار تعود للحوار، والمقدّمة لم تتغير.

**D5.**

1. `dialog-lift` للسؤال A.
2. عند فتح B:
   - `dialog-lower` للسؤال A بالحالة `requested`؛
   - ثم `dialog-lift` للسؤال B؛
   - ثم `dialog-lower` للسؤال A بالحالة `lowered`، ومعه `count`.
3. عند انتقال B إلى البرنامج: `dialog-lower` بالحالة `requested` ثم `lowered`.
4. العودة إلى رِواق بنقرة حقيقية، وهي خطوة «D5. back in Riwaq before C».
5. `dialog-lift` للسؤال C.
6. عند نهاية المشاهدة: `dialog-lower` بالحالة `lowered`.

يُكتب `gone` بدل `lowered` إن أُغلق الحوار قبل القراءة.

## 5. معايير قبول P1

**الأداة المستقلة.**

- V2 وV3 وV4 وV5 وV6 بالقيمة `pass: true`.
- V5 وحده يُفعَّل.
- V0 وV1 تعيدان الانتزاع. إن لم تعيداه فالأداة لا تقيس ما يكفي، فسجّل ذلك قبل الحكم على الباقي.
- V7 وV8 للرصد فقط.

**السيناريو 12 في النمطين، مرتين: دون التأخير ثم معه.**

| الصف | الحالة |
| --- | --- |
| 12a | انتقال إلى النمط الآخر |
| 12b | النمط نفسه |
| 12c | مشاهدة متوقفة |
| 12d | منفصل إلى منفصل |
| 12e | استبدالان سريعان، ولا `activated` في أي منهما |
| 12f | مغادرة أثناء البدء، ومع التأخير مغادرة بين ظهور النافذة المصغّرة وتقديمها |
| 12g | بدء من رِواق، ويجب `activated` |

يشترط القبول في كل صف ما يلي:

- `stolen` فارغ في 12a إلى 12f.
- تصل نقرة المشاهد إلى البرنامج حين يكون فوق MPV.
- تنجح أول نقرة HUD بعد العودة.
- `mpvOntopCovers: true` يُسجَّل ولا يُفشل الصف، فهو قرار المالك.

**الحزمة.** الصفوف نفسها من النسخة المعبّأة.

## 6. قبول الحوار

- **D2 المدمج:** كما في الجولة 4.
- **D2 المنفصل:**
  - إصابة مركز الحوار للحوار، ونقرة زره تغلقه.
  - المقدّمة لم تتغير، وHUD لا تُرفع فوقه.
- **D4:**
  - لا انتزاع، والحوار مرفوع ويقبل النقرة.
  - بعد نهاية المشاهدة يُقرأ الحوار منخفضًا.
- **D5:**
  - A وB وC مرفوعة عند فتحها.
  - A يُقرأ منخفضًا وهو مفتوح بعد فتح B.
  - B يُقرأ منخفضًا بعد انتقاله إلى البرنامج.
  - C يُقرأ منخفضًا بعد نهاية المشاهدة.
  - ثلاثة `lowered` على الأقل في السجل.
- **تأجيل التعافي:** يبقى تأجيل `PageRecovery` وإلغاؤه عند الإغلاق كما في قبولك المستقل.

## 7. المدة الطويلة: الجلسة المخصصة

**الجلسة.**

- جلسة Windows محلية على وحدة التحكم، لا RDP. فصل RDP يقفل الجلسة ويغيّر النوافذ.
- لا يلمسها أحد من بدء التشغيل حتى نهايته.
- إن لم تتوفر جلسة كهذه، فلا تقبل ولا ترفض. اكتب «لم يُشغَّل».
- لا تثبّت برامج افتراضية ولا تعدّل نظام المالك دون إذنه.

**قبل البدء.**

- أغلق كل برنامج يرسل أوامر نوافذ:
  - أدوات الأتمتة والاختصارات العامة؛
  - التحكم عن بعد؛
  - مديرو النوافذ ومحسّنو شريط المهام؛
  - مسجّلات الشاشة؛
  - أي تشغيل آخر لرِواق.
- أطفئ النوم وقفل الشاشة وشاشة التوقف لمدة التشغيلات.
- فعّل «عدم الإزعاج».
- لا تشغّل أي اختبار مقدّمة آخر في الوقت نفسه.
- دوّن قائمة البرامج المفتوحة يدويًا في ملاحظاتك. الأداة لا تجمعها.

**التشغيلات الستة، على التوالي، مدة كل منها 60 دقيقة.**

```bash
node scripts/test-long-minimized.mjs --mode browse --minutes 60
```

```bash
node scripts/test-long-minimized.mjs --mode paused --minutes 60
```

```bash
node scripts/test-long-minimized.mjs --mode paused-separate --minutes 60
```

```bash
node scripts/test-long-minimized.mjs --mode browse --minutes 60 --foreign
```

```bash
node scripts/test-long-minimized.mjs --mode paused --minutes 60 --foreign
```

```bash
node scripts/test-long-minimized.mjs --mode paused --minutes 60 --no-trace
```

النتائج في `.cache/long-minimized/<mode>-<time>.json`.

**القبول.** `pass: true` في التشغيلات الستة. يعني ذلك لكل تشغيل:

- مدة كاملة، دون استعادة غير مطلوبة؛
- `firstInput.acted`؛
- في المشاهدة: `pausedAfterRestore` و`viewing.active`.

ويُشترط في المشاهدة مع التتبّع أيضًا:

- `firstInput.layers.sameHud: true`؛
- `firstInput.layers.page.verdict: "seen"`.

**قراءة أول نقرة بعد المدة.** في `firstInput.layers`:

| ما يُرى | الحكم |
| --- | --- |
| `nativeHit: "hud"` و`hudWindow.buttonDown` أو `pointerDown` يزيد، و`page.verdict: "missing"` | الفقد بين نافذة HUD ومُصيّرها، وهي الفرضية المطلوبة |
| `page.verdict: "unreported"` | لم يصل تقرير أحدث (`ageMs` يقول كم تأخر). لا فقد مثبت. أعد التشغيل |
| `page.verdict: "seen"` و`action: false` | الصفحة رأت النقرة ولم يحدث الأثر، فالفقد في المعالج |
| لا رسالة أصلية مع `traced: true` | الفقد قبل النافذة |

**الخروج المبكر.** يُذكر ما سجّله `exitTrace`، ثم يُقرأ `classification.restorePaths`:

| الوسم | ما يعنيه |
| --- | --- |
| `sys-restore` | `SC_RESTORE` وصل إلى النافذة، من شريط المهام أو شريط العنوان أو Alt+Tab أو برنامج يرسله |
| `second-instance` | تشغيل آخر لرِواق |
| `own-show` | رِواق أظهر نفسه، وهذا لا يُتوقع في القياس |
| `restore` وحده | الاستعادة جاءت من طريق آخر، مثل `ShowWindow` من خارج رِواق |

- لا يُنسب مرسل من قرب التوقيت ولا من `idleMs`.
- سجل بلا `ended` يُكتب «غير منسوب».

**النوم والقفل.** على جهاز Windows معزول ومصرّح به فقط، لا على جلسة المالك.

## 8. الانحدار

**يجب أن يبقى كما كان:**

- F8 وأول نقرة على Stop في النمطين: `test-player-hud.mjs`، ومرتان على الأقل.
- R1 وR2 وإعادة الإنشاء، وسحب HUD أمام برنامج آخر.
- التعافي 8/8 و41/41.
- التصغير 11/11.
- الدخان الأصلي 16/16.
- مجموعات Chromium.
- `npm audit --omit=dev`: الإدخالات الأربعة نفسها في سلسلة `ip`، دون `--force`.

**ملاحظة على `test-ui-feedback.mjs`.** في حاوية Linux هنا يفشل فحص واحد منه: «#130/#131 en» عند 1024 px والعجلة مطوية، والبحث منحرف 13.27 px عن المركز. يتكرر الفشل بالقيمة نفسها على بناء نقطة البدء `368cef6`، فهو سابق للجولة. نجح الفحص في جولتك السادسة على Windows. إن فشل عندك فقارنه ببناء `4c0a594` قبل نسبته إلى الجولة.

## 9. مهام صغيرة مأذون بها لـCodex

**مأذون بها دون الرجوع إلى Claude، بشرط أن تبقى في أدوات الاختبار:**

- تصحيح محدّدات أو توقيتات أو انتظارات في:
  - `scripts/test-mpv-activation-native.mjs`
  - `scripts/test-hud-order-native.mjs`
  - `scripts/test-player-hud.mjs`
  - `scripts/test-long-minimized.mjs`
  - `scripts/native-fixture.mjs`

  بشرط ألا ترفع الأداة HUD أو نافذة MPV أو تظهرها أو تركّزها، ولا تجبر رِواق على المقدّمة، ولا تحقن نقرة في الإنتاج.
- إضافة حقول تسجيل في الأدوات.
- تشغيل «قبل» بنسخ السكربت فقط.

**غير مأذون به:**

- أي تغيير في سلوك الإنتاج (`core/` و`electron/` و`src/`).
- تغيير `--ontop`.
- إضافة تفعيل قسري.
- استبدال MPV المثبّت.

يعود أي عيب إلى جولة معالجة مع دليله.

**إن نفت الأداة B1 أو B2.** سجّل `result.json` والعينات وأحداث WinEvent، ولا تبحث عن خيار MPV بديل. البديل قرار للمالك.

## 10. الهويات النهائية

| البند | القيمة |
| --- | --- |
| مرشّح التحقق | `d85281f0a589418d3264950420f6d1ee2978d651` / `2debf99173414353d0a75feb9e7767c7f43fce72` |
| آخر التزام سلوكي | `a2540b000c66e727b08f5d00722332edf4b110db` / `8c477d897f332258c27b2e8bdc7eff9cd17b512e` |
| مرجع «قبل» | `4c0a59462ec58b8931e143327d9c890bbbd0a2d1` / `086aedff7f478cf4d242e9b8e241ad814a54672f` |

**التزام الوثائق.** هو الالتزام الذي فوق `d85281f` مباشرة، وهو رأس الفرع البعيد بعد الدفع. اقرأه بهذا الأمر:

```bash
git rev-parse origin/claude/inspiring-edison-cyfo7h
```

ثم تحقق أنه لا يمس إلا `CLAUDE.md` و`VERIFICATION.md` و`docs/`:

```bash
git diff d85281f..origin/claude/inspiring-edison-cyfo7h --stat
```

لا دمج، ولا وسوم، ولا إصدار، ولا إغلاق لمسائل، ولا نشر، ولا تغيير في Cloudflare أو D1.

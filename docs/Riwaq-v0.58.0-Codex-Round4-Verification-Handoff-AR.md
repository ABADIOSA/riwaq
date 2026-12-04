# رِواق 0.58.0 Beta — تسليم التحقق الأصلي للجولة الرابعة إلى Codex

**ما المطلوب منك:** التحقق على Windows. لم تُشغَّل على Windows أي من نتائج Claude في الجولة الرابعة، فلا يُعدّ أي عيب محلولًا قبل تحققك. الحكم الحالي: **GO للمراجعة المستقلة فقط، وNO-GO للإصدار**. التفاصيل الكاملة والتعليل في [تقرير النتيجة](Riwaq-v0.58.0-Claude-Remediation-Round4-Result-AR.md).

- **الفرع:** `claude/inspiring-edison-cyfo7h` في [PR #164](https://github.com/ABADIOSA/riwaq/pull/164). لا تنشئ PR جديدًا.
- **مرشّح التحقق:** `7bd8d5e20a2334247b2c3e78618b78fcbce32d6d` (الشجرة `4ec0d403fa2e07063f9f01d3c94be65082f8df1e`)، وهو آخر التزام يغيّر الشفرة.
- **التزام الوثائق** فوقه لا يغيّر شيئًا يُبنى أو يُختبر.
- **مرجع «قبل»:** `cefea4d7205446754326ff67634c65ad9624ee46` (الشجرة `5e2d8310096e8821a548e023ff4461328e81e3dd`).

## 1. التغييرات بدقة

| الالتزام | الملفات | المضمون |
| --- | --- | --- |
| `c6162d1` | `tests/hud-round4-repro.test.mjs` (حُذف لاحقًا)، `scripts/test-hang-signals-native.mjs`، رأس `scripts/test-mpv-hang-f8.mjs` | إعادة إنتاج العيبين بقاعدة الجولة 3، وأداة قياس إشارات التعليق |
| `2ff7951` | `core/window-life.mjs`، `electron/video-host.mjs`، `electron/hud-order.mjs`، `electron/main.mjs`، اختبارات cursor وhud وplayer-tuning وrestore-focus وwindow-life وhud-order | `frontRole` و`hudPolicy` بدل `hudOrderPlan`، وقراءة المقدّمة من Win32، ومسار سحب واحد مع `handoff`، وحراسة `current()`، و`hudClosing` |
| `860db83` | `core/window-life.mjs` (`mayAskNow`)، `electron/main.mjs`، `tests/hud-order.test.mjs`، `tests/page-recovery.test.mjs` | لا تُطرح أسئلة التعافي إلا حيث يمكن الإجابة عنها، والسؤال المؤجَّل يُطرح بعد المشاهدة |
| `45b5b49` | `tests/hud-lifecycle.test.mjs` | تثبيت السياسة في شفرة `main` نفسها |
| `7bd8d5e` | `electron/main.mjs` (`controlsState`)، `core/diagnose.mjs`، `core/i18n/en/main.mjs`، الاختبارات، `scripts/native-fixture.mjs` (`dialogWindow`)، `scripts/test-hud-order-native.mjs` (R1 وR2 وD1 إلى D3)، `scripts/fixtures/window-events.mjs`، `scripts/test-long-minimized.mjs` | حقول التشخيص (`front` و`decision` و`generation` و`closing` و`recoveryMayAsk`)، والخطوات الأصلية الجديدة، وأحداث Windows والتصنيف في أداة المدة الطويلة |

**ما لم يتغير:** `git diff cefea4d..7bd8d5e` فارغ للمسارات `src/` و`assets/` و`package.json` و`package-lock.json` و`electron/player.mjs` و`electron/page-recovery.mjs` و`scripts/fixtures/recovery-app` و`scripts/test-minimize-restore.mjs` و`scripts/test-player-hud.mjs` و`web/` و`server/`. وأصناف `PageRecovery` و`MpvHangProbe` و`HudKeeper` و`SettlePasses` و`RestoreProbe` و`HudHealth` و`LifeLog` مطابقة حرفيًا.

## 2. المسارات الأصلية الحساسة

افحص هذه المسارات أولًا:

1. **`handoff`.** في `withdrawHud`، داخل `electron/main.mjs`: `if (plan.handoff) handFront()`، وهي `window.focus()` على النافذة الرئيسية قبل إخفاء HUD. تُنفَّذ فقط حين تكون HUD صاحبة المقدّمة بحسب Win32 والنافذة الرئيسية ظاهرة غير مصغّرة. **السؤال:** هل تقبل Windows هذا النقل داخل العملية؟ لاحظ `GetForegroundWindow` بعد R1.
2. **قراءة المقدّمة.** `foregroundWindow` في `electron/video-host.mjs`، و`hudFront` في `main`. القراءة: `GetForegroundWindow`، ثم `GetWindowThreadProcessId`، ثم `frontRole`. `hudFront` يقارن المقبض بمقابض HUD والنافذة الرئيسية وMPV، فإن لم يطابق يقارن المعرّف بـ`process.pid`. **السؤال:** هل يطابق `controls.front` ما تقوله أداتك (`foreground`) في كل خطوة؟
3. **السحب فوق MPV.** `hudPolicy` تُرجع `show: false` مع `reason: "other-front"`. يُستدعى `setCovered(false)` (يعود متحكم MPV)، ثم `hide`، ثم `setAlwaysOnTop(false)`. ترتيب `hide` قبل `setAlwaysOnTop(false)` مقصود: لا تمر HUD بلحظة ظاهرة فوق كل النوافذ العادية.
4. **العودة فوق MPV.** `show: true` و`topmost: true` و`stack: "top"` و`focus` (ما لم تكن HUD في المقدّمة)، ثم `setCovered(true)` فقط إن كانت HUD ظاهرة فعلًا.
5. **`current()` في `ensureHud`:** أي حدث من نافذة HUD استُبدلت لا يغيّر الحالة.
6. **`hudClosing`:** يُضبط عند `close` في النافذة الرئيسية وعند `before-quit`، وبعده لا تُظهر HUD.
7. **`recoveryMayAsk`:** يمرّر `foreground` لـ`PageRecovery` قيمة `mayAskNow({front, covered})`. نافذة MPV منفصلة ظاهرة غير مصغّرة تجعل `covered` صحيحًا. وعند انتهاء المشاهدة يُستدعى `pageRecovery.foreground()`.

## 3. افتراضات Win32 المطلوب تأكيدها

- **أ.** `setAlwaysOnTop(false)` على نافذة مخفية لا يُظهرها، وإخفاء نافذة topmost يُخرجها من اختبار الإصابة فورًا.
- **ب.** `window.focus()` من عملية تملك المقدّمة ينجح (أي `SetForegroundWindow` داخل العملية). الدليل في R1: `foreground` بعد إعادة التحميل يجب أن يكون HUD أو النافذة الرئيسية لرِواق، لا برنامجًا آخر ولا `0`.
- **ج.** نقرة حقيقية على صورة MPV تجعل نافذة MPV في المقدّمة، فتراها متابعة الـ400 ms وتعيد HUD.
- **د.** `GetForegroundWindow` لا يُرجع `0` لفترات طويلة أثناء الانتقالات. إن أرجع `0` فالسياسة تُبقي HUD الظاهرة ولا تُظهر المخفية (`no-front`). سجّل أي `front: "none"` يدوم أكثر من دورة.
- **هـ.** حوار `dialog.showMessageBox` بلا أم يملكه خيط واجهة رِواق ويُصنَّف `riwaq`.

## 4. أوامر إعادة الإنتاج

**«بعد» (المرشّح):**

```bash
git fetch origin claude/inspiring-edison-cyfo7h
```

```bash
git checkout --detach 7bd8d5e20a2334247b2c3e78618b78fcbce32d6d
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
node scripts/test-hud-order-native.mjs
```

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
node scripts/test-mpv-hang-f8.mjs
```

```bash
node scripts/test-hang-signals-native.mjs
```

لتشغيل نمط واحد فقط:

```bash
HUD_ORDER_ONLY=separate node scripts/test-hud-order-native.mjs
```

**«قبل» (`cefea4d`):**

- استعمل نسخة عمل منفصلة مبنية من `cefea4d`.
- السكربت الذي يُشغَّل هو `scripts/test-hud-order-native.mjs` من المرشّح، ومجلد العمل هو نسخة `cefea4d`: السكربت يشغّل رِواق من مجلد العمل الحالي.
- يحتاج السكربت `scripts/native-fixture.mjs` من المرشّح (فيه `dialogWindow`)، فانسخ الملفين معًا إلى نسخة «قبل» دون أي ملف آخر.
- الحقول `front` و`decision` و`generation` و`recoveryMayAsk` تُقرأ `null` في «قبل».
- خطوات `other-front` وD1 وD3 يُتوقع أن تفشل هناك لأسباب في السلوك وفي الحقول معًا. افصل بين النوعين: «HUD أخذت الضغطة» عيب، و«حقل غير موجود» ليس عيبًا.

**النتائج:**

- `.cache/hud-order-native/result.json`
- `.cache/player-hud/`
- `.cache/recovery-native/`
- `.cache/hang-signals-native/result.json`
- `.cache/long-minimized/*.json`

## 5. معايير قبول العيب A

في النمط المنفصل والمدمج، لكل خطوة من خطوات `checkOther` (1، 2، 3، 6/7، 10، 11، 12، R2):

1. `foreground` هو البرنامج المستقل.
2. هدف الإصابة (`hit`) عند زره **ليس** `riwaq-hud`.
3. في المنفصل: `controls.visible === false` و`controls.decision.reason === "other-front"`.
4. النقرة الحقيقية تصل إلى البرنامج (`delivered === 1`)، **أو** يكون الهدف `mpv` في حالة برنامج عادي تحت نافذة MPV ذات `--ontop`. الحالة الثانية تُسجَّل ولا تُعدّ عيبًا في HUD، لأنها قرار المالك بإبقاء `--ontop`.
5. يصمد ذلك لخمس دورات تموضع على الأقل (`cycles: 5`)، ولست انتقالات سريعة.

**الفشل:** أي `hit === "riwaq-hud"` والبرنامج المستقل في المقدّمة، أو `controls.visible === true` في المنفصل والبرنامج في المقدّمة.

## 6. معايير قبول العيب B

- **R1** (إعادة تحميل وHUD صاحبة لوحة المفاتيح):
  - خلال 15 ثانية: `ready` و`visible` و`covered === separate`.
  - `foreground` لرِواق (HUD أو النافذة الرئيسية).
  - حالة الإيقاف المؤقت محفوظة.
  - أول نقرة حقيقية بعدها تصيب HUD وتعمل (`checkReturn`).
- **R2** (إعادة تحميل والبرنامج المستقل في المقدّمة): HUD لا تظهر فوقه (معايير A). بعد العودة بنقرة حقيقية على صورة MPV أو على نافذة رِواق، تعود HUD وتأخذ أول نقرة.
- **`test-player-hud.mjs`:** خطوة «production restores the native HUD after reload» وما بعدها تنجح في المنفصل. كانت هذه الخطوة هي الفاشلة في سجل `player-hud-after-ready.log`.

**ملاحظة على `checkReturn` في المنفصل:** يعود المشاهد بنقرة حقيقية على صورة MPV، وهي تبدّل الإيقاف المؤقت بسبب `MBTN_LEFT cycle pause` في MPV. الأداة تسجّل ذلك في `mpvClickToggledPause`، وتقيس أثر النقرة الأولى على HUD نسبةً إلى الحالة بعد العودة، لا قبلها. هذا سلوك MPV، فلا يُعدّ فشلًا في حفظ الإيقاف.

## 7. قبول الحوار

- **D1:** `recoveryMayAsk === !separate`.
- **D2 في المدمج:** سؤال بلا أم أثناء المشاهدة، هدف الإصابة عنده هو `dialog`، وبعد إغلاقه بـAbortController تأخذ HUD أول نقرة. **في المنفصل** تُسجَّل النتيجة فقط، والمتوقع أن تغطي نافذة MPV السؤال، ولهذا يُؤجَّل.
- **D3:** بعد انتهاء المشاهدة والبرنامج المستقل في المقدّمة: `recoveryMayAsk === false`. بعد نقرة حقيقية على نافذة رِواق: `true`، والسؤال في المقدّمة ويأخذ النقرة.
- **التأجيل والطرح بعد المشاهدة:** شغّل أيضًا حالات PageRecovery الأصلية (`test-page-recovery-native.mjs`، المطلوب 8/8). لم يتغير `PageRecovery` ولا `electron/page-recovery.mjs`، وتغيّر فقط ما يُمرَّر في `foreground`.
- **غير مغطّى آليًا:** سؤال حقيقي من `unresponsive` أثناء مشاهدة منفصلة ثم طرحه بعدها. إن استطعت صنع تعليق حقيقي للصفحة (مثل `busy` في أداة التعافي) أثناء مشاهدة منفصلة، فسجّل متى ظهر السؤال.

## 8. ربط السيناريوهات الـ23

| # | السيناريو | أين يُختبر |
| --- | --- | --- |
| 1 | فيديو يعمل ثم برنامج آخر | `1. playing, another program in front` |
| 2 | موقوف ثم برنامج آخر | `2. paused, another program in front` |
| 3 | برنامج مستقل عادي | `ordinary independent window over on-top MPV` (منفصل)، والبرنامج عادي في المدمج |
| 4 | برنامج مستقل topmost | البرنامج topmost في كل خطوات المنفصل |
| 5 | إحداثيات متداخلة | البرنامج يغطي الصورة في كل الخطوات |
| 6 | دورات تموضع دورية متعددة | `cycles: 5` في 1 و2 |
| 7 | استعادة رِواق والبرنامج باقٍ في المقدّمة | `3. restored while another program stays in front` |
| 8 | العودة إلى رِواق | `checkReturn` (`8/9. …`) |
| 9 | أول نقرة أصلية بعد العودة | `checkReturn` |
| 10 | إعادة تحميل HUD أثناء التشغيل | R1 (الحالة كما هي عند الخطوة) و`test-player-hud.mjs` |
| 11 | إعادة تحميل HUD والمشاهدة موقوفة | `test-player-hud.mjs` (`paused reload`) |
| 12 | إعادة إنشاء HUD | `6/7. HUD hidden, recreated and shown again` |
| 13 | إعادة تحميل أو إنشاء والبرنامج في المقدّمة | R2 |
| 14 | إعادة تحميل وHUD صاحبة التركيز | R1 |
| 15 | ملء الشاشة | `10. full screen, another program in front` |
| 16 | انتقالات مقدّمة سريعة | `11. rapid switch 1…6` |
| 17 | من المدمج إلى المنفصل | `12. viewing replaced…` في نمط المدمج |
| 18 | من المنفصل إلى المدمج | `12. viewing replaced…` في نمط المنفصل |
| 19 | استبدال عملية MPV | `12. viewing replaced…` (عملية MPV جديدة) |
| 20 | انتهاء التشغيل أثناء التصغير | `LIFE_ONLY=ended node scripts/test-minimize-restore.mjs` |
| 21 | ظهور الحوار الأصلي وإتاحته | D1 وD2 وD3 |
| 22 | إلغاء الحوار وعودة HUD | D2 (`after the question closed`) |
| 23 | الإغلاق أثناء عمل معلّق في دورة حياة HUD | نموذج فقط (`tests/hud-lifecycle.test.mjs`). **أصليًا:** أغلق رِواق بزر الإغلاق خلال ثانية من `hud.reload()` في مشاهدة منفصلة، وتحقق من عدم ظهور HUD أو MPV بعد الخروج ومن غياب أي «Object has been destroyed» في سجل الأخطاء |

## 9. المدة الطويلة

**حقول تُقرأ** في كل ملف `.cache/long-minimized/<mode>-<time>.json`:

- `windowEventsAvailable` و`windowEvents[]`، وفي كل حدث: `kind` و`hwnd` و`windowsTick` و`idleMs`.
- `events[]` لأفعال الأداة، وكل فعل يُسجَّل **قبل** إرساله.
- `classification`، وفيه:
  - `exit` و`exitCode`
  - `unexpectedRestore`: حدث `minimize-end` بلا طلب استعادة من الأداة
  - `windowGoneBeforeHarnessClose`
  - `sleepGapMs`
  - `devtoolsFailuresWhileAlive`
  - `riwaqLifeLogRead`

**التفسير:** حدث `minimize-end` أو `destroy` مع `idleMs` كبير (لا إدخال من أحد قبله) صدر من برنامج، لا من نقرة أو مفتاح. أيّ برنامج؟ لا يمكن معرفته من هنا. أعلن السبب فقط حيث تدعمه الحقول. لا تنسب كل خروج إلى الأداة، ولا كل خروج إلى رِواق.

**التشغيلات المطلوبة** (جهاز معزول، بلا برامج أخرى مفتوحة، وإعدادات الطاقة لا تنوّم الجهاز إلا في حالة النوم):

1. ساعة تصفّح مصغّرًا:

   ```bash
   node scripts/test-long-minimized.mjs --mode browse --minutes 60
   ```

2. ساعة مشاهدة مدمجة موقوفة:

   ```bash
   node scripts/test-long-minimized.mjs --mode paused --minutes 60
   ```

3. ساعة مشاهدة منفصلة موقوفة:

   ```bash
   node scripts/test-long-minimized.mjs --mode paused-separate --minutes 60
   ```

4. ساعة وبرنامج آخر في المقدّمة:

   ```bash
   node scripts/test-long-minimized.mjs --mode paused --minutes 60 --foreign
   ```

5. **النوم والاستئناف.** شغّل `--mode paused --minutes 20`، ثم بعد 5 دقائق ينوّم المشغّل الجهاز يدويًا (Start ← Power ← Sleep) لمدة 3 دقائق على الأقل ويوقظه. يجب أن يظهر `sleepGapMs`، وأن يسجّل سجل حياة رِواق `suspend` و`resume`، وأن تعمل الاستعادة والنقرة الأولى في النهاية.
6. **القفل وفتحه.** بالطريقة نفسها مع Win+L لمدة 3 دقائق، ويجب أن يسجّل سجل الحياة `lock` و`unlock`.

**النجاح:** `pass === true` في كل تشغيل. أي تشغيل ينتهي مبكرًا يُرفق ملفه مع `classification` ومع `windowEvents` المحيطة بالنهاية. لا تُبقِ الصفحة مستيقظة اصطناعيًا، ولا تعترض أوامر الإغلاق.

## 10. قيود كاشف تعليق MPV

- **ما يسأله الإنتاج:** `IsHungAppWindow` عن نافذة MPV وحدها. بحسب Microsoft، يُعدّ الخيط المعلّق داخل انتظار الرسائل «ينتظر إدخالًا»، لذلك كانت العيّنات الإيجابية صفرًا في تشغيلك.
- **أداة قياس الإشارتين** على نافذة يملكها الاختبار:

  ```bash
  node scripts/test-hang-signals-native.mjs
  ```

  القراءة المتوقعة:
  - `idleHealthy: true`
  - `busyIsHung: true` بعد نحو 5 ثوانٍ
  - `busyWmNullFails: true`
  - `suspendedWmNullFails: true`
  - `suspendedIsHung: false`

  إن خالفت القراءة هذا، فهذه معلومة جديدة تُسجَّل كما هي.
- **`test-mpv-hang-f8.mjs`:** رأسه مصحّح، ولم يتغير سلوكه. يبقى المطلوب منه: وصول F8 وبقاء الحالة موقوفة. سجّل `mpv-hung` في سجل الحياة إن ظهر.
- **فرع `restartHung` بعد بلاغ إنتاجي إيجابي على MPV** يبقى غير مثبت، ولا يُطلب منك صنعه بتعديل MPV.

## 11. مهام صغيرة مأذون بها لـCodex

مأذون بها دون الرجوع إلى Claude، بشرط أن تبقى في أدوات الاختبار:

- تصحيح محدّدات أو توقيتات أو انتظارات في `scripts/test-hud-order-native.mjs` و`scripts/native-fixture.mjs` و`scripts/fixtures/window-events.mjs` و`scripts/test-long-minimized.mjs` و`scripts/test-hang-signals-native.mjs`، بشرط ألا ترفع الأداة HUD أو تظهرها أو تركّزها ولا تجبر رِواق على المقدّمة.
- إضافة حقول تسجيل في الأدوات.
- تشغيل «قبل» بنسخ السكربتين فقط، كما في القسم 4.
- إضافة خطوة أصلية للسيناريو 23 بالطريقة الموصوفة أعلاه.

**غير مأذون به:** أي تغيير في سلوك الإنتاج (`core/` و`electron/` و`src/`). يعود أي عيب في الإنتاج إلى جولة معالجة مع دليله.

## 12. الهويات النهائية

| البند | القيمة |
| --- | --- |
| التنفيذ النهائي | `7bd8d5e20a2334247b2c3e78618b78fcbce32d6d` |
| شجرته | `4ec0d403fa2e07063f9f01d3c94be65082f8df1e` |
| التزام الوثائق | الالتزام الذي فوق `7bd8d5e` مباشرة، وهو رأس الفرع البعيد بعد الدفع. لا يحمل التزامٌ معرّفه، فاقرأه بـ`git rev-parse origin/claude/inspiring-edison-cyfo7h`، وتحقق أن `git diff 7bd8d5e..origin/claude/inspiring-edison-cyfo7h --stat` لا يمس إلا `CLAUDE.md` و`VERIFICATION.md` و`docs/` |
| المرجع السابق للمقارنة | `cefea4d7205446754326ff67634c65ad9624ee46` / `5e2d8310096e8821a548e023ff4461328e81e3dd` |

لا دمج، ولا وسوم، ولا إصدار، ولا إغلاق لمسائل.

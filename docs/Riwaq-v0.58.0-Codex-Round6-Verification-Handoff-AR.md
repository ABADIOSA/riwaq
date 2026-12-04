# رِواق 0.58.0 Beta — تسليم التحقق الأصلي للجولة السادسة إلى Codex

**ما المطلوب منك:** التحقق على Windows من معالجة الجولة الخامسة.

- لم يُشغَّل شيء منها على Windows، فلا يُعدّ أي عيب محلولًا قبل تحققك.
- الحكم الحالي: **GO للمراجعة المستقلة فقط، وNO-GO للإصدار**.
- التعليل الكامل في [تقرير النتيجة](Riwaq-v0.58.0-Claude-Remediation-Round5-Result-AR.md).

**المراجع.**

- **الفرع:** `claude/inspiring-edison-cyfo7h` في [PR #164](https://github.com/ABADIOSA/riwaq/pull/164). لا تنشئ PR جديدًا.
- **مرشّح التحقق:** `c02a94ff76ec1101126de260e6e70e229b971f89` (الشجرة `c47de5ec0c89a34b5f914bc5548043ee4b9fb839`)، وهو آخر التزام يغيّر الشفرة.
- **التزام الوثائق:** فوق المرشّح، ولا يغيّر شيئًا يُبنى أو يُختبر.
- **مرجع «قبل»:** وقت التشغيل الذي أهّلته `7d18d6e3e4e06de489a526978ecc7d5239d2e4b2` (الشجرة `1f51bb0839fbb6ad541fa1772059e41f6d82b6d1`)، مع أدواتك `caef540`.

## 1. التغييرات بدقة

| الالتزام | الملفات | المضمون |
| --- | --- | --- |
| `ef4ae70` | `core/transition.mjs` (جديد)، `core/window-life.mjs` (`focusFrom`)، `electron/main.mjs` (`placeHud` و`closeHud` و`controlsState`)، `src/lib/input-probe.js` (جديد)، `src/components/Hud.jsx` | ترقيم التموضع، وإعادة قراءة المقدّم قبل `focus` و`handFront`، وسجل الانتقالات، وعدّادات إدخال صفحة HUD، ورسائل نافذة HUD الأصلية مع `RIWAQ_INPUT_TRACE=1` |
| `19bec2d` | `electron/main.mjs` (`recoverControls`)، `scripts/test-player-hud.mjs` | F8 في النمط المنفصل يغلق HUD (`recover`) ويصنع واحدة جديدة قبل إعادة التشغيل التوافقية |
| `c96d5c6` | `electron/player.mjs` (`start` و`showQuietly` و`keepShown`)، `electron/video-host.mjs` (`showMpvQuietly`)، `core/transition.mjs` (`mpvMayActivate`)، `scripts/test-hud-order-native.mjs` (مصفوفة 12) | البدء الهادئ لـMPV المنفصل |
| `a96b939` | `electron/main.mjs` (`followDialog`)، `electron/video-host.mjs` (`foregroundWindow` و`dialogTopmost`)، `core/transition.mjs` (`dialogLift`)، الأداة (D2 صارم، D4 جديد) | رفع حوار رِواق فوق MPV ذي `--ontop` |
| `9f08db8` | `core/exit-trace.mjs` (جديد)، `electron/main.mjs`، `scripts/test-long-minimized.mjs`، `scripts/test-player-hud.mjs` | سجل الخروج مع `RIWAQ_EXIT_TRACE=1`، وطبقات أول نقرة بعد المدة |
| `0d2c837` | `tests/hud-order.test.mjs` | البدء في الخلفية وأول نقرة بعد العودة في نموذج الترتيب |
| `c02a94ff76ec1101126de260e6e70e229b971f89` | `PRIVACY.md` و`PRIVACY.ar.md` و`core/privacy.mjs` | سياسة 1.5: سطر لعدّادات أدوات المشغّل وسجل الانتقالات في الذاكرة وفي التقرير المنسوخ |

**الملفات التي لم تتغير:**

- `package.json` و`package-lock.json` و`assets/` و`web/` و`server/`؛
- `electron/page-recovery.mjs` وصنف `PageRecovery`؛
- `scripts/fixtures/` و`scripts/native-fixture.mjs` و`scripts/native-hud-input.mjs`.

## 2. افتراضات Win32 المطلوب تأكيدها

| # | الافتراض | ما يثبته أو ينفيه |
| --- | --- | --- |
| A1 | `windowsHide` (STARTUPINFO `SW_HIDE`) يحوّل أول `ShowWindow(SW_SHOW)` في MPV 0.41.0 إلى إخفاء، حتى لنافذته الكاملة الشاشة | في سجل الانتقالات: `mpv-shown` بنتيجة `shown` يثبته، و`visible` ينفيه |
| A2 | `ShowWindow(SW_SHOWNA)` من عملية رِواق على نافذة MPV لا يفعّلها | عينات المقدّم كل 20 ms في الصفوف 12a إلى 12e |
| A3 | رد MPV على `get_property idle-active` يأتي بعد صنع النافذة وإظهارها الأول | نتيجة `mpv-shown` غير `missing`، وقيمة `ms` (زمن البحث عن النافذة وإظهارها) قصيرة |
| A4 | `SetWindowPos(HWND_TOPMOST, SWP_NOACTIVATE \| SWP_ASYNCWINDOWPOS)` على حوار تملكه عملية رِواق، ومالكه النافذة الرئيسية غير topmost، يضعه فوق MPV دون تفعيل | D2 المنفصل وD4: إصابة الحوار، والمقدّم لم يتغير |
| A5 | إنزاله بـ`HWND_NOTOPMOST` ثم إدراجه بعد النافذة الأمامية يضعه تحتها | الخطوة التي تذهب فيها المقدّمة لبرنامج آخر والحوار مفتوح |
| A6 | HUD الجديدة بعد F8 تأخذ التركيز من النافذة الرئيسية (`focusFrom`)، فأول نقرة على Stop ليست نقرة تفعيل | `focus: taken` في السجل قبل النقرة |
| A7 | `hookWindowMessage` لا يستهلك `WM_CLOSE` ولا `WM_SYSCOMMAND` | الإغلاق يعمل كالعادة مع `RIWAQ_EXIT_TRACE=1` |

## 3. أوامر إعادة الإنتاج

### «بعد» (المرشّح)

```bash
git fetch origin claude/inspiring-edison-cyfo7h
```

```bash
git checkout --detach c02a94ff76ec1101126de260e6e70e229b971f89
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

### P1 الأول: F8

```bash
node scripts/test-player-hud.mjs
```

### P1 الثاني والحوارات (النمطان)

```bash
node scripts/test-hud-order-native.mjs
```

```bash
HUD_ORDER_ONLY=separate node scripts/test-hud-order-native.mjs
```

### الانحدار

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

### المدة الطويلة

الأوامر الثلاثة التالية مع السجلات المفعّلة افتراضيًا. أضف `--no-trace` لتشغيل بلا سجلات للمقارنة.

```bash
node scripts/test-long-minimized.mjs --mode paused --minutes 60
```

```bash
node scripts/test-long-minimized.mjs --mode browse --minutes 60 --foreign
```

```bash
node scripts/test-long-minimized.mjs --mode paused-separate --minutes 60
```

### «قبل» (`7d18d6e`)

شغّل سكربت المرشّح نفسه ومجلد العمل في نسخة مبنية من `7d18d6e`. السكربت يشغّل رِواق من مجلد العمل:

```bash
node <المرشّح>/scripts/test-hud-order-native.mjs --baseline
```

- ستكون حقول `starts` و`transitions` و`input` فارغة أو `null` في «قبل». هذا متوقع.
- في «قبل» يُتوقع أن يفشل صف أو أكثر من 12a إلى 12e بانتزاع MPV، كما في دليلك.

## 4. تسلسل الأحداث المتوقع

**F8 من المنفصل.** في `controls.transitions.recent`:

1. `recover`: الجيل القديم، و`mode: separate`، والمقدّم.
2. `hud-closed` بسبب `recover`، ومعه المقدّم. إن كان `hud` فالنافذة الرئيسية تأخذ المقدّمة أولًا (`handFront`)، دون إدخال مستقل.
3. `hud-created` بجيل أعلى.
4. بعد إعادة التشغيل التوافقية وأول نبض للصفحة الجديدة: `placement` بقيمة `show: true` و`mode: embedded`.
5. `focus` بنتيجة `taken`.

لا إدخال `start` هنا، لأن إعادة التشغيل التوافقية مدمجة و`start` يُسجَّل للبدء المنفصل فقط.

ثم أول نقرة على Stop:

- عدّادات الصفحة في `controls.input` (`down` و`up` و`click`) تزيد بواحد.
- مع `RIWAQ_INPUT_TRACE=1` تزيد `buttonDown` أو `pointerDown` على نافذة HUD، ولا يزيد `activate`، فالنافذة نشطة أصلًا.
- التشغيل يتوقف.

**بدء منفصل خلف برنامج.**

1. `start` بقيمة `mode: separate` و`origin: play` (`restart` لإعادة تشغيل داخلية) و`front: other` و`activate: false`.
2. `mpv-shown` بقيمة `result: shown` ومعها `ms`، قبل تحميل الملف.
3. لا عينة مقدّم لغير البرنامج من بدء الطلب حتى نهاية الصف.
4. `placement` بقيمة `show: false` و`reason: other-front`.
5. بعد العودة بنقرة على صورة MPV: `placement` بقيمة `show: true`، ثم `focus` بنتيجة `taken`، ثم أول نقرة على Play تبدّل الإيقاف.

قد يظهر `mpv-shown` بقيمة `late` في متابعة لاحقة إن أظهرت `keepShown` النافذة.

**بدء من رِواق (12g).** `start` بقيمة `activate: true` ولا `mpv-shown`. تأخذ نافذة MPV المقدّمة من رِواق، وهذا مسموح، ثم `placement` و`focus` فوقها.

**حوار فوق المنفصل (D2 وD4).**

1. `dialog-lift` بقيمة `front: riwaq`.
2. إصابة مركز الحوار تعود للحوار.
3. المقدّم لم يتغير.
4. بعد إغلاق الحوار أو انتهاء التغطية: `dialog-lower`.

في D4 يكون `start` بقيمة `front: riwaq` و`activate: false`.

**الخروج.** مع `RIWAQ_EXIT_TRACE=1` يُقرأ `logs/exit-trace.json` في مجلد البيانات، وتقرؤه الأداة إلى `result.exitTrace`:

- عند نقرة الإغلاق في رِواق: `close-button`، ثم `window-close`، ثم `before-quit`، و`ended: true`.
- عند Alt+F4: `sys-close`، ثم `window-close`، ثم `before-quit`.
- سجل بلا `ended` يعني أن رِواق لم يرَ الخروج.

## 5. معايير قبول P1

**F8 (`test-player-hud.mjs`).**

- «recovered playback stops» تنجح من أول نقرة أصلية، مرتين متتاليتين على الأقل.
- لا تُرفع HUD ولا تُركَّز من الأداة.
- يُحفظ الموضع والإيقاف والسرعة ومستوى الصوت والكتم والمسارات.
- لا يتغير `hdrMode` المحفوظ.

**السيناريو 12.** الصفوف 12a إلى 12f بلا أي عينة مقدّم لغير البرنامج المستقل (`stolen` فارغ)، في النمطين:

| الصف | الحالة |
| --- | --- |
| 12a | انتقال إلى النمط الآخر |
| 12b | النمط نفسه |
| 12c | مشاهدة متوقفة |
| 12d | منفصل إلى منفصل |
| 12e | استبدالان سريعان |
| 12f | مغادرة أثناء البدء |

- لكل صف أول نقرة بعد العودة تبدّل الإيقاف.
- `mpvOntopCovers: true` يُسجَّل ولا يُفشِل الصف، فهو قرار المالك.
- 12f: إن ظهر انتزاع فسجّل توقيت المغادرة مقابل `start`. نافذة ما بعد القراءة الثانية معروفة.

**12g.** تبقى المقدّمة لرِواق أو MPV، وأول نقرة تعمل.

## 6. قبول الحوار

- **D2 المدمج:** كما في الجولة 4.
- **D2 المنفصل:** إصابة مركز الحوار للحوار، ونقرة زره تغلقه. المقدّم لم يتغير، وHUD لا تُرفع فوقه.
- **D4:** حوار مفتوح ثم بدء منفصل: لا انتزاع، والحوار مرفوع ويقبل النقرة. بعد انتهاء المشاهدة يعود الحوار للطبقة العادية في مقدّمة رِواق.
- **حوار مرفوع ثم انتقال إلى برنامج آخر:** يصير تحت البرنامج.
- **مسار التعافي الذي تحققت منه:** مُصيّر مشغول، و`unresponsive` محقون، وStop من HUD، والسؤال في المقدّمة، وEnter. يجب أن يبقى ناجحًا. اذكر أن الحدث محقون.

## 7. المدة الطويلة والخروج

**ما يُسجَّل لكل محاولة:**

- `firstInput.layers`؛
- `exitTrace`؛
- `classification`.

**الحكم على أول نقرة بعد ساعة.**

| ما يُرى | الحكم |
| --- | --- |
| رسالة أصلية (`traced`) بلا عدّاد صفحة | الفقد بين نافذة HUD ومُصيّرها |
| عدّاد صفحة بلا أثر | الفقد في المعالج |
| بلا رسالة | الفقد قبل النافذة |

**الحكم على أي خروج مبكر.** يُذكر السبب الذي سجّله `exitTrace`. إن لم يوجد سبب أو لم يبلغ `ended` يُكتب «غير منسوب». لا يُنسب خروج إلى `idleMs`.

**النوم والقفل.** على جهاز Windows معزول ومصرّح به فقط. لا تُجريهما على جلسة المالك.

## 8. الانحدار والحزمة

**يجب أن تبقى كما كانت:**

- التعافي 8/8، و41/41.
- التصغير 11/11.
- الدخان الأصلي 16/16 (`RIWAQ_SMOKE=1` مع `RIWAQ_DATA_DIR` جديد).
- مسار R1 وR2 وإعادة الإنشاء.
- سحب HUD أمام برنامج آخر (الجولة 4).
- الـ14 مجموعة لـChromium.
- `npm audit --omit=dev` بالإدخالات الأربعة نفسها في سلسلة `ip` ودون `--force`.

**الحزمة.**

```bash
npm run package
```

```bash
node scripts/test-packaged.mjs release/Riwaq-0.58.0-win-x64.exe
```

- مع `--wordmark` كما في جولتك.
- تحقق أن الحزمة لا تضبط `RIWAQ_INPUT_TRACE` ولا `RIWAQ_EXIT_TRACE`.
- في تشغيل عادي بلا المتغيرين لا يُكتب `exit-trace.json`.

## 9. مهام صغيرة مأذون بها لـCodex

**مأذون بها دون الرجوع إلى Claude، بشرط أن تبقى في أدوات الاختبار:**

- تصحيح محدّدات أو توقيتات أو انتظارات في:
  - `scripts/test-hud-order-native.mjs`
  - `scripts/test-player-hud.mjs`
  - `scripts/test-long-minimized.mjs`
  - `scripts/native-fixture.mjs`

  بشرط ألا ترفع الأداة HUD أو تظهرها أو تركّزها، ولا تجبر رِواق على المقدّمة، ولا تحقن نقرة في الإنتاج.
- إضافة حقول تسجيل في الأدوات.
- تشغيل «قبل» بنسخ السكربت فقط.

**غير مأذون به:** أي تغيير في سلوك الإنتاج (`core/` و`electron/` و`src/`). يعود أي عيب إلى جولة معالجة مع دليله.

**إن نفى A1.** لا تغيّر `--ontop` ولا تضف تفعيلًا قسريًا. سجّل `mpv-shown` والعينات، فالبديل قرار للمالك.

## 10. الهويات النهائية

| البند | القيمة |
| --- | --- |
| التنفيذ النهائي | `c02a94ff76ec1101126de260e6e70e229b971f89` |
| شجرته | `c47de5ec0c89a34b5f914bc5548043ee4b9fb839` |
| آخر التزام سلوكي (قبل الخصوصية) | `0d2c837f4a79062c4da61503c97e7c7a89fd88ce` / `d9f25338cf1f521f3228839a19d0fb463f7ae97c` |
| التزام الوثائق | الالتزام الذي فوق `c02a94f` مباشرة، وهو رأس الفرع البعيد بعد الدفع. اقرأه بـ`git rev-parse origin/claude/inspiring-edison-cyfo7h`، وتحقق أن `git diff c02a94f..origin/claude/inspiring-edison-cyfo7h --stat` لا يمس إلا `CLAUDE.md` و`VERIFICATION.md` و`docs/` |
| مرجع «قبل» | `7d18d6e3e4e06de489a526978ecc7d5239d2e4b2` / `1f51bb0839fbb6ad541fa1772059e41f6d82b6d1` |

لا دمج، ولا وسوم، ولا إصدار، ولا إغلاق لمسائل، ولا نشر.

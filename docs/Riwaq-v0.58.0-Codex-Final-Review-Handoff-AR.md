# رِواق 0.58.0 Beta — تسليم المراجعة النهائية لـCodex

الفرع `claude/inspiring-edison-cyfo7h` في [PR #164](https://github.com/ABADIOSA/riwaq/pull/164). المرشّح (آخر تغيير في التنفيذ): `7559ac9d8d0be7740178c94f990667839009a1f9`، الشجرة `0e1f245a171c2d0bad0b2a5e5641c582f7cd4bfa`. الالتزام الذي يليه يضيف الوثائق وسجل التحقق فقط. النتيجة الكاملة: [تقرير الجولة الثالثة](Riwaq-v0.58.0-Claude-Remediation-Round3-Result-AR.md).

## ملفات التنفيذ المعدلة

| الملف | التغيير |
| --- | --- |
| `core/window-life.mjs` | `PageRecovery.recover` عملية مملوكة (`this.op`)؛ الثوابت `TERMINATE_MS` و`RECOVER_LOAD_MS` و`RECOVER_ATTEMPTS`؛ `hudOrderPlan` بدل `hudFocusPlan`؛ ثلاثة أنواع جديدة في سجل الحياة |
| `electron/page-recovery.mjs` | `terminate` و`crashed` و`reload` منفصلة؛ `did-fail-load`؛ صياغة سؤال الفشل |
| `electron/hud-order.mjs` (جديد) | `applyHudOrder`: الطبقة، والإظهار، و`moveTop`/`moveAbove` |
| `electron/main.mjs` | `placeHud` يتبع `hudOrderPlan`؛ `separateNative()`؛ لا `settle` |
| `electron/video-host.mjs` | `processWindow` يعيد `sourceId` (‏`window:<HWND>:0`) لـ`moveAbove`؛ لا تحريك لنافذة MPV |
| `electron/diagnose.mjs` | سطر لعدد مرات تعذّر إعادة التحميل |
| `core/i18n/en/release-0580.mjs` | جملتان إنجليزيتان |

## المسارات الحساسة

- `PageRecovery.gone`: الخروج المتوقع يُقبل فقط لهدف العملية في `terminating`/`terminated`؛ وفي `reloading` يُحكم عليه عطلًا عاديًا.
- `PageRecovery.recover` → `terminated` → `reloadFor`: إعادة التحميل بعد الخروج الملاحَظ و`RELOAD_DELAY_MS`، لا قبله.
- `applyHudOrder` مسار `owner`: `moveAbove(main)` قبل `setAlwaysOnTop(false)`. ومسار `mpv`: `moveAbove(mpv)` على HUD ظاهرة فقط.
- `placeHud`: المسار المخفي (سحب HUD) يجعلها غير topmost وهي مخفية.

## التحقق الأصلي المطلوب وأوامره

ابنِ أولًا: `npm ci` ثم `node scripts/fetch-mpv.mjs` ثم `npm run build`. استخدم ملف تعريف جديدًا لكل تشغيل، ولا تثبّت فوق نسخة المالك.

1. **P1 — التعافي في Electron الحقيقي.**
   - `node scripts/test-page-recovery-native.mjs --ref e69c6fa` (المتوقع: فشل `explicit-recovery` و`busy-renderer-recovery` و`already-crashed` بـ`crashed=true`، كما في أرشيفك).
   - `node scripts/test-page-recovery-native.mjs` (المتوقع: 8/8 مطلوبة، و`native-hang-dialog` إما `not-produced` أو نجاح).
   - القبول: لكل سيناريو تعافٍ: `render-process-gone` ثم `did-start-loading` بعده ثم `did-finish-load`، و`isCrashed()=false`، ونقرة `inputClick: true` في المصيّر الجديد، و`budget: 0` (والعطل العادي `budget: 1`)؛ والإغلاق قبل الخروج وقبل إعادة التحميل، والهدف المستبدل، والنافذة المدمّرة: لا `did-start-loading`.
   - أعد أيضًا مشاهد الجولة الثانية الأصلية: الخروج داخل نافذة 250 ms في `before-quit` الحقيقي، وإلغاء حوار ظاهر، والرد القديم المتأخر، واستجابة المصيّر.
2. **P2 — الترتيب أمام برنامج مستقل.**
   - `node scripts/test-hud-order-native.mjs` (أو `HUD_ORDER_ONLY=embedded|separate`). النتيجة في `.cache/hud-order-native/result.json`.
   - القبول، في النمطين: كل عينات `WindowFromPoint` عند زر البرنامج تعيد `independent` بعد عدة دورات 400 ms، وتصل النقرة الحقيقية إليه (`delivered: 1`) والمقدمة له؛ ثم أول ضغطة أصلية على زر التشغيل في HUD تُصيب HUD وتبدّل الإيقاف (`firstPressToggledPause: true`). في الخطوة 12 من النمط المضمّن قد تغطي نافذة MPV المنفصلة الجديدة البرنامج بنفسها (`--ontop`): تُسجَّل، والفشل فقط إن أصابت HUD.
   - الأداة لا ترفع HUD ولا تركّزها؛ لا تستخدم `nativeHudClick` بـ`arrange` فيها.
3. **عدم الانحدار:** `node scripts/test-minimize-restore.mjs` (11/11)، و`node scripts/test-player-hud.mjs` (النمطان).
4. **F8 أثناء تعليق MPV حقيقي:** `node scripts/test-mpv-hang-f8.mjs`. القبول: بلاغ «نافذة المشغل لا تستجيب» بعد ثلاث عينات، ثم الحكم المسجَّل صراحة (`verdict`): وصل أثناء التعليق، أو حُجب حتى الاستئناف، أو لم يصل. أي نتيجة مقبولة كدليل؛ المهم أن تُسجَّل كما هي. يُستأنف MPV دائمًا (حارس 40 ث).
5. **المكث الطويل:** `node scripts/test-long-minimized.mjs --mode browse --minutes 60`، ثم `--mode paused`، ثم `--mode paused-separate`، ومرة مع `--foreign`. الحكم بالحقول: `process.exit` و`afterHarnessClose`، وأحداث `unexpected: ...`، و`clockGapMs`، و`firstInput.acted`، و`lifeLog`. النوم والقفل يدويًا أثناء المدة على جهاز Windows معزول ومفوَّض فقط، لا على جلسة المالك.
6. **الدخان الأصلي:** `RIWAQ_DATA_DIR` جديد تحت `.cache` و`RIWAQ_SMOKE=1` ثم `npm start`: 16/16 و`passed: true`. إن ظهر `EPERM` على `profile.bin` فاحفظ الرسالة كاملة (`syscall` والمسار) وشغّل Process Monitor على المجلد في الإعادة، ولا تعدّل التخزين قبل ذلك.
7. **الحزم:** `npm run package` (مع `--publish never` كما في أمر المشروع)، ثم `node scripts/test-packaged.mjs release/Riwaq-0.58.0-win-x64.exe --wordmark`، واستخراج NSIS دون تثبيت، وبصمات جديدة للحزمتين (لا تُعاد بصمات الجولة السابقة).

## تصحيحات صغيرة مُسندة إلى Codex

- إن تبيّن أن `moveAbove` في Electron 44 لا يُظهر النافذة (`SWP_SHOWWINDOW`) أو يتصرف بخلاف الإدراج بعد النافذة السابقة، فاضبط ترتيب الخطوات في `applyHudOrder` مع إبقاء القاعدة (لا رفع ولا topmost جديد فوق برنامج في المقدمة).
- الأدوات الأصلية الثلاث الجديدة كُتبت دون تشغيل على Windows؛ أصلح فيها ما يلزم من مُحددات أو مهل محليًا، دون إضعاف شروط القبول، وسجّل التغيير.

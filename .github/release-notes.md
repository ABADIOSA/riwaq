## رِواق 0.58.0 · تجريبي / Beta — استعادة النافذة وفصول أوضح · Window Restore and Clearer Chapters

### الجديد

- **خط اسم رِواق** (#159) يظهر الاسم بجوار الشعار بالعربية والإنجليزية بخط سينمائي مضمّن يعمل دون اتصال.

- **بعد التصغير** (#162) يحسّن رِواق إعادة إظهار أدوات المشغّل عند الاستعادة ويغلق نافذتها إذا انتهت المشاهدة أثناء التصغير. يبدأ MPV مصغّرًا، ويتحقق رِواق من النافذة الأمامية قبل طلب تنشيط المشغّل.
- **تعافٍ ذاتي** (#162):
  - إن تعطلت صفحة رِواق تُحمَّل من جديد، ثلاث مرات كحد أقصى في خمس دقائق، ثم يقترح إعادة تشغيل رِواق.
  - إذا استمر تعليق الواجهة، يتيح سؤال التعافي الانتظار أو إعادة تحميلها.
  - يسجّل رِواق مؤشرات تعليق MPV للتشخيص ويتيح استعادة أدوات المشغّل عبر F8. إعادة التشغيل إجراء يدوي.
  - إعادة تشغيل المشغّل تحفظ الموضع وحالة الإيقاف المؤقت والسرعة ومستوى الصوت ومسارات الصوت والترجمة.
- **الفصول** (#163): أُزيل شريط أسماء الفصول تحت شريط التقديم وبقيت فواصلها عليه. عند المرور على الشريط يظهر اسم الفصل يمين الوقت تحت المعاينة. واسم الفصل الحالي زر يفتح قائمة الفصول بوقت بدايتها، والحالي مميَّز، وتعمل بلوحة المفاتيح.
- **الزجاج** (#158):
  - حافة علوية يلمسها الضوء وأسفل أغمق كسماكة الزجاج؛
  - حافة لامعة للقوائم والنوافذ؛
  - حالات واحدة لكل أزرار شريط المشغل؛
  - سطح واحد لقوائم المشغل الثلاث.
- تشرح [سياسة الخصوصية 1.5](https://github.com/ABADIOSA/riwaq/blob/main/PRIVACY.ar.md) العدّادات المحلية لاستجابة أدوات المشغّل وسجلّ انتقالات النافذة المحدود. التتبّع الاختياري معطّل افتراضيًا، ومشاركة تقرير التشخيص طوعية.

### English

- **Riwaq wordmark** (#159) The name beside the mark has a cinematic Arabic and English typeface bundled for offline use.

- **After a minimise** (#162) Riwaq improves how its controls return on restore and closes their window when playback ends while minimised. MPV starts minimised, and Riwaq checks the foreground window before requesting player activation.
- **Recovery** (#162):
  - if Riwaq's page crashes it reloads, at most three times in five minutes, then suggests restarting Riwaq;
  - if the interface remains unresponsive, the recovery prompt offers Wait or Reload.
  - Riwaq records signs of an MPV hang for diagnosis and offers a way to recover the controls with F8. Restarting playback is a manual action.
  - restarting the player preserves position, pause state, speed, volume, and the selected audio and subtitle tracks.
- **Chapters** (#163): the strip of chapter names under the timeline is gone; the dividers on the timeline stay. Hovering the timeline shows the chapter's name right of the time, under the preview. The current chapter's name is a button that opens every chapter with its start time, the current one marked, with full keyboard support.
- **Glass** (#158):
  - a top edge that catches the light and a darker foot, like a slab's thickness;
  - a bright rim on menus and dialogs;
  - one set of states for every player bar control;
  - one surface for the player's three menus.
- [Privacy policy 1.5](https://github.com/ABADIOSA/riwaq/blob/main/PRIVACY.md) describes local player-control input counters and the bounded window transition history. Optional tracing is off by default. Sharing the diagnostic report is voluntary.

### حدود معروفة · Known limits

- يحسّن هذا الإصدار التجريبي التصغير والاستعادة وأدوات التشغيل والتعافي في ويندوز. أُجّلت اختبارات التصغير المطوّل والتحقّق بعد السكون أو قفل الشاشة. سبق أن فقدت الواجهة الاستجابة للإدخال بعد بقائها مصغّرة مدة طويلة. لم يُحسم سبب المشكلة أو حلّها. إذا تكرّرت معك، أبلغنا عبر [قضية GitHub رقم 162](https://github.com/ABADIOSA/riwaq/issues/162).
- إذا رغبت في الإبلاغ، اذكر إصدار رِواق وإصدار ويندوز، والمدة التقريبية للتصغير، وما إذا كان الفيديو يعمل أو كان متوقفًا مؤقتًا، وما إذا كان المشغّل مضمّنًا أو في نافذة HDR منفصلة، وما إذا استعدت رِواق بعد السكون أو القفل، وهل عملت النقرة الأولى وهل أعاد F8 أدوات التحكّم. يمكنك إرفاق تقرير تشخيص بعد تنقيحه. احذف بيانات الدخول وسجلّ المشاهدة وأي معلومات شخصية من البلاغ والمرفقات.
- اختُبرت الفصول في Chromium ومع MPV على ويندوز بملف فصول تجريبي وتشغيل مضمّن.
- قياس الزجاج المستقل يستخدم Chromium دون واجهة بتركيب برمجي. أداء بطاقة الرسومات في العرض الفعلي يحتاج قياسًا منفصلًا.
- لا HDR أو Dolby Vision أو RTX حقيقي، ولا شاشات متعددة بدقات مختلفة، ولا قارئات شاشة، ولا حسابات خدمات حقيقية.
- الملفات غير موقّعة بشهادة ناشر ويندوز، فقد يظهر تنبيه SmartScreen.

- This Beta improves minimise and restore behaviour, native playback controls and recovery on Windows. Extended testing while minimised and qualification after sleep or screen lock were deferred. A previously observed loss of input after a long period minimised remains unresolved, and its cause is unconfirmed. Please report any recurrence through [GitHub issue #162](https://github.com/ABADIOSA/riwaq/issues/162).
- If you choose to report it, include your Riwaq and Windows versions, the approximate time minimised, whether playback was active or paused, whether it used embedded playback or separate HDR mode, whether Riwaq was restored after sleep or screen lock, whether the first click worked, and whether F8 restored the controls. A sanitised diagnostic report is optional. Remove account credentials, viewing history and personal information from the report and attachments.
- Chapters were tested in Chromium and with a chaptered media fixture running in embedded MPV on Windows.
- The independent glass benchmark uses headless Chromium with software compositing. Real GPU presentation needs a separate measurement.
- Real HDR, Dolby Vision and RTX output, mixed-DPI multi-monitor setups, screen readers and real provider accounts are not certified.
- The files carry no Windows Authenticode publisher signature, so SmartScreen may warn.

### التحقق · Verification

التفاصيل وحدودها في [VERIFICATION.md](https://github.com/ABADIOSA/riwaq/blob/main/VERIFICATION.md):
- [docs/ISSUE-162-MINIMIZE-FREEZE.md](https://github.com/ABADIOSA/riwaq/blob/main/docs/ISSUE-162-MINIMIZE-FREEZE.md)
- [docs/ISSUE-163-CHAPTERS.md](https://github.com/ABADIOSA/riwaq/blob/main/docs/ISSUE-163-CHAPTERS.md)
- [docs/GLASS-MATERIAL-0.58.md](https://github.com/ABADIOSA/riwaq/blob/main/docs/GLASS-MATERIAL-0.58.md)

قناة الإصدار تجريبية. Release channel is Beta.

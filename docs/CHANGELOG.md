# سجل رِواق — Riwaq changelog

## رِواق 0.58.1 · إصلاح عاجل تجريبي / Beta hotfix

- يتوافق ربط Letterboxd مع سياسة Stremboxd. احصل على رابط الإضافة من stremboxd.com وأضفه من الإعدادات ← الحسابات والربط ← Letterboxd. لا يطلب رِواق كلمة مرور Letterboxd.
- يزيل الترحيل الروابط التي كان يولّدها رِواق، ويعرض تنبيهًا لإعادة الربط. يحتفظ بالإضافات المثبّتة بروابط رسمية وقوائم CSV المستوردة. تُنقل الروابط الخاصة عبر النسخ الاحتياطية المشفّرة أو مزامنة الحساب عند اختيار تضمين الأسرار.
- Letterboxd linking follows Stremboxd's third-party policy. Get your addon address from stremboxd.com and paste it under Settings → Accounts & linking → Letterboxd.
- Riwaq removes addresses it previously generated and prompts affected users to reinstall. It keeps installed addresses issued by Stremboxd and imported CSV lists. Private addresses can be transferred with an encrypted backup or account sync when secrets are included.

[Issue #170](https://github.com/ABADIOSA/riwaq/issues/170) · [Implementation details](STREMBOXD-170.md)

## رِواق 0.58.0 · تجريبي / Beta — استعادة النافذة وفصول أوضح · Window Restore and Clearer Chapters

### الجديد

- **خط اسم رِواق** (#159) يظهر الاسم بجوار الشعار بالعربية والإنجليزية بخط سينمائي مضمّن يعمل دون اتصال.

- **بعد التصغير** (#162) يحسّن رِواق إعادة إظهار أدوات المشغّل عند الاستعادة ويغلق نافذتها إذا انتهت المشاهدة أثناء التصغير. يبدأ MPV مصغّرًا، ويتحقق رِواق من النافذة الأمامية قبل طلب تنشيط المشغّل.
- **تعافي الواجهة والمشغّل** (#162) إذا تعطلت الواجهة، يحاول رِواق تحميلها مجددًا حتى ثلاث مرات خلال خمس دقائق. عند استمرار التعليق، يتيح سؤال التعافي الانتظار أو إعادة تحميل الواجهة. يسجّل رِواق مؤشرات تعليق MPV للتشخيص ويتيح الاستعادة عبر F8. عند إعادة تشغيل المشاهدة يدويًا، يحتفظ بموضعها وحالة الإيقاف المؤقت والسرعة ومستوى الصوت والكتم والمسارات والتأخير.
- **«الاستجابة بعد التصغير»** في التشخيص الكامل تعرض أحداث النافذة ومؤشرات الأعطال وزمن أول دورة للرسم بعد الاستعادة.
- **الفصول** (#163): أُزيل شريط أسماء الفصول تحت شريط التقديم وبقيت فواصلها عليه. عند المرور على الشريط يظهر اسم الفصل يمين الوقت تحت المعاينة، ومعها أو بدونها. اسم الفصل الحالي زر يفتح قائمة كل الفصول (وقت البداية ثم الاسم، والحالي مميَّز)، تفتح على الفصل الحالي وتعمل بالأسهم وHome وEnd وPage Up/Down وEnter وEscape، والنقرة التي تغلقها لا توقف التشغيل.
- تشرح [سياسة الخصوصية 1.5](../PRIVACY.ar.md) العدّادات المحلية لاستجابة أدوات المشغّل وسجلّ انتقالات النافذة المحدود. التتبّع الاختياري معطّل افتراضيًا، ومشاركة تقرير التشخيص طوعية.
- **الزجاج** (#158): الأزرار والاختيارات بحافة علوية يلمسها الضوء وأسفل أغمق كسماكة الزجاج، والقوائم والنوافذ بحافة لامعة تخفت نزولًا على الجانبين. كل أزرار شريط المشغل (ومنها زر الفصل والسرعة وملاءمة الصورة والعداد) بحالات واحدة للمرور والضغط والاختيار والتركيز، وقوائم المشغل الثلاث بسطح زجاجي واحد. «مصمت» وتقليل الشفافية والألوان الإجبارية كما هي.

### What's new

- **Riwaq wordmark** (#159) The name beside the mark has a cinematic Arabic and English typeface bundled for offline use.

- **After a minimise** (#162) Riwaq improves how its controls return on restore and closes their window when playback ends while minimised. MPV starts minimised, and Riwaq checks the foreground window before requesting player activation.
- **Interface and player recovery** (#162) If the interface crashes, Riwaq tries to reload it up to three times in five minutes. If it remains unresponsive, the recovery prompt offers Wait or Reload. Riwaq records signs of an MPV hang for diagnosis and offers recovery through F8. A manual playback restart preserves position, pause state, speed, volume, mute, tracks and delays.
- **"Responsiveness after minimising"** in the full diagnostic shows window events, failure indicators and the first frame-callback time after restore.
- **Chapters** (#163): the strip of chapter names under the timeline is gone; the dividers on the timeline stay. Hovering the timeline shows the chapter's name right of the time, under the preview, with or without one. The current chapter's name is a button that opens every chapter (start time, then name, the current one marked), opened on the current chapter, with arrows, Home, End, Page Up/Down, Enter and Escape; the click that closes it never pauses.
- [Privacy policy 1.5](../PRIVACY.md) describes local player-control input counters and the bounded window transition history. Optional tracing is off by default. Sharing the diagnostic report is voluntary.
- **Glass** (#158): buttons and choices have a top edge that catches the light and a darker foot, like a slab's thickness; menus and dialogs a bright rim fading down their sides. Every player bar control (the chapter button, speed, picture fit and the counter among them) shares one set of hover, pressed, chosen and focus states, and the player's three menus share one glass surface. Solid, reduced transparency and forced colours as before.

### حدود معروفة · Known limits

يحسّن هذا الإصدار التجريبي التصغير والاستعادة وأدوات التشغيل والتعافي في ويندوز. أُجّلت اختبارات التصغير المطوّل والتحقّق بعد السكون أو قفل الشاشة. سبق أن فقدت الواجهة الاستجابة للإدخال بعد بقائها مصغّرة مدة طويلة. لم يُحسم سبب المشكلة أو حلّها. إذا تكرّرت معك، أبلغنا عبر [قضية GitHub رقم 162](https://github.com/ABADIOSA/riwaq/issues/162).

إذا رغبت في الإبلاغ، اذكر إصدار رِواق وإصدار ويندوز، والمدة التقريبية للتصغير، وما إذا كان الفيديو يعمل أو كان متوقفًا مؤقتًا، وما إذا كان المشغّل مضمّنًا أو في نافذة HDR منفصلة، وما إذا استعدت رِواق بعد السكون أو القفل، وهل عملت النقرة الأولى وهل أعاد F8 أدوات التحكّم. يمكنك إرفاق تقرير تشخيص بعد تنقيحه. احذف بيانات الدخول وسجلّ المشاهدة وأي معلومات شخصية من البلاغ والمرفقات.

This Beta improves minimise and restore behaviour, native playback controls and recovery on Windows. Extended testing while minimised and qualification after sleep or screen lock were deferred. A previously observed loss of input after a long period minimised remains unresolved, and its cause is unconfirmed. Please report any recurrence through [GitHub issue #162](https://github.com/ABADIOSA/riwaq/issues/162).

If you choose to report it, include your Riwaq and Windows versions, the approximate time minimised, whether playback was active or paused, whether it used embedded playback or separate HDR mode, whether Riwaq was restored after sleep or screen lock, whether the first click worked, and whether F8 restored the controls. A sanitised diagnostic report is optional. Remove account credentials, viewing history and personal information from the report and attachments.

### التحقق · Verification

يبيّن [سجل التحقّق](../VERIFICATION.md) الفحوص التي أُجريت وحدودها.

See the [verification record](../VERIFICATION.md) and the [independent review](Riwaq-v0.58.0-Codex-Independent-Review-AR.md) for the tests and their limits.

## رِواق 0.57.0 · تجريبي / Beta — زجاج أوضح، وشعار رِواق، وترجمة واحدة · Clearer Glass, Riwaq's Own Mark, and One Subtitle at a Time

### الجديد

- **زجاج بثلاث طبقات** (#158): الأزرار والاختيارات يضيئها الضوء من الأعلى، بقبة انعكاس تنتهي فوق النص وحافة علوية لامعة وضوء يتجمع عند قاعدتها وظل من جزأين (حيث يلمس الصفحة وحوله). القوائم العائمة (قائمة إجراءات العمل وأوقات الصلاة والتنبيهات وتلميحات العجلة) بزجاج أكثف وضبابية خلفها. والنوافذ بانعكاس عريض فوق رأسها وحبيبات خفيفة كالزجاج المصنفر وأعمق ظل. لكل حالة شكلها: عادي، ومرور، وضغط، ومختار (يضيئه لون التمييز)، وتركيز. النص بنفس وضوحه.
- **الزجاج المصمت وتقليل الشفافية والألوان الإجبارية** تبقي كل الطبقات معتمة بلا انعكاس ولا حبيبات ولا ضبابية، و«تقليل الحركة» كما كان.
- **شعار رِواق الرسمي** (#159): الأقواس الثلاثة من أيقونة التطبيق أعلى الشاشة بدل الأعمدة المائلة. يظهر الشعار وحده حين تكون العجلة مصغّرة أو القائمة الجانبية مطوية أو النافذة ضيقة، ومعه اسم «رِواق» حين تتّسع العجلة أو القائمة، ورأس درج التنقل في الشاشات الضيقة يحمل الشعار والاسم. يقف الشعار على محور أيقونات التنقل، والنقر عليه يفتح الرئيسية من أولها كما كان.
- **صفحة «الشعار والأيقونة»:** لون الشعار (لون التمييز أو ذهبي رِواق) مع معاينة الحالتين، وأيقونة شريط المهام كما هي. أُزيلت «الشعار والاسم» و«الشعار فقط» و«الاسم فقط» و«صورتي» وحقل رابط الصورة. ذهبي رِواق صار أعمق على الصفحات الفاتحة ليبقى واضحًا.
- **«Download subtitle»** (#157): في الواجهة الإنجليزية صار الخيار ورسائله بالمفرد لأنه يحفظ ملف ترجمة واحدًا بلغة واحدة. وإذا تشابه اسما ترجمتين في قائمة الاختيار تُرقَّمان. العربية «تنزيل الترجمة» كما هي.

### تحت الغطاء

- قائمة إجراءات العمل (الزر الأيمن على البطاقة) لم تأخذ زجاجها في 0.56.0 لأن القاعدة كانت تستهدف اسمًا غير موجود؛ صارت زجاجية الآن.
- أسهم الصفوف كانت تضبّب ما خلفها (زران في كل صف) فتُعاد رسمها مع كل تمرير؛ صارت بتعبئة أكثف بلا ضبابية.
- الإعدادات القديمة للشعار (`logoStyle` و`logoImage`) تبقى محفوظة كما هي ولا تُقرأ: جهاز ما زال على 0.56.0 في نفس الحساب، والنسخ الاحتياطية، والسمات المشاركة تحتفظ بقيمها، ولا يُطلب أي رابط صورة شعار. لا تغيير في خدمة الحسابات أو المزامنة أو التخزين المشفّر أو التشغيل أو التحديثات.
- Flutter قُيّم مجددًا مع مرجع VyseTV (تطبيق Flutter بترخيص GPL-3.0): لم يُعتمد، ولم يُنسخ منه أي كود أو صورة؛ دُرست لقطاته العامة كمرجع بصري فقط (docs/ISSUE-158-GLASS-FLUTTER.md، docs/GLASS-MATERIAL-0.57.md).

### English

- **Glass in three levels** (#158): buttons and choices are lit from above, with a dome of reflection that ends above the text, a bright top edge, light gathered at the foot and a shadow in two parts (where it touches the page, and around it). Floating menus (a title's actions, prayer times, notices, the wheel's tooltips) use a denser glass that blurs what is behind them. Dialogs carry a broad reflection over their head, a faint frosted grain and the deepest shadow. Each state has its own look: rest, hover, pressed, chosen (lit by the accent) and focus. Text reads as clearly as before.
- **Solid glass, reduced transparency and forced colours** keep every level opaque, with no reflection, grain or blur; reduced motion is unchanged.
- **Riwaq's official mark** (#159): the three arches of the app icon in the top bar, replacing the slanted bars. The mark shows on its own when the wheel is compact, the sidebar collapsed or the window narrow, and with the name "Riwaq" when the wheel or sidebar is expanded; the narrow navigation drawer is headed by the mark and the name. The mark stands on the axis of the navigation's icons, and clicking it still opens Home at its start.
- **The "Logo & icon" page:** the logo's colour (accent or Riwaq gold) with a preview of both states, and the taskbar icon as before. "Logo and name", "Logo only", "Name only", "My image" and the picture link are gone. Riwaq gold is deeper on light pages so it stays visible.
- **"Download subtitle"** (#157): the item and its messages are singular in English, since it saves one subtitle file in one language, and two subtitles with the same name in the choice list are numbered. The Arabic «تنزيل الترجمة» is unchanged.

Under the hood: a title's actions menu (right click on a card) never got its glass in 0.56.0, because the rule named a class nothing has; it is glass now. Row arrows blurred what was behind them (two per row, repainted on every scroll); they now use a denser fill with no blur. The retired logo settings (`logoStyle`, `logoImage`) stay saved as they are and are never read: a device still on 0.56.0 in the same account, backups and shared themes keep their values, and no logo picture is ever requested. Nothing changed in the account service, sync, encrypted storage, playback or updates. Flutter was assessed again with the VyseTV reference (a GPL-3.0 Flutter app) and not adopted; none of its code or artwork was copied, and its public screenshots were studied for visual direction only.

### حدود معروفة · Known limits

- إصدار تجريبي. لم يُقَس أداء الزجاج على بطاقة رسومات ويندوز حقيقية: القياسات من Chromium دون واجهة على لينكس.
- جهاز ما زال على 0.56.0 يعرض الشعار بالنمط أو الصورة التي اختارها عليه حتى يُحدَّث.
- لم يُعتمد على HDR أو Dolby Vision أو RTX حقيقي، ولا على شاشات متعددة بدقة مختلفة أو شاشات لمس فعلية أو قارئات الشاشة، ولا بحسابات خدمات حقيقية.
- الترجمة المدمجة داخل ملف الفيديو لا تُحفظ منفصلة.
- الملفات موقّعة لتحديثات رِواق (Ed25519) لكنها غير موقّعة بشهادة ناشر ويندوز، فقد يظهر تنبيه SmartScreen.

- Beta. The glass has not been measured on a real Windows GPU: the measurements come from headless Chromium on Linux.
- A device still on 0.56.0 shows the logo style or picture chosen on it until it updates.
- Real HDR, Dolby Vision and RTX output, mixed-DPI multi-monitor setups, physical touchscreens, screen readers and real provider accounts are not certified.
- Subtitles embedded inside a video file are not saved separately.
- Updates are authenticated with Riwaq's Ed25519 signature; the files carry no Windows Authenticode publisher signature, so SmartScreen may warn.

### التحقق · Verification

التفاصيل وحدودها في [VERIFICATION.md](https://github.com/ABADIOSA/riwaq/blob/main/VERIFICATION.md) و[docs/GLASS-MATERIAL-0.57.md](https://github.com/ABADIOSA/riwaq/blob/main/docs/GLASS-MATERIAL-0.57.md). ليس إصدار Stable.

Details and their limits are in [VERIFICATION.md](https://github.com/ABADIOSA/riwaq/blob/main/VERIFICATION.md) and [docs/GLASS-MATERIAL-0.57.md](https://github.com/ABADIOSA/riwaq/blob/main/docs/GLASS-MATERIAL-0.57.md). This is not a Stable release.

التطبيق مجاني ومفتوح المصدر بترخيص MIT. Riwaq remains free and open source under the MIT license.

## رِواق 0.56.0 · تجريبي / Beta — فلاتر المصادر، ومجموعات تتحرك، وترجمة تحفظها · Source Filters, Moving Collections, and Subtitles to Keep

### الجديد

- **«تنزيل الترجمة»** في قائمة المشغل مباشرة تحت «تنزيل الفيديو» (#157): تحفظ الترجمة المختارة، واسمها ولغتها ظاهران تحت الخيار، في المكان الذي تختاره من نافذة الحفظ في ويندوز. إذا كانت هناك أكثر من ترجمة ولا واحدة مختارة تظهر قائمة صغيرة لتختار. تُحفظ ترجمات الإضافات والملفات التي فتحتها بنفسك (SRT وWebVTT وASS/SSA) كما وصلت؛ أما الترجمة المدمجة داخل ملف الفيديو فلا تُحفظ منفصلة، ويقول الخيار ذلك. تُجلب الترجمة من إضافة ما زالت مثبتة ومفعّلة فقط، ولا تصل إلى عنوان على جهازك أو شبكتك إلا عبر عنوان إضافة محلية ثبّتّها بنفسك؛ وإذا انتهت المشاهدة أو تغيّر الملف الشخصي قبل الحفظ لا يُكتب شيء.
- **فلاتر متقدمة في نافذة المصادر** (#154): الدقة، نوع الإصدار (REMUX منفصل عن الدقة)، النطاق الديناميكي، الترميز، صيغ الصوت والقنوات، نوع المصدر، خدمة Debrid، الترجمة واللغة، والإضافة. «و» بين المجموعات و«أو» داخلها، مع العدد بجانب كل خيار، وتتذكرها لكل ملف شخصي إن طلبت.
- **مظهر شارات المصادر** (#152): شارات رِواق، أو زجاج سائل، أو أنماط FR Glass وFR Frost وMinimal من FR-Badges (MIT، صورها تُجلب من GitHub إن اخترتها). أُزيلت حزم Harbor، وحذف المرشح صار بلا تأكيد مع «تراجع» (#153).
- **المجموعات:** غلاف GIF يتحرك فقط عند المرور أو التركيز، وصور من جهازك لا تغادره، واستيراد نوفيو وتصديره بكل حقول العرض مع تقرير ودمج أو إضافة أو استبدال، وقوالب رِواق الجاهزة.
- **شريط المشغل:** كل الأزرار في مربعات زجاجية ثابتة و«ينتهي» على خطها (#144، #151)، ودائرة صغيرة لمستوى الصوت بالمفاتيح والعجلة دون إظهار الأدوات (#147، #145)، وقائمة السياق بعرض أطول عنصر (#150).
- **الزجاج** (#158): ضوء من الأعلى بانعكاس منحنٍ خفيف وظل داخلي عند الحافة السفلى، ليبدو الزر والنافذة سماكةً من الزجاج لا لونًا مسطّحًا؛ النص بنفس وضوحه، والزجاج «المصمت» وتقليل الشفافية يبقيانه مسطحًا. Flutter قُيّم ولم يُعتمد في هذا الإصدار (docs/ISSUE-158-GLASS-FLUTTER.md).
- **التنقل:** الرئيسية واكتشف والشعار تفتح صفحتها من أولها، والرجوع يعيدك إلى موضعك (#156)؛ العجلة بلا خطوط خارجية (#146)؛ خيار لإخفاء «بوصلة ذوقك» وتصنيفات «اكتشف» تحت خط واحد (#148)؛ وبلا فراغ بجانب شريط التمرير (#149).

### تحت الغطاء

- **حساب رِواق مع أجهزة على إصدار أقدم:** حذف آخر مصدر قنوات مباشرة، والخروج من Stremio، وحذف إضافة مُعدّة، ومسح معرّف Discord تبقى كما هي على الأجهزة المحدّثة حتى لو زامن جهاز ما زال على 0.55، بعد إعادة التشغيل وانضمام جهاز جديد والتعارض. الجهاز على 0.55 يحذف مصدره الأخير أيضًا. ويصمد ذلك حتى مع 5000 قناة مفضلة، الحد الذي يقص عنده الإصدار الأقدم القائمة، ولا تضيع قناة مفضلة واحدة؛ وإضافة قناة بعد الحد تُرفض برسالة بدل أن تسقط بصمت عند المزامنة. وإعدادات هذا الإصدار الجديدة لم تعد ترجع إلى الافتراضي حين يزامن جهاز أقدم. لا تغيير في الخادم. سياسة الخصوصية 1.3 تذكر أين تُحفظ «سجلات المسح».
- كل ما يُكتب يُحفظ قبل أن يُرسل أو يُزامن، والحذف المرفوض يُعاد كما كان؛ التنزيلات لا تُحذف قبل أن يُكتب حذف ملفها الشخصي؛ والموافقة على الإحصاءات أو تتبع المشاهدة لا تفتح أي اتصال قبل أن تُحفظ.
- استيراد Stremio يكتب فقط في الملف الشخصي والجلسة اللذين طُلب فيهما، وتجديد رمز Simkl أثناء فصل الحساب لا يضيع ولا يعود بعد الفصل.
- خدمة الحسابات في نسختها التالية تربط الجلسات والبيانات بنسخة الحساب نفسها، وتُنشر إلى الإنتاج يدويًا وبشكل منفصل عن هذا الإصدار؛ التطبيق يعمل مع الخدمة الحالية والتالية.

### English

- **"Download subtitles"** in the player menu, right under "Download video" (#157): saves the selected subtitles, with their name and language shown under the item, wherever you choose in Windows' Save dialog. With several and none selected, a short list lets you pick. Subtitles from addons and files you opened yourself (SRT, WebVTT, ASS/SSA) are saved as they came; subtitles embedded inside the video file are not saved separately, and the item says so. Subtitles are fetched only from an addon that is still installed and enabled, reach an address on your computer or network only through a local addon you installed yourself, and nothing is written if the viewing ends or the profile changes before the save.
- **Advanced filters in the sources window** (#154): resolution, release type (REMUX apart from resolution), dynamic range, codec, audio formats and channels, source type, debrid service, subtitles and language, and addon. AND across groups and OR within them, with a count beside each choice, remembered per profile if you ask.
- **Stream badge appearance** (#152): Riwaq's badges, Liquid Glass, or FR-Badges' FR Glass, FR Frost and Minimal styles (MIT; their pictures load from GitHub if you choose one). Harbor packs are gone, and deleting a filter no longer asks first and offers Undo (#153).
- **Collections:** GIF covers that move only under the pointer or focus, pictures from your computer that never leave it, Nuvio import and export with every display field plus a report and merge/add/replace, and Riwaq's ready templates.
- **Player bar:** every control in a steady glass chip with Ends on its line (#144, #151), a small round volume level for keys and the wheel without waking the controls (#147, #145), and a context menu as wide as its longest item (#150).
- **Glass** (#158): light from above, with a soft curved reflection and a faint inner shade at the bottom edge, so buttons and dialogs read as a thickness of glass rather than a flat tint; text is exactly as readable, and Solid glass and reduced transparency keep it flat. Flutter was evaluated and is not adopted in this release (docs/ISSUE-158-GLASS-FLUTTER.md).
- **Navigation:** Home, Discover and the logo open their page at its start, and Back returns you to where you were (#156); a wheel without outer lines (#146); a switch for the taste compass and Discover's tabs under one line (#148); no band beside the scrollbar (#149).

Under the hood: with a Riwaq account and a device still on 0.55, removing the last Live TV source, signing out of Stremio, removing a configured addon and clearing the Discord app ID now stay that way on updated devices through restarts, a new device joining and conflicts, and the 0.55 device drops its last source too, also with 5,000 Live TV favourites (where the older version cuts the list) and without losing a single favourite; adding a favourite past 5,000 is refused with a message instead of being dropped silently at the next sync; this version's new settings no longer fall back to their defaults when an older device syncs; no server change. Privacy policy 1.3 says where the clear records are kept. Every change is written before it is sent or synced, and a refused write is undone; downloads are deleted only after their profile's removal is written; opting in to statistics or tracking opens no connection until the choice is saved. A Stremio import writes only into the profile and session it was asked under, and a Simkl refresh during a disconnect is neither lost nor brought back. The account service's next version binds sessions and data to the account instance; it is deployed to production by hand, separately from this release, and the app works with the current service and the next one.

### حدود معروفة · Known limits

- إصدار تجريبي. لم يُعتمد على HDR أو Dolby Vision أو RTX حقيقي، ولا على شاشات متعددة بدقة مختلفة أو شاشات لمس فعلية أو قارئات الشاشة، ولا بحسابات خدمات حقيقية.
- الجهاز الذي ما زال على 0.55 يحتفظ على نفسه بمفتاح Stremio والإضافة المُعدّة ومعرّف Discord التي حُذفت من جهاز آخر حتى يُحدَّث أو تحذفها منه؛ الأجهزة المحدّثة لا تأخذها. والخروج من Stremio في رِواق لا ينهي الجلسة عند Stremio نفسه.
- جهاز ينضم إلى الحساب بينما آخر نسخة رفعها جهاز على 0.55 يرى إعدادات هذا الإصدار الجديدة بقيمها الافتراضية حتى يرفع جهاز محدّث.
- الترجمة المدمجة داخل ملف الفيديو لا تُحفظ منفصلة.
- الملفات موقّعة لتحديثات رِواق (Ed25519) لكنها غير موقّعة بشهادة ناشر ويندوز، فقد يظهر تنبيه SmartScreen.

- Beta. Real HDR, Dolby Vision and RTX output, mixed-DPI multi-monitor setups, physical touchscreens, screen readers and real provider accounts are not certified.
- A device still on 0.55 keeps its own Stremio key, configured addon and Discord app ID that another device removed until it updates or you remove them there; updated devices do not take them back. Signing out of Stremio in Riwaq does not end the session at Stremio itself.
- A device joining the account while the newest copy came from a 0.55 device sees this version's new settings at their defaults until an updated device uploads.
- Subtitles embedded inside a video file are not saved separately.
- Updates are authenticated with Riwaq's Ed25519 signature; the files carry no Windows Authenticode publisher signature, so SmartScreen may warn.

### التحقق · Verification

التفاصيل وحدودها في [VERIFICATION.md](https://github.com/ABADIOSA/riwaq/blob/main/VERIFICATION.md) ومراجعة PR #155 ([docs/REVIEW-PR-155.md](https://github.com/ABADIOSA/riwaq/blob/main/docs/REVIEW-PR-155.md)). ليس إصدار Stable.

Details and their limits are in [VERIFICATION.md](https://github.com/ABADIOSA/riwaq/blob/main/VERIFICATION.md) and the PR #155 review ([docs/REVIEW-PR-155.md](https://github.com/ABADIOSA/riwaq/blob/main/docs/REVIEW-PR-155.md)). This is not a Stable release.

التطبيق مجاني ومفتوح المصدر بترخيص MIT. Riwaq remains free and open source under the MIT license.

## رِواق 0.55.0 · تجريبي / Beta — عجلة رِواق، وتحكم أوضح · Riwaq's Wheel, and Clearer Controls

### الجديد

- **العجلة** صارت التنقل الافتراضي: الوجهات على حافة عجلة تدور إلى ما تختاره وتثبت عند المؤشر، بالنقر أو Enter أو Space، والعجلة والسحب والأسهم تحرّك التركيز فقط. الشريط الجانبي باقٍ خيارًا في المظهر والواجهة ← الواجهة ← شكل التنقل.
- **أزرار ونوافذ «زجاجية»** بلون ثيمك وحافة مضيئة، أو «مصمتة» بلا شفافية. تصير معتمة تلقائيًا مع تقليل الشفافية أو الألوان الإجبارية، وكل الحركات تتوقف مع «تقليل الحركة».
- **شريط المشغل:** تشغيل وإيقاف، رجوع وتقديم، الصوت، الوقت المنقضي أو المتبقي مع المدة، شريط فصول بأسمائها يقفز عند النقر، ووقت الانتهاء بنظام 12 ساعة (#140).
- **↑ و↓** تغيّران الصوت بمؤشر صغير بدل الشريط الأبيض الكبير من MPV (#139).
- **النوافذ** ما تحرّك الصفحة خلفها، والموضع يرجع بعد إغلاق آخر نافذة (#135). زر الإغلاق بعيد عن شريط التمرير، وفي نافذة المصادر تتمرر القائمة فقط (#134).
- **صور التنزيلات** تُحفظ من بداية التنزيل، وتظهر بعد إعادة التشغيل وبلا إنترنت، مع محاولات محدودة عند الفشل المؤقت (#136).
- **مساحة التورنت** مع «احذف بعد المشاهدة» تُحرَّر بعد إغلاق آخر قارئ، وملفات القطع على ويندوز تُعلَّم sparse قبل أول كتابة (#138).
- قص ونسخ ولصق وحذف وتحديد الكل في حقول الكتابة (#131)، والبحث في منتصف مكانه، وهامش واحد للصفوف والعرض الرئيسي (#130)، وصفحة الإضافات تبدأ بالتثبيت ثم Stremio فوق Nuvio (#132)، والإعدادات تبدأ بلغة الواجهة (#133)، والوضع بالترتيب: حسب النظام، فاتح، داكن (#141)، وما فيه يد سحب فوق الفراغ بين البطاقات (#137).

### تحت الغطاء

- جلب صور التنزيل يقبل وجهات HTTPS عامة فقط، ويفحص كل تحويل والعنوان الذي سيُتصل به فعلًا، فلا يصل إلى شبكتك المحلية أو جهازك.
- ذاكرة التورنت ترفض أي رابط أو junction أو ملف مرتبط داخلها، والتنظيف محصور في مجلد العنوان نفسه.
- إيقاف التشغيل فور بدئه يُعامل إلغاءً لا خطأ اتصال، ويبقى فشل MPV الحقيقي خطأ.
- تباين أوضح لنصوص البطاقات والتذييل وأزرار الزجاج في الوضع الفاتح.

### English

- **The wheel** is the default navigation: destinations sit on the rim of a wheel that turns to what you choose and settles at the pointer. Click, Enter or Space opens one; the mouse wheel, dragging and the arrows only move focus. The sidebar stays a choice in Appearance & interface → Interface → Navigation.
- **Glass buttons and dialogs** in your theme's colours with a luminous edge, or **Solid** with no transparency. They turn opaque with reduced transparency or forced colours, and every movement stops with Reduce motion.
- **The player's bar:** play and pause, back and forward, volume, elapsed or remaining time with the length, a chapter strip with names that seeks on click, and the end time in 12-hour form (#140).
- **↑ and ↓** change the volume with a small indicator instead of MPV's large white bar (#139).
- **Dialogs** never move the page behind them, and the position returns when the last one closes (#135). The close button sits clear of the scrollbar, and only the list scrolls in the sources window (#134).
- **Download posters** are saved when a download starts and show after a restart and offline, with bounded retries after a passing failure (#136).
- **Torrent space** with "Delete after viewing" is freed once the last reader closes, and piece files on Windows are marked sparse before the first write (#138).
- Cut, Copy, Paste, Delete and Select all in text fields (#131); a centred search; one gutter for rows and the showcase (#130); the addons page starts with installing, then Stremio right above Nuvio (#132); Settings opens on the interface language (#133); Mode reads System, Light, Dark (#141); no grab hand over the gaps between cards (#137).

Under the hood: download artwork reaches only public HTTPS destinations, checking every redirect and the address actually connected, so it cannot reach your local network or this computer; the torrent cache refuses any link, junction or linked file inside it and cleans only the title's own folder; stopping a start at once is a cancellation, not a connection error, while a real MPV failure stays an error; clearer contrast for card text, footers and glass buttons in light mode.

### حدود معروفة · Known limits

- إصدار تجريبي. لم يُعتمد على HDR أو Dolby Vision أو RTX حقيقي، ولا على شاشات متعددة بدقة مختلفة أو شاشات لمس فعلية أو قارئات الشاشة، ولا بحسابات خدمات حقيقية.
- جهاز بإصدار 0.54 يزامن عبر حساب رِواق قد يعيد اختيار «الشريط الجانبي» إلى العجلة الافتراضية.
- الملفات موقّعة لتحديثات رِواق (Ed25519) لكنها غير موقّعة بشهادة ناشر ويندوز، فقد يظهر تنبيه SmartScreen.

- Beta. Real HDR, Dolby Vision and RTX output, mixed-DPI multi-monitor setups, physical touchscreens, screen readers and real provider accounts are not certified.
- A 0.54 device syncing through a Riwaq account can turn a "Sidebar" choice back into the default wheel.
- Updates are authenticated with Riwaq's Ed25519 signature; the files carry no Windows Authenticode publisher signature, so SmartScreen may warn.

### التحقق · Verification

التفاصيل وحدودها في [VERIFICATION.md](https://github.com/ABADIOSA/riwaq/blob/main/VERIFICATION.md) ومراجعة PR #142. ليس إصدار Stable.

Details and their limits are in [VERIFICATION.md](https://github.com/ABADIOSA/riwaq/blob/main/VERIFICATION.md) and the PR #142 review. This is not a Stable release.

التطبيق مجاني ومفتوح المصدر بترخيص MIT. Riwaq remains free and open source under the MIT license.

## رِواق 0.54.0 · تجريبي / Beta — رِواق أوضح، وأقرب لذوقك · A More Personal, Polished and Reliable Riwaq

### الجديد

- **الإعدادات في ست غرف واضحة:** المظهر والواجهة، المشغل والتشغيل، المصادر والمكتبة، التنزيلات والملفات، الحسابات والربط، النظام والتشخيص. ما فيه «أساسية» و«متقدمة»، وكل خيار له مكان واحد، ومعها صفحات جديدة للملفات الشخصية والتنزيلات والخصوصية (#127).
- **وضع فاتح «أبيض نقي»** مع داكن وحسب النظام، من المظهر والواجهة ← السمة. يتبع ويندوز مباشرة، ولون ثيمك يتعمّق ليُقرأ على الأبيض، وشريط عنوان النافذة يتبع الملف الشخصي والوضع (#126).
- **العرض الرئيسي** بنفس المسافة من الأعلى والجانبين (#125).
- **أسهم التنقل** زوج متجاور جنب عنوان كل صف: طاقم التمثيل والسلسلة والعد التنازلي والحلقات والتبويبات (#122).
- **السحب بالفأرة** لأعلى ولأسفل فوق شبكات البوسترات وصفوفها، والضغطة القصيرة تفتح العمل كالعادة (#111).
- **أزرار الربط بالإنجليزية** صارت «Link Trakt» و«Link Simkl» و«Link AniList» (#124).
- **سياسة خصوصية** بالعربية والإنجليزية في النظام والتشخيص ← الخصوصية، تشرح ما يبقى على جهازك وما يُرسل ولمن.

### تحت الغطاء

- ذاكرة التورنت أكثر أمانًا: بقايا الإغلاق المفاجئ تُحذف عند التشغيل التالي، والتنظيف ما يتبع أي رابط أو اختصار مجلد ولا يلمس تنزيلاتك (#123).
- Electron 44.9.3 وVite 8.3.5 مع إصلاحات أمنية، وتثبيت نسخ أدوات البناء.
- إصلاح خيارات المظهر اللي كانت تختار الخيار الأول عند الضغط على عنوانها.

### English

- **Settings in six clear rooms:** Appearance & interface, Player & playback, Sources & library, Downloads & files, Accounts & linking, System & diagnostics. No Basic or Advanced split, every option has one place, with new Profiles, Downloads and Privacy pages (#127).
- **A Pure White light mode** alongside dark and System, in Appearance & interface → Theme. It follows Windows live, your theme's accent deepens to read on white, and the window's title bar follows the profile and mode (#126).
- **The showcase** sits the same distance from the top and both sides (#125).
- **Row arrows** are one adjacent pair beside each row's title: cast, series, countdowns, episodes and tabs (#122).
- **Mouse dragging** up and down over poster grids and rows; a short click still opens the title (#111).
- **Link buttons in English** read "Link Trakt", "Link Simkl" and "Link AniList" (#124).
- **A privacy policy** in Arabic and English under System & diagnostics → Privacy, explaining what stays on your device, what is sent and to whom.

Under the hood: safer torrent-cache cleanup (pieces left by a crash are removed at the next start; cleanup never follows a link or junction and never touches your downloads, #123); Electron 44.9.3 and Vite 8.3.5 with security fixes, and pinned build tools; appearance options no longer pick their first choice when you click their caption.

### حدود معروفة · Known limits

- إصدار تجريبي. لم يُعتمد على HDR أو Dolby Vision أو RTX حقيقي، ولا على شاشات متعددة بدقة مختلفة أو شاشات لمس أو قارئات الشاشة، ولا بحسابات خدمات حقيقية.
- إلغاء التشغيل فور بدئه قد يعرض رسالة اتصال، مع أن الإيقاف يتم بأمان ولا يبقى مشغّل يعمل. موجود قبل هذا الإصدار، وإصلاحه منفصل.
- الملفات موقّعة لتحديثات رِواق (Ed25519) لكنها غير موقّعة بشهادة ناشر ويندوز، فقد يظهر تنبيه SmartScreen.

- Beta. Real HDR, Dolby Vision and RTX output, mixed-DPI multi-monitor setups, touchscreens, screen readers and real provider accounts are not certified.
- Cancelling a start immediately can show a connection message even though playback stops safely and no player is left running. This predates the release and is tracked separately.
- Updates are authenticated with Riwaq's Ed25519 signature; the files carry no Windows Authenticode publisher signature, so SmartScreen may warn.

### التحقق · Verification

962 اختبارًا، والتنسيق، وبناء سطح المكتب والويب، وفحوص Chromium للواجهة والموقع كامل. مراجعة مستقلة على ويندوز شغّلت Electron وMPV فعليًا (الحلقة المدمجة والنافذة المنفصلة، الاستعادة بـ F8، التنزيلات، الملفات الشخصية، الحزمة المحمولة والمثبّت وترقية معزولة) مع حدودها المذكورة في [docs/REVIEW-PR-128.md](https://github.com/ABADIOSA/riwaq/blob/main/docs/REVIEW-PR-128.md). مسار الإصدار يشغّل الاختبارات على ويندوز ويبني الحزم ويوقّع ملف التحديث. ليس إصدار Stable.

962 tests, formatting, desktop and web builds, Chromium interface checks and the full site smoke. An independent Windows review ran the real Electron and MPV (embedded and separate window, F8 recovery, downloads, profiles, the portable build, the installer and an isolated upgrade), with the limits recorded in [docs/REVIEW-PR-128.md](https://github.com/ABADIOSA/riwaq/blob/main/docs/REVIEW-PR-128.md). The release workflow runs the tests on Windows, builds the packages and signs the update manifest. This is not a Stable release.

التطبيق مجاني ومفتوح المصدر بترخيص MIT. Riwaq remains free and open source under the MIT license.

Details and evidence: [docs/OVERHAUL-2026-11-01.md](OVERHAUL-2026-11-01.md) and [docs/REVIEW-PR-128.md](REVIEW-PR-128.md).

## رِواق 0.53.1 · تجريبي / Beta

- قائمة الفيديو صارت بالضبط كما طُلب في #113: لقطة شاشة، ونسخ رابط التورنت، ونسخ رابط المغناطيس، وتنزيل الفيديو.
- «نسخ رابط التورنت» ينسخ رابط التشغيل على جهازك، فتفتح نفس الحلقة في VLC أو أي مشغّل ثاني ما دام التورنت شغّال في رِواق. و«نسخ رابط المغناطيس» هو اللي تشاركه.
- روابط debrid وJellyfin/Emby ما تُنسخ أبدًا: الرابط يُنسخ فقط من محرك التورنت على جهازك.

### English

- The video menu is exactly what #113 asked for: Take a screenshot, Copy torrent link, Copy magnet link, Download video.
- Copy torrent link copies the address the torrent plays from on your computer, so you can open the same episode in VLC or another player while it plays in Riwaq. Copy magnet link is the one to share.
- Debrid and Jellyfin/Emby addresses are never copied: only the torrent engine's own address on your computer is.

«نسخ رابط التورنت» ينسخ عنوان التشغيل على هذا الجهاز (خدمة Stremio أو المحرك المدمج أو TorrServer)، ويعمل في مشغّل آخر على نفس الجهاز ما دام التورنت شغّالًا في رِواق؛ ما يصلح للمشاركة، وللمشاركة رابط المغناطيس. أي عنوان آخر ما يُنسخ، والزر يتعطل مع سبب إذا ما فيه عنوان من محرك على الجهاز. رِواق ما يخترع ملف ‎.torrent‎. يكمل #113. التطبيق مجاني بالكامل، ولا تغيير للتشفير أو موافقة مشاركة الاستخدام.

"Copy torrent link" copies the address the torrent plays from on this computer (Stremio Service, the built-in engine or TorrServer). It works in another player on the same computer while the torrent plays in Riwaq; it is not for sharing, which is what the magnet link is for. No other address is ever copied, and the item is disabled with a reason when there is no engine address on this computer. Riwaq does not invent a .torrent file. Completes #113. The app remains free, with encryption and usage-sharing consent unchanged.

تحقق المصدر: 934 اختبارًا، والتنسيق، وبناء سطح المكتب والويب، و30 فحصًا في Chromium لقائمة المشغّل والتنزيلات بالعربية والإنجليزية، واختبار الموقع الكامل في CI. لم يُجرَّب تورنت حقيقي على ويندوز مع فتح الرابط المنسوخ في VLC؛ مسار الإصدار يشغّل الاختبارات على ويندوز ويبني الحزم ويوقّعها. ليس إصدار Stable.

Source validation: 934 tests, formatting, desktop/web builds, 30 Chromium checks of the player menu and downloads in Arabic and English, and the full site smoke in CI. A real torrent on Windows with the copied address opened in VLC was not tried; the release workflow runs the tests on Windows and builds and signs the packages. This is not a Stable release.

إذا أعجبك رِواق، ضع له نجمة ⭐ على GitHub ليصل إلى ناس أكثر. If you like Riwaq, give it a ⭐ on GitHub so it reaches more people.

## رِواق 0.53.0 · تجريبي / Beta

- «عرض الكل» صار صفحة داخل التطبيق بشبكة واسعة تملأ المساحة، مع تبويب لكل كتالوج وفلاتره، وتحميل تلقائي كلما نزلت، والرجوع يعيدك لنفس الصف.
- الرئيسية تبدأ بما تشاهده: «نكمل الحكاية» أولًا، وجلسة اليوم شريط مختصر يتوسع بزر «عرض أوسع»، وبوصلة الذوق مطوية حتى تحتاجها.
- قائمة الفيديو توضح أن مصدر التورنت بلا ملف تورنت منفصل، فرابط المغناطيس هو ما يُنسخ.
- الصور داخل الصفوف لا تتحول إلى سحب صورة عندما تسحب الصف بالفأرة.

### English

- See all is a page inside the app again: a wide grid that fills the space, a tab and filters per catalog, more titles as you scroll, and Back returns you to the same row.
- Home starts with something to watch: Continue watching first, Today's session as a compact band that Show full widens, and the Taste compass folded until you need it.
- The video menu explains that a torrent source has no separate torrent file, so the magnet link is what gets copied.
- Pictures in rows no longer turn into image drags when you drag a row with the mouse.

«نسخ رابط التورنت» المطلوب في #113 غير موجود عن قصد: المصادر لا تحمل ملف ‎.torrent‎ منفصلًا، والزر القديم كان ينسخ نفس رابط المغناطيس. لم نستطع إعادة إنتاج #111 على هذه النسخة أو السابقة؛ منع سحب الصور حماية إضافية فقط. جلسة اليوم وبوصلة الذوق باقيتان بكل إعداداتهما. التطبيق مجاني بالكامل، ولا تغيير للتشفير أو موافقة مشاركة الاستخدام. يتضمن #120 للبلاغين #112 و#113؛ البحث والتصميم والتحقق في docs/UI-RESEARCH-2026-10-28.md وdocs/UI-DESIGN-2026-10-28.md وdocs/UI-VERIFICATION-2026-10-28.md.

The "Copy torrent link" asked for in #113 is left out on purpose: sources carry no separate .torrent file, and the old item copied the same magnet link. #111 could not be reproduced on this or the previous version; the image-drag guard is hardening only. Today's session and the Taste compass keep every setting. The app remains free, with encryption and usage-sharing consent unchanged. Includes #120 for issues #112 and #113; research, design and verification are in docs/UI-RESEARCH-2026-10-28.md, docs/UI-DESIGN-2026-10-28.md and docs/UI-VERIFICATION-2026-10-28.md.

تحقق المصدر: 932 اختبارًا، التنسيق، بناء سطح المكتب والويب، واختبار Chromium الكامل مع 22 فحص جودة، و39 فحصًا لرحلة التصفح، و64 فحص مكونات، ولوحة مفاتيح المشغّل. لم تُشغَّل فحوص MPV الفعلية على ويندوز لهذا التغيير؛ مسار الإصدار يشغّل الاختبارات على ويندوز ويبني الحزم ويوقّعها. لا اعتماد HDR حقيقي أو حسابات مزودين خارجية. ليس إصدار Stable.

Source validation: 932 tests, formatting, desktop/web builds, the full Chromium smoke with 22 quality checks, 39 browsing-journey checks, 64 component checks and the player keyboard. Real Windows MPV checks were not run for this change; the release workflow runs the tests on Windows and builds and signs the packages. This does not certify real HDR or external provider accounts. This is not a Stable release.

## رِواق 0.52.0 · تجريبي / Beta

- صفحة العمل تتمرر وحدها: التمرير فيها لا يحرك الرئيسية أو اكتشف خلفها، والرجوع يعيدك إلى مكانك.
- «عرض الكل» متاح دائمًا حتى في «الكل»، ويفتح كتالوجات القسم كاملة مع تبويب لكل كتالوج وزر لتحميل المزيد.
- أسهم العرض الرئيسي في أسفله بجانب إيقاف التدوير، ويقلَّب بالسحب أو اللمس؛ أسهم بوصلة الذوق مثل بقية الصفوف، وعادت أقواس هوية رِواق.
- التنزيلات بصورة العمل وحجمه، وأيقونات للتشغيل وإظهار الملف في المستكشف والحذف بعد تأكيد؛ فتح فيديو من جهازك صار خيارًا داخل التنزيلات.
- قائمة الفيديو أقصر: لقطة شاشة ونسخ رابط المغناطيس وتنزيل الفيديو، والتحكم المباشر باقٍ على الشاشة. والسحب يعمل في الصفوف التي تظهر متأخرة.

### English

- Title pages scroll on their own: scrolling there never moves Home or Discover behind them, and Back returns you to the same place.
- See all is always there, even on All, and opens the section's catalogs in full, with a tab per catalog and Load more.
- The showcase keeps its arrows in the footer beside Stop rotating and turns with a mouse or touch swipe. The Taste compass uses the same arrows as other rows, and Riwaq's arches are back.
- Downloads show the title's artwork and size, with icons to play, show the file in Explorer and delete after confirming. Opening a video from your device is now an option inside Downloads.
- A shorter video menu: screenshot, copy magnet link and download video, with direct controls kept on screen. Dragging also works in rows that load late.

التنزيلات تبقى في تخزين رِواق الخاص لكل ملف شخصي، لا في مجلد Movies/Riwaq. رِواق يعرف بصمة التورنت فقط، فينسخ رابط المغناطيس ولا يوفّر ملف ‎.torrent‎. التطبيق مجاني بالكامل، ولا تغيير للتشفير أو موافقة مشاركة الاستخدام. يتضمن #119 للبلاغات #110–#118؛ المطابقة وحدود التنفيذ في docs/QUALITY-2026-10-25.md.

Downloads stay in Riwaq's private per-profile storage, not a Movies/Riwaq folder. Riwaq knows only a torrent's info hash, so it copies a magnet link and offers no .torrent file. The app remains free, with encryption and usage-sharing consent unchanged. Includes #119 for issues #110–#118; request coverage and limits are in docs/QUALITY-2026-10-25.md.

تحقق المصدر: 921 اختبارًا، التنسيق، بناء سطح المكتب والويب، واختبار Chromium مع 21 فحص جودة و64 فحص مكونات. فحوص MPV الفعلية على ويندوز أُجريت على الطلب قبل آخر تعديل في CSS ولم تُعَد؛ لا اعتماد HDR حقيقي أو حسابات مزودين خارجية أو تثبيت فعلي لكل مستخدمي الجهاز. ليس إصدار Stable.

Source validation: 921 tests, formatting, desktop/web builds and the Chromium smoke with 21 quality checks and 64 component checks. Real Windows MPV checks ran on the pull request before its last CSS change and were not repeated; this does not certify real HDR, external provider accounts or a real all-users installation. This is not a Stable release.


## رِواق 0.51.0 · تجريبي / Beta

- قائمة جانبية قابلة للطي: الرئيسية واكتشف والمكتبة والمجموعات والتنزيلات والإضافات، يمينًا للعربية ويسارًا للإنجليزية.
- شريط علوي أبسط للبحث والصلاة والإشعارات، مع قائمة حوارية للنوافذ الضيقة وهوامش أقل للمحتوى.
- خيار مستقل للعرض الرئيسي فوق خيار جلسة اليوم؛ فعّله من الإعدادات، مع حفظ اختيارك لكل ملف شخصي.
- إخفاء جلسة اليوم يزيل الفاصل والفراغ المتبقيين؛ فتح ملف الفيديو متاح من التنزيلات والقائمة الثانوية.
- إزالة اختصار Shift+F10 لقائمة البوستر؛ الزر الأيمن ومفتاح القائمة المخصص يعملان، والبحث بـCtrl+K يدعم لوحة المفاتيح العربية.

### English

- A collapsible sidebar for Home, Discover, Library, Collections, Downloads and Addons: right in Arabic and left in English.
- A simpler search, prayer and notification header, with a modal navigation drawer for compact windows and smaller content margins.
- An independent Main showcase switch above Today's session. Enable it in Settings and keep your choice per profile.
- Hiding Today's session removes its orphan divider and spacing. Open local video from Downloads or the secondary navigation.
- Shift+F10 no longer opens poster actions; right-click and the dedicated Menu key work. Ctrl+K search now supports Arabic keyboard layouts.

العرض الرئيسي معطل افتراضيًا؛ تخصيص البطاقات والألوان مستقل عن تخطيط التنقل الموحد. التطبيق مجاني بالكامل، ولا تغيير للتشفير أو موافقة مشاركة الاستخدام. يتضمن #108؛ تفاصيل مطابقة الاقتراحات وحدود التنفيذ في docs/USER-FIXES-2026-10-23.md.

Main showcase is off by default. Card and color customization remain independent of the unified navigation shell. The app remains free, with encryption and usage-sharing consent unchanged. Includes #108; request coverage and limits are recorded in docs/USER-FIXES-2026-10-23.md.

تحقق المصدر: 904 اختبارات، التنسيق، بناء سطح المكتب والويب، واختبارات Chromium. فُحص تحكم MPV على ويندوز بعينة SDR؛ لا اعتماد HDR حقيقي أو حسابات مزودين خارجية أو تثبيت فعلي لكل مستخدمي الجهاز. ليس إصدار Stable.

Source validation: 904 tests, formatting, desktop/web builds and Chromium interaction checks. Windows MPV controls were tested with an SDR fixture; this does not certify real HDR, external provider accounts or a real all-users installation. This is not a Stable release.


## رِواق 0.50.0 · تجريبي / Beta

- زر أيمن على البوستر أو Shift+F10 للإضافة مباشرة إلى المكتبة والمجموعات وطابور المشاهدة، دون فتح التفاصيل.
- اسحب صفوف البوسترات بالفأرة للتصفح، مع استمرار دعم الأسهم واللمس.
- شريط علوي موحد للبحث والتنقل والأدوات، مع أيقونة الرئيسية وتحسين النوافذ الصغيرة.
- خيار حفظ آخر مستوى صوت لكل ملف شخصي من إعدادات المشاهدة ← الصوت، مع فصل أوضح لمؤشر النسبة.
- إصلاح فقدان ضغطة الاستئناف السريعة بـ Space، وإغلاق قائمة البوستر أثناء تحديث الصفحة، وحفظ إعدادات الويب قبل إعادة التحميل.

### English

- Right-click a poster or press Shift+F10 to add directly to your library, collections or watching queue without opening details.
- Drag poster rows with your mouse while keeping arrow and touch navigation.
- Unified search, navigation and tools in one top bar, with a Home icon and improved compact layouts.
- Optionally remember each profile's last volume in Watching > Audio, with clearer spacing around the volume readout.
- Fix a lost quick Space resume tap, poster menus closing during background updates, and web settings reverting on immediate reload.

التطبيق مجاني بالكامل. حفظ الصوت اختياري ومعطل افتراضياً. لا تغيير للموافقة على مشاركة الاستخدام أو تشفير الحسابات.

Free to use. Volume memory is optional and off by default. Usage-sharing consent and account encryption are unchanged.

تحقق: 902 اختباراً وفحص Chromium وتحكم MPV الفعلي على ويندوز. HDR الحقيقي وحسابات المزودين الخارجية تحتاج اختباراً منفصلاً.

Validation: 902 tests, Chromium interaction checks and actual Windows MPV controls. Real HDR output and external provider accounts require separate validation.


## رِواق 0.49.1 · تجريبي / Beta

- نسخة ويندوز تعرّف TheIntroDB باسم رِواق ورقم إصداره، لمساعدة مزوّد الخدمة على متابعة التوافق والتواصل قبل التغييرات.
- ترويسة التعريف تحمل اسم التطبيق وإصداره فقط؛ تفعيل تخطي المقدمات ومفاتيحك وخيارات الخصوصية تبقى كما اخترتها.

نسخة الويب تستخدم تعريف المتصفح الطبيعي؛ لا ترويسة بديلة أو خادم وسيط جديد. التطبيق مجاني بالكامل.

### English

- The Windows app identifies itself and its version to TheIntroDB, helping the provider track compatibility and contact maintainers before changes.
- The identifying header contains only the app name and version; intro-skipping consent, saved keys and privacy choices remain unchanged.

The web edition keeps the browser-provided User-Agent; no replacement identifying header or new relay is introduced. The app remains free.

[طلب مزوّد الخدمة / Provider request](https://github.com/ABADIOSA/riwaq/issues/96#issuecomment-6297441224).


## رِواق 0.49.0 · تجريبي / Beta

- شاشة ترحيب عربية وإنجليزية عند أول تشغيل: شرح مختصر، مفاتيح بيانات اختيارية مثل TMDB، وخيارات بداية واضحة؛ يمكن تخطيها أو فتحها مجدداً من الإعدادات.
- مشاركة إحصاءات الاستخدام اختيارية ومعطلة افتراضياً، مع شرح البيانات والحذف؛ لا تنتقل الموافقة مع الحساب أو النسخ الاحتياطية.
- اضغط المسافة مطولاً للتسريع المؤقت ثم اتركها لاستعادة سرعتك السابقة؛ الضغطة القصيرة توقف وتشغّل الفيديو.
- إغلاق قوائم السرعة والنوم بنقرة خارجها دون إيقاف الفيديو، والتمرير داخل قوائم المشغل لا يغيّر الصوت.
- الرئيسية باسم ثابت، وعنوان «جلسة اليوم» داخل قسمها فقط، مع إزالة زر إعدادات المشغل المكرر من شريط التشغيل.
- خيار لإخفاء حالة التصفح على Discord مع استمرار ظهور المشاهدة.

### English

- An Arabic/English first-run welcome guide with an introduction, optional metadata keys such as TMDB, and clear starting destinations. Skip it or reopen it from Settings.
- Usage sharing remains optional and off by default, with data and deletion explained. Consent never syncs with accounts or backups.
- Hold Space to speed up temporarily and release to restore your previous speed; a short tap pauses or resumes.
- Outside clicks dismiss speed and sleep menus without pausing. Scrolling player menus no longer changes volume.
- Home keeps its name, Today’s session is headed inside its own section, and the redundant player-settings toolbar button is removed.
- Hide Discord browsing activity independently while keeping watching activity.

التطبيق مجاني بالكامل. لا اشتراكات أو DRM أو قيود مدفوعة، ولا تغيير للتشفير أو رخصة المشروع. مشاركة الاستخدام معطلة حتى يوافق المستخدم على هذا الجهاز.

Free to use, with no subscriptions, DRM or paid restrictions. Account encryption and the current project license are unchanged. Usage sharing requires explicit consent on each device.

[مراجعة البلاغات والتحقق وحدوده / Issue audit and verification limits](https://github.com/ABADIOSA/riwaq/blob/main/docs/USER-FIXES-2026-10-20.md).


## رِواق 0.48.0 · تجريبي / Beta

- إطار معاينة ثابت ومؤشر تحميل على خط التقديم، مع تجاهل صور المواضع القديمة عند تحريك المؤشر.
- الترجمة والصوت والحلقات والمصادر بأزرار مستقلة، وزر للصورة يبدّل بين ملاءمة الشاشة وقص الأطراف والتمديد.
- نزّل مباشرة من قائمة المصادر دون تشغيل الفيديو، وأوقف التنزيل مؤقتاً واستأنفه بأمان عندما يدعم المصدر ذلك.
- خيار إخفاء «جلسة اليوم» والبدء مباشرة بصفوف الأفلام والمسلسلات، من الإعدادات الأساسية أو المظهر.
- إحصاءات استخدام اختيارية ومعطلة افتراضياً، دون إرسال اسمك أو حسابك أو سجل مشاهدتك؛ يمكنك إيقافها وطلب حذف الجهاز.
- تحديث خدمة تخطي المقدمات TheIntroDB إلى v4، مع الحفاظ على إصلاحات MPV ومزامنة Simkl وAniList.

### التنزيلات والخصوصية

التنزيل يستمر بعد إيقاف المشغل. إغلاق التطبيق يوقفه ويحفظ الجزء للاستئناف اليدوي؛ إذا لم يدعم المصدر الاستئناف الآمن يعاد من البداية. روابط انتهت صلاحيتها قد تحتاج مصدراً جديداً. لا يشمل HLS/DASH أو البث المباشر.

لوحة تنزيلات وإحصاءات خاصة داخل رِواق أدمن، ولا يوزّع أدمن ضمن التطبيق أو الموقع. الاستخدام يقيس الأجهزة المشاركة فقط، لا جميع الأشخاص، ويحتاج موافقة كل جهاز. [الخصوصية ومعنى الأرقام وإعداد الأدمن](https://github.com/ABADIOSA/riwaq/blob/main/docs/ADMIN.md#usage-dashboard).

### English

- A fixed seek-preview frame and loading indicator, with obsolete replies ignored when the pointer moves.
- Independent subtitle, audio, episode and source buttons, plus a one-click Fit/Crop/Stretch cycle.
- Download directly from the source list without playing. Pause and safely resume downloads when the source supports it.
- Hide Today's session and open Home's movie and series rows directly, from basic or appearance settings.
- Optional usage statistics are off by default, with no name, account or viewing history sent. Turn them off and request device deletion at any time.
- TheIntroDB intro skipping now uses v4, preserving the MPV, Simkl and AniList fixes.

Downloads continue after stopping the player; exiting the app pauses them for explicit resume. Unsafe or unsupported resume restarts from the beginning, and expired URLs may need a new source. HLS/DASH and live downloads are unsupported. The separate private Admin dashboard counts download events and consenting devices, not all unique people, and is not shipped publicly.

### التحقق / Verification

882 اختباراً ناجحاً، وبناء ويندوز والويب، واختبارات Chromium والحسابات المشفرة، واختبارات Windows/MPV الفعلية وأدوات المشغل والتنزيل دون إنترنت. ملف التحديث موقّع Ed25519 للتحقق داخل رِواق؛ هذا مختلف عن شهادة ناشر Windows (Authenticode غير مهيأة). لا تُدّعى مصادقة عتاد HDR أو كل حساب خارجي أو مصدر عام. التطبيق مجاني، دون اشتراك أو DRM أو قيود مدفوعة.

[تفاصيل الاختبار وحدوده](https://github.com/ABADIOSA/riwaq/blob/main/docs/USER-FIXES-2026-10-18.md).

---


<div dir="rtl">

هذا هو ملف «اقرأني» الكامل كما كان حتى الإصدار 0.41.0: تفاصيل كل إصدار من 0.4 إلى 0.41.0، وتعليمات الاستخدام المفصلة، والتحقق السابق، والحدود. ملاحظات كل إصدار بعده تُضاف في أول «سجل الإصدارات». الملخص الحالي في [README.md](../README.md).

This is Riwaq's full former README, kept as it was up to 0.41.0: every release from 0.4 onward, detailed usage, earlier verification and limits. Each later release adds its notes at the top of the release history. The current summary is in [README.md](../README.md).

</div>

<div dir="rtl">

عميل Windows x64 لمنظومة إضافات **Stremio**، بواجهة عربية RTL ومشغل **MPV مدمج داخل نافذة التطبيق**، مع محرّك مصادر يشرح قراراته، وبثّ مباشر بدليل برامج، وملفات شخصية بحماية أبوية.

**رِواق على الويب:** ما تقدر تحمّل البرنامج؟ افتحه من المتصفح: [abadiosa.github.io/riwaq](https://abadiosa.github.io/riwaq/). نفس رِواق ويتحدّث مع كل إصدار. [كيف يشتغل وحدوده](WEB.md).

## مراجعة بعد 0.40.0 — مزامنة أكثر استقراراً أثناء المشاهدة (دخلت 0.41.0)

- تسجيل الخروج يسري على الجهاز فوراً، والردود المتأخرة لا تعيد جلسة قديمة ولا تؤثر على حساب دخل بعدها.
- تغيير اختيار مزامنة المفاتيح أثناء رفع البيانات يحتفظ بآخر اختيار للمستخدم، وزر «زامن الآن» يعود متاحاً بعد اكتمال الطلب.
- تغييرات جهاز آخر في الملفات الشخصية والإعدادات تنتظر انتهاء الفيديو، ثم تُدمج مع تقدم المشاهدة. صفحة الحساب توضّح سبب الانتظار، والإغلاق القسري لـMPV يسمح باستئناف المزامنة أيضاً.
- اجتازت التغييرات 656 اختباراً، واختبارات تشغيل الويب وMPV المدمج والأغاني من المصدر. هذه تغييرات مصدر قيد المراجعة، وليست مثبتاً جديداً منشوراً. التفاصيل وحدود التحقق في [مراجعة 11 أكتوبر](REVIEW-2026-10-11.md).

## مشغّل الأغاني داخل رِواق

غرفة «موسيقى» أصبحت في شريط التنقل الرئيسي. أضف ملفاتك الصوتية واستمع داخل رِواق وأنت تتصفح الأفلام والمسلسلات، مع شريط تشغيل ثابت: إيقاف واستئناف، السابق والتالي، البحث داخل المقطع، مستوى الصوت، تشغيل عشوائي دون تكرار حتى انتهاء الدور، وتكرار أغنية أو القائمة.

- مكتبة قابلة للبحث بالعربية، مفضلة، قائمة انتظار قابلة للترتيب، وقوائم تشغيل محفوظة لكل ملف شخصي.
- اختيار ملفات MP3 وFLAC وWAV وOGG وOPUS وM4A وAAC من الجهاز؛ الأسماء من أسماء الملفات حالياً. ملفات الخدمات المحمية لا تتحول إلى ملفات قابلة للتشغيل هنا.
- حتى 1000 ملف في المكتبة، و200 في عملية إضافة واحدة، و40 قائمة محفوظة، و500 أغنية في قائمة التشغيل. الملف الأصلي يبقى في مكانه؛ الحذف من المكتبة لا يحذفه من القرص.
- يتوقف الصوت عند بدء الفيديو أو تبديل الملف أو قفله. تشغيل Spotify من رِواق يوقف المشغّل المحلي؛ بدء الأغاني أو استئنافها يتحقق من حالة Spotify المتصل ويوقفه أولاً عند الحاجة. مقاطع أغاني الأعمال لا تبدأ فوق الأغاني المحلية.
- تُحفظ المكتبة والانتظار والقوائم في التخزين المشفر على هذا الجهاز؛ لا تُرفع الملفات ولا تنتقل مساراتها ضمن النسخة الاحتياطية العامة. إعادة فتح التطبيق لا تبدأ الصوت تلقائياً. العشوائية والتكرار ومستوى الصوت تخص جلسة التشغيل الحالية.
- أُصلح سباق في ربط Spotify: رد متأخر بعد فصل الحساب أو تبديله لا يعيد بياناته، ولا يفسد ربطاً جديداً. كما أُصلح تداخل طلبات الشريط وحالة الجهاز الغائبة.

هذه تغييرات مصدر في طلب مراجعة، وليست مثبتاً جديداً. تحكّم Spotify والقوائم والروابط السابقة باقية؛ الصوت من Spotify يظل عبر Spotify Connect. [مراجعة التحديثات وخطة المنصة الترفيهية](REVIEW-2026-10-05.md) · [الاختبارات والحدود](../VERIFICATION.md).

## بوصلة ذوقك — منذ 0.31.0

اقتراحات محلية في الرئيسية و«اكتشف»، تتأثر بالأنواع التي تختارها و«أحببته» في صفحة العمل أو بطاقة الاقتراح. كل بطاقة تشرح سبب ظهورها. اختر «قريب من ذوقي» أو «توازن» أو «وسّع عالمي»، وصفِّ الأفلام حسب الوقت المتاح.

- «لا تقترحه» يستبعد العمل من البوصلة وجلسة رِواق؛ يبقى في البحث والمكتبة. يمكنك مراجعة الآراء والتراجع عنها أو تصفير الذوق بتأكيد.
- جلسة رِواق تراعي ذوقك عند المفاضلة، مع استمرار حدود الوقت والاستراحات.
- كل ملف شخصي له اختياراته، تُحفظ محلياً وتنتقل مع النسخة الاحتياطية المشفرة. لا تحتاج مفتاح ذكاء اصطناعي ولا تُرسل الآراء إلى تراكت أو أي منصة.
- تعمل البوصلة على عينة من الأعمال المحمّلة، وتستبعد الأفلام المكتملة والعناوين القادمة. لا تدّعي نسبة توافق ولا تضمن وجود مصدر تشغيل.

دخلت البوصلة الإصدار 0.31.0. [المراجعة الأصلية وخطة التطوير](REVIEW-2026-10-03.md) · [التحقق وحدوده](../VERIFICATION.md).

## جلسة رِواق والواجهة الجديدة — منذ 0.27.0

**جلسة رِواق** تجعل البداية اختيار تجربة تناسب وقتك: حدّد 30 أو 60 أو 90 أو 120 أو 180 دقيقة، واختر مزاجك. يرتّب رِواق حتى ثلاثة أعمال من مكتبتك ومتابعتك وفهارسك المحمّلة، ويحسب المتبقي مما بدأت مشاهدته، مع خمس دقائق استراحة بين الأعمال. لكل اختيار سبب ظاهر وزر بديل، ويمكن فتح العمل الأول أو إضافة الجلسة إلى طابور المشاهدة.

- **تنقّل جديد:** أربع وجهات أفقية — جلسة اليوم، اكتشف، مكتبتي، مجموعاتي — وبطاقة أدوات للبث والإضافات وحساب ستريميو.
- **إعدادات أوضح:** ست بطاقات للأقسام، ثم تبويبات الخيارات والبحث، مع استمرار التخصيص والألوان والشعار.
- **من دون مفتاح ذكاء اصطناعي:** التخطيط محلي، ويجلب مدد الأعمال عبر إضافاتك. لا يفترض مدة للعمل إذا غابت بياناتها؛ ومدد حلقات المسلسلات قد تكون تقديرية.
- يُحفظ الوقت والمزاج لكل ملف شخصي. للعودة: **الإعدادات ← المظهر ← الواجهة ← تجربة رِواق ← التخطيط السابق**.

نُشرت الواجهة والجلسات مع 0.27.0. [طريقة الجلسات وحدودها](RIWAQ-SESSIONS.md) · [ما اختُبر](../VERIFICATION.md).

## سجل الإصدارات

تحديث **0.47.0** يضيف فلاتر كتالوجات الإضافات، ويصلح قوائم Simkl وAniList ويضيف تتبّع Simkl والاستئناف منه، ويضع المسار الصوتي والسرعة والأبعاد أزراراً مباشرة في المشغّل، ويضيف القفز لحلقة برقمها وصورة الحلقة في Discord. تحديث **0.46.1** يخلّي أزرار المشغّل تستجيب للنقر، لأن نافذة الأدوات كانت ما تقبل التركيز فيرمي ويندوز ضغطة الفأرة، ويوصل اختصاراتك كلها من أدوات المشغّل. تحديث **0.46.0** يخلّي التورنت بالمحرك المدمج يلقى مشاركين أكثر (متتبعات HTTPS، وDHT من آخر تشغيل، وإعادة السؤال كل 30 ثانية، وفتح منفذ في الراوتر)، ويضيف TorrServer احتياطياً، ويرجّع خيار التثبيت لكل مستخدمي الجهاز. تحديث **0.45.1** يبدّل قائمة ويندوز في المشغّل بقائمة من أدوات رِواق، لأنها كانت ممكن تمسك كل النقرات. تحديث **0.45.0** يضيف التنزيل للمشاهدة بدون إنترنت وقائمة الزر الأيمن في المشغّل والإعدادات الأساسية، ويصلح ما أبلغ عنه مستخدم في 0.44.1: إغلاق رِواق أثناء المشاهدة، والإيقاف وقت التجهيز، والتورنت اللي يعلّق على شاشة سودا، وشريط الصوت، والعربي في الواجهة الإنجليزية. تحديث **0.44.1** يخلّي صاحب رِواق ينشر الإشعارات من التطبيق العام على الأجهزة اللي يختارها. تحديث **0.44.0** يضيف إشعارات رِواق، ويثبّت أدوات التحكم ويستعيدها بـ F8. تحديث **0.43.1** يضع أدوات تحكم رِواق فوق نافذة MPV في وضع «HDR حقيقي» بدل أدوات MPV. تحديث **0.43.0** يشغّل التورنت بدون Stremio Service: محرك مدمج اختياري، أو دليل خطوة بخطوة لـ Stremio Service الرسمي. تحديث **0.42.0** يضيف واجهة إنجليزية كاملة تنقلب من اليسار لليمين، ويكمّل «نكمل الحكاية» على نفس المصدر، ويوقف أغنية العمل أول ما تفتح المصادر. تحديث **0.41.0** يضيف شيدرات Anime4K وFSRCNNX مثل Harbor، وتتبّع الأنمي في AniList، ويصلح ربط Simkl الجديد (AUTH V2)، ويجدد حالة Discord، ويقرأ معلومات أغانيك من ملفاتها: العنوان والفنان والألبوم والغلاف. تحديث **0.40.0** يضيف حساب رِواق الاختياري المشفّر لتنتقل بياناتك بين أجهزتك والموقع. تحديث **0.39.0** يطلق رِواق على الويب من نفس الكود، وينشره مع كل إصدار. تحديث **0.38.4** يحل الصوت بدون صورة من سببه الفعلي: شال خيار «فيديو بلا خطوط» اللي كان يرسم الصورة تحت صفحة رِواق. تحديث **0.38.3** يضبط نافذة MPV على مقاس سطح الفيديو بنفسه، احتياطاً. تحديث **0.38.2** يضيف زر «إصلاح الصورة» داخل المشغّل لما يشتغل الصوت بدون صورة، ويثبّت تشغيل MPV وإيقافه، ويفحص الصورة مع كل مشاهدة. تحديث **0.38.1** يعالج أسباباً محتملة للصوت بدون صورة: أمر كان يعيد بناء سلسلة الفيديو مع كل مشاهدة انشال، وMPV صار الإصدار الرسمي المستقر v0.41.0. تحديث **0.38.0** يضيف وسائل لاستعادة المشغّل عند التعليق أو غياب الصورة: وضعان لـHDR، ومخزن تحميل كبير مع إعادة اتصال لملفات Blu-ray Remux، ومراقب يعيد الاتصال أو يغيّر المصدر، وتمرير الصوت لجهاز الاستقبال. تحديث **0.37.0** يضيف استوديو المشغّل: جودة الفيديو وHDR وRTX، وملفات الصوت والتعزيز وجهاز الإخراج، ومؤقت النوم وجودة البث في المشغّل، وتوقيتات التخطي من TheIntroDB وAniSkip، وحد سرعة الإنترنت. تحديث **0.36.0** يخلّي أغنية العمل رسمية: من ألبوم العمل في Wikidata أو من مؤلف موسيقاه، وبدون نسخ المعجبين. تحديث **0.35.0** يصلح أغنية العمل اللي ما كانت تشتغل مع بيانات TMDB العربية، ويشغّلها كاملة على Spotify إذا ربطته. تحديث **0.34.0** يخلّي رِواق مشغّل Spotify (عرض وتحكم وقوائم وأجهزة)، ويشغّل أغنية كل عمل لما تفتح صفحته. تحديث **0.33.0** يضيف غرفة «موسيقى» تربط فيها منصاتك المفضلة، وزر «موسيقى العمل»، وثيماً لكل صفحة عمل من ألوانه. تحديث **0.32.0** يضيف بحثاً وفلاتر سريعة داخل قائمة المصادر، وعناوين لكل إضافة في «ترتيب إضافاتي». تحديث **0.31.1** يخلّي «ترتيب إضافاتي» يحترم ترتيب كل إضافة لمصادرها، ويضيف زر الترتيب في قائمة المصادر نفسها. تحديث **0.31.0** يعرض المصادر بدون ما ينتظر الإضافة الأبطأ، ويضيف مصادرها لما توصل، ويعطي صفوف رِواق من TMDB أنواعها فتفهمها «جلسة اليوم». تحديث **0.30.1** يضيف فحص الإضافات وحذف المتوقفة منها، ويدقّق نتائج التشخيص بعد أول تقرير حقيقي. تحديث **0.30.0** يضيف «تشخيص كامل» في الإعدادات: يفحص رِواق على جهازك ويطلع تقريراً آمناً ترسله لنا. تحديث **0.29.0** يعرّفك بالجديد بعد كل تحديث، ويعرض اختصارات لوحة المفاتيح بضغطة «?»، ويحسّن البحث في الإعدادات. تحديث **0.28.1** يصلح أزرار إعدادات من تحديثات سابقة كانت ما تشتغل في واجهة رِواق الجديدة. تحديث **0.28.0** يرتّب صفحة «اكتشف» بتصنيف رِواق نفسه مثل الرئيسية: أقسام للأفلام والمسلسلات والعربي وحول العالم والأنمي والعائلة والوثائقي، بدون ذكر أي إضافة. تحديث **0.27.0** يجهّز مصادر الحلقة التالية قبل ما تخلص الحلقة الحالية، فيبدأ التشغيل التلقائي فوراً، ويسمح بإيقاف التخطي التلقائي للمقدمة في مسلسل معيّن. تحديث **0.26.0** يخلّي رِواق يتذكّر اختياراتك لكل مسلسل: الحلقة التالية تبدأ بنفس المصدر وفريق الإصدار، ونفس الصوت والترجمة. ويوحّد خطوة التقديم بين الأزرار ولوحة المفاتيح، ويضيف خطوة طويلة تختارها. تحديث **0.25.1** يصلح الربط مع تراكت: كل طلب صار يعرّف نفسه كما يشترط تراكت، والأخطاء صارت تقول السبب بالعربي. تحديث **0.25.0** عرض الرئيسية بتصنيف رِواق نفسه (رائج، في السينما، الأعلى تقييماً، عربي، تركي، كوري، أنمي، أنواع الأفلام) بدل صف لكل إضافة، ويضيف قسم اقتراحات مربوطاً بتراكت، ويرتّب «اكتشف» بأقسام. تحديث **0.24.1** شال شريط التمرير الأفقي من صفحة «اكتشف»، ويصلح «عرض الكل» اللي كان يفضّي الشاشة. تحديث **0.24.0** خلّى توهّج الخلفية يتبع مؤشر الفأرة: تمر على أي عمل والخلفية تتلوّن بصورته، مع صفحة إعدادات تتحكم فيها بكل تفاصيله. تحديث **0.23.0** فتح المصادر في نافذة منبثقة لما تضغط «تشغيل»، ويصلح تصنيف الجودة: نسخة «1080p UHD BluRay» صارت تظهر 1080p بدل 4K. تحديث **0.22.0** خفّف رِواق ويسرّعه: الرئيسية مع إضافات كثيرة تفتح أسرع بخمس مرات، والمشاهدة ما عادت تعيد رسم الواجهة كل إطار. تحديث **0.21.0** عرض شعار العمل بدل اسمه (عربي أولاً أو بلغته الأصلية)، ويضيف أسهماً وتقليباً تلقائياً للواجهة الرئيسية، ويصلح نافذة أوقات الصلاة. تحديث **0.20.0** أضاف عدّاداً تنازلياً لكل عمل قادم، بموعد السينما في السعودية، وتثبّته في الرئيسية. تحديث **0.19.0** أعطى رِواق هويته الخاصة (أقواس ومشربيات ونجمة ثمانية)، ويضيف أوقات الصلاة داخل المشاهدة، وصوراً وأوصافاً لكل حلقة. تحديث **0.18.0** بدّل شريط التمرير الأفقي بأسهم في كل الصفوف، ويعرض أعمالاً أكثر في كل صف. تحديث **0.17.1** خلّى فحص التحديثات يكمل حتى لو حدّ GitHub الطلبات من شبكتك، ويوضح سبب أي خطأ. تحديث **0.17.0** فتح كل عمل في صفحة مستقلة فيها كل معلوماته ومعرض لخلفياته وبوستراته وشعاراته وأعمال المعجبين، والمصادر تظهر بعد ضغط «تشغيل». تحديث **0.16.0** قبل روابط حزم الشارات مثل حزم هاربور ونوفيو، ويعرض الشارات صوراً. تحديث **0.15.0** أضاف صفحات إعدادات هاربور كلها: خدمات البث وDebrid والخوادم المنزلية، ومرشحات المصادر وشاراتها، ومحرك P2P، والبحث بالذكاء الاصطناعي، والحماية من الحرق، وتخطيط المشغل، والنافذة والأجواء والشعار. تحديث **0.14.0** جمع أفضل ما في هاربور ونوفيو ونوفيو المحسّنة وستريميو نسخة المجتمع: معاينة الصورة على شريط التقديم، والضغط المطوّل للتسريع، والحلقة العشوائية، وإخفاء ما شاهدته فوراً، وسحب الملفات إلى النافذة. تحديث **0.13.0** فتح كل مجلد من الصفحة الرئيسية في صفحة مستقلة: غلافه خلفية، وتبويب لكل مصدر، وبحث وترتيب، و«حمّل المزيد»، و«اختر لي عشوائياً». تحديث **0.12.4** حل سبب المجلدات الفارغة في مجموعات مثل U.N.E: كتالوجات الإضافات ذات الأنواع المخصصة. ويقرأ مصادر TMDB في مجموعات نوفيو كما يقرؤها نوفيو نفسه، ويحتفظ بالمجلدات التي بلا اسم، ويستوعب المجموعات الكبيرة. تحديث **0.12.3** عرض مصادر كل مجلد من نوفيو قبل النقل، ويقبل معرّفات إضافات أكثر، ويضيف تقرير تشخيص بلا روابط ولا مفاتيح. تحديث **0.12.2** جعل كل مصدر في المجلد يقول سبب فراغه إن كان فارغاً، ويحمي مصادر TMDB من حدّ الطلبات، ويُظهر عناوين TMDB بلا معرّف IMDb عبر إضافة تفتح معرّفات TMDB. تحديث **0.12.1** أظهر محتوى مجلدات نوفيو المبنية على TMDB وTrakt، وكانت تنتقل فارغة. تحديث **0.12.0** أضاف **المجموعات** لترتيب الأفلام والمسلسلات على ذوقك، و**الربط مع نوفيو** لنقل الإضافات والمجموعات والمكتبة ومستودعات الأدوات، ومحرّر ترتيب الصفحة الرئيسية. تحديث **0.11.0** رفع صنّاع العمل فوق المصادر، ويضيف صف «من نفس السلسلة»، والبحث عن الممثلين والمخرجين بالاسم، وزر الإعلان. تحديث **0.10.0** أضاف صفحة صنّاع العمل: الممثلون والمخرجون وشركات الإنتاج ومواقع التصوير، وكل واحد منهم يفتح معلوماته وأعماله الأخرى. ويخفي المؤشر عن طريق ويندوز نفسه. تحديث **0.9.0** يعيد بناء المشغّل بطبقة تحكم فوق الصورة مثل Harbor وNuvio، ويحل اختفاء المؤشر من جذوره. التحديث **0.8.0** أضاف التحديثات الموقعة من داخل التطبيق ومثبت ويندوز، ويبني على جميع ميزات الإصدارات السابقة. تحديث **0.7.0** أضاف استوديو المظهر ليصمم كل مستخدم رِواق على ذوقه، ويخفي مؤشر الفأرة أثناء المشاهدة. التحديث **0.6.0** أعاد بناء الترجمة والصوت في المشغّل. التحديث **0.5.1** أصلح أول ملاحظتين من الاستخدام الفعلي على ويندوز: بطء عرض الكتالوجات مع الإضافات الكثيرة، والمشغّل الذي لا يملأ الشاشة. الإصدار **0.5.0 التجريبي** أضاف نسخاً احتياطياً مشفّراً ينقل رِواق إلى جهاز جديد، والحلقات التالية وتقويم المسلسلات، وتسجيل Trakt اللحظي، وفحصاً للتحديثات. تفاصيل التغييرات في [ملاحظات 0.5](RELEASE-0.5.md)؛ ملاحظات 0.4 في [RELEASE-0.4](RELEASE-0.4.md).

## الجديد في 0.47.0 — فلاتر الإضافات، وSimkl كامل، وأزرار مباشرة في المشغّل

من بلاغات واقتراحات المستخدمين يوم 16 أكتوبر ([#89](https://github.com/ABADIOSA/riwaq/issues/89) إلى [#93](https://github.com/ABADIOSA/riwaq/issues/93))، في طلب الدمج [#94](https://github.com/ABADIOSA/riwaq/pull/94) من كوديكس ومراجعة Claude:

- **فلاتر كتالوجات الإضافات (#90):** في «اكتشف» تختار الكتالوج والفلاتر اللي تعلنها الإضافة نفسها (مثل النوع واللغة والترتيب). الاختيار يبقى مع «تحميل المزيد»، والصفحة ما تقبل نتيجة متأخرة لاختيار قديم. رِواق يرسل للإضافة القيم اللي أعلنتها بس.
- **Simkl (#92):**
  - **القوائم:** كانت قوائم Simkl ما توصل «مكتبتي» لأن الطلب كان بمسار غلط وحالة وحدة. الحين تجي كل الحالات (أشاهده، أريد مشاهدته، متوقف مؤقتاً، متروك، مكتمل) للأفلام والمسلسلات والأنمي، حتى الأنمي اللي ما له رقم IMDb.
  - **تتبّع التشغيل:** بخيار منك، يرسل بدء التشغيل والإيقاف المؤقت والإيقاف بالترتيب، ويسجّل المشاهدة بعد 80%.
  - **«الاستئناف من Simkl»:** خيار مستقل مطفأ من البداية. مع كل مزامنة يجيب المواضع اللي وقفت عندها في Simkl، من رِواق أو من تطبيق ثاني، إلى «نكمل الحكاية»، ويبدأ التشغيل من نفس النسبة. ما يكتب فوق تقدّم أحدث على جهازك، ولا فوق حلقة علّمتها «شاهدتها» بعد التوقف، والعمل اللي أخفيته يبقى مخفي. ويسأل Simkl أول هل تغيّر شي قبل ما يجيب المواضع.
- **AniList (#92):** الحالات الست كلها في «مكتبتي» (منها متوقف مؤقتاً وإعادة المشاهدة ومتروك)، والطلب المتعثر يعاد بعد انتظار، وما يكتب شي بعد ما تطفي التتبع.
- **المشغّل (#89):**
  - المسار الصوتي والسرعة والأبعاد أزرار مباشرة بقوائم صغيرة، في رِواق وفوق نافذة «HDR حقيقي» وفي الموقع. اللوحة الكبيرة باقية للترجمة وإعداداتها.
  - **معاينة شريط التقديم:** المعاينة شغّالة من البداية لملفات جهازك وشبكة البيت. لو كان المصدر من الإنترنت أو تورنت، يقول لك المشغّل إنها متوقفة، وأول مرة لكل ملف شخصي يعرض بطاقة تفعّلها لكل المصادر (كل معاينة تفتح المصدر مرة ثانية).
  - التنبيه ما يحجب النقر على أزرار المشغّل.
- **الحلقات (#91):** «انتقل للحلقة» برقمها داخل الموسم المختار، ويفهم الأرقام العربية والفارسية، ويرفض الرقم المفقود أو الملتبس أو اللي ما نزل. ووصف الحلقة المختارة كامل يفتح بضغطة، ومصادر التقييم بعلامات مختصرة (IMDb وTMDB و🍅) مع اسمها الكامل للتلميح وقارئ الشاشة.
- **Discord (#93):** صورة الحلقة جنب غلاف العمل، من مواقع صور عامة معروفة بس (TMDB وmetahub وTheTVDB)، عشان ما يطلع رابط إضافة فيه مفتاح. الوضع العام يخفيها.
- **إصلاحات:**
  - اختصارات المشغّل (مثل C للترجمة) ما كانت تشتغل ولوحة المفاتيح عربي، لأن الحرف يوصل «ؤ». الحين تشتغل بموقع الزر نفسه.
  - صورة الفيديو كانت ممكن تبقى مخفية لو وقف رسم الصفحة وهي مغطاة. الحين موضعها يوصل حتى لو وقف الرسم.

نجحت الاختبارات الآلية (871). وجرّب كوديكس على ويندوز بـ Electron وMPV فعليين: الأدوات داخل رِواق وفوق نافذة «HDR حقيقي»، ومسارات الصوت والترجمة، والسرعة والأبعاد، والتقديم، والصوت، ولوحة المفاتيح، وF8، وTorrServer مع سرب محلي، والنسخة المحمولة مع توقف الرسم. وجُرّب في Chromium حقيقي: الفلاتر، والقفز للحلقة، وإخفاء التقييمات، وبطاقة المعاينة بالعربي والإنجليزي. وMPV حقيقي (Linux) بدأ ملفاً من 20 ثانية عند الثانية 8 لنسبة 40%. ما جُرّب Simkl وAniList وDiscord بحسابات حقيقية (محاكاة على الجهاز وحسب توثيقهم)، ولا HDR حقيقي، ولا تثبيت لكل المستخدمين.

## الجديد في 0.46.1 — أزرار المشغّل تستجيب للنقر

- **أزرار أدوات المشغّل تستجيب** (بلاغ المالك بعد 0.46.0: التلميحات تطلع والنقرات ما تشتغل، [#88](https://github.com/ABADIOSA/riwaq/pull/88)):
  - نافذة أدوات المشغّل كانت ما تقبل التركيز. ولما تضغط على نافذة بهالشكل، Chromium يرد على ويندوز بـ «لا تفعّلها وارمِ الضغطة» (`MA_NOACTIVATEANDEAT`)، فتنرمي ضغطة زر الفأرة وتوصل رفعته لحالها. الزر ما يعتبرها نقرة إلا إذا وصلته الثنتين، أما مرور الفأرة فما يتأثر، عشان كذا تطلع التلميحات.
  - الحين النافذة تقبل التركيز، فتوصلها النقرة كاملة. ورِواق ياخذ لها التركيز لما يكون من نافذته أو نافذة MPV حقته، وما ياخذه أبداً من برنامج ثاني.
- **اختصاراتك من أدوات المشغّل:** كلها تشتغل منها، حتى اللي غيّرتها بنفسك، لأن الأدوات ترسلها لـ MPV مفتاح واحد بس وما تقبل أوامر. وEsc يقفل اللوحة أو القائمة أول، وF8 يستعيد الأدوات من رِواق نفسه حتى لو علّقت صفحتها.
- **المسافة توقف الفيديو دائماً:** بعد ما تحرّك شريط الصوت، تبقى الأسهم له والمسافة وEsc وF وM توصل للمشغّل. وبعد ما تضغط زر بالفأرة، المسافة ما تعيد نفس الزر (التخطي أو الحلقة التالية أو اللوحة). واللي يتنقّل بلوحة المفاتيح يضغط الزر بالمسافة أو Enter مثل قبل.
- **Tab** صار يتنقّل بين أزرار المشغّل، فالتخطي من زره أو من مفتاح تختاره في الاختصارات.
- التسريع بالضغط المستمر على الصورة يوقف لو راح التركيز لنافذة ثانية قبل ما تفلت الزر.

نجحت الاختبارات الآلية (844)، ومنها إن الأدوات ما ترسل لـ MPV غير مفتاح واحد، وإن شريط الصوت ما يبلع المسافة وEsc، وإن الزر اللي ضغطته بالفأرة ما تعيده المسافة. وجُرّبت صفحة أدوات المشغّل في Chromium حقيقي بجسر وهمي: الفحص فشل على النسخة قبل إصلاح لوحة المفاتيح ونجح بعده. وجرّب كوديكس على ويندوز بـ Electron وMPV فعليين، قبل إصلاح لوحة المفاتيح الأخير، نقرات ويندوز حقيقية على الترجمة والصوت وخط التقدم والصوت والإيقاف، والمفاتيح، وF8 والأدوات معلّقة عمداً، داخل رِواق وفوق نافذة MPV. سبب ضياع النقرات مقروء من كود Chromium نفسه وما انعاد إنتاجه على جهاز المالك، والفيديو التجريبي SDR.

## الجديد في 0.46.0 — تورنت يلقى مشاركين أكثر، وTorrServer احتياطياً

- **التورنت يلقى مشاركين أكثر**، من اللي سواه Harbor وNuvio HTPC:
  - المحرك المدمج يسأل متتبعات عامة إضافية فوق متتبعات الإضافة، منها متتبعات HTTPS تلقى مشاركين حتى لو شبكتك تحجب UDP.
  - شبكة DHT تبدأ من ستة موجّهات ومن العقد اللي عرفها آخر تشغيل.
  - التورنت اللي مشاركينه أقل من 40 يعيد السؤال كل 30 ثانية بدل ما يموت قبل السؤال الجاي.
- **«اسمح للمشاركين يتصلون فيك»** (مفعّل من البداية، مثل Harbor): يطلب من الراوتر (UPnP وNAT-PMP) يفتح منفذ المحرك، فيوصلك مشاركين ما كانوا يقدرون يوصلونك. خادم المشاهدة نفسه يبقى على جهازك بس. قد يسألك جدار حماية ويندوز أول مرة.
- **«افحص الشبكة»:** عدد عقد DHT، وهل المتتبعات عبر UDP وHTTPS توصل، وهل استقبال المشاركين مفعّل.
- **حزم المواسم:** لما الإضافة ما تحدد رقم الملف، المحرك يشغّل الملف اللي سمّته بدل أكبر ملف.
- **TorrServer احتياطياً:**
  - برنامج تورنت مفتوح المصدر (GPL-3.0) من مطوّر مستقل، يوصل لمشاركين عبر uTP ما يوصلهم المحرك المدمج.
  - تنزّله بضغطة من صفحة **محرك P2P**. رِواق ما يحمله معه، ينزل من صفحة إصداراته على GitHub، ورِواق يتأكد من حجمه وبصمته قبل ما يحفظه وقبل أول تشغيل.
  - لما المحرك المدمج ما يلقى بيانات للتورنت خلال 40 ثانية، يجرّب رِواق نفس التورنت فيه من نفس اللحظة قبل ما ينتقل للمصدر التالي.
  - يشتغل على جهازك بس بكلمة سر عشوائية، وبدون إعلان في الشبكة المحلية. وهو بنفسه يسأل icanhazip.com عن عنوانك العام ويجلب قوائم متتبعات من GitHub.
- **التثبيت لكل المستخدمين** ([#86](https://github.com/ABADIOSA/riwaq/issues/86)): خيار «Anyone who uses this computer» في المثبّت كان مقفول. الحين تقدر تختاره بموافقة المسؤول، وكل تحديث بعدها يطلب الموافقة نفسها، وصفحة التحديثات تقول لك كذا.
- **أدوات المشغّل ما تعلق** (بلاغ المالك بعد 0.45.1):
  - MPV، لما تضغط على صورته وتحرك الفأرة 3 بكسل، كان يبدأ سحب نافذته بحلقة ويندوز تمسك الفأرة لين تفلت الزر. ونافذته جزء من نافذة رِواق، فويندوز يربط إدخالهم ببعض، وكل النقرات في رِواق (وأدوات التحكم معها) تروح لهالحلقة. وإذا بدأت الحلقة بعد ما فلتّ الزر، تنتظر نقرة ثانية. هالشي يصير لما أدوات رِواق ما تغطي الصورة: أول لحظات المشاهدة، ووضع المسرح، ولو الأدوات مطفية. انطفى السحب نهائياً.
  - رِواق أخف وقت المشاهدة: تحديثات ذاكرة التحميل والسرعة صارت تطلع مع الموضع كل ربع ثانية بدل كل مرة، ونافذة الأدوات ما تتحرك إلا لو تغيّر مكانها، وتاخذ الإعدادات والتقدّم بس بدل كل بيانات التطبيق، وحالة Discord ما تنرسل إلا لو تغيّرت.
  - الموضع ينحفظ في الملف المشفّر كل 20 ثانية بدل كل 5 (الملف كله ينكتب كل مرة، وممكن يكون ميجابايتات)، وينحفظ فوراً لما توقف المشاهدة أو تقفل رِواق.

نجحت الاختبارات الآلية (839). وجرّب كوديكس على ويندوز: ضغط وتحريك على نافذة MPV والأدوات مطفية، وبعدها الأزرار والقائمة والتنزيلات والإغلاق استجابت؛ وTorrServer الحقيقي لويندوز مع سرب محلي؛ وخيار التثبيت لكل المستخدمين صار متاحاً في المثبّت (الفحص يلغي قبل التثبيت). وجُرّب TorrServer نسخة Linux مع سرب محلي: شغّل الحلقة الصحيحة بالرقم وبالاسم بايت ببايت، ورفض الطلبات بدون كلمة السر، وانقفل بدون ما يبقى. وصفحة محرك P2P جُرّبت في Chromium بجسر وهمي بالعربي والإنجليزي. ما جُرّب راوتر حقيقي، ولا سرب عام، ولا تثبيت فعلي لكل المستخدمين.

## الجديد في 0.45.1 — قائمة المشغّل ما تعلّق الأزرار

- **الأزرار ما تعلق بسبب القائمة:**
  - في 0.45.0 صارت النقرة اليمين على الصورة تفتح قائمة ويندوز مربوطة بنافذة أدوات التحكم، وهي نافذة ما تاخذ التركيز (أو تكون تحت نافذة MPV في «HDR حقيقي»).
  - قائمة ويندوز بهالشكل ممكن تنفتح مخفية وتمسك كل النقرات لين تنقفل، فتبان الأزرار معلّقة.
  - الحين القائمة جزء من أدوات رِواق نفسها، مثل ما يسوي Harbor وNuvio HTPC.
- **نفس الأوامر:** إيقاف مؤقت أو استئناف، والترجمة والصوت، ولقطة شاشة، ونسخ رابط التورنت (للتورنت بس)، والتنزيل، وإيقاف المشاهدة. وأي أمر ما يتنفذ إلا لنفس المشاهدة اللي انفتحت لها القائمة.
- **تقفل بسهولة:** بأي نقرة برا القائمة، والنقرة هذي ما توقف الفيديو. وEsc يقفلها بدون ما يوقف المشاهدة.
- **من صورة MPV:** النقرة اليمين على صورة MPV نفسها تفتح نفس القائمة. وفي وضع المسرح تختفي صورة الفيديو تحت القائمة وهي مفتوحة، مثل أي نافذة حوار.

نجحت الاختبارات الآلية (806). وفي Chromium بجسر وهمي، بالعربي والإنجليزي: القائمة تنفتح عند المؤشر وداخل النافذة، وتنفذ أوامرها، وتنقفل بالنقر برا بدون إيقاف الفيديو، وأزرار التحكم تشتغل بعدها. السبب ما انعاد إنتاجه على ويندوز هنا، وسكربت كوديكس لويندوز تحدّث للقائمة الجديدة وما تشغّل بعد.

## الجديد في 0.45.0 — تنزيلات، قائمة للمشغّل، وإصلاحات من ملاحظاتكم

من بلاغ مستخدم على 0.44.1 ([#82](https://github.com/ABADIOSA/riwaq/issues/82)) مع صوره، ومراجعة كوديكس ([#84](https://github.com/ABADIOSA/riwaq/pull/84)، [تفاصيلها](REVIEW-PR-83.md)) دخلت في نفس الإصدار.

- **التنزيل للمشاهدة بدون إنترنت** (`electron/offline.mjs`، `OfflineLibrary.jsx`):
  - من قائمة الزر الأيمن أثناء المشاهدة، وتتابعه وتشغّله من زر التنزيلات فوق.
  - ملفات الفيديو الكاملة والتورنت (بمحرك مدمج خاص بالتنزيل). بدون HLS/DASH أو البث المباشر، وما يكمّل تنزيل انقطع.
  - تنزيل واحد في كل مرة، و50 لكل ملف شخصي، وفي مجلد رِواق على هذا الجهاز بس: ما يدخل النسخ الاحتياطية ولا حساب رِواق.
  - الملف ما يصير «جاهز» إلا كامل، والتحويلات بين المواقع ما تحمل الرؤوس الخاصة، وما فيه نزول من HTTPS لـ HTTP.
  - حذف ملف شخصي يحذف تنزيلاته معه. وإذا ويندوز رفض حذف ملف (مثلاً برنامج ثاني فاتحه)، يبقى الملف الشخصي وسجل الملف عشان تعيد المحاولة، حتى بعد إعادة التشغيل.
  - الموسم والحلقة وعنوانها يظهرون مع كل تنزيل، بدون طلب جديد للمعلومات.
- **قائمة الزر الأيمن في المشغّل:** إيقاف مؤقت، والترجمة والصوت، ولقطة شاشة، ونسخ رابط التورنت، والتنزيل، وإيقاف المشاهدة. نسخ الرابط للتورنت بس، لأن الروابط المباشرة ممكن فيها مفاتيحك (رمز Jellyfin/Emby أو مفتاح debrid).
- **الإعدادات الأساسية أولاً:** اللغة والترجمة والجودة وطريقة تشغيل التورنت في صفحة وحدة، والباقي في «إعدادات متقدمة». و«واجهة هادئة» تخفي أزرار الحساب والملفات ودعوة ربط ستريميو، والملفات الشخصية تنفتح من الإعدادات.
- **الإيقاف وقت تجهيز المصدر:** كل طلب تشغيل صار له مالك، والإيقاف أو تشغيل ثاني أو تغيير الملف الشخصي أو قفله أو إغلاق رِواق يلغيه، فما يشتغل الفيديو بعد ما توقفه. والتشغيل الملغي ما يبان كأنه بدأ.
- **إغلاق رِواق أثناء المشاهدة:** نافذة رِواق كانت تنقفل قبل أدوات التحكم، وأدوات التحكم وهي تنقفل ترسل حالة المشاهدة لصفحة انتهت، فيطلع خطأ «Object has been destroyed» ويبقى التطبيق نص مقفل ونافذة MPV سودا قدامك. الحين كل رسالة من البرنامج للواجهة تتأكد إن الصفحة موجودة، والإغلاق يكمل للنهاية.
- **التورنت بالمحرك المدمج:**
  - تحت «جاري تجهيز المشاهدة» يظهر وش يصير: يبحث عن مشاركين، أو يجلب معلومات التورنت، أو عدد المشاركين والسرعة.
  - التورنت اللي ما يوصل منه ولا بايت خلال 40 ثانية ينتقل للمصدر التالي. قبل كذا كان ينتظر دقيقة ويعيد نفس التورنت ثم دقيقة ثانية.
  - إذا ما فيه مصدر ثاني، توقف المشاهدة برسالة واضحة بدل الشاشة السودا.
- **شريط الصوت:**
  - صار شريط خاص يتحرك مع الفأرة فوراً بدل ما ينتظر رد MPV، ويشتغل بالأسهم.
  - عند 100% يكون ممتلي، والتعزيز فوق 100% جزء ثاني بلون برتقالي. قبل كذا 100% من 150% كانت تبان كأنها ثلثين.
  - نقرة على صورة MPV نفسها توقفها مؤقتاً، لما تكون أدوات رِواق مو فوقها.
  - خط التقدم في المشغل بدون توهّج.
- **«نكمل الحكاية»:** زر ✕ على كل بطاقة يشيل العمل من القائمة وتقدّمك يبقى، ويرجع العمل لما تشاهده مرة ثانية.
- **اقتراح ربط ستريميو** في الرئيسية صار له زر إخفاء.
- **أسهم الصفوف** بجانب «عرض الكل» بدل ما تكون فوق البوسترات على طرفي الصف. الطريقة القديمة في الإعدادات ← المصادر والمكتبة ← بطاقات الملصقات ← أسهم الصفوف.
- **لغة الواجهة** صارت أول صفحة في الإعدادات ← المظهر. وصفحة المشاهدة صار اسمها «الترجمة والصوت».
- **الواجهة الإنجليزية:**
  - نصوص كانت داخل مجموعات JSX (fragments) ما كانت تترجم، مثل جملة المعرض. الحين تترجم.
  - عدد الصور ومصادرها في معرض العمل بالإنجليزي.
  - أسماء فريق العمل والشركات وأماكن التصوير من Wikidata بالإنجليزي أول.

نجحت الاختبارات الآلية (805)، ومنها سرب تورنت محلي ينحفظ ملف على القرص. وفي Chromium بجسر وهمي، بالعربي والإنجليزي وبمقاسين: أدوات التحكم وسطر التورنت، وشريط الصوت، وأسهم الصفوف، وإزالة عمل من «نكمل الحكاية»، والإعدادات الأساسية، ومعرض العمل. وجرّب كوديكس على ويندوز بـ Electron وMPV فعليين ومصادر محلية: شريط الصوت والنقرة والضغط المستمر، والقائمة، والتنزيل والتشغيل بدون المصدر، والإغلاق أثناء المشاهدة. ما جُرّب HDR حقيقي ولا سرب تورنت عام.

## الجديد في 0.44.1 — إشعارات رِواق من أجهزة المالك

- **أجهزة المالك** (`electron/owner.mjs`، `OwnerTools.jsx`): التطبيق العام نفسه يصير أداة نشر الإشعارات على الأجهزة اللي يختارها صاحب رِواق، وما يحتاج تطبيق الأدمن لهذا.
  - المدخل مخفي: سبع ضغطات متتالية على شارة الإصدار أعلى الإعدادات، وما يشتغل في نسخة الويب.
  - الجهاز يصير جهاز مالك لما يندخل فيه رمز GitHub يتأكد GitHub إنه لحساب ABADIOSA وله صلاحية الكتابة على المستودع العام. غير كذا ينرفض وما ينحفظ شي.
  - رمز لكل جهاز. «تذكّر هذا الجهاز» يحفظه مشفّراً بتشفير ويندوز (DPAPI) في ملف `owner.bin` مستقل، برّا الملف الشخصي، فما يدخل نسخة احتياطية ولا حساب رِواق ولا الواجهة ولا تقرير التشخيص. وبدون تشفير ويندوز ما ينحفظ.
  - حذف رمز الجهاز من GitHub يشيل الجهاز: أول ما تنفتح الأدوات فيه يرفض GitHub الرمز ورِواق يحذفه. أو «إلغاء هذا الجهاز» من الجهاز نفسه. وانقطاع الإنترنت ما يشيله.
  - النشر بعد معاينة وتأكيد من نافذة ويندوز، بنفس كتابة الأدمن المشروطة على آخر نسخة راجعتها (`core/notice-publisher.mjs`، مشترك بين الاثنين).
  - أجهزة الناس الثانية ما تكلّم GitHub لهذا أبداً، وتطبيق الأدمن بأدوات التطوير وقائمة الإصدارات يبقى برّا التطبيق العام.
- [التفاصيل](ADMIN.md).

نجحت الاختبارات الآلية (782). وفي Chromium بجسر وهمي: السبع ضغطات، والتفعيل، والمعاينة، والنشر بالعربي والإنجليزي وبمقاسين. ما جُرّب على ويندوز، ولا برمز GitHub حقيقي.

## الجديد في 0.44.0 — إشعارات رِواق، وأدوات تحكم أثبت

دمج طلبي [#78](https://github.com/ABADIOSA/riwaq/pull/78) و[#79](https://github.com/ABADIOSA/riwaq/pull/79) مع مراجعة ثانية لهما.

- **إشعارات رِواق** (`core/announcements.mjs`، `NotificationCenter.jsx`):
  - جرس في الشريط العلوي على البرنامج والموقع، مع عدّاد لغير المقروء و«قراءة الكل».
  - الرسائل نص عادي بالعربي، ومعها إنجليزي اختياري، والروابط داخل مستودع رِواق فقط.
  - الحالة والذاكرة وإيقاف الاستقبال على الجهاز نفسه، خارج الملفات الشخصية والنسخ الاحتياطية والحساب.
  - يقرأ ملف `announcements/feed.json` العام من GitHub عند الفتح وكل 15 دقيقة، بدون أي بيانات عن المستخدم. «استقبال أخبار رِواق» يوقفه.
  - الملف يبدأ فاضي، فما فيه أي إشعار للحين.
- **أداة النشر خاصة بصاحب المشروع:**
  - الإشعارات تُكتب وتُنشر بتطبيق منفصل يبنيه صاحب المشروع على جهازه، وما ينشر إلا بحساب GitHub المالك.
  - التطبيق ما ينزل مع المثبّت ولا التحديثات ولا الموقع، وما فيه أي سير عمل يبنيه أو يرفعه في Actions. ملفات Actions في المستودع العام يقدر يحمّلها أي حساب، فانحذف سير العمل اللي كان يرفعه.
  - اختبار يفشل لو تغيّر أي شي من هذا. [التفاصيل](ADMIN.md).
- **أدوات التحكم أثبت:**
  - الأدوات تقرأ حالة المشاهدة بعد إعادة تحميلها، حتى لو كانت متوقفة مؤقتاً، وتؤكد كل ثانية إنها تعمل.
  - لو علّقت أكثر من 3.5 ثانية ترجع أدوات MPV احتياطاً.
  - المشاهدة ما تبدأ بقفزة في التخطيط.
- **F8:**
  - داخل نافذة رِواق يعيد تحميل الأدوات والمشاهدة مستمرة.
  - في نافذة «HDR حقيقي» يكمل المشاهدة داخل رِواق من نفس اللحظة بوضع التوافق الأول، يعني SDR لهذه المشاهدة بس، والإعدادات المحفوظة ما تتغير.
- **Esc** يغلق نافذة «HDR حقيقي» حتى لو بقيت نافذة رِواق وراها بملء الشاشة، وأدوات MPV الاحتياطية فيها زر إغلاق.
- **محرك التورنت:** إغلاقه ما يعلّق على قارئ ينتظر أجزاء، ورد البدء المتأخر ما يرجّع عملية أُوقفت، وإيقاف عملية ما ترد محدود بـ 1.5 ثانية.
- **«تشخيص كامل»** فيه فحص «أدوات تحكم المشغّل».

نجحت الاختبارات الآلية (775). التفاصيل في [مراجعة المشغل](REVIEW-2026-10-13-PLAYER.md) و[VERIFICATION.md](../VERIFICATION.md).

## الجديد في 0.43.1 — HDR حقيقي، وأدوات رِواق فوقه

بلاغ بعد 0.43.0 مع لقطة شاشة: المشاهدة صارت تفتح نافذة خارجية بأدوات MPV، واختفت أدوات رِواق. السبب إن خيار «HDR حقيقي» كان مفعّلاً، وصار أول مصدر في القائمة تورنت 4K بـ Dolby Vision بعد ما اشتغلت التورنتات. هالوضع يفتح نافذة MPV الخاصة لأن ويندوز ما يعرض نافذة داخل نافذة رِواق بـ HDR، وأدوات رِواق كانت ما تقدر توصل لها.

- **أدوات رِواق فوق نافذة MPV:**
  - رِواق يلقى نافذة MPV من رقم عمليتها عن طريق ويندوز، ويقرأ مكانها ومقاسها بس، وما يحرّكها ولا يغيّر شكلها.
  - طبقة أدوات التحكم تنحط فوقها بالضبط، دائماً في الأعلى، وتلحقها كل 0.4 ثانية لو تغيّر مقاسها أو انتقلت لشاشة ثانية.
  - التشغيل والتقديم والترجمة والصوت وتخطي المقدمة ومعاينة الشريط ونقرتين لملء الشاشة كلها شغّالة، وإخفاء المؤشر بعد ثوانٍ كذلك.
  - أزرار نافذة رِواق نفسها (المشغّل المصغّر والإعدادات وزر ملء الشاشة) تختفي هناك، لأن نافذة رِواق ورا نافذة MPV.
- **احتياط:** أدوات MPV تبقى جاهزة لين تنحط أدوات رِواق فوق النافذة فعلاً. إذا ما انلقت النافذة أو اختفت أدوات رِواق، ترجع أدوات MPV، فما تبقى بدون تحكم أبداً.
- إشعار بداية المشاهدة ووصف الخيار في الإعدادات صاروا يقولون إن أدوات رِواق فوق الصورة.

نجحت الاختبارات الآلية (746)، وفي Chromium ظهرت أدوات رِواق فوق نافذة MPV بدون الأزرار الثلاثة وبدون أخطاء، بالعربي والإنجليزي. ما جُرّبت أدوات رِواق فوق نافذة MPV على ويندوز بشاشة HDR بعد. التفاصيل في [VERIFICATION.md](../VERIFICATION.md).

## الجديد في 0.43.0 — التورنت يشتغل بدون Stremio Service

متابعة لـ [#74](https://github.com/ABADIOSA/riwaq/issues/74): مصادر التورنت كانت ما تشتغل إلا إذا ثبّت المستخدم Stremio Service وشغّله بنفسه.

- **ليش ما نرفق خادم Stremio نفسه؟** درسنا هالخيار أول. مطوّر Stremio الرئيسي كتب إن `server.js` «فيه كود مملوك، وما هو للاستخدام أو التوزيع خارج تطبيق Stremio رسمي» ([stremio-shell#435](https://github.com/Stremio/stremio-shell/issues/435)). والبدائل المفتوحة اللي تقلّده لسا في بدايتها وتفتح الخادم لكل الشبكة بدون حماية. فرِواق ما يرفقه ولا ينزّله.
- **محرك تورنت مدمج واختياري** (`core/torrent-engine.mjs` و`electron/torrent-engine.mjs`):
  - مبني على WebTorrent 3.0.21 (MIT)، ويشتغل في عملية مستقلة (utilityProcess)، فالسرب المزدحم ما يبطّئ النافذة.
  - خادم صغير على ‎127.0.0.1 فقط يعطي MPV الملف بنطاقات البايت، تحت مسار عشوائي، ويرفض أي طلب موجّه لاسم غير ‎127.0.0.1 (حماية من DNS rebinding)، وGET وHEAD بس.
  - يجيب الأجزاء اللي تشاهدها بس (التورنت يبدأ بدون اختيار، وكل قارئ يختار مداه).
  - UPnP وNAT-PMP واكتشاف الشبكة المحلية مطفأة: ما يفتح منافذ في الراوتر ولا يعلن عن نفسه في شبكتك. الاتصال بالمشاركين TCP، وuTP مطفأ لأنه كان يعلّق كل اتصال قرابة 40 ثانية في قياساتنا.
  - العمل اللي تخلص منه يبقى ثلاث دقائق (لو رجعت له أو جرّب رِواق مصدراً ثانياً ورجع)، ثم ينحذف. الأجزاء تنحذف مع نهاية المشاهدة، أو تبقى ذاكرة 2 أو 5 أو 10 جيجا ويروح الأقدم أولاً.
  - السرعة: هادئ (35 اتصال و1.6 م.ب/ث كحد) أو متوازن (الافتراضي) أو سريع. والرفع أثناء المشاهدة: عادي أو قليل أو أدنى حد.
  - معاينة شريط التقديم تعامل المحرك المدمج مثل Stremio Service: مصادره تُحسب بعيدة، فتشتغل مع «كل المصادر» بس.
- **الاختيار** (الإعدادات ← المصادر والمكتبة ← محرك P2P):
  - «اسألني» (الافتراضي): Stremio Service إذا رد، وإلا يطلع الدليل.
  - «تلقائي»: Stremio Service إذا رد، وإلا المحرك المدمج.
  - «المدمج دائماً».
  - الصفحة تعرض حالة المحرك (المشاركين والسرعة) وحجم ذاكرته وزر «امسح أجزاء التورنت».
- **دليل التورنت:** أول ما تشغّل مصدر تورنت وما فيه محرك، يطلع دليل فيه الخيارين:
  - «استخدم المحرك المدمج» يفعّله ويشغّل نفس المصدر فوراً.
  - Stremio Service: ثلاث خطوات ورابط صفحة إصداراته الرسمية، ورِواق يتحقق كل ثلاث ثوانٍ ويكمّل التشغيل أول ما يرد.
  - التشغيل التلقائي للحلقة التالية يفتح نفس الدليل.
  - على الويب يظهر خيار Stremio Service بس، لأن المتصفح ما يقدر يتصل بالمشاركين.
- صفحة «خادم البث» تعرض زر التنزيل الرسمي لما يكون Stremio Service ما يرد، و«تشخيص كامل» يذكر المحرك المختار.
- الحجم: ملفات البرنامج بعد التثبيت تكبر قرابة 33 ميجا، والتنزيل قرابة 5 ميجا بعد الضغط (تقدير بضغط ملفات 0.42.0 والنسخة الجديدة بـ 7-Zip، مو قياس للمثبّت نفسه). أكبرها مكتبة WebRTC الأصلية (node-datachannel، رخصة MPL-2.0) اللي يحتاجها WebTorrent.

نجحت الاختبارات الآلية (743)، ومنها سرب تورنت محلي حقيقي بدون إنترنت. ما جُرّب المحرك على ويندوز حقيقي ولا على سرب عام. التفاصيل في [VERIFICATION.md](../VERIFICATION.md).

## الجديد في 0.42.0 — رِواق بالإنجليزي، و«نكمل الحكاية» على نفس المصدر

اقتراحات المستخدم في [#74](https://github.com/ABADIOSA/riwaq/issues/74): واجهة إنجليزية لمن يتعلم الإنجليزي من الأفلام، وصوت يشتغل قبل اختيار المصدر، و«نكمل الحكاية» اللي كان يفتح قائمة المصادر من جديد.

- **واجهة إنجليزية:** من الإعدادات ← اللغة والترجمة ← لغة الواجهة، اختر English.
  - القوائم والأزرار والإعدادات ورسائل الأخطاء ونوافذ الحفظ وعنوان النافذة وحالة Discord وشاشة المشغّل كلها تتغير فوراً.
  - التخطيط ينقلب من اليسار لليمين: القائمة الجانبية، والأسهم، وأزرار النافذة في مكانها بويندوز الإنجليزي وبترتيبه.
  - لكل ملف شخصي لغته، وتنتقل مع النسخة الاحتياطية وحساب رِواق. البحث في الإعدادات يفهم العربي والإنجليزي بأي لغة كانت الواجهة.
  - «ما الجديد» يظهر بالإنجليزي للإصدارات اللي لها نص إنجليزي.
  - أسماء الأعمال وأوصافها تجي من مصادرها بلغتها، ومع الواجهة الإنجليزية يعرض رِواق تحويل أوصاف TMDB للإنجليزية بضغطة.
- **الواجهة العربية ما تغيّرت:** التنسيقات صارت منطقية (بداية ونهاية بدل يمين ويسار)، وقارنّا 34 شاشة عربية قبل التغيير وبعده بكسل ببكسل: متطابقة.
- **«نكمل الحكاية» على نفس المصدر:** المشاهدة تحفظ مصدرها جنب تقدّمها (معرّف مبهم وهوية الإضافة وفريق الإصدار، بدون رابط).
  - الضغط على العمل في متابعة المشاهدة يسأل الإضافات ويشغّل نفس المصدر بدون القائمة.
  - إذا تغيّر الرابط يختار أقرب مصدر من نفس الإضافة وفريق الإصدار والجودة.
  - إذا ما عاد موجود تظهر القائمة مع تنبيه.
  - الخيار في الإعدادات ← المشغل ← «نكمل الحكاية» على نفس المصدر.
- **الصوت قبل اختيار المصدر:** كان صوت أغنية العمل، مو الفيلم. صارت توقف أول ما تفتح المصادر، وما تشتغل مع «نكمل الحكاية»، وأول مرة تشتغل يطلع تنبيه يشرح وش هي ومن وين تطفيها.
- عدد المشاركين في التورنت صار «مشارك» بدل «مصدر»، فما يختلط بعدد المصادر.

نجحت الاختبارات الآلية (731). ما جُرّبت الواجهة الإنجليزية على ويندوز حقيقي. التفاصيل في [VERIFICATION.md](../VERIFICATION.md).

## الجديد في 0.41.0 — شيدرات Anime4K، تتبّع AniList، وأغانيك بأغلفتها

اقتراحات المستخدم في [#69](https://github.com/ABADIOSA/riwaq/issues/69) و[#70](https://github.com/ABADIOSA/riwaq/issues/70) و[#71](https://github.com/ABADIOSA/riwaq/issues/71):

- **شيدرات GLSL** (`core/shaders.mjs` و`electron/shaders.mjs`، الإعدادات ← جودة الفيديو):
  - رِواق ما زال لا يرفق أي ملف شيدر. المصدر واحد من اثنين تختاره أنت:
    - مجلدك الخاص من ملفات ‎.glsl و‎.hook (يُقرأ منه أسماء الملفات فقط).
    - أو زر «تنزيل» يجلب الإصدار الرسمي من GitHub: Anime4K 4.0.1 (MIT) وFSRCNNX 1.1 (LGPL-3.0).
  - التنزيل مثبّت بالعنوان والحجم وبصمة SHA-256 قبل كتابة أي بايت. يُقبل التحويل إلى خوادم إصدارات GitHub فقط، ويُستخرج من الأرشيف ما تسميه الأوضاع فقط، ويُثبّت كاملاً أو لا شيء.
  - أوضاع Anime4K الاثنا عشر (A وB وC وA+A وB+B وC+A، بجودتي HQ وFast) بنفس ترتيب ملفات قوالب Anime4K الرسمية لـMPV، وFSRCNNX x2 بحجمي 8 و16.
  - Anime4K يعمل على الأنمي فقط افتراضياً (معرّفات Kitsu وMAL وAniList ونوع الأنمي)، ويمكن جعله لكل شيء.
  - **سلسلتك:** رتّب ملفات مجلدك بنفسك، حتى 16 ملفاً.
  - زر «الشيدر» في أدوات المشاهدة ومفتاح «تبديل الشيدر» يبدّلان الوضع فوراً عبر IPC بدون إعادة تشغيل. وضع التوافق يوقف الشيدرات.
  - المجلد والسلسلة تبقى على الجهاز مثل مسار MPV، فلا تدخل النسخ الاحتياطية.
- **AniList** (`core/anime.mjs`):
  - تنشئ عميلاً في AniList بعنوان التحويل `https://anilist.co/api/v2/oauth/pin`، وتوافق على صفحة الإذن، وتلصق الرمز.
  - يتحقق رِواق من الرمز بقراءة اسم الحساب، ثم يحفظه مشفّراً. لا كلمة مرور.
  - **تسجيل التقدّم اختياري:** حلقة أنمي تكملها إلى 90% ترفع تقدّمك في قائمتك. التقدّم لا ينقص أبداً، والعمل المكتمل لا يُلمس.
  - **التعرف على الحلقة:**
    - من معرّفات AniList وMAL وKitsu في الإضافة؛ معرّفات Kitsu تُحوَّل عبر ARM.
    - من IMDb للموسم الأول فقط، وبشرط أن تعطي ARM مدخل AniList واحداً.
  - **حدود الكتابة:**
    - الرد يكتب في الحساب الذي طلبه فقط.
    - حد الطلبات يوقف الطابور دقيقة.
    - فصل الحساب يحذف الرمز والطابور والقوائم المستوردة.
  - المزامنة تستورد «أشاهده» و«أريد مشاهدته» صفوفاً بمعرّفات `anilist:`. تفتحها إضافة أنمي تقبلها، مثل Anime Kitsu.
- **Simkl AUTH V2:** تطبيقات Simkl الجديدة كانت ترجع 400 `unauthorized_client`، لأن الربط القديم بالـPIN لا يقبلها.
  - صار الربط بـ`/oauth2/device` ورمز يُدخل في صفحة Simkl، بدون Client Secret.
  - رمز الدخول (7 أيام) يتجدد مرة واحدة في كل مرة، ويُلغى عند الفصل.
  - تطبيقات V1 القديمة ترجع تلقائياً لطريقة الـPIN.
  - كل طلب يحمل `client_id` و`app-name` و`app-version` كما يشترط Simkl.
- **مزامنة الحساب أثناء المشاهدة** ([#68](https://github.com/ABADIOSA/riwaq/pull/68)):
  - تسجيل الخروج يسري فوراً، والردود المتأخرة لا تعيد جلسة قديمة.
  - تغييرات جهاز آخر تنتظر نهاية الفيديو. ومنذ 0.41.0 لا تُنزَّل من جديد مع كل حفظ أو سحب وهي تنتظر: كانت تُنزّل وتُفك كاملة كل مرة ثم تعود للانتظار.
- **حالة Discord:** «يشاهد» مع اسم العمل وبوستره، والحلقة مثل `S1 · E3 — العنوان`، وشريط التقدم، وزر لصفحة العمل على IMDb.
- **أغانيك بأسمائها وأغلفتها:**

- **معلومات من الملف نفسه** (`core/audio-tags.mjs`): العنوان والفنان وفنان الألبوم والألبوم والسنة ورقم المقطع والغلاف.
  - الصيغ: ID3v2.2–2.4 وID3v1 (MP3 وAAC)، وكتل FLAC، وتعليقات Vorbis وOpus داخل Ogg، وذرّات `ilst` في MP4/M4A، و`LIST/INFO` و`id3 ` في WAV.
  - القراءة بقطع محدودة: الصوت نفسه وجداول البحث والحشو تُتخطى بالموضع ولا تُقرأ، والمعلومة الواحدة لا تتجاوز 8 ميجا، والغلاف 4 ميجا.
  - ملف تالف لا يوقف شيئاً: يرجع بلا معلومات.
- **العربي صح:** النص المكتوب بترميز ويندوز العربي القديم (كما تكتبه أدوات قديمة) يُقرأ عربياً بدل حروف لاتينية مشوهة. والملف بلا معلومات يأخذ الفنان والعنوان من اسمه مثل «03 - فنان - أغنية».
- **الأغلفة:** تُصغّر إلى 320 بكسل JPEG في الذاكرة فقط، ولا تُكتب على القرص ولا في الحالة. أغاني الألبوم الواحد تتشارك غلافاً واحداً، وتُنسى عند قفل المكتبة أو تغيير الملف الشخصي. تظهر جنب كل أغنية بعد ما تقترب من الشاشة، وفي شريط المشغّل، وفي أدوات تحكم ويندوز للوسائط.
- **الألبومات والفنانون** (`core/music-groups.mjs`):
  - الألبوم يجمع الأغاني بالاسم وفنان الألبوم، والألبوم المجمّع يقول «فنانون متعددون».
  - الألبوم يفتح أغانيه بترتيب المقاطع، والفنان يفتح أغانيه مرتبة بالألبوم.
  - البحث يشمل العنوان والفنان والألبوم مع طي الحروف العربية.
- **المكتبة القديمة:** الأغاني المضافة قبل 0.41 تُقرأ معلوماتها 40 أغنية مع كل طلب للمكتبة، والواجهة تعيد الطلب حتى تكتمل وتقول كم بقي. مفضلاتك وقوائمك تبقى.
- **الويب:** نفس القراءة من الملف الذي تختاره، والغلاف يُرسم بلوحة المتصفح.

## الجديد في 0.40.0 — حساب رِواق: إعداداتك معك في كل مكان

- **حساب اختياري تماماً:** رِواق يشتغل كامل بدون حساب. اللي يبغى مكتبته ومتابعته ومجموعاته وملفاته الشخصية وإعداداته تنتقل معه بين أجهزته وموقع رِواق، يسوي حساب من **الإعدادات ← الحسابات والربط ← حساب رِواق**.
- **ما نقدر نقرأ بياناتك:** اسم مستخدم وكلمة مرور فقط، بدون إيميل ولا رقم جوال. البيانات تتشفّر في جهازك بمفتاح من كلمة مرورك قبل ما تطلع، والخادم يحفظها مشفّرة ولا يعرف كلمة مرورك.
- **رمز الاسترداد:** يظهر مرة وحدة وقت التسجيل، ويرجّع حسابك لو نسيت كلمة المرور. إذا ضاع الاثنين تبقى بياناتك على أجهزتك، لكن نسخة الحساب ما نقدر نرجعها.
- **مزامنة ذكية:** تعديلين بنفس الوقت على جهازين ينحفظون الاثنين، والحذف يبقى حذف، وموضع المشاهدة الأحدث يكسب. المفاتيح والحسابات المربوطة ما تتزامن إلا إذا فعّلتها.
- **إصلاح للموقع:** ربط Spotify وLetterboxd من المتصفح كان يفشل في 0.39.0 بسبب ترميز ناقص، وانحل.
- **التفعيل:** خدمة الحسابات تنشر على Cloudflare (`riwaq-accounts.abadiosa2007.workers.dev`) من GitHub Actions. الخطوات والتفاصيل في [docs/ACCOUNTS.md](ACCOUNTS.md).

## الجديد في 0.39.0 — رِواق على الويب

- **لمن ما يقدر أو ما يبغى يحمّل البرنامج:** رِواق صار موقعاً يفتح من المتصفح: [abadiosa.github.io/riwaq](https://abadiosa.github.io/riwaq/). نفس الواجهة العربية، ونفس محرّك المصادر والملفات الشخصية والمجموعات والمكتبة والتراكت، لأنه نفس الكود بالضبط.
- **كل تحديث للبرنامج يوصل للموقع:** الموقع يُبنى من نفس المصدر وينشر تلقائياً مع كل إصدار، واختبار في CI يرفض أي ميزة جديدة في البرنامج ما تقرّر وش يسوي فيها الموقع. الصفحة المفتوحة تتحقق كل نص ساعة وتقول لك إذا نزلت نسخة أحدث.
- **بياناتك عندك ومشفّرة:** إضافاتك ومفاتيحك وإعداداتك تنحفظ في متصفحك مشفّرة بمفتاح ما يطلع منه، ولا شيء يروح لخادم لنا. النسخة الاحتياطية من البرنامج تفتح في الموقع، والعكس.
- **المشغّل:** مشغّل المتصفح نفسه (مع HLS)، داخل مسرح رِواق وأزراره، مع الترجمة التلقائية وتخطي المقدمات ومؤقت النوم والتكرار والتقدم المحفوظ. ملء الشاشة يخلّي الأزرار فوق الصورة وتختفي لما توقف الفأرة.
- **التورنت والصيغ الثقيلة:** إذا كان Stremio Service شغّال على جهازك، الموقع يستخدمه للتورنت ولتحويل الصيغ اللي ما يشغلها المتصفح (مثل MKV بترميز HEVC أو صوت DTS).
- **الحدود بصراحة:** بدون MPV ما فيه RTX ولا HDR حقيقي ولا صوت فوق 100% ولا معاينة الصور على شريط التقديم، والأغاني المحلية تبقى للزيارة الحالية بس. التفاصيل في [docs/WEB.md](WEB.md).
- **إصلاح للبرنامج والموقع:** إذا ثبّت إضافة أول مرة والإنترنت بطيء، فشل Cinemeta ما عاد يمسحها.

## الجديد في 0.38.4 — الصورة رجعت: السبب انعرف وانحل

- **البلاغ:** حتى في 0.38.3 بقي الصوت بدون صورة، وتقرير التشخيص فيه الإعدادات: «فيديو بلا خطوط» مفعّل، و«أعلى جودة»، وOLED، وRTX للتكبير وHDR، ونافذة «HDR حقيقي».
- **السبب:**
  - «فيديو بلا خطوط» (من 0.37.0، وقت ما بدأت المشكلة) كان يرسل `--d3d11-flip=no`، فيرسم MPV بطريقة BitBlt القديمة في طبقة النافذة الأساسية.
  - نافذة رِواق يرسمها Chromium عن طريق DirectComposition بطبقة تغطي النافذة كلها، فتنرسم صورة MPV تحتها. الصوت شغّال، وكل خصائص MPV سليمة (عشان كذا ما انتبه الفحص التلقائي)، والظاهر صفحة المشغّل الرصاصية.
  - زر «إصلاح الصورة» كان ينجح لأن وضع التوافق يطفي هالخيار.
  - نفس الخيار كان يمنع نافذة «HDR حقيقي» بصمت، فمشاهداتك كانت كلها داخل رِواق.
- **الحل:**
  - شلنا الخيار نهائياً، وما يوصل MPV في أي وضع.
  - الملف اللي كان الخيار مفعّلاً فيه مع نافذة HDR يرجع إلى «تحويل إلى SDR»، لأن هذا اللي كان يشتغل فعلاً. «HDR حقيقي» يبقى اختيار واحد في الإعدادات.
  - النسخ الاحتياطية القديمة تُنقل بنفس الطريقة.
- **الحدود:** السبب مستنتج من طريقة رسم Chromium وويندوز، ومن إعداداتك، ومن نجاح زر الإصلاح. ما شغّلت رِواق على ويندوز هنا.

## الجديد في 0.38.3 — حماية: نافذة MPV بمقاس السطح

- **البلاغ:** في 0.38.2 طلعت الصورة رصاصية أول مرة، ورجعت بعد «إصلاح الصورة».
- **الفرضية (طلعت مو سبب بلاغك، والحماية باقية):**
  - سطح الفيديو (`electron/video-host.mjs`) يتسوّى بمقاس 1×1 ومخفي، ويأخذ مقاسه لما تبلّغ الواجهة عن مكان الصورة.
  - MPV ينشئ نافذته داخل السطح بمقاسه لحظتها، ويعتمد بعدها على إشعار `EVENT_OBJECT_LOCATIONCHANGE` من ويندوز عشان يكبر معه.
  - من 0.38.2 صار MPV يبدأ خاملاً وينشئ نافذته فوراً، قبل ما يأخذ السطح مقاسه غالباً. وإذا ضاع الإشعار، تبقى النافذة بكسل واحد: الصوت شغّال، وMPV يقول إنه يرسم، والظاهر خلفية السطح (لون `STATIC` الرصاصي تحت طبقة التحكم).
  - زر الإصلاح كان ينجح لأن إعادة التشغيل تجي والسطح آخذ مقاسه.
- **الحل (`core/surface.mjs`):**
  - السطح المخفي يأخذ مقاس آخر مشاهدة، أو مساحة النافذة كاملة، قبل تشغيل MPV.
  - رِواق نفسه يضبط نافذة MPV على مقاس السطح ويظهرها، مع كل تغيير في المقاس، وعند بدء الصورة، وكل ثانيتين.
  - لو احتاجت التصحيح ثلاث مرات متتالية، يعيد التشغيل مرة وحدة بنفس الإعدادات.
- **التشخيص:** «سطح الفيديو المدمج» يقارن مقاس نافذة MPV بمقاس السطح، وسجل الأخطاء يذكر كل تصحيح بمقاساته.
- **الحدود:** السبب مستنتج من كود MPV ورِواق ولون الشاشة، والمنطق مختبر بسطح وهمي. استدعاءات ويندوز نفسها ما جُرّبت على جهاز حقيقي هنا، وزر «إصلاح الصورة» باقٍ احتياطاً.

## الجديد في 0.38.2 — زر «إصلاح الصورة» ومشغّل أثبت

- **إصلاح الصورة بضغطة:** لو اشتغل الصوت والصورة ما ظهرت، افتح لوحة **الترجمة والصوت** (الزر الأيمن على الصورة أو C) ثم **«الصوت يعمل بدون صورة؟»** و**«إصلاح الصورة»**. يعيد التشغيل من نفس اللحظة بإعدادات صورة أبسط (بدون RTX ولا مؤثرات مخصصة). الضغطة الثانية **«إصلاح الصورة بالمعالج»** تفك الفيديو بالمعالج، وقد تكون أثقل مع 4K. إعداداتك المحفوظة ما تتغير.
- **فحص الصورة مع كل مشاهدة:** MPV يبدأ خاملاً، ويتصل به رِواق ويشترك في أحداثه، وبعدها يسلّمه المصدر. قبل كذا كان ممكن ملف سريع يبدأ قبل الاتصال فيفوت رِواق حدث بدايته، ويتعطل فحص الصورة والمراقب والتخطي.
- **بدون تداخل:** الإيقاف يلغي أي تشغيل معلّق، والاتصال القديم وردود RTX المتأخرة ما تلمس المشاهدة الجديدة، وتشغيل ينلغى أثناء الاتصال يقفل MPV فوراً.
- **وضع التوافق صادق:** يوقف الـshader المخصص وتحويل HDR المخصص، وما يرجّع RTX من إعداداتك أثناء هذه المشاهدة.
- **ما يعلّق عند البداية:** مصدر ما بدأ خلال 60 ثانية يعيد الاتصال ثم يجرّب التالي. ورِواق ينتظر MPV حتى 20 ثانية وهو يجهّز كرت الشاشة، فالكرت اللي يتأخر ما يفشّل التشغيل. وشعار MPV ما يومض قبل المشاهدة، وقوائم التشغيل تحتفظ بالمراقب.
- **تشخيص أدق:** «سطح الفيديو المدمج» يفرّق بين سطح رِواق ونافذة MPV نفسها داخله، واختبار فك الإطارات يقول صراحة إنه ما يثبت ظهور الصورة.
- **الحدود:** هذي مراجعة [#56](https://github.com/ABADIOSA/riwaq/pull/56) مع إصلاحات فوقها. شغّلت مراجعة #56 MPV v0.41.0 على ويندوز بفيديو تجريبي ومرحلتي التوافق، لكن الشاشة الرصاصية بملف المستخدم ما انعاد إنتاجها، فسببها غير مؤكد. التفاصيل في [مراجعة MPV](REVIEW-2026-10-07-MPV.md).

## الجديد في 0.38.1 — إصلاح الصوت بدون صورة

- **البلاغ:** حتى بعد 0.38.0 وبوضع التحويل إلى SDR، اشتغل الصوت والصورة ما ظهرت (مصدر Dolby Vision هالمرة). يعني السبب مو HDR.
- **وش لقينا في مصدر MPV:**
  - من 0.37، كود RTX كان يرسل `vf remove @riwaqrtx` مع بداية كل مشاهدة، حتى مع RTX مطفأ.
  - في مصدر MPV، حذف فلتر غير موجود ما يرفضه MPV: يكمّل ويعيد بناء سلسلة الفيديو كاملة (`recreate_video_filters`) في نفس اللحظة اللي يبدأ فيها فك الترميز بكرت الشاشة.
  - هذا الأمر صار ما يُرسل إلا إذا أضاف رِواق فلتر RTX فعلاً.
- **MPV رسمي مستقر:** النسخة المرفقة صارت إصدار MPV الرسمي v0.41.0 من مشروع MPV نفسه، بدل النسخ اليومية اللي اختلفت بين 0.36 و0.37 وتنحذف من مصدرها. وصارت تُنزّل وتُتحقق ببصمتها في كل بناء.
- **كشف أقوى:** المراقب صار يتابع الإطارات اللي توصل للشاشة فعلاً (`video-out-params` و`estimated-vf-fps`)، مو بس تجهيز مخرج الصورة. وإذا وقفت والصوت شغّال، يعيد التشغيل بوضع التوافق. ولا يحسبها وقت الإيقاف أو التخزين المؤقت.

## الجديد في 0.38.0 — مشغّل ما يعلّق ولا تختفي صورته

- **البلاغ:** بعد 0.37.0 اشتغل الصوت والصورة ما ظهرت (حلقة 4K HDR10). وفي سلسلة دعم هاربور: HDR الحقيقي داخل نافذة مضمّنة ما يعامله ويندوز كـ HDR، والصورة ممكن تختفي. حل هاربور كان نافذة منفصلة بلا أزرار، فاشتكى المستخدمون إنهم ما يقدرون يوقفون أو يرجعون.
- **كيف تسويها المنصات الكبيرة:** نيتفليكس وديزني بلس يعرضون HDR من سطح بملء الشاشة خاص بالفيديو، يركّبه ويندوز كـ HDR. ويحمّلون دقائق للأمام، ويبدلون الجودة حسب سرعتك. رِواق يشغّل ملفاً واحداً من الإضافة، فما يقدر يبدّل الجودة في نص الملف، لكنه يطبّق الباقي:
- **HDR بطريقتين مضمونتين** (الإعدادات ← جودة الفيديو ← HDR):
  - **تحويل إلى SDR** (الافتراضي): MPV يحوّل HDR بدقة داخل رِواق، والصورة تظهر على أي شاشة مع كل الأدوات.
  - **HDR حقيقي:** لمصادر HDR، على سطح MPV بملء الشاشة فوق كل شي. فيه أدوات تحكم MPV (حرّك الفأرة)، وEsc يرجعك لرِواق، والنقر المزدوج يكبّر ويصغّر. ومع RTX Video HDR تفتح المصادر العادية فيه كذلك.
  - شلنا وضع HDR المضمّن التجريبي، ومفتاح «إشارة HDR» القديم ما عاد يفرض HDR.
- **ملفات Blu-ray Remux:**
  - مخزن التحميل المسبق صار تلقائياً حسب ذاكرة جهازك (1 جيجا من 24 جيجا رام فأكثر)، أو تختار حتى 2 جيجا. ملف Remux بدقة 4K يحتاج 60 إلى 100 ميغابت/ث، والمخزن الافتراضي القديم في MPV كان يكفيه قرابة 15 ثانية.
  - انتظار قصير قبل أول إطار، وقراءة أكبر من الشبكة، وإعادة اتصال تلقائية لو انقطع الرابط بدل ما تنتهي المشاهدة.
  - حد سرعة الإنترنت (من 0.37) يحذّرك من مصدر أثقل من خطك.
- **ما يعلّق:**
  - مراقب يتابع موضع التشغيل. إذا ما تحرك 15 ثانية (أو 30 ثانية وهو ينتظر الشبكة)، يعيد الاتصال من نفس اللحظة. وإذا علق مرة ثانية، يجرّب المصدر التالي.
  - يظهر «يخزّن مؤقتاً 45٪» بدل صورة متجمدة.
- **ما تختفي الصورة:** إذا اشتغل الصوت وMPV ما جهّز الصورة خلال ست ثوانٍ، يعيد التشغيل من نفس اللحظة على مرحلتين: العارض الأقدم أولاً، ثم فك الترميز بالمعالج. Dolby Vision يبقى على gpu-next، لأنه العارض الوحيد اللي يقرأ ألوانه صح.
- **مسرح منزلي:** «تمرير الصوت إلى جهاز الاستقبال» يرسل TrueHD وAtmos وDTS-HD كما هي عبر HDMI، مثل مشغل Blu-ray.
- **شارات المصدر:** Dolby Vision وREMUX وIMAX وAtmos تحت العنوان في المشغّل.
- **التشخيص:** «تشخيص كامل» يعرض أخطاء MPV في آخر مشاهدة، بعد إزالة الروابط والمفاتيح.
- **نسخة MPV:** المرفقة صارت v0.41، لأن النسخة السابقة حُذفت من مصدرها.

## الجديد في 0.37.0 — استوديو المشغّل: صورة وصوت على مقاسك

درسنا صفحات المشغّل في Harbor، وبنيناها في رِواق بخيارات MPV نفسه، وفي أربع صفحات جديدة تحت «المشاهدة».

- **جودة الفيديو:**
  - ثلاثة ملفات من MPV نفسه: «سلس على الأجهزة الضعيفة» (`fast`)، و«متوازن»، و«أعلى جودة» (`high-quality`).
  - تسريع العتاد: تلقائي، أو فرض D3D11، أو المعالج فقط.
  - العارض: gpu-next، أو gpu للتوافق.
  - وضعا توافق: «الألوان البسيطة» (8 بت للكروت القديمة)، و«فيديو بلا خطوط» للشاشات اللي يطلع فيها خط عند الحافة.
  - HDR: إشارة HDR للشاشة، و«لوحة العرض» OLED أو LCD (تباين الهدف في MPV)، وطريقة تحويل HDR إلى SDR.
  - **NVIDIA RTX Video (تجريبي):** تكبير بالذكاء الاصطناعي وتحويل SDR إلى HDR عبر معالج D3D11 في MPV. لو ما يدعمه كرتك تبقى الصورة كما هي، وتطلع شارة RTX في المشغّل متى اشتغل.
- **الصوت** (يتغير فوراً أثناء المشاهدة):
  - تطبيع مستوى الصوت.
  - دمج المحيطي إلى ستيريو مع إبقاء قناة الحوار بكامل قوتها.
  - ملفات صوت: مسطح، وتفخيم الباس، ووضوح الحوار، وباس أقل، والوضع الليلي (يضغط الانفجارات). معاينة الشرائح مرسومة من نفس الأرقام اللي يُبنى منها الفلتر.
  - الحد الأقصى للصوت من 100% إلى 600%، واختيار جهاز الإخراج من قائمة MPV نفسه. الجهاز خاص بهذا الكمبيوتر، فما يدخل النسخ الاحتياطية.
- **عناصر التحكم على الشاشة:**
  - جودة البث تحت العنوان (4K، HDR10، HEVC، E-AC3 5.1) كما يقرؤها MPV من الملف نفسه، كشرائح أو كسطر.
  - مؤقت النوم في الشريط العلوي: بعد دقائق، أو بعد هذه الحلقة أو حلقتين أو ثلاث، فلا يبدأ التشغيل التلقائي غيرها.
  - نافذة مستوى صوت صغيرة وأدوات التحكم مخفية، وموضعها تختاره.
  - خيار يخلي أدوات التحكم مخفية عند الإيقاف المؤقت من لوحة المفاتيح.
  - البقاء بملء الشاشة بعد إغلاق المشغّل.
- **المقدمات والتخطي:**
  - خيار مستقل لملخص الحلقات السابقة.
  - زر تخطٍّ يختفي بعد 5 إلى 30 ثانية، والاختصار يبقى يعمل.
  - توقيتات من قواعد المجتمع (مطفأة افتراضياً): **TheIntroDB** للأفلام والمسلسلات بمعرّف IMDb (مقدمة وملخص وشارة نهاية وإعلان)، و**AniSkip** لحلقات الأنمي بمعرّف MyAnimeList أو Kitsu. ما يُرسل إلا رقم العمل والموسم والحلقة ومدة الملف، وفصول الملف تبقى أولاً.
  - مفتاح TheIntroDB اختياري: يشتغل بدونه، والمفتاح يرفع حد الطلبات. يُحفظ مشفّراً مع مفاتيح الخدمات، والواجهة تعرف بس إنه محفوظ.
- **سرعة الإنترنت** (في «تفضيلات المصادر»):
  - حدد سرعتك من 25 Mbps إلى 1 Gbps.
  - المصدر اللي يحتاج أكثر، محسوباً من حجمه ومدة العمل، ينزل في الترتيب مع سبب مكتوب.
  - زر «شغّل اختبار السرعة» ينزّل ملفاً قصيراً من Cloudflare ويقترح عليك الحد المناسب.

## الجديد في 0.36.0 — أغنية العمل الرسمية، مو نسخ المعجبين

- **المشكلة:** البحث بالاسم في Apple Music وDeezer يلقى أحياناً نسخ معجبين أو كفرات أو «مستوحاة من».
- **بدون مفتاح جديد:**
  - Wikidata (مجاني وبلا مفتاح) يعرف ألبوم الموسيقى الرسمي لكثير من الأعمال (P406) ومعرّفاته في Spotify وApple Music وDeezer، ومؤلف الموسيقى (P86).
  - مفتاح TMDB اللي عندك أصلاً يعطي مؤلف الموسيقى من طاقم العمل.
- **الترتيب:**
  1. الألبوم الرسمي أولاً: من Spotify إذا مربوط، ثم Apple Music، ثم Deezer، ويختار أغنية الافتتاحية منه.
  2. إذا ما فيه ألبوم: بحث عادي، لكن في وضع «رسمية فقط» ما يقبل إلا أغنية من مؤلف موسيقى العمل. وإذا المؤلف غير معروف، يشترط ألبوم موسيقى تصويرية أو ثيم.
- **الفلتر:** يرفض covers وkaraoke وtribute وremix و«inspired by» وpiano/epic version وlo-fi وmedley وfan made.
- **الشارة والإعداد:**
  - شارة «رسمية» على الأغنية، وتلميحها يذكر المؤلف.
  - الإعدادات ← الأجواء ← «أغنية العمل» ← الثقة: «رسمية فقط» (الافتراضي) أو «متساهلة».
- **ليش ما احتجنا مفتاح YouTube:** رِواق ما يشغّل يوتيوب داخله، ويوتيوب مليان رفعات المعجبين أصلاً.

## الجديد في 0.35.0 — أغنية العمل تشتغل فعلاً، وكاملة على Spotify

- **السبب:** مع مفتاح TMDB ولغة بيانات عربية، يتغير اسم العمل إلى الاسم العربي، فصار «Game of Thrones» اسمه «صراع العروش». والبحث في Apple وDeezer كان بهذا الاسم، وألبوماتهم بالإنجليزي، فما كان يلقى شي ويسكت.
- **الإصلاح:**
  - رِواق يحفظ اسم العمل من الإضافة نفسها والاسم الأصلي من TMDB، ويبحث بهما قبل الاسم المترجم. والأسماء بالحروف اللاتينية تُجرّب أولاً.
  - أي فشل في البحث يُسجّل في «تشخيص كامل».
- **كاملة على Spotify:**
  - إذا ربطت Spotify (Premium)، رِواق يدوّر الأغنية في Spotify أيضاً، ويشغّلها كاملة لما تدخل الصفحة، ويوقفها لما تطلع.
  - ما يشغّلها إذا كنت تسمع شي ثاني على Spotify، وما يوقف إلا الأغنية اللي هو شغّلها.
  - إذا ما فيه جهاز Spotify شغّال، يرجع لمقطع الـ30 ثانية.
  - الإعدادات ← الأجواء ← «أغنية العمل» ← المصدر: Spotify كاملة إذا مربوط، أو مقطع دائماً.
- **لما ما يلقى:** شريحة «ما لقينا أغنية هذا العمل بثقة» مع زر يبحث عنها في منصتك بالاسم الأصلي. وزر «موسيقى العمل» صار يبحث بالاسم الأصلي كذلك.
- **تشغيل صوت Spotify داخل رِواق نفسه:** ما زال يحتاج نسخة Electron فيها Widevine (castLabs) مع توقيع VMP من حساب castLabs EVS خاص بالمشروع. الحين الصوت يطلع من تطبيق Spotify، ورِواق يتحكم.

## الجديد في 0.34.0 — رِواق مشغّل Spotify، وأغنية لكل عمل

- **ربط Spotify (غرفة الموسيقى):**
  - **الربط:** تنشئ تطبيقاً مجانياً في لوحة مطوري Spotify وتضيف له العنوان `http://127.0.0.1:47811/callback` (فيه زر نسخ)، ثم تلصق الـ Client ID وتضغط «اربط». تسجّل في صفحة Spotify نفسها، ورِواق ما يشوف كلمة مرورك (PKCE بدون سرّ تطبيق).
  - **بعد الربط:** شريط تشغيل أسفل رِواق فيه صورة الأغنية واسمها والفنان والوقت، وأزرار السابق والتشغيل والتالي، ومستوى الصوت، واختيار الجهاز.
  - **قوائمك:** قوائم تشغيلك في الغرفة تشتغل بضغطة، ومحفوظاتك من Spotify تشتغل في رِواق مباشرة.
  - **وش ما يسويه:** الصوت يطلع من تطبيق Spotify على جهازك (Spotify Connect)، لأن تشغيل صوت Spotify داخل برنامج ثاني يحتاج نسخة Electron خاصة بالمحتوى المحمي. والتحكم يحتاج Premium، وهذا شرط من Spotify.
  - **الأمان:**
    - الرموز تنحفظ مشفّرة بـ DPAPI، وما تطلع للواجهة.
    - ما تدخل النسخة الاحتياطية إلا إذا اخترت تضمين الأسرار.
    - «افصل الحساب» يمسحها.
- **أغنية العمل:**
  - تفتح صفحة فيلم أو مسلسل، ورِواق يشغّل أغنيته بنفسه: مقطع 30 ثانية رسمي من Apple Music أو Deezer.
  - **لما ما يتأكد يسكت:** يختار الأغنية فقط إذا كان ألبومها أو اسمها يحمل اسم العمل، مع كلمات مثل theme أو soundtrack. يستبعد النسخ المقلّدة والريمكس، ويستبعد فيلماً بنفس الاسم من سنة ثانية.
  - **متى ما تشتغل:** فوق Spotify، أو أثناء المشاهدة، أو والنافذة مخفية. وتوقف بتلاشي لما تطلع من الصفحة.
  - **التحكم:** شريحة تحت أزرار العمل فيها إيقاف وتشغيل، و«مو هذي» اللي تمنعها لذاك العمل.
  - **الإعدادات ← الأجواء ← «أغنية العمل»:** تلقائي (الافتراضي)، زر أشغّلها أنا، أو بدون، ومستوى الصوت.

## الجديد في 0.33.0 — موسيقى وثيم لكل عمل

- **غرفة «موسيقى»:** في الشريط الجانبي (الواجهة الكلاسيكية)، أو في «⋯» (واجهة رِواق).
  - **منصاتك:** Spotify، أنغامي، Apple Music، YouTube Music، YouTube، SoundCloud، Deezer، TIDAL، Amazon Music. الأولى هي الأساسية.
  - **احفظ من منصتك:** الصق رابط قائمة تشغيل أو ألبوم أو فنان أو أغنية، وتقدر تعطيه اسماً. رِواق يعرف المنصة والنوع من الرابط، ويقبل فقط روابط HTTPS على عناوين المنصة نفسها.
  - **ابحث في منصاتك:** اكتب أغنية أو فنان، واختر المنصة.
  - **موسيقى أعمالك:** الأعمال اللي تكملها والمحفوظة في مكتبتك، وكل واحد يفتح موسيقاه.
  - **كيف تشتغل:** رِواق يرتّب ويفتح، والمنصة تشغّل في تطبيقها أو متصفحك. ما يطلب كلمة مرور أي منصة، وما يشغّل الصوت بنفسه، لأن Spotify وApple Music وTIDAL تحتاج تشغيلاً محمياً ما يتوفر في Electron العادي. الروابط تنحفظ لكل ملف شخصي، وتدخل النسخة الاحتياطية.
- **«موسيقى العمل» في صفحة كل فيلم ومسلسل:** يفتح بحث موسيقى العمل في منصتك الأساسية (أو YouTube Music إذا ما اخترت منصة).
- **ثيم العمل:**
  - صفحة الفيلم أو المسلسل تاخذ ألوانها من صورته: زر التشغيل والأزرار والشارات ولمسة خفيفة أعلى الصفحة.
  - إذا ما انقرأت الصورة، تاخذ لون نوعه: الرعب أحمر، الخيال العلمي أزرق، الكوميديا ذهبي، الرومانسي وردي، الوثائقي أخضر…
  - الألوان تنضبط لتكون مقروءة على ثيمك الداكن أو الفاتح، وترجع ألوانك أول ما تطلع من الصفحة.
  - الإعدادات ← الأجواء ← «ثيم العمل»: من الصورة (الافتراضي)، من النوع، أو بدون.

## الجديد في 0.32.0 — لقّ مصدرك بسرعة

إضافات مثل AIOStreams ترجّع عشرات المصادر لكل عمل. صار فيه أدوات فوق القائمة (تظهر لما تكون أكثر من 4 مصادر):

- **بحث:** اكتب كلمة أو أكثر، مثل اسم فريق الإصدار أو «remux» أو «2160p» أو «عربي». البحث يمر على الاسم والعنوان والإضافة والفريق والجودة والصوت والشارات، والكلمات العربية تُطابق بدون همزات أو تاء مربوطة.
- **فلاتر سريعة:** ترجمة أو دبلجة عربية، مخزّن، HDR ودولبي فيجن، رابط مباشر، تورنت. جنب كل فلتر عدد مصادره، والفلتر اللي ما له مصادر ما يطلع. اختيار «رابط مباشر» و«تورنت» مع بعض يعني الاثنين.
- **عنوان لكل إضافة** في «ترتيب إضافاتي»، معه عدد مصادرها، وتقدر تطويه.
- **مراجعة شاملة للثبات** (من مراجعة كود للتغييرات الأخيرة وللملفات الأساسية):
  - **صفحة الإضافات:** «افحص الإضافات» صار يطلع الشارات جنب كل إضافة، و«احذف المتوقفة» و«عطّل اللي ما تستجيب» صارت تشتغل. كانت ما تسوي شي من 0.30.1، لأن الإضافات المحفوظة ما فيها المفتاح اللي تتعرف فيه الواجهة.
  - **المشغّل:**
    - ضغطتين سريعتين على «تشغيل»، أو اختيار مصدر وقت الانتقال التلقائي لمصدر بديل، ما عادت تشغّل نسختين من MPV.
    - إذا ما رد MPV، يتقفل بدل ما يكمل يشتغل بلا تحكم.
    - التخطي التلقائي يرسل قفزة وحدة بدل قفزة كل إطار.
    - الترجمة الثانية تختار الملف الصحيح.
  - **الإغلاق:** إغلاق البرنامج أثناء المشاهدة ما يطلع رسالة خطأ.
  - **المصادر:**
    - طلب يعيد الترتيب وهي لسا تُجلب ينتظرها بدل ما يرجع قائمة فاضية.
    - الردود المحفوظة ما تُستخدم إذا غيّرت إضافاتك.
    - زر «وصل N مصادر» يحسب الجديد فقط.
  - **الذاكرة:**
    - الترجمات ما تنحفظ فاضية إذا فشلت كل الإضافات.
    - ذاكرة المصادر والترجمات والبيانات صار لها حد، فما تكبر طول الجلسة.
  - **صفوف TMDB:**
    - تحمل تاريخ الإصدار كامل، فـ«بوصلة ذوقك» ما تقترح فيلماً لسا ما نزل.
    - «جلسة اليوم» تقدّم اللي تكمله والمحفوظ قبل الاكتشافات.
- البحث والفلاتر تغيّر **المعروض بس**. «الأعلى ترتيباً» والتشغيل التلقائي والانتقال لمصدر بديل يستخدمون القائمة الكاملة. وكل بحث جديد عن المصادر يبدأ بدون فلاتر.

## الجديد في 0.31.1 — المصادر بترتيب إضافاتك فعلاً

- **السبب:** في «ترتيب إضافاتي»، رِواق كان يرتّب الإضافات حسب قائمتك، لكنه يعيد ترتيب مصادر كل إضافة بمحرّكه. فإذا كانت AIOStreams أو Torrentio مضبوطة تفرز على كيفك، كان ترتيبها يضيع.
- **الحين:**
  - المصادر تطلع إضافة إضافة حسب «أولوية الإضافات»، وداخل كل إضافة بالترتيب اللي أرسلته، مثل ستريميو.
  - إذا تبي رِواق يرتّب داخل كل إضافة، اختر «داخل كل إضافة: ترتيب رِواق» من الإعدادات ← الترتيب.
  - نسختين من نفس الإضافة (نفس المعرّف بإعدادات مختلفة) تظهران في القائمة كإضافة وحدة مكتوب جنبها «2 نسخ»، ومصادر كل نسخة تبقى مع بعض حسب ترتيب التثبيت.
- **في قائمة المصادر نفسها:** قائمة «ترتيب رِواق / ترتيب إضافاتي»، والتبديل يعيد الترتيب بدون بحث جديد. العنوان يقول أي ترتيب مستخدم.
- **«بوصلة ذوقك»:**
  - في اكتشف تبدأ مطويّة، فتبقى أقسام الصفحة قريبة.
  - ما تذكر الإضافات.
  - عدد الإعجابات والمستبعد بصيغ جمع عربية صحيحة.

## الجديد في 0.31.0 — المصادر ما تنتظر الإضافة المتأخرة

تقرير التشخيص بيّن إن بعض الإضافات تأخذ مهلتها كاملة (16 ثانية) قبل ما تفشل، وكانت قائمة المصادر كلها تنتظرها.

- **قائمة المصادر أسرع:** رِواق يسأل كل الإضافات مرة وحدة.
  - إذا وصل مصدر واحد على الأقل، القائمة تطلع بعد 4 ثوانٍ كحد أقصى، حتى لو بقيت إضافات ما ردّت.
  - إذا ما وصل شي خلال 4 ثوانٍ، ينتظر أول إضافة تجيب مصدراً، ومعها ثانية وشوي للي وراها.
  - إذا ردّ الكل بسرعة، تطلع القائمة فوراً كالعادة.
- **المتأخرة ما تضيع:**
  - تحت القائمة: «ما زالت تبحث: …».
  - لما ترد، يطلع زر «وصل 3 مصادر من إضافات تأخرت · أضفها للقائمة». القائمة ما تتحرك تحت المؤشر لين تضغطه.
  - الإضافة المتأخرة اللي تفشل تنضاف لسطر «لم تستجب».
  - زر الإضافة ما يرسل طلباً جديداً؛ يستخدم الردود اللي وصلت (خلال 5 دقائق). وقائمة المصادر داخل المشغّل تستخدمها كذلك.
- **صفوف رِواق من TMDB صار لها أنواع:** الأكشن والدراما والكوميديا وغيرها، بالعربي إذا كانت لغة البيانات عربية. «جلسة اليوم» صارت تعرف مزاج كل عمل في هذه الصفوف، وكانت تفهم أعمال الإضافات فقط.
- «1 مصدر جاهز» صارت «مصدر واحد جاهز» بصيغة عربية صحيحة.

## الجديد في 0.30.1 — بعد أول تقرير تشخيص

أول تقرير من جهاز حقيقي (ويندوز 11، 57 إضافة) كشف ثلاثة إنذارات خاطئة ومشكلتين حقيقيتين:

- **فحص الإضافات في صفحة الإضافات:** زر «افحص الإضافات» يعطي كل إضافة شارة: تعمل، بطيئة (أكثر من 3 ثوانٍ)، توقفت نهائياً (404)، لا تستجيب الآن، تحتاج Stremio Service، أو مكررة.
  - «احذف المتوقفة» يحذفها كلها بضغطتين للتأكيد.
  - «عطّل اللي ما تستجيب» يوقفها لين ترجع.
  - الفحص يتم في التطبيق، والروابط ما تطلع للواجهة.
- **تشخيص أدق:**
  - سطح الفيديو المخفي وقت عدم المشاهدة ما عاد يُحسب تنبيهاً، لأن القص يُضبط عند ظهوره.
  - Trakt ينفحص بـ Client ID حقك. بدونه، رد 403 يعني «متاح ويحتاج مفتاح» مو حجب.
  - الإضافة المحلية (مثل Local Files) تنعرض كـ«تحتاج Stremio Service» بدل «معطلة».
  - الإضافات المثبتة مرتين تنعرض «مكررة».
  - عنوان Stremio Service المحلي يحتفظ برقم المنفذ في التقرير.

## الجديد في 0.30.0 — تشخيص كامل بضغطة زر

- **وين:** الإعدادات ← النظام ← «تشخيص كامل» (أو ابحث عن «تشخيص»).
- **وش يفحص:**
  - **تشفير ويندوز:** يجرّب التشفير وفك التشفير فعلياً.
  - **مجلد البيانات:** يجرّب الكتابة والقراءة، ويقيس المساحة الحرة.
  - **MPV:** الملف موجود، وإصداره، ويشغّل 30 إطاراً تجريبياً بدون إنترنت.
  - **سطح الفيديو المدمج:** هل هو داخل نافذة رِواق ويقص ما فوقه.
  - **Stremio Service:** يعمل أو لا (لازم للتورنت فقط).
  - **الشبكة:** يوصل لـ Cinemeta وGitHub وTMDB وTrakt وWikidata وصور metahub، مع زمن كل وحدة وحدّ طلبات GitHub المتبقي.
  - **كل إضافة مفعّلة:** هل تستجيب، وأبطأ ثلاث.
  - **التحديثات:** حالة آخر فحص.
  - **عن الجهاز:** المعالج والذاكرة والشاشات (الدقة والتكبير وعمق الألوان) وكرت الشاشة وحالة تسريع الرسوميات.
  - **عن رِواق:** الإصدار وطريقة التثبيت، والأعداد (إضافات، ملفات، مكتبة، طابور)، والإعدادات المهمة.
  - **آخر 40 خطأ:** من التطبيق ومن الواجهة، مع الرسالة الحقيقية حتى لو ظهرت لك رسالة عامة.
- **النتيجة:** ملخص سليم/تنبيه/مشكلة مع سبب كل فحص، وزر «انسخ التقرير» تلصقه وترسله، وزر «احفظه كملف»، ومعاينة النص.
- **خصوصيتك:** التقرير ما فيه مفاتيح ولا روابط إضافات (الإضافة تظهر باسمها فقط) ولا كلمات مرور ولا بريد. واسم مستخدم ويندوز مخفي من أي مسار. ما يُرسل لأي مكان، يبقى على جهازك حتى تنسخه أو تحفظه بنفسك. والزر خلف قفل قسم الإعدادات لو كان ملفك محمياً.

## الجديد في 0.29.0 — تعرّف على الجديد، واختصاراتك قدامك

- **«الجديد في رِواق»:** بعد كل تحديث تطلع نافذة مرة وحدة فيها أهم التغييرات من آخر إصدار شفته، حتى لو فاتتك أكثر من نسخة (أحدث أربع). التثبيت الجديد ما تطلع له. وتلقاها في أي وقت من الإعدادات ← التحديثات ← «ما الجديد؟». المحتوى داخل التطبيق، بدون أي اتصال.
- **دليل الاختصارات بضغطة «?»:** من أي مكان (إلا وأنت تكتب). يعرض اختصارات التطبيق، واختصارات المشاهدة بالمفاتيح اللي خصصتها أنت، مثل «مسافة» و«Shift + ←»، مع زر يوديك لتخصيصها.
- **بحث أذكى في الإعدادات:** يتجاهل الهمزات والتشكيل والتاء المربوطة («إقتراحات» تلقى «اقتراحات»، و«صلاه» تلقى «الصلاة»)، ويبحث عن كل كلمة لحالها («خطوة تقديم»). ولما ما يلقى شي يقترح كلمات، ويعطيك زر «امسح البحث».

## الجديد في 0.28.1 — كل أزرار الإعدادات تشتغل

- **السبب:** إعدادات المظهر من التحديثات السابقة (0.7 إلى 0.21) انكتبت للواجهة السابقة. لما صارت واجهة رِواق الجديدة هي الافتراضية في 0.27، صار بعضها يحفظ اختيارك بدون ما يتغيّر شي على الشاشة.
- **اللي انصلح في واجهة رِواق:**
  - **انحناء زوايا البطاقات:** يطبّق على البطاقة كلها، مو الصورة بس.
  - **نمط الزوايا** (حادة، مستديرة، ناعمة): يطبّق على مربع البحث وزر «كوّن جلستي».
  - **تدرّج اللون الأساسي:** يطبّق على الزر الرئيسي.
  - **نمط الشعار** (الرمز فقط، الاسم فقط، أو الاثنين) و**لون الشعار** (ذهبي أو لون السمة): صاروا يطبّقون على شعار الشريط العلوي.
  - **قسم «الواجهة الكبيرة» في ترتيب الرئيسية:** ما يظهر في واجهة رِواق، لأنها تبدأ بـ«جلسة اليوم». وأزرار الترتيب صارت تتخطّاه بدل ما تبان معطّلة.
  - **توهّج الخلفية في وضع «صفحة العمل فقط»:** ما عاد يلوّن الشاشة بصورة واجهة كبيرة مخفية.
- **«جلسة اليوم»:** المدد والأعداد بصيغ الجمع العربية الصحيحة («5 دقائق»، «عملان»)، والعمل اللي ما له بوستر يظهر بحرفه الأول بدل إطار فاضي.
- **حماية دائمة:** اختبارات جديدة تتأكد إن كل زر في الواجهة له إجراء في التطبيق، وإن كل خيار في قوائم الإعدادات يُحفظ فعلاً. فأي زر قديم يتعطّل في المستقبل يكشفه الفحص قبل النشر.

## الجديد في 0.28.0 — «اكتشف» بتصنيف رِواق

- **أقسام رِواق بدل أقسام الإضافات:** الصفحة صارت تبويبات: أفلام، مسلسلات، عربي، حول العالم، أنمي، للعائلة، وثائقي. وكل قسم صفوف بتصنيف رِواق:
  - أفلام: رائجة هذا الأسبوع، الأكثر شعبية، صدرت حديثاً، الأعلى تقييماً، أكشن، كوميديا، دراما، إثارة، رعب، خيال علمي، رومانسي، تاريخ وحروب، كلاسيكيات.
  - عربي: مسلسلات عربية جديدة، دراما خليجية ومصرية وشامية، أفلام عربية، وأفضلها تقييماً.
  - حول العالم: تركي، كوري، هندي، إسباني ولاتيني، ياباني، فرنسي.
  - أنمي وعائلة ووثائقي: شائع وجديد وأعلى تقييماً.
- **ولا إضافة تُذكر:** كتالوجات إضافاتك ما تختفي، تنضم للقسم اللي تنتمي له أعمالها في صف واحد «مختارات أخرى» لكل نوع، بدون اسم كتالوج ولا إضافة، وبدون تكرار أعمال موجودة في صفوف رِواق. حتى رسالة التعذّر صارت «بعض الأعمال لم تصل بعد» بدل أسماء الإضافات. والأقسام اللي تملؤها الإضافات بس (رياضة، قنوات، يوتيوب) تظهر تبويباً لما يكون عندك منها.
- **بمفتاح TMDB أو بدونه:** بالمفتاح تجي الصفوف من TMDB بلغة الواجهة ومنطقتك. بدونه تجي أقسام الأفلام والمسلسلات والعائلة والوثائقي من Cinemeta حسب النوع، وأقسام العربي وحول العالم والأنمي تقول لك إنها تكتمل بالمفتاح.
- **«عرض الكل»** في أي صف يفتح صفحته الكاملة مع «تحميل المزيد».

## الجديد في 0.27.0 — الحلقة التالية جاهزة، وتخطٍّ على ذوقك

- **الحلقة التالية بلا انتظار:** مع «متابعة المشاهدة تلقائياً»، لما يتبقى من الحلقة أربع دقائق (أو تتجاوز 90% منها)، يسأل رِواق إضافاتك عن مصادر الحلقة التالية في الخلفية، أو عن أول عنوان في الطابور إن وُجد. لما تخلص الحلقة يبدأ التالي مباشرة بدل ما ينتظر كل الإضافات من جديد. ما يُحمّل أي فيديو مسبقاً: الطلب للمصادر فقط، ويُستخدم الجواب لنفس العنوان ونفس الملف الشخصي خلال عشر دقائق. ولو ما فيه مصدر قابل للتشغيل في الجواب المبكر، يعيد السؤال.
- **إيقاف التخطي التلقائي لمسلسل واحد:** لو مفعّل «تخطٍّ تلقائي» للمقدمة أو الخاتمة، تلقى في صفحة المسلسل خيار «تخطٍّ تلقائي للمقدمة هنا». أطفئه لمسلسل تحب مقدمته، ويظهر فيه زر التخطي بدل التخطي التلقائي. والتغيير يطبّق فوراً حتى أثناء المشاهدة. في إعدادات المشغل تشوف عدد المسلسلات المستثناة وزر «أعد التخطي للكل».

## الجديد في 0.26.0 — ذاكرة المسلسل وخطوة تقديم موحّدة

- **نفس المصدر في الحلقة التالية:** لما تشغّل حلقة، يحفظ رِواق الإضافة وفريق الإصدار والجودة (بدون الرابط). في الحلقة التالية يقدّم المصدر المطابق أول القائمة بشارة «مصدرك السابق» وسبب واضح «نفس مصدر الحلقة السابقة». فالتشغيل التلقائي للحلقة التالية يكمل بنفس النسخة، ولا تقفز الجودة أو الترجمة بين الحلقات. والمرشّح المفعّل يبقى له الأولوية: المصدر المحفوظ يتقدّم داخل المطابق فقط.
- **نفس الصوت والترجمة:** لو اخترت في المسلسل صوتاً يابانياً وترجمة عربية، أو أطفأت الترجمة، يرجع اختيارك في الحلقة التالية. المطابقة باللغة والعنوان ونوع الترجمة، مو برقم المسار اللي يتغير بين الملفات. والترجمة الإجبارية ما تحل محل الكاملة. ولو كانت ترجمتك من إضافة، يطلبها رِواق من الإضافات بنفس اللغة.
- **التحكم بيدك:** خيار «تذكّر اختياراتك لكل مسلسل» في إعدادات المشغل (مفعّل افتراضياً)، و«انسَ الكل»، و«انسَ اختياري» تحت المصادر في صفحة المسلسل. الذاكرة لكل ملف شخصي وحده، وحدّها 200 مسلسل.
- **خطوة تقديم موحّدة:** الأسهم في MPV كانت ثابتة على 10 و60 ثانية مهما اخترت. صارت تقرأ إعدادك لحظة الضغط، مثل أزرار الشاشة والواجهة. وأضفنا خطوة 15 ثانية، وخطوة طويلة (Shift مع الأسهم) تختارها: 30 ثانية إلى 5 دقائق.
- **ترجمة متأخرة ما تخرب المشاهدة:** لو بدّلت المصدر وإضافة الترجمة لسه ما ردّت، كان ممكن تنضاف ترجمة النسخة السابقة. صار رِواق يتأكد إن الرد للمشاهدة الحالية نفسها قبل ما يطبّقه.

## مراجعة 2 أكتوبر 2026

[تقرير المراجعة والمقترحات المجتمعية](REVIEW-2026-10-02.md) يقيّم التحديثات حتى 0.25.1، ويوثّق إصلاحات الترجمة وإعادة محاولة التحديث وحماية الملفات ومزامنة القوائم، والميزات المقترحة من مستخدمي Harbor وNuvio. صدرت هذه الإصلاحات ضمن 0.26.0.

## الجديد في 0.25.1 — إصلاح الربط مع تراكت

- **سبب المشكلة:** تراكت صار خلف Cloudflare، ويرفض (403) أي طلب ما يذكر اسم التطبيق في ترويسة User-Agent. رِواق ما كان يرسلها، فكانت تفشل كل الطلبات: الربط والمزامنة وتسجيل المشاهدة والاقتراحات. والخطأ الإنجليزي «HTTP 403» كان يتحول لرسالة عامة («تعذّر إكمال العملية…») تخفي السبب.
- **الإصلاح:**
  - كل طلب لتراكت (وSimkl) صار يرسل `Riwaq/الإصدار` في User-Agent.
  - صفحة إدخال الرمز صارت الصفحة اللي يرسلها تراكت نفسه (`trakt.tv/activate`).
  - رابط «إعدادات الخدمة» يفتح صفحة تطبيقاتك في تراكت (`trakt.tv/oauth/applications`).
- **رسائل واضحة بالعربي:** بدل الرسالة العامة، تقول الرسالة السبب وش تسوي:
  - رفض بيانات التطبيق: تحقق من Client ID وClient Secret.
  - انتهت الجلسة: أعد الربط.
  - طلبات كثيرة: انتظر دقيقة.
  - الحساب مقفل، أو خوادم تراكت لا تستجيب.
  - وخلال الربط: الرمز انتهى أو استُخدم، أو رُفض الربط.
  - وأي خدمة ثانية ترد برمز خطأ، يظهر رمزها في الرسالة بدل الجملة العامة.
- **خطوات إعداد تراكت في بطاقة الربط:** أنشئ تطبيقاً، اكتب في Redirect URI `urn:ietf:wg:oauth:2.0:oob`، ثم انسخ Client ID وClient Secret.

## الجديد في 0.25.0 — الرئيسية بتصنيف رِواق، لا بالإضافات

- **الرئيسية صارت تعرض الأعمال بتصنيف رِواق الخاص** بدل صف لكل كتالوج من كل إضافة. مهما كثرت إضافاتك، الرئيسية تبقى مرتبة.
  - **مع مفتاح TMDB** (بلغتك ومنطقتك)، الصفوف هي: رائج هذا الأسبوع، في السينما الآن، مسلسلات رائجة، مسلسلات عربية، أفلام شائعة، تُعرض حلقاتها الآن، أفلام عربية، الأعلى تقييماً (أفلام ومسلسلات)، مسلسلات تركية، دراما كورية، أنمي، أكشن ومغامرة، كوميديا، خيال علمي وفانتازيا، رعب، جريمة وغموض، للعائلة والصغار، وثائقيات، جواهر قد تكون فاتتك، قريباً في السينما.
  - **بدون مفتاح** تجي الصفوف من Cinemeta: الأكثر مشاهدة الآن، مسلسلات يتابعها الجميع، وأنواع الأفلام والمسلسلات (أكشن، دراما، كوميديا، خيال علمي، إثارة، جريمة، رسوم متحركة، رعب، رومانسي، مغامرة، فانتازيا، غموض، وثائقيات). Cinemeta ما يعرف اللغات، فصفوف العربي والتركي والكوري تحتاج المفتاح.
  - **تحت صفوف رِواق** رفوف من إضافاتك للي ما يغطيه التصنيف: مقترحة لك، عربي (أكوام، وي سيما…)، قنوات وبث مباشر، رياضة، يوتيوب، وأنمي إذا ما عندك مفتاح. فوق كل رف أزرار لكتالوجاته، و«الكل» يخلط بينها.
  - الواجهة الكبيرة فوق تاخذ أعمالها من صفوف رِواق، وكل صف له «عرض الكل» مع «تحميل المزيد».
  - إضافاتك تبقى في «اكتشف»، وهي اللي تجيب المصادر لما تضغط تشغيل.
- **من «الإعدادات ← الصفحة الرئيسية ← ترتيب الرئيسية»:**
  - تصنيف رِواق حتى أسوي مجموعاتي (الافتراضي).
  - تصنيف رِواق دائماً.
  - كتالوجات إضافاتي في أقسام.
  - كل كتالوج في صف (الطريقة القديمة).
  - وتقدر تخفي أي صف من صفوف رِواق أو أي رف من رفوف إضافاتك.
- **قسم «مقترحة لك من تراكت»:** يجيب من حسابك في تراكت اقتراحات أفلام ومسلسلات حسب ما تشاهده وتقيّمه هناك.
  - زر للأفلام وزر للمسلسلات، وزر «تحديث» لاقتراحات جديدة.
  - على كل بطاقة زر «مو مهتم» يخلّي تراكت يوقف اقتراح العمل لحسابك.
  - إذا ما ربطت تراكت، يطلع لك زر «اربط تراكت» يوديك للإعدادات.
  - القسم يظهر تحت «الحلقات التالية»، حتى لو كنت مرتّب أقسام الرئيسية من قبل، وتقدر تخفيه من «أقسام الرئيسية».
  - الاقتراحات قراءة فقط: ما يُرسل لتراكت شي إلا لما تضغط «مو مهتم».
- **«اكتشف» بأقسام بدل أنواع الإضافات:** بدل عشرين زراً بأسماء الإضافات (arabcity-akwam، wecima، youtube…)، صارت الأزرار أقساماً، وجنب كل قسم عدد كتالوجاته:
  - مقترحة لك، أفلام، مسلسلات، عربي، أنمي، قنوات، رياضة، يوتيوب، أخرى.
  - قوائم مثل DC وMarvel تنحسب حسب أغلب أعمالها.

## الجديد في 0.24.1 — إصلاح صفحة «اكتشف»

- **ما فيه شريط تمرير أفقي في «اكتشف»:**
  - السبب: أزرار الأنواع فوق الصفحة («الكل»، «أفلام»، «مسلسلات»، وأنواع إضافات القوائم مثل «Top Fantasy/Sci-Fi Movies») كانت في سطر واحد ما ينكسر، فتوسّع الصفحة أعرض من النافذة.
  - الحين تتحرك بالأسهم مثل باقي الصفوف، والاسم الطويل ينقص بنقاط ويطلع كامل لما تمرر المؤشر عليه.
  - وصار فيه حماية عامة: ما فيه عنصر يقدر يعطي الصفحة كلها شريطاً أفقياً.
- **«عرض الكل» يشتغل من جديد:** من 0.22.0 كان فتح أي كتالوج كامل يوقف الواجهة ويطلع شاشة فاضية، بسبب اسم متغيّر نُقل في تحسينات السرعة وبقي مستخدَماً في مكانه القديم.
  - انصلح، وأضفنا اختباراً يفحص كل ملفات الواجهة عن أي اسم مستخدم بدون تعريف، عشان ما يتكرر هالنوع من الأخطاء.

## الجديد في 0.24.0 — خلفية تتفاعل مع مؤشر الفأرة

- **توهّج الخلفية صار يتبع المؤشر:** وقّف المؤشر على أي عمل (في الصفوف، أو «نكمل الحكاية»، أو الحلقات التالية، أو العدّاد التنازلي)، والخلفية تتلوّن بصورة هذا العمل. حرّك المؤشر لعمل ثاني وتتغيّر معه.
  - تشتغل بالكيبورد بعد: التنقل بـ Tab بين البطاقات يغيّرها.
  - لما يطلع المؤشر من البطاقات ترجع لعمل الواجهة الرئيسية، أو صفحة العمل المفتوحة.
  - الصورة تتحمّل قبل ما تظهر، والانتقال تلاشي ناعم بين طبقتين، فما يصير وميض ولا فراغ.
- **صفحة إعدادات للتوهّج** في «الإعدادات ← المظهر ← الأجواء ← تفاعل التوهّج»:
  - **يتبع:** العمل تحت المؤشر، أو الواجهة وصفحة العمل فقط (الطريقة القديمة).
  - **مدة التوقف قبل التغيير:** من 0 إلى 1.5 ثانية (الافتراضي ربع ثانية)، عشان ما يومض وأنت تمر على صف كامل.
  - **لما يطلع المؤشر:** يرجع لعمل الواجهة، أو يبقى على آخر عمل.
  - **الصورة:** خلفية العمل أو البوستر.
  - **النعومة** (خفيفة، متوسطة، قوية)، و**القوة** من 5٪ إلى 60٪، و**سرعة الانتقال**.
  - مع «تقليل الحركة» يتغيّر فوراً بلا انتقال.
- **بدون ما يثقل البرنامج:** المؤشر ما يعيد رسم الواجهة، والتوهّج يُرسم صغيراً ويتكبّر.
- التوهّج يشتغل لما تختار «توهّج من صورة العمل» في نفس الصفحة.

## الجديد في 0.23.0 — المصادر في نافذة منبثقة، وتصنيف الجودة الصحيح

- **المصادر في نافذة منبثقة:** ضغطة «تشغيل» في صفحة العمل تفتح المصادر في نافذة فوق الصفحة، بدل ما تنزل لآخرها.
  - عنوان النافذة وفلتر الجودة وزر الإغلاق ثابتة فوق، والقائمة تتمرر تحتها.
  - النافذة تنقفل لحالها أول ما يبدأ التشغيل، أو بزر الإغلاق أو Esc، وتبقى في صفحة العمل.
  - تقدر ترجع تفتحها من «اعرض المصادر» بدون ما تنعاد عملية البحث.
  - تقدر ترجع للطريقة القديمة (المصادر أسفل الصفحة) من «الإعدادات ← صفحة العمل ← المصادر في نافذة منبثقة».
  - مع «عرض المصادر مباشرة عند فتح العمل» تبقى المصادر في الصفحة.

- **نسخ 1080p المأخوذة من قرص 4K** كانت تنحسب 4K بالغلط. مثال: «The.Fantastic.Four.First.Steps.2025.1080p.UHD.BluRay.DV.HDR10.x265-HiDt».
  - السبب: كلمة «UHD» تصف مصدر النسخة (قرص 4K)، وكان رِواق يقرأها قبل «1080p».
  - الحين الرقم المكتوب صراحة (2160p أو 1080p أو 720p) يغلب الكلمات مثل UHD و4K وFHD.
  - النسخة الحين تظهر 1080p مع Dolby Vision وHDR10، وتنحسب في ترتيب المصادر ومرشّحاتها على هالأساس.
- **الأحجام والسرعات ما تنحسب دقة:** «720 MB» أو «1080 kbps» ما تُقرأ كدقة.

## الجديد في 0.22.0 — أخف وأسرع

قسنا رِواق بصفحة رئيسية فيها 100 كتالوج، في كل كتالوج 60 عمل. هذا قريب من حساب فيه إضافات كثيرة مثل حسابك. لقينا أربع أسباب للثقل وأصلحناها:

- **أثناء المشاهدة:** MPV يرسل موضع التشغيل مع كل إطار، وكان رِواق يعيد رسم الواجهة كلها وطبقة التحكم في كل مرة، يعني من 24 إلى 60 مرة في الثانية.
  - الحين يُرسل الموضع 4 مرات في الثانية فقط. أي تغيير ثاني (إيقاف، صوت، ترجمة) يوصل فوراً.
  - في القياس: ثلاث ثوانٍ من التشغيل كانت تكلّف 64 ثانية معالجة وتنزل الحركة إلى 4 إطارات في الثانية. صارت أقل من نصف ثانية، والحركة 60 إطاراً.
- **الصفوف:** كل صف كان يرسم 60 بطاقة من البداية، يعني 6000 بطاقة.
  - الحين يرسم أول البطاقات ويضيف الباقي وأنت تتقدم بالأسهم.
  - الصفوف اللي تحت الشاشة ما تُرسم إلا لما تقرب منها.
  - البطاقات ما تُعاد رسمتها إلا إذا تغيّرت فعلاً.
  - في القياس: فتح الرئيسية نزل من 20 ثانية إلى 4، وتغيير الواجهة الرئيسية من 1.7 ثانية إلى أقل من عُشر ثانية.
- **الرسم:**
  - شارة التقييم على كل بطاقة كان فيها ضبابية خاصة فيها، يعني آلاف الضبابيات وقت التمرير. صارت لوناً ثابتاً بنفس الشكل.
  - توهج الخلفية من صورة العمل صار يُرسم صغيراً ويُكبَّر، بنفس الشكل وبجزء بسيط من التكلفة.
  - ما عاد يعيد تنسيق الصفحة كلها كل ما تبدّلت الواجهة الرئيسية.
- **التشغيل:** صفحات الإعدادات والإضافات والمكتبة والبث المباشر تُحمَّل أول ما تفتحها. الكود اللي يُقرأ عند فتح رِواق صار أصغر بنحو الثلث.

## الجديد في 0.21.0 — شعار العمل بدل اسمه، وأسهم للواجهة الرئيسية

- **شعار العمل بدل اسمه المكتوب** في الواجهة الرئيسية وصفحة العمل:
  - بمفتاح TMDB يختار رِواق أفضل شعار: **العربي أولاً**، ثم لغة العمل الأصلية، ثم الإنجليزي.
  - تقدر تخليه يبدأ **بلغة العمل الأصلية**، أو ترجع **للاسم المكتوب**، من «المظهر ← الواجهة».
  - بدون مفتاح يستخدم شعار الإضافة أو شعار metahub.
  - إذا ما فيه شعار أو فشل تحميله، يرجع للاسم المكتوب بدون فراغ.
  - الشعار يظهر بتلاشي ناعم، ومحمّل مسبقاً للأعمال الجاية.
- **أسهم في الواجهة الرئيسية:** سهم للسابق يمين وسهم للتالي يسار، وتشتغل أسهم الكيبورد كذلك.
- **تقليب تلقائي كل 9 ثوانٍ:**
  - النقطة الحالية تمتلئ وتوريك الوقت الباقي، وجنبها رقم العمل «3 / 8».
  - يتوقف لما يكون المؤشر فوق الواجهة، أو تفتح عملاً، أو تشغّل شيئاً، أو مع «تقليل الحركة».
  - فيه زر إيقاف، وتقدر تطفيه نهائياً من «المظهر ← الواجهة».
- **الواجهة تعرض حتى 8 أعمال** بدل 5، بدون تكرار، والخلفية تتبدل بتلاشي.
- **إصلاح:** نافذة أوقات الصلاة كانت تنفتح تحت الواجهة الرئيسية وتختفي. الحين تظهر فوقها كاملة.

## الجديد في 0.20.0 — العد التنازلي للأعمال القادمة

- **عدّاد تنازلي في صفحة أي عمل ما نزل بعد** (مثل Avengers: Doomsday): أيام وساعات ودقائق وثواني تتحرك كل ثانية، وتعدّ لمنتصف ليل يوم الإصدار على ساعتك.
- **موعد السينما في السعودية:** بمفتاح TMDB يجيب موعد العرض في منطقتك ويعدّ له، ويكتب جنبه الموعد العالمي. مثلاً: «السينما: 17 ديسمبر 2026 · عالمياً: 18 ديسمبر 2026».
- **المسلسلات:** العدّاد للحلقة القادمة، مثل «الحلقة 2 من الموسم 2 بعد…».
- **«ثبّت العدّاد في الرئيسية»:** يضيف بطاقة كبيرة بخلفية العمل وشعاره في قسم «العد التنازلي» تحت الواجهة. وتقدر تثبّت حتى 12 عمل، ولما ينزل العمل تتغير البطاقة إلى «صدر!».
- **قبل الإصدار** يختفي سطر «لو بدأت الحين يخلص» من صفحة الفيلم.
- **هوية رِواق:** عناوين البطل الطويلة صار حجمها يتكيّف مع عرض النافذة وما تنقطع.

## الجديد في 0.19.0 — هوية رِواق، وأوقات الصلاة، وحلقات بصورها

- **هوية رِواق الخاصة** (الافتراضية، وتقدر ترجع للكلاسيكي من «المظهر ← الواجهة»). الرواق ممر من أقواس متتالية، ومنه جت الهوية:
  - **البطاقات نوافذ مقوّسة** من فوق، ويظهر إطار ذهبي يتبع القوس لما تمرر المؤشر.
  - **نجمة ثمانية (الخاتم)** بجانب عناوين الأقسام والصفحة المختارة في القائمة.
  - **نقش مشربية** خفيف خلف القائمة الجانبية وخلفية البطل.
  - **عناوين بخط النسخ** «Sakkal Majalla» اللي ينزل مع ويندوز، فما فيه ملف خط مرفق.
  - **أسهم الصفوف** على شكل باب مقوّس صغير.
- **أوقات الصلاة داخل المشاهدة**، ميزة ما عند أي تطبيق مشاهدة ثاني:
  - **الأذان القادم في الشريط العلوي** مع العدّ التنازلي، وتضغطه تطلع لك مواقيت اليوم كاملة.
  - **في صفحة كل عمل:** «لو بدأت الحين يخلص 6:06 م · يمر فيه أذان العصر (3:37 م)».
  - **أثناء المشاهدة:** تنبيه قبل الأذان بخمس دقائق، وإيقاف تلقائي اختياري عند الأذان، وتكمل من نفس اللحظة.
  - **الحساب على جهازك من موقع الشمس**، بلا إنترنت ولا تحديد موقع. أم القرى افتراضياً، والعشاء بعد المغرب بـ90 دقيقة و120 في رمضان. ومعها سبع طرق ثانية، والعصر بالجمهور أو الحنفي، ومدن السعودية والخليج والأردن والعراق، أو إحداثياتك.
- **الحلقات بصورها ووصفها:**
  - كل حلقة فيها صورة ورقمها، ومدتها وتاريخها وتقييمها، ووصف من ثلاثة أسطر.
  - علامة «شاهدتها»، وشريط تقدّم للحلقة اللي بدأتها.
  - بمفتاح TMDB يجيب العناوين والأوصاف بالعربي، ويكمّل الناقص بالإنجليزي.
  - الحماية من الحرق تموّه الصورة والوصف كمان.

## الجديد في 0.18.0 — أسهم بدل شريط التمرير

- **كل الصفوف الأفقية صارت بأسهم:** الكتالوجات، و«نكمل الحكاية»، والحلقات التالية، والمجموعات المثبّتة، وطاقم التمثيل، و«من نفس السلسلة»، والأشخاص في البحث، وقائمة الحلقات، وتبويبات المجلدات والمكتبة.
- **ضغطة السهم تنقلك شاشة كاملة تقريباً:** السهم الأيسر «التالي» والأيمن «السابق» لأن الواجهة من اليمين لليسار. كل سهم يختفي لما توصل لطرف الصف، والاثنين يختفون إذا الصف كله ظاهر.
- **شريط التمرير الأفقي اختفى.** العجلة ولوحة اللمس والتنقل بالكيبورد ما زالت تشتغل.
- **صفوف الكتالوجات تعرض حتى 60 عمل** بدل 14، والأسهم توصلك للباقي. و«عرض الكل» يفتح الكتالوج كامل مثل قبل.

## الجديد في 0.17.1 — تحديثات ما توقف عند حد GitHub

- **إذا رفض GitHub طلب الفحص:** يقرأ رِواق موجز الإصدارات من موقع GitHub نفسه بدل الـAPI، وما ينحسب عليه حد الـ60 طلب بالساعة اللي تتشاركه شبكات الجوال. التوقيع والتحقق من الحزمة نفسها ما تغيّر شيء فيها.
- **سبب الخطأ بوضوح:** بدل «تعذّر إكمال التحديث» العامة، يقول لك إذا كان السبب حد الطلبات، أو خوادم GitHub، أو انتهاء المهلة، أو انقطاع الاتصال، ومعه سطر تقني قصير (مثل «GitHub API · HTTP 403»).
- **إعادة محاولة أسرع:** بعد فحص فاشل يعيد رِواق المحاولة تلقائياً بعد 20 دقيقة بدل أربع ساعات، ويعطيك زر تنزيل يدوي من صفحة الإصدارات.
- **أوضح:** إذا الرقم المحفوظ مو أحدث من إصدارك، يكتب «آخر إصدار» بدل «المتاح».

## الجديد في 0.17.0 — صفحة مستقلة لكل عمل

- **صفحة كاملة بدل النافذة المنبثقة:** أي فيلم أو مسلسل تضغطه ينفتح في صفحته الخاصة. فوق: خلفية العمل بعرض الصفحة، والشعار أو الاسم، والتقييمات، والوصف، وكؤوس الجوائز. وزر «رجوع» أو Esc يرجّعك لنفس المكان اللي كنت فيه في الصفحة السابقة.
- **المصادر بعد «تشغيل»:** الصفحة تفتح بمعلومات العمل بدون ما تحمّل المصادر. اضغط «تشغيل» (أو «متابعة من…» إذا بدأته) فتظهر المصادر وتنزل لها الصفحة. في المسلسلات تختار الحلقة، وتضغطها مرة ثانية أو تضغط «تشغيل م1 · ح3». ولمن يفضّل الطريقة القديمة فيه خيار «عرض المصادر مباشرة» في «صفحات التفاصيل».
- **قسم «عن العمل»:** تاريخ العرض والمدة والإخراج والكتابة وبلد الإنتاج واللغة والجوائز والتصنيفات.
- **معرض العمل** بأربع تبويبات:
  - **الخلفيات** و**البوسترات** و**الشعارات** من TMDB بمفتاحك. البوسترات والشعارات العربية تجي أولاً، والخلفيات بدون كتابة أولاً، ومعها فلتر لغة.
  - **أعمال المعجبين** من Fanart.tv بمفتاحك المجاني: فن شفاف، ورسم الشخصيات، ولقطات مصممة، ولافتات، وأقراص، والأكثر إعجاباً أولاً.
  - بدون مفاتيح: صور الإضافة وصور metahub، مع تنبيه لإضافة المفتاح.
- **عارض الصور:** اضغط أي صورة تكبر، وتتنقل بالأسهم، وتفتحها بالحجم الكامل في المتصفح. والخلفية تقدر تخليها **خلفية رِواق** نفسه بضغطة.

## الجديد في 0.16.0 — حزم الشارات من رابط

- **الصق رابط حزمة شارات** مثل `https://harbor.site/badges/harbor-light.json` في «المظهر ← حزم الشارات» فيعرض رِواق ما فيها قبل التثبيت، ثم يثبّتها بضغطة.
- **يقرأ صيغ هاربور ونوفيو ورِواق:** حزم نوفيو (`filters`)، وتصدير هاربور (`overrides` و`rules`)، وملفات gist وGitHub. وفيه اختصارات جاهزة لحزم Harbor Light وColor وMinimal وAbstract وNardBadges.
- **الشارات صارت صوراً:** صور الحزمة تحل محل نص الشارات المدمجة (4K، Dolby Vision، أتموس، REMUX…)، وقواعد الحزمة تظهر بصورها وألوانها. إذا فشل تحميل صورة يرجع النص.
- **أنماط نوفيو تشتغل:** رِواق يفهم صيغة Java مثل `(?i)`، ويقبل الأنماط الطويلة. ومع كذا يرفض الأنماط الخطيرة اللي ممكن تبطئ البرنامج، وللمطابقة سقف وقت في كل تحميل للمصادر.
- **إدارة الحزم:** إعادة تثبيت الحزمة نفسها تستبدل قواعدها القديمة، وتقدر تحذف أي حزمة أو ترجع الشارات المدمجة نصاً. وقواعد الحزم مخفية في «قواعد الشارات» حتى تطلبها.
- **الأمان:**
  - روابط https فقط، وما يُقبل رابط يشير لجهاز في شبكتك.
  - التحويلات تُفحص خطوة خطوة، وحجم الملف له حد.
  - لا يُنفّذ أي شيء من الملف.

## الجديد في 0.15.0 — إعدادات هاربور كاملة

أعدنا ترتيب الإعدادات في مجموعات مثل هاربور، وأضفنا صفحاته التي لم تكن في رِواق:

- **المصادر والمكتبة:**
  - **خدمات البث:** اختر المنصات التي تشترك فيها (نتفليكس، شاهد، OSN+…) فيضيف رِواق للرئيسية صفاً بأشهر ما يعرض على كل منها في منطقتك، من TMDB بمفتاحك.
  - **Debrid:** احفظ مفتاح Real-Debrid أو AllDebrid أو Premiumize أو TorBox أو Debrid-Link لترى حالة اشتراكك وكم يوماً بقي. التشغيل لا يمر عبر المفتاح.
  - **الخوادم المنزلية:** اربط Jellyfin أو Emby، وتظهر نسختك من الفيلم أو الحلقة أول المصادر باسم «نسختك». كلمة المرور لا تُحفظ، فقط رمز الجلسة مشفراً. Plex غير مدعوم بعد.
  - **ترتيب مصادر البث، اختيار المصدر، مرشحات البث:** مرشحات محفوظة (4K، HDR، أتموس، حجم، مشاركين)، وأولوية إضافاتك، ونوع الروابط (الكل، مباشر، تورنت)، وقائمة مختصرة أو مفصلة.
  - **محرك P2P وخادم البث:** أسلوب تنزيل التورنت (هادئ، متوازن، سريع) وحجم التخزين المؤقت يُكتبان في خادم البث نفسه ويُتحقق منهما، مع فحص الاتصال والإصدار.
  - **صفحات التفاصيل:** الخلفية، و**الحماية من الحرق** (أسماء الحلقات التي لم تصلها ضبابية)، وكؤوس الجوائز.
  - **البحث بالذكاء الاصطناعي:** صف ما تريد بكلماتك فيقترح نموذج Groq أو OpenRouter بمفتاحك عناوين يجدها رِواق في TMDB أو إضافاتك. لا يُرسل إلا ما كتبته، وحين تضغط الزر فقط.
  - **المكتبة:** إخفاء ما شاهدته، وإخفاء محتوى البالغين لكل ملف شخصي (إظهاره من جديد يحتاج رمز الإعدادات).
  - **بطاقات الملصقات:** علامة «شاهدته» على الأفلام المكتملة.
- **المظهر:**
  - **السمة وسماتك:** احفظ حتى 24 سمة وشاركها برمز.
  - **الشعار والأيقونة:** الشعار كاملاً أو الرمز أو الاسم أو صورتك، وأيقونة شريط المهام بلون السمة.
  - **الأجواء:** خلفية من صورتك مع تعتيم وتمويه، أو توهج من صورة العمل المعروض.
  - **النافذة:** شريط ويندوز الأصلي، أو شريط هجين، أو شريط رِواق بأزرار ممتلئة أو زجاجية أو شفافة، وتمويه الشريط العلوي عند التمرير، وسحب النافذة من أي مكان فارغ.
  - **تخطيط المشغل:** كامل أو بسيط أو سينمائي أو مخصص لأزرار شريط التحكم.
  - **شارات البث وقواعدها وحزمها:** أخفِ الشارات التي لا تهمك، وأنشئ شاراتك بقواعد نصية، واستورد وصدّر حزماً.
  - **أيقونات الجوائز:** كأس لكل عائلة جوائز (الأوسكار، غولدن غلوب، إيمي، بافتا، كان…) من ويكي بيانات.
  - **شاشة التوقف:** صور أعمالك مع ساعة بعد مدة خمول تختارها.

## الجديد في 0.14.0 — أفضل ما في المنافسين

قارنّا آخر إصدار تجريبي من كل تطبيق:

| التطبيق              | الإصدار                        |
| -------------------- | ------------------------------ |
| هاربور               | 0.9.128 beta                   |
| نوفيو الرسمي         | 0.1.26-alpha                   |
| نوفيو HTPC المحسّنة  | 1.15 مع العمل غير المنشور بعده |
| ستريميو نسخة المجتمع | 5.0.0-beta.22                  |

أخذنا منها:

- **الميزة المشتركة: معاينة الصورة على شريط التقديم.** موجودة في هاربور ونوفيو المحسّنة وستريميو المجتمع.
  - أشّر على الشريط وتوقف لحظة، فتظهر لقطة من تلك اللحظة.
  - ثلاثة أوضاع: ملفات جهازي وشبكة المنزل فقط (الافتراضي)، أو كل المصادر، أو بدون.
  - الوضع الافتراضي لا يطلب شيئاً من مصادر الديبرد أو التورنت، حتى لا تُحظر مؤقتاً أثناء التقديم.
  - اللقطة تُلتقط بنسخة MPV صامتة في الخلفية، ورابط المصدر لا يخرج من العملية الرئيسية.
- **من هاربور: اضغط مطوّلاً على الصورة للتسريع ×2.** يرجع للسرعة الطبيعية لما تفلت الزر، ولا يوقف المشاهدة. السرعة قابلة للتغيير: ×1.5 أو ×2 أو ×3 أو بدون.
- **من نوفيو الرسمي: «حلقة عشوائية».** في صفحة المسلسل:
  - يختار من الحلقات التي لم تشاهدها، أو من كلها إذا فعّلت «تشمل المشاهدة».
  - لا يكرر حلقة حتى تمر كل الحلقات.
  - يتجاهل الإضافات الخاصة والحلقات التي لم تُعرض بعد.
- **من نوفيو المحسّنة: إخفاء ما شاهدته، في كل مكان وفوراً.**
  - الأفلام التي أكملتها أو علّمتها مشاهدة تختفي من الرئيسية والاكتشاف والمجموعات وصفحات المجلدات لحظة انتهائك، بدون إعادة تحميل.
  - البحث والمكتبة ومتابعة المشاهدة واختياراتك في المجلدات تبقى كما هي.
- **من ستريميو المجتمع: اسحب الملف إلى النافذة.**
  - ملف فيديو يبدأ تشغيله.
  - ملف ترجمة تسحبه أثناء المشاهدة ينضم للفيلم.

## الجديد في 0.13.0

- **صفحة مستقلة لكل مجلد:** اضغط أي مجلد في الصفحة الرئيسية ليفتح في صفحته الخاصة:
  - غلاف المجلد خلفية ضبابية، واسم المجموعة وعدد مصادره وعناوينه.
  - تبويب «الكل» يأخذ من كل مصدر بالتناوب، فتظهر كل المصادر في أعلى الصفحة من غير تكرار. ويليه تبويب «اختياراتك» وتبويب لكل مصدر مع عدد عناوينه.
  - بحث داخل المجلد يفهم الإملاء العربي (القاهره تجد القاهرة).
  - تصفية: أفلام أو مسلسلات.
  - ترتيب: ترتيب المصدر، الأحدث، الأعلى تقييماً، أبجدياً.
  - عرض شبكة أو صفوف.
- **«حمّل المزيد»:** كتالوجات الإضافات التي تدعم التصفّح، واستكشافات TMDB وقوائمه، وقوائم Trakt، تُقرأ صفحة بعد صفحة. ويتوقف الزر من نفسه عندما لا يأتي جديد.
- **«اختر لي عشوائياً»:** يفتح عملاً عشوائياً مما تراه في المجلد.
- **التنقل بين مجلدات المجموعة** من شريط أعلى الصفحة، و«رجوع» يعيدك من حيث أتيت.
- **زر «تعديل المجلد»** ينقلك إلى محرّره داخل المجموعات. وفي غرفة المجموعات زر «افتح في صفحة مستقلة»، وعناوين المجلدات في عرض الصفوف تفتح صفحاتها.
- **قفل المكتبة يشمل محتوى المجلدات:** قراءة المجلد صارت خلف قفل المكتبة في الملف المحمي، مثل تعديله.

## الجديد في 0.12.4

- **هذا هو سبب المجلدات الفارغة:** إضافات القوائم مثل AIOLists تعطي كل كتالوج نوعاً باسمه، مثل «Trending Movies on Trakt» أو «IMDb's Top Drama Movies» أو «Top Fantasy/Sci-Fi Movies». رِواق كان يرفض أي نوع فيه مسافة أو فاصلة عليا أو شرطة مائلة، فتسقط مصادر المجلد كلها تقريباً. الآن يُقبل أي نوع، ويُرسل للإضافة مرمّزاً كما يجب. **أعد الربط مع نوفيو مرة واحدة** لتنتقل المصادر.
- **إعادة الربط تستبدل ولا تكرّر:** معرّفات المجموعات والمجلدات القادمة من نوفيو صارت ثابتة، فإعادة النقل تحدّث المجلد نفسه بدل إضافة نسخة ثانية.
- **مصادر TMDB مثل نوفيو بالضبط:** فلاتر الاستبعاد (بدون تصنيف، بدون كلمة مفتاحية، بدون شركة، بدون منصة) كانت تسقط، فيعرض المجلد أعمالاً شائعة عامة بدل المطلوب. الآن تصل كلها إلى TMDB.
- **فلتر المنصات يعمل بدون منطقة:** إذا حدد المصدر منصة مثل Netflix بدون منطقة، يفترض رِواق الولايات المتحدة مثل نوفيو بدل أن يتجاهل الفلتر.
- **لغات ودول متعددة:** مثل `ko|ja` أو `kr`، بأي حالة أحرف ومع مسافات.
- **المجلد بلا اسم لا يختفي:** نوفيو يسمح بمجلد يعرض غلافه أو شعاره فقط. رِواق كان يحذفه، والآن يسمّيه باسم أول مصدر فيه، ويأخذ غلافه من صورة الخلفية أو الصورة المتحركة.
- **المجموعات الكبيرة كاملة:** حتى 100 مجلد في المجموعة و40 مصدراً في المجلد، بدل 40 و20.
- **لصق مجموعة واحدة:** «لصق JSON من نوفيو» يقبل الآن مجموعة واحدة منفردة أيضاً، لا القائمة فقط.

## الجديد في 0.12.3

- **ترى محتوى كل مجلد قبل النقل:** شاشة «الربط مع نوفيو» تعرض كل مجلد وعدد مصادره، وتنبّه للمجلد الذي لا يحمل مصدراً يقرؤه رِواق.
- **تقرير تشخيص:** زر «نسخ تقرير التشخيص» ينسخ شكل بيانات المجموعات فقط، أي أسماء الحقول وأنواع المصادر، بلا روابط ولا مفاتيح ولا حسابات. ترسله للمطوّر إذا وصل مجلد فارغاً.
- **معرّفات إضافات أكثر:** كان التحقق يرفض بعض معرّفات الإضافات والأنواع فيصل المجلد فارغاً. الآن يُقبل أي معرّف معقول، ويطابق المصدر الذي بلا نوع على معرّف الكتالوج وحده.
- **أحدث نسخة من نوفيو:** إذا كان في جهازك أكثر من نسخة (Nuvio HTPC وNuvio Desktop)، يقرأ رِواق التي كُتبت بياناتها آخر مرة.
- المصدر الذي لا يُقرأ يبقى باسمه ضمن «غير مدعوم» بدل أن يختفي.

## الجديد في 0.12.2

- **ولا مجلد فارغ بلا سبب:** كل مصدر في المجلد يظهر، حتى الفارغ منه، ومعه السبب:
  - الإضافة غير مثبتة؛
  - المصدر لم يستجب، مع زر «أعد المحاولة»؛
  - المصدر لم يرجع شيئاً؛
  - الكتالوج يحتاج بحثاً؛
  - يحتاج مفتاح TMDB أو Client ID لـ Trakt؛
  - عناوين TMDB بلا معرّف IMDb؛
  - مصدر من نوفيو لا يقرؤه رِواق بعد.
- **مصادر TMDB الكثيرة لا تخسر عناوينها:** أربعة طلبات فقط في وقت واحد، ومحاولة ثانية عند الفشل، حتى لا يتجاوز المجلد حدّ طلبات TMDB.
- **عناوين TMDB بلا معرّف IMDb** تظهر إذا كانت عندك إضافة تفتح معرّفات TMDB مثل TMDB Addon أو AIOMetadata. وإذا لم تكن، يُذكر عددها بدل أن تختفي بصمت.
- ملصقات مصادر TMDB تأتي من TMDB نفسها.
- مصادر نوفيو غير المعروفة تبقى باسمها بدل أن تُحذف.

## الجديد في 0.12.1

- **مجلدات نوفيو لم تعد فارغة:** أغلب مجلدات نوفيو مبنية على مصادر TMDB، مثل سلاسل الأفلام والاستوديوهات والشبكات والاكتشاف والممثلين والمخرجين، أو على قوائم Trakt العامة. رِواق صار ينقلها ويقرأها بدل أن يتجاهلها.
- عناوين TMDB تُطابَق مع معرّفات IMDb لتفتح في إضافاتك، والمطابقة تُحفظ لتسريع المرات التالية.
- **مفتاح TMDB من نوفيو:** يُنقل مع الربط إذا اخترته، ويُحفظ مشفّراً. إذا كان عندك مفتاح في رِواق يبقى كما هو.
- **رسالة واضحة داخل المجلد** إذا احتاج مفتاح TMDB أو Client ID لـ Trakt، مع زر يفتح الإعدادات المناسبة.
- **مصادر جديدة في محرّر المجلد:**
  - استوديوهات وشبكات جاهزة: Marvel Studios وPixar وNetflix وHBO وغيرها.
  - رابط تلصقه من TMDB أو Trakt.
- **إذا نقلت مجموعاتك من نوفيو بالإصدار 0.12.0، أعد «الربط مع نوفيو» مرة.** المجموعات نفسها تتحدّث ولا تتكرر.

## الجديد في 0.12

- **المجموعات** (قسم جديد في القائمة):
  - المجموعة تضم مجلدات، والمجلد يجمع كتالوجات من إضافاتك مع عناوين تختارها بنفسك وترتّبها كما تحب.
  - لكل مجموعة ومجلد رمز تعبيري أو صورة غلاف، وللمجلد شكل بطاقة: ملصق أو عريض أو مربّع.
  - عرض بالتبويبات أو بالصفوف، وقوالب جاهزة للبداية.
  - **ثبّت المجموعة على الرئيسية** فتظهر مجلداتها كبطاقات.
  - **أضف لمجموعة** من صفحة أي عمل.
  - **تصدير بصيغة نوفيو** (نسخ أو ملف)، واستيراد المجموعات من أي تطبيق نوفيو بلصق النص.
- **الربط مع نوفيو:**
  - رِواق يقرأ بيانات **Nuvio Desktop / Nuvio HTPC** على نفس الجهاز، وهي ما يزامنه حسابك في نوفيو، أو ملف **النسخة الاحتياطية** من نوفيو.
  - اختر الملف الشخصي وما تريد نقله: **الإضافات** (بحالة التفعيل)، **المجموعات**، **المكتبة**، و**مستودعات الأدوات (Plugins)**.
  - لا يطلب كلمة مرور نوفيو ولا يتصل بخوادمه.
- **ترتيب الصفحة الرئيسية** في الإعدادات:
  - رتّب الأقسام أو أخفِها: الواجهة، نكمل الحكاية، الحلقات التالية، المجموعات المثبّتة، الكتالوجات.
  - رتّب صفوف كل كتالوج أو أخفِها.

## الجديد في 0.11

- **صنّاع العمل فوق المصادر** في صفحة التفاصيل، مباشرة بعد طاقم التمثيل.
- **من نفس السلسلة:** أجزاء الثلاثية أو السلسلة بالترتيب، مثل ثلاثية فارس الظلام، مع رقم كل جزء وعلامة على العمل اللي تتصفحه.
- **ابحث عن الأشخاص:**
  - اكتب اسم ممثل أو مخرج في البحث، بالعربي أو بالإنجليزي، فيظهر صف «أشخاص» فوق النتائج.
  - اضغط على أي شخص تطلع معلوماته وأعماله.
- **زر الإعلان** يفتح الإعلان الرسمي على يوتيوب، عندما توفّره الإضافة.

## الجديد في 0.10

- **طاقم التمثيل** تحت وصف العمل: صورة كل ممثل واسم الشخصية.
- **صنّاع العمل:**
  - الإخراج والكتابة والإنتاج والموسيقى والتصوير والمونتاج.
  - شركات الإنتاج والتوزيع.
  - **مواقع التصوير**، والمكان الذي تدور فيه الأحداث، وبلد الإنتاج.
  - الجوائز المسجّلة.
- **اضغط على أي اسم:**
  - الشخص: تاريخ ومكان الميلاد، المهن، الجنسية، عدد الجوائز، ونبذة عنه إن أضفت مفتاح TMDB.
  - الشركة: سنة التأسيس والمقر.
  - المكان: خريطة بموقعه.
  - ومع كل واحد منهم **أعماله الأخرى** بملصقاتها، وأي عمل منها يفتح تفاصيله مباشرة.
- المصدر **Wikidata** مجاناً وبدون مفتاح، وهو المصدر المفتوح الوحيد الذي يسجّل مواقع التصوير. مع مفتاح **TMDB** تظهر صور الممثلين والنبذ، ويبقى فريق العمل متاحاً إن تعطّل Wikidata.
- **المؤشر يختفي عن طريق ويندوز نفسه** (`ShowCursor`) بعد ثانيتين ونصف من التوقف فوق الصورة، مثل المشغلات الأصلية. يرجع مع أي حركة، أو إذا خرج من الصورة، أو إذا أوقفت المشاهدة.

## الجديد في 0.9

- **أدوات التحكم فوق الصورة:** نافذة شفافة تغطي الفيديو بالضبط وتتبع مكانه، ترسم فوق الصورة:
  - العنوان والحلقة في الأعلى.
  - شريط التقدم في الأسفل، مع علامات المقدمة والخاتمة، ووقت أي نقطة عند المرور عليها، ووقت الانتهاء.
  - أزرار التشغيل والصوت.
  - زر التخطي وبطاقة «الحلقة التالية».
  - لوحة الترجمة والصوت عائمة فوق الصورة.

  كل هذا يختفي مع المؤشر بعد ثانيتين ونصف من التوقف.

- **المؤشر يختفي فعلاً:** المؤشر فوق الصورة صار تتحكم فيه طبقة رِواق نفسها، بدل الاعتماد على MPV داخل النافذة المدمجة، وهو ما كان يفشل.
- **الماوس مثل المشغلات الكبيرة:** نقرة للإيقاف والتشغيل، ونقر مزدوج لملء الشاشة، والزر الأيمن للوحة الترجمة والصوت، والعجلة للصوت.
- **تبويب المصادر:** بدّل المصدر وأنت داخل المشغّل، وتكمل من نفس اللحظة.
- **تبويب الحلقات:** كل حلقات المسلسل حسب الموسم، مع علامة على اللي شاهدتها، واقفز لأي حلقة.
- **الانتقال التلقائي لمصدر آخر:** إن فشل المصدر يجرّب رِواق المصدر التالي من نفس الموضع، حتى ثلاث محاولات.
- **بطاقة الحلقة التالية** في آخر 45 ثانية، مع «شغّل الآن» أو «لاحقاً».
- **أزرار الوسائط في الكيبورد** (تشغيل/إيقاف، التالي، السابق، إيقاف) تعمل أثناء المشاهدة.

إن لم تظهر أدوات التحكم فوق الصورة على جهازك، أطفئ **أدوات التحكم فوق الصورة** من **الإعدادات ← المشغل والمصادر** فيعود المشغّل السابق.

## الجديد في 0.8

**التحديث من داخل التطبيق:** ثبّت نسخة Setup مرة واحدة، ثم يتولى رِواق تنزيل التحديثات الموقعة وتثبيتها عند الإغلاق، أو عبر زر «تثبيت وإعادة التشغيل» في الوقت الذي يناسبك. تبقى مكتبتك وإعداداتك وتقدمك محفوظة.

- قسم **الإعدادات ← التحديثات** لعرض الإصدار الجديد وملاحظاته ونسبة التنزيل، مع الإلغاء وإعادة المحاولة.
- تحقق تلقائي عند التشغيل ثم كل أربع ساعات، وتنزيل في الخلفية دون قطع المشاهدة.
- قناتان: مستقرة، ومستقرة مع تجريبية. التجريبية هي الافتراضية أثناء تطوير رِواق.
- تحكم مستقل بالتنزيل في الخلفية والتثبيت عند إغلاق التطبيق. يُؤجل التثبيت عند إيقاف تشغيل ويندوز.
- توقيع Ed25519 وحجم وبصمة SHA-512 للحزمة؛ يُرفض الملف التالف أو الإصدار الأقدم وتُفحص الحزمة مرة أخرى قبل تنفيذها.

التحديثات الداخلية تتطلب **النسخة المثبّتة**؛ النسخ المحمولة ونسخ التطوير تعرض الإصدارات فقط. [تفاصيل 0.8](RELEASE-0.8.md) · [إعداد النشر والتوقيع للمطورين](UPDATES.md).

## من 0.7

- **استوديو المظهر** في **الإعدادات ← المظهر والتخصيص**:
  - عشرة ثيمات جاهزة، منها «الأخضر الملكي» و«OLED» و«منتصف الليل» و«رمال».
  - ثمانية ألوان تعدّلها بنفسك مع تدرّج للون التمييز (أفقي أو عمودي أو مائل)، وتنبيه إن صار النص صعب القراءة.
  - خط التطبيق من خطوط ويندوز العربية أو أي خط مثبّت، وحجم الواجهة من 80% إلى 125%.
  - انحناء الزوايا، وكثافة العرض.
  - البطاقات: أسلوبها (زجاجي أو بسيط أو بإطار)، وحجمها، وانحناؤها، وتأثير المرور (ارتفاع أو توهّج أو لمعة)، وإظهار العناوين والتقييمات.
  - العرض الرئيسي (كامل أو مختصر أو مخفي)، وخلفية صفحة التفاصيل (صورة أو ضبابية أو لون ثابت)، وإخفاء عناصر من القائمة.
  - كل تغيير يظهر فوراً، ومعه زر تراجع وزر للعودة للافتراضي.
- **شارك تصميمك:** رمز نصي قصير تنسخه لأصدقائك، أو تلصق رمزاً وصلك. الرمز يحمل المظهر فقط، ولا شيء من حساباتك.
- **اختفاء مؤشر الفأرة** بعد ثانيتين من التوقف فوق الصورة، ويعود مع أول حركة.

## الجديد في 0.6

- **لوحة جانبية للترجمة والصوت:** تُفتح بزر الترجمة أو بالزر الأيمن على الصورة أو بحرف C، حتى في ملء الشاشة. الفيديو يصغر ليفسح لها ويبقى ظاهراً وشغّالاً، بدل القائمة القديمة التي كانت تغطيه.
- **ترجمات مرتبة وواضحة:** كل ترجمة باسم إصدارها واسم الإضافة وصيغتها، مجمّعة حسب اللغة (بأسماء عربية وبعدد كل لغة) ولغتك المفضلة أولاً، مع فرز «الكل / مدمجة / الإضافات» وعلامة للترجمات الإجبارية وترجمات الصم وضعاف السمع. الضغط يجرّب الترجمة فوراً دون إغلاق اللوحة.
- **ترجمة عربية تلقائية:** إن لم يحمل الملف ترجمة بلغتك الأولى، يجلب رِواق أفضل ترجمة بها من إضافاتك ويخبرك من أين جاءت. يمكن إيقافه.
- **مزامنة سريعة:** اعرض جمل الترجمة حول اللحظة الحالية واضغط الجملة التي سمعتها للتو، فيُضبط التوقيت عليها. إضافة إلى أزرار ±0.1 و±0.5 ثانية.
- **مظهر الترجمة:** الحجم والارتفاع ولون النص والحدود وسماكتها والظل والخلفية وشفافيتها والخط العريض، ومعاينة فورية، ويطبق على المشاهدة مباشرة ويُحفظ.
- **ترجمة ثانية:** اعرض ترجمتين معاً، مثلاً العربية والإنجليزية.
- **الصوت:** المسارات بلغتها وترميزها وقنواتها (5.1، 7.1)، وتأخير الصوت، وتضخيم حتى 150%.
- **«ينتهي عند»** بجانب مدة العمل.

## الجديد في 0.5.1

- **الكتالوجات تظهر أول بأول:** كان رِواق ينتظر آخر إضافة قبل أن يعرض أي شيء، ويطلب الكتالوجات في دفعات ثابتة تنتظر كل واحدة منها أبطأ إضافة فيها. مع عشرات الإضافات، إضافة معطلة واحدة كانت تؤخر الرئيسية كلها. الآن يظهر كل صف فور وصوله بترتيب إضافاتك، والطلبات تجري في مجموعة متواصلة، ومهلة الكتالوج 10 ثوانٍ بدل 16. الإضافة التي تفشل لا تُطلب ثانية لدقيقتين، والكتالوج الناجح يبقى محفوظاً عشر دقائق فيعود التنقل فورياً.
- **ملء الشاشة فعلاً:** تبدأ المشاهدة بملء الشاشة، والصورة تغطي الشاشة من الحافة للحافة بدل الإطار الذي يحيط به الشريط العلوي وأدوات التحكم. أدوات التحكم تظهر فوق الصورة عند تحريك الفأرة، وEsc أو النقر المزدوج أو F للخروج. يمكن إيقاف ذلك من **الإعدادات ← المشغل والمصادر ← ملء الشاشة عند التشغيل**.
- **تعبئة الشاشة (اختياري):** للأفلام العريضة ذات الأشرطة السوداء، من **إعدادات المشغل ← ملاءمة الصورة** أو من الإعدادات. تقص حواف الصورة، ومغلقة افتراضياً.
- **إعادة ضبط سطح الفيديو** بعد دخول ملء الشاشة وخروجه وبعد تغيير حجم النافذة، لأن مساحة النافذة تتغير بعد أن تقيسها الواجهة.

## الجديد في 0.5

- **نسخ احتياطي مشفّر:** بيانات رِواق مقفلة بحساب ويندوز الحالي، فإعادة تثبيت ويندوز أو جهاز جديد كانت تعني خسارة كل شيء. الآن تحفظ ملفاً واحداً `.riwaq` مشفّراً بعبارة مرور لا يعرفها غيرك، وتستعيده في أي مكان: الملفات الشخصية ومكتباتها وطوابيرها وسجلها وإعداداتها واختصاراتها والإضافات. المفاتيح والحسابات لا تُضمَّن إلا إن طلبت ذلك صراحة، ورموز الحماية الأبوية تنتقل دائماً.
- **الحلقات التالية:** في الرئيسية، الحلقة التالية من كل مسلسل تتابعه، بعد آخر حلقة أنهيتها، مع شارة «جديدة» لما عُرض في آخر أسبوعين وعدد الحلقات المنتظرة.
- **تقويم المسلسلات:** تبويب في مكتبتي يعرض حلقات مسلسلاتك للأسبوع الماضي والشهر القادم، مجمّعة حسب اليوم بتوقيتك.
- **شاهدت حتى هنا:** في صفحة المسلسل علّم الحلقة كمشاهدة أو ألغِ العلامة، أو علّم كل ما قبلها دفعة واحدة إن كنت تابعت المسلسل في مكان آخر.
- **Trakt لحظياً (Scrobble):** اختياري؛ يُظهر ما تشاهده الآن في Trakt ويسجّله عند الإيقاف بعد 80%. لا يُحسب العمل مرتين أبداً، ولا تضيع مشاهدة إن انقطع الاتصال.
- **فحص التحديثات في 0.5:** بدأ بتنبيه يفتح صفحة الإصدار؛ تطور في 0.8 إلى تنزيل وتثبيت الحزم الموقعة داخل النسخة المثبّتة.
- **عربية أدق:** البحث في المكتبة والقنوات يتفقان الآن على ة/ه وأشكال الحروف الفارسية والأرقام الهندية، والأعداد تتبع قواعد العدد العربي (حلقتان، 3 حلقات، 11 حلقة).

## من 0.4

- **طابور مشاهدة شخصي:** أضف فيلمًا أو حلقة من التفاصيل، ثم قدّمها أو أخّرها أو أزلها من مكتبتي. يتسع الطابور لـ200 عنصر ويمنع تكرار الحلقة نفسها، ويُحفظ لكل ملف شخصي على حدة.
- **مكتبة بخمسة أقسام:** قائمتي، متابعة المشاهدة، طابور المشاهدة، سجل المشاهدة، وقوائم المنصات. البحث يتجاهل التشكيل واختلاف الألف والياء، مع فلترة حسب نوع المحتوى وفرز بالاسم أو السنة خارج الطابور.
- **متابعة أدق للحلقات:** تعتمد المتابعة على آخر مشاهدة لكل عنوان؛ إكمال حلقة أحدث لا يعيد حلقة قديمة غير مكتملة إلى الواجهة. تظهر علامات الإكمال وتُستبعد الحلقات ذات تاريخ العرض المستقبلي المعروف من التشغيل.
- **إدارة السجل محليًا:** ضع علامة «شاهدته» أو احذف موضع المشاهدة من ملفك الشخصي. هذه الإجراءات لا تُرسل سجلًا إلى Trakt أو المنصات المرتبطة؛ أوقف تشغيل العنوان قبل تعديل سجله.
- **تبديل المشاهد أثناء التشغيل:** يتوقف الفيديو ويُحفظ موضعه للمشاهد الحالي قبل الانتقال، فتظل مكتبة كل مشاهد وتقدّمه وطابوره منفصلة.
- **متابعة تلقائية اختيارية:** عند انتهاء الفيديو يبدأ العنوان الأول في الطابور، ثم الحلقة التالية المتاحة إذا كان الطابور فارغًا. الخيار مغلق افتراضيًا، وأزرار الحلقة السابقة والتالية تبقى خاصة بحلقات المسلسل.

يُزال العنصر من الطابور بعد أن يؤكد المشغل تحميله. إذا تعذّر جلب التفاصيل أو العثور على مصدر مناسب، يبقى في الطابور. الطابور محلي لهذا الجهاز والملف الشخصي ولا يُزامَن إلى Stremio أو المنصات.

## التنزيل

نزّل أحدث نسخة من [صفحة الإصدارات](https://github.com/ABADIOSA/riwaq/releases). اختر ملف **Riwaq-Setup-0.41.0-win-x64.exe** للتثبيت وتفعيل التحديثات الداخلية، أو النسخة المحمولة للاستخدام اليدوي. كلاهما يتضمن Node.js وMPV. يُبنى كل إصدار على ويندوز عبر GitHub Actions، ويُرفق معه ملف `SHA256SUMS.txt` ببصمة الملف.

تحقّق من الملف قبل تشغيله بمقارنة بصمته:

```powershell
Get-FileHash .\Riwaq-Setup-0.38.3-win-x64.exe -Algorithm SHA256
```

> [!WARNING]
> الملف **غير موقَّع** بشهادة نشر ويندوز، وقد يظهر تنبيه SmartScreen. تعليمات بناء نسخة من المصدر في [التطوير والبناء](#التطوير-والبناء).

## البدء

1. افتح **حساب ستريميو** وسجّل الدخول عبر صفحة ستريميو الرسمية في المتصفح.
2. يعود رِواق ليستورد إضافاتك المهيأة والمكتبة ومواضع المشاهدة. يمكن إضافة روابط manifest.json يدويًا أيضًا.
3. اختر عنوانًا، ثم الحلقة والمصدر. الفيديو يعمل داخل رِواق؛ زر التصغير يبقيه في مشغل مصغّر أثناء التصفح.
4. من **الإعدادات ← مكتبة البيانات** أضف مفاتيح خدماتك، ثم اختبر الاتصال.
5. من **الحسابات والربط** اربط المنصات؛ تظهر قوائم Trakt وSimkl في مكتبتي، وLetterboxd عبر كتالوجات الإضافة.
6. من **بث مباشر** أضف قائمة M3U أو اشتراك Xtream تملكه؛ يُقرأ دليل البرامج تلقائياً إن وفّره المزوّد.

لا تضع كلمات المرور أو مفاتيح API في المحادثات أو ملفات المصدر. بيانات رِواق الشخصية محفوظة مشفرة تحت `%APPDATA%/Riwaq/profile.bin`.

### استخدام طابور المشاهدة

1. افتح تفاصيل الفيلم أو المسلسل، واختر الحلقة إن وجدت، ثم اضغط **أضف إلى الطابور**.
2. افتح **مكتبتي** ثم **طابور المشاهدة** لترتيب العناصر بالسهمين أو إزالتها. افتح العنصر لاختيار مصدره وتشغيله.
3. للانتقال تلقائيًا عند انتهاء الفيديو، افتح **الإعدادات** ثم **المشغل والمصادر** وفعّل **متابعة المشاهدة تلقائياً**. يستخدم التطبيق أول مصدر متوافق وفق إعداداتك، ويعطي الطابور الأولوية على الحلقة التالية.

### النسخ الاحتياطي والانتقال لجهاز جديد

1. افتح **الإعدادات ← النسخ الاحتياطي**، واكتب عبارة مرور من 8 أحرف على الأقل مرتين، ثم **حفظ نسخة احتياطية**.
2. احتفظ بالملف `.riwaq` وبعبارة المرور. **لا نستطيع فتح النسخة إن نسيت العبارة.**
3. على الجهاز الجديد افتح القسم نفسه، واختر الملف، واكتب العبارة، وراجع المعاينة ثم **استعادة الآن**.

النسخة العادية لا تحمل الأسرار: روابط الإضافات المهيأة (فيها مفاتيحها غالباً)، وتسجيل دخول ستريميو، ومفاتيح الخدمات، وحسابات المنصات، واشتراكات القنوات، ووجهات الإشعارات. يخبرك رِواق بما تُرك منها لتعيد إضافته. ضع علامة **تضمين مفاتيحي وحساباتي** لنقل كل شيء — حينها أمان النسخة بقدر عبارة المرور وحدها.

الاستعادة تستبدل الملفات الشخصية ومكتباتها وإعداداتها. المفاتيح التي لا تحملها النسخة تبقى كما هي على هذا الجهاز، ويُحفظ ملفك الحالي بجانبها باسم `profile.before-restore.bin` للتراجع على هذا الجهاز. إن قفلت قسم **الإعدادات** برمز الحماية، فالنسخ والاستعادة يتطلبان الرمز أيضاً.

### الحلقات التالية والتقويم

- تظهر **الحلقات التالية** في الرئيسية للمسلسلات المحفوظة في مكتبتك أو في طابورك أو التي شاهدت منها حلقة. المسلسل الذي تشاهد حلقته الآن يبقى في «نكمل الحكاية؟».
- **مكتبتي ← التقويم** يعرض حلقات هذه المسلسلات للأسبوع الماضي والشهر القادم.
- إن تابعت مسلسلاً في تطبيق آخر، افتح الحلقة التي وصلت إليها واضغط **شاهدت كل ما قبلها** لتبدأ الحلقات التالية من هناك.

### Trakt لحظياً

بعد ربط Trakt وتفعيل **تسجيل المشاهدة في Trakt** من **الحسابات والربط**، فعّل **تسجيل لحظي (Scrobble)**. عند الإيقاف قبل 80% يحفظ Trakt موضعك فقط؛ بعد 80% تُسجَّل المشاهدة. إن انقطع الاتصال لحظة الإيقاف تُحفظ المشاهدة في طابور الإرسال وتُرسل لاحقاً.

## الميزات المتوفرة

ميزات 0.3 محفوظة في هذا الإصدار، بما فيها محرّك المصادر والبث المباشر والملفات الشخصية وأدوات المشغل.

### محرّك المصادر — يشرح لماذا رتّب كما رتّب

مسار من أربع مراحل: قراءة، ثم استبعاد، ثم تقييم، ثم تصنيف إلى طبقات.

- **قراءة**: الدقة، ونوع HDR (DV، HDR10+، HDR10، HLG)، ومرمّز الفيديو وعمق البت، ونوع النسخة (REMUX، BluRay، WEB-DL…)، والصوت وعدد قنواته، والحجم وعدد المصادر، وفريق الإصدار، والنسخة الخاصة، والموسم والحلقة، وحالة التخزين على debrid، واللغات من الكلمات ومن أعلام الدول.
- **استبعاد**: العيّنات والمقاطع الدعائية والمواد الإضافية، والأوصاف التي تحمل روابط ودعاية، والنسخ المضخّمة صناعياً، وتصوير الصالة، والحلقة أو الموسم الخطأ، والملفات الأصغر من أن تطابق وصفها، والتورنت بلا مصادر. ولك ثلاثة مستويات: صارم ومتوازن ومطفأ، مع حدّ اختياري لحجم الملف.
- **تقييم وتصنيف**: كل نقطة مسجّلة باسمها. اضغط زر المعلومات بجانب أي مصدر لترى تفصيل نقاطه، واضغط «عرض المستبعَد» لترى ما حُذف ولماذا.
- **الأولوية العربية ليست مكافأة إضافية**: يميّز المحرّك بين «مترجم» و«مدبلج»، فالترجمة العربية تُقدَّم حين تطلبها في لغات الترجمة، والدبلجة تُقدَّم فقط حين تطلبها في لغات الصوت — ولا تُفرض على من يريد الصوت الأصلي.

### بث مباشر بدليل برامج

قوائم M3U واشتراكات Xtream Codes، مع قراءة XMLTV واختيار العنوان العربي حين يوفّره المزوّد. شبكة قنوات بالشعارات وبرنامج الآن والتالي وشريط تقدّم، وتصنيفات ومفضلة وبحث يتجاهل التشكيل واختلاف الألف والياء والتاء المربوطة، ودليل برامج بخط زمني ومؤشر «الآن»، وإعادة مشاهدة للبرامج المنتهية بأساليب default وappend وshift وflussonic وXtream.

### مشغّل أوسع

تخطي المقدمة والخاتمة من فصول الملف مع زر أو تخطٍ تلقائي، وعلامات المقاطع على شريط التقديم، وتكرار مقطع A/B، ومؤقّت نوم، والتقاط صور، وتأخير الصوت، وتكبير وإزاحة الصورة، وترجمة ثانوية، ولوحة إحصائيات، ومرشّحات صورة مبنية على محرّك MPV، وتحويل HDR إلى SDR، ومخزون وإعادة اتصال للبث المباشر، و**كل مفاتيح المشغّل قابلة لإعادة التعيين** مع كشف التعارض.

### ملفات شخصية وحماية أبوية

حتى ستة ملفات شخصية، لكل واحد مكتبته وتقدّمه وقوائمه وإعداداته. رمز حماية من 4 إلى 8 أرقام مخزّن بتجزئة scrypt بملح مستقل، وأقسام يمكن قفلها، وفتح يعيش في الذاكرة فقط فيُقفل كل شيء عند التبديل أو الإغلاق.

### حضور وإشعارات — اختيارية بالكامل

حضور Discord عبر أنبوب محلي بمعرّف تطبيق تملكه أنت، بثلاثة مستويات تفصيل. وإشعارات عبر Webhook من Discord أو بوت Telegram تملكه، مع رفض التحويلات والتحقق من المضيف الرسمي.

### الواجهة والتصفح

- سبعة ثيمات، ثلاثة تخطيطات (سينمائي، جانبي، علوي)، بطاقات زجاجية/بسيطة بأحجام مختلفة، تقليل الحركة وإخفاء المكتمل والتقييمات، وإعدادات قابلة للبحث.
- كتالوجات وبحث وتفاصيل ومواسم وحلقات ومفضلة وتقدم محلي، مع إدارة ترتيب الإضافات وتفعيلها واستيراد/تصدير روابطها.
- MPV مدمج داخل نافذة رِواق: ملء شاشة، تصغير داخل التطبيق، مسارات صوت وترجمة، ملفات SRT/ASS، أولوية لغات، حجم وتأخير الترجمة، سرعة ونسبة صورة وضبط سطوع/تباين/تشبع/جاما، تسريع عتاد وخيار HDR، واستئناف وتشغيل الحلقة التالية.

## مكتبة البيانات وربط المنصات

الخدمات اختيارية؛ أضف مفاتيحك من الإعدادات واختبر اتصالها. تُحفظ المفاتيح بتشفير ويندوز، ويمكن تعطيل الخدمة أو حذف بياناتها. خدمات البيانات تثري تفاصيل العنوان وصوره وتقييماته، بينما يأتي التشغيل من إضافاتك ومصادرك.

| المصدر     | الاستخدام الفعلي                                                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| TMDB       | إثراء صفحة التفاصيل بالعربية، طاقم العمل والصور ومنصات العرض حسب المنطقة؛ مطابقة CSV                                                   |
| OMDb       | تقييمات IMDb وRotten Tomatoes وMetacritic عند توفرها                                                                                   |
| MDBList    | تقييمات متعددة حسب بيانات واشتراك الخدمة                                                                                               |
| Fanart.tv  | شعارات العناوين والخلفيات؛ صور المسلسلات تحتاج معرّف TVDB من TMDB                                                                      |
| Trakt      | ربط Device Code ببيانات تطبيقك، استيراد قائمة المشاهدة، وتسجيل المشاهدة اختيارياً: عند الإكمال أو لحظياً (Scrobble)، مع إعادة المحاولة |
| Simkl      | ربط AUTH V2 (أو PIN للتطبيقات القديمة) ببيانات تطبيقك واستيراد قائمة «أريد المشاهدة» للعناوين ذات IMDb                                 |
| AniList    | ربط برمز من صفحة PIN لتطبيقك، استيراد «أشاهده» و«أريد مشاهدته»، وتسجيل تقدّم الأنمي اختيارياً عند إكمال الحلقة                         |
| Letterboxd | قوائم عامة عبر Stremboxd باسم المستخدم فقط، أو استيراد CSV الرسمي مع TMDB                                                              |

## التحقق من إصدار 0.8

نجح **222 اختبارًا**، بما فيها التوقيع وسلامة الملف والإلغاء والاستعادة والقنوات ومنع الرجوع إلى إصدار أقدم. نجحت ترقية فعلية بين مثبتين تجريبيين على ويندوز مع إعادة التشغيل وبقاء البيانات المشفرة، ونجحت اختبارات المشغل والمكتبة الأصلية. التفاصيل وحدود الاختبار في [VERIFICATION.md](../VERIFICATION.md).

## التحقق السابق من إصدار 0.5

| الفحص                           | النتيجة المسجلة                                                                                                               |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| اختبارات المنطق والبيانات       | نجح 169 اختباراً دون إخفاقات (105 من 0.4 + 64 جديدة)                                                                          |
| فحص التنسيق وبناء الواجهة       | نجحا                                                                                                                          |
| رسم الواجهة في متصفح Chromium   | الحلقات التالية والتقويم وأزرار الحلقة وغرفة النسخ الاحتياطي وبطاقة التحديثات، عند 980×680 و1440×960: صفر أخطاء وصفر فيض أفقي |
| فحص التحديثات مع GitHub الحقيقي | قائمة الإصدارات الحقيقية قُرئت واختير الإصدار التجريبي الصحيح                                                                 |
| **لم يُنفَّذ لهذا الإصدار**     | اختبار سطح مكتب ويندوز والنسخة المحمولة وحساب Trakt حقيقي                                                                     |

التفاصيل وما لم يُختبر في [VERIFICATION.md](../VERIFICATION.md).

## التحقق من إصدار 0.4

| الفحص                              | النتيجة المسجلة                                                                                                                                 |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| اختبارات المنطق والبيانات          | نجح 105 اختبارات، دون إخفاقات                                                                                                                   |
| فحص التنسيق وبناء الواجهة          | نجحا محليًا                                                                                                                                     |
| اختبار التطبيق على سطح مكتب ويندوز | نجحت 12 مجموعة سيناريوهات، تشمل التشغيل الفعلي والترجمة العربية والاستئناف والطابور وتبديل المشاهد                                              |
| النسخة المحمولة                    | نجح تشغيل 0.4.0 وفك الفيديو عبر MPV المرفق، وإظهار سطح الفيديو المدمج، وتشفير الملف الشخصي واستهلاك عنصر الطابور بعد التحميل                    |
| GitHub Actions                     | نجح [تشغيل التحقق من كود 0.4](https://github.com/ABADIOSA/riwaq/actions/runs/36206537653): تثبيت الاعتماديات والاختبارات والتنسيق وبناء الواجهة |

جرى اختبار كتالوج Cinemeta عبر الاتصال الفعلي، واستخدام فيديو محلي وبيانات M3U/XMLTV للاختبارات الأصلية على ويندوز. اختبارات حسابات المنصات ومفاتيح الخدمات استخدمت المحاكاة؛ لم تُختبر بحسابات أو اشتراكات IPTV شخصية. لم يُتحقق من HDR أو الشاشات المتعددة بدقات مختلفة أو عميل Discord حقيقي. تفاصيل الأدلة وحدودها في [VERIFICATION.md](../VERIFICATION.md).

## حدود واضحة

- استيراد Stremio في اتجاه واحد إلى رِواق. التغييرات المحلية لا تُرفع لحساب ستريميو. الإضافات المحذوفة من السحابة لا تُحذف محليًا تلقائيًا.
- مصادر التورنت/infoHash تحتاج **Stremio Service** تعمل على الجهاز؛ العنوان الافتراضي `http://127.0.0.1:11470`. الخدمة غير مرفقة. مصادر HTTP/HTTPS المباشرة لا تحتاجها.
- المشغل المصغّر يبقى داخل رِواق؛ ليس نافذة PiP مستقلة فوق التطبيقات الأخرى. HDR يعتمد على المصدر والشاشة وإعدادات ويندوز، ولم يُتحقق منه على شاشة HDR فعلية أو عدة شاشات بدقات مختلفة.
- الربط مع Letterboxd عبر Stremboxd طرف ثالث معلن، وليس OAuth رسميًا. واجهة Letterboxd الرسمية تتطلب موافقة خاصة. لا نطلب كلمة مرور Letterboxd. CSV لقطة محلية لا تحدث الحساب؛ يستورد أول 500 صف مع مطابقة دقيقة للاسم والسنة، ويبلغ عن غير المتطابق والزائد.
- Trakt يحتاج Client ID وClient Secret من تطبيق المستخدم، وSimkl يحتاج Client ID. استيراد Trakt محدود حاليًا بـ1,000 عنوان لكل نوع في المزامنة. تسجيل الإكمال مغلق افتراضيًا؛ عند تفعيله ترسل الأعمال عند 90%، ويعاد إرسال المتعثر مع مزامنة القوائم التالية. Simkl حاليًا قراءة قوائم فقط.
- **رِواق لا يوفّر قنوات ولا اشتراكات ولا محتوى.** مصادر البث المباشر تأتي من قوائم يملكها المستخدم، وبيانات الاشتراك تُحفظ مشفّرة ولا تصل إلى الواجهة أبداً؛ القنوات تُعنون بمفتاح مبهم ويُترجم داخل العملية الرئيسية عند التشغيل فقط.
- تخطي المقدمة يعتمد على فصول الملف. عند غيابها يُستخدم استدلال متحفّظ ضمن نافذة المقدمة فقط، ولا يوجد تكامل مع AniSkip أو قواعد فصول خارجية.
- مرشّحات الصورة مبنية على خيارات MPV نفسها (scale وdeband وsigmoid). **لا نرفق ملفات Anime4K ولا أي شيدر من طرف ثالث**: تختار مجلدك، أو تضغط «تنزيل» فيجلب رِواق الإصدار الرسمي من GitHub ببصمة مثبّتة. لم تُجرَّب الشيدرات على كرت شاشة حقيقي بعد.
- حضور Discord يحتاج معرّف تطبيق من المستخدم وتطبيق Discord يعمل على الجهاز؛ لم يُختبر مع عميل Discord حقيقي.
- الملفات الشخصية تفصل المكتبة والتقدّم والقوائم والإعدادات. الإضافات ومفاتيح الخدمات وحسابات المنصات ومصادر القنوات مشتركة بين الجميع عن قصد.
- **عبارة مرور النسخة الاحتياطية لا تُستعاد.** رِواق لا يحتفظ بها ولا يستطيع فتح نسخة بدونها.
- التقويم والحلقات التالية يعتمدان على تواريخ العرض التي تقدمها إضافاتك (Cinemeta عادة)، لأحدث 40 مسلسلاً تتابعه. الحلقة بلا تاريخ مقروء لا تظهر في التقويم، والحلقات الخاصة (الموسم 0) لا تُعد «التالية».
- Trakt اللحظي لم يُختبر مع حساب Trakt حقيقي؛ اختُبر مقابل شكل الواجهة الموثّق. يعتبر Trakt المشاهدة مكتملة عند 80% في الوضع اللحظي، و90% في وضع الإكمال.
- فحص الإصدارات يرسل طلبًا مجهولًا إلى GitHub كل أربع ساعات ويمكن إيقافه. قد يتعذر بسبب انقطاع الاتصال أو حد الطلبات؛ تظهر إعادة المحاولة داخل التطبيق. التنزيل والتثبيت يتطلبان حزمة موقّعة والنسخة المثبّتة، ولا يتطلبان حساب GitHub من المستخدم.
- الربط مع نوفيو يقرأ بيانات نوفيو المحفوظة على نفس الجهاز أو ملف نسخته الاحتياطية، ولا يتصل بحساب نوفيو على خوادمه: الخادم الرسمي يتطلب مفتاح عميل لا ينشره نوفيو في شيفرته المصدرية. إذا كنت تستخدم نوفيو على الجوال فقط، صدّر المجموعات والصقها. مصادر TMDB تحتاج مفتاح TMDB، وقوائم Trakt تحتاج Client ID من تطبيقك في Trakt، ولا يلزم تسجيل الدخول. العنوان الذي لا يجد له TMDB معرّف IMDb لا يظهر، لأن إضافاتك لا تستطيع فتحه. **رِواق لا يشغّل أدوات نوفيو البرمجية (Plugins)**: ينقل قائمة المستودعات فقط، لأنها شيفرة JavaScript من أطراف أخرى. لم يُختبر الربط على نسخة نوفيو حقيقية بعد؛ بُني على صيغة ملفات نوفيو المفتوحة المصدر.
- البحث عن الأشخاص يشمل من لهم معرّف IMDb في Wikidata فقط، و«من نفس السلسلة» يعتمد على تسجيل Wikidata للأجزاء. الإعلان يفتح في المتصفح لأن رِواق لا يرفق أداة لتشغيل يوتيوب داخل المشغّل.
- صنّاع العمل من Wikidata، وهي موسوعة يحرّرها متطوعون: بعض الأعمال ناقصة أو بلا مواقع تصوير، والأسماء بالعربية إن توفّرت وإلا بالإنجليزية. «الأعمال الأخرى» تشمل ما له معرّف IMDb فقط، ونوع العمل (فيلم/مسلسل) يُقرأ من Wikidata وقد يخطئ فيجرّب رِواق النوع الآخر. خرائط المواقع صور من OpenStreetMap.
- لا يزال غير موجود: تنزيلات، بث للأجهزة (Chromecast/DLNA/AirPlay)، Watch Party، DVR، متجر إضافات داخل التطبيق، وPiP على مستوى النظام.
- الإضافات الحديثة HTTP/HTTPS مدعومة. نقل legacy/IPFS وNZB والأرشيفات غير مدعوم؛ روابط YouTube والخارجية تفتح في المتصفح.
- اختبارات OAuth ومفاتيح الخدمات والبث المباشر والإشعارات محاكاة بعقود API ومدخلات حقيقية الشكل؛ لم تُستخدم حسابات ولا اشتراكات شخصية فعلية في التحقق. راجع [VERIFICATION.md](../VERIFICATION.md) لما جرى اختباره فعلاً وما لم يجرِ.

## التطوير والبناء

المتطلبات: Windows x64 وNode.js 24 وnpm. لا تحتاج Rust أو Visual Studio؛ Koffi يستخدم ملفًا ثنائيًا جاهزًا لاستدعاءات Win32.

> [!IMPORTANT]
> **ابنِ على ويندوز.** البناء المتقاطع من Linux أو macOS يمرّ بلا خطأ لكنه ينتج ملفًا معطوبًا: يثبّت npm نسخة Koffi الخاصة بنظام البناء لا بويندوز، فيُقلع التطبيق ثم يفشل في إنشاء سطح الفيديو المدمج. سير عمل [`release.yml`](../.github/workflows/release.yml) يبني على `windows-latest` لهذا السبب تحديدًا.

```powershell
npm ci
node scripts/fetch-mpv.mjs
npm test
npm run check
npm run build
npm start
npm run package
```

يتحقق سكربت MPV من SHA-256 للأرشيف المثبت الإصدار. المنتج في `release/`. أغلق أي نسخة قيد التشغيل قبل إعادة الحزم.

لإصدار نسخة جديدة: اضبط سر التوقيع `RIWAQ_UPDATE_PRIVATE_KEY` مرة واحدة، ثم ادفع وسمًا يطابق إصدار الحزمة مثل `v0.8.0`. يبني سير العمل المثبت والنسخة المحمولة ويوقّع بيانات التحديث وينشر الملفات بعد اكتمالها. يمكن اختيار القناة المستقرة عند تشغيل سير العمل يدويًا. اتبع [دليل التحديثات](UPDATES.md).

اختبار فعلي من المصدر بملف شخصي جديد ومعزول:

```powershell
$env:RIWAQ_DATA_DIR = Join-Path (Get-Location) '.cache/smoke-profile-new'
$env:RIWAQ_SMOKE = '1'
npm start
```

اختبار النسخة المحمولة:

```powershell
node scripts/test-packaged.mjs release/Riwaq-0.41.0-win-x64.exe
```

نسخة الويب (نفس الكود للمتصفح، [docs/WEB.md](WEB.md)):

```powershell
npm run build:web
node scripts/test-web.mjs
```

لا تستخدم RIWAQ_SMOKE مع ملفك الشخصي الحقيقي؛ يضيف بيانات اختبار. اختبار المصدر يستخدم كتالوج Cinemeta الحقيقي ومصدر فيديو محليًا اصطناعيًا. CI يفحص المصدر والبناء دون GPU؛ الاختبار الأصلي يحتاج جلسة سطح مكتب ويندوز.

## التعاون

ابدأ من [CLAUDE.md](../CLAUDE.md)، ثم [البنية](ARCHITECTURE.md)، و[دراسة المراجع وأحدث البيتا](REFERENCE-REVIEW.md). المصدر خالٍ من الحسابات والمفاتيح والملفات الشخصية ومجلدات الكاش.

التطبيق مستقل وغير تابع رسميًا لـ Stremio أو Harbor أو Nuvio أو Stremio Community. راجع [THIRD-PARTY.md](../THIRD-PARTY.md) للتراخيص والمصادر.

</div>

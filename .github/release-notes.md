## رِواق 0.58.0 · تجريبي / Beta — رِواق يبقى متجاوبًا، وفصول أوضح · Riwaq Stays Responsive, and Clearer Chapters

### الجديد

- **بعد التصغير** (#162): أدوات المشغل نافذة شفافة يملكها رِواق، وويندوز يخفيها مع تصغير رِواق ويعيدها بنفسه عند استعادته. إذا انتهت المشاهدة ورِواق مصغّر كانت ترجع فوق الصفحة بلا مشاهدة فتأخذ كل نقرة. الآن تُغلق في هذه الحالة، ويُعاد فحص النوافذ بعد الاستعادة والاستيقاظ وفتح القفل، دون أخذ التركيز من أي برنامج آخر.
- **تعافٍ ذاتي** (#162):
  - إن توقفت نافذة MPV عن الاستجابة وهي تحجز نقرات رِواق، تُعاد المشاهدة من نفس اللحظة، ثم تتوقف مع حفظ الموضع إن تكرر ذلك.
  - إن تعطلت صفحة رِواق تُحمَّل من جديد.
  - إن طال تعليقها يسألك رِواق: انتظر أو أعد تحميل الواجهة.
- **الفصول** (#163): أُزيل شريط أسماء الفصول تحت شريط التقديم وبقيت فواصلها عليه. عند المرور على الشريط يظهر اسم الفصل يمين الوقت تحت المعاينة. واسم الفصل الحالي زر يفتح قائمة الفصول بوقت بدايتها، والحالي مميَّز، وتعمل بلوحة المفاتيح.
- **الزجاج** (#158):
  - حافة علوية يلمسها الضوء وأسفل أغمق كسماكة الزجاج؛
  - حافة لامعة للقوائم والنوافذ؛
  - حالات واحدة لكل أزرار شريط المشغل؛
  - سطح واحد لقوائم المشغل الثلاث.
- **«الاستجابة بعد التصغير»** في التشخيص الكامل، محفوظة في الذاكرة على جهازك فقط. سياسة الخصوصية 1.4 تذكرها، ولا يُرسل شيء جديد.

### English

- **After a minimise** (#162): the player controls are a transparent window Riwaq owns. Windows hides it with a minimised Riwaq and shows it again by itself on restore. When a viewing ended while Riwaq was minimised, it came back over a page with no viewing and took every click. Now it is closed in that case, and the windows are checked again after a restore, a wake and an unlock, without taking focus from any other app.
- **Recovery** (#162):
  - if MPV's window stops responding while it holds Riwaq's clicks, the viewing restarts from the same moment, and stops with the position kept if it happens again;
  - if Riwaq's page crashes it reloads;
  - if it hangs for long, Riwaq asks: wait, or reload the interface.
- **Chapters** (#163): the strip of chapter names under the timeline is gone; the dividers on the timeline stay. Hovering the timeline shows the chapter's name right of the time, under the preview. The current chapter's name is a button that opens every chapter with its start time, the current one marked, with full keyboard support.
- **Glass** (#158):
  - a top edge that catches the light and a darker foot, like a slab's thickness;
  - a bright rim on menus and dialogs;
  - one set of states for every player bar control;
  - one surface for the player's three menus.
- **"Responsiveness after minimising"** in the full diagnostic, kept in memory on your computer only. Privacy policy 1.4 says so; nothing new is sent.

### حدود معروفة · Known limits

- إصدار تجريبي. تجمّد التصغير لم يُعَد إنتاجه، وسببه وُجد بالتحليل؛ ولم يُشغَّل الإصلاح على ويندوز بعد. يبقى البلاغ مفتوحًا حتى يؤكده المُبلِّغ.
- لم تُختبر الفصول في المشغّل الأصلي مع MPV على ويندوز: اختُبرت في Chromium.
- لم يُقَس الزجاج على بطاقة رسومات ويندوز: القياسات من Chromium على لينكس.
- لا HDR أو Dolby Vision أو RTX حقيقي، ولا شاشات متعددة بدقات مختلفة، ولا قارئات شاشة، ولا حسابات خدمات حقيقية.
- الملفات غير موقّعة بشهادة ناشر ويندوز، فقد يظهر تنبيه SmartScreen.

- Beta. The minimise freeze was not reproduced; its cause was found by analysis, and the fix has not run on Windows yet. The issue stays open until the reporter confirms.
- Chapters were tested in Chromium, not in the native player with MPV on Windows.
- The glass was not measured on a Windows GPU: the measurements come from Chromium on Linux.
- Real HDR, Dolby Vision and RTX output, mixed-DPI multi-monitor setups, screen readers and real provider accounts are not certified.
- The files carry no Windows Authenticode publisher signature, so SmartScreen may warn.

### التحقق · Verification

التفاصيل وحدودها في [VERIFICATION.md](https://github.com/ABADIOSA/riwaq/blob/main/VERIFICATION.md):
- [docs/ISSUE-162-MINIMIZE-FREEZE.md](https://github.com/ABADIOSA/riwaq/blob/main/docs/ISSUE-162-MINIMIZE-FREEZE.md)
- [docs/ISSUE-163-CHAPTERS.md](https://github.com/ABADIOSA/riwaq/blob/main/docs/ISSUE-163-CHAPTERS.md)
- [docs/GLASS-MATERIAL-0.58.md](https://github.com/ABADIOSA/riwaq/blob/main/docs/GLASS-MATERIAL-0.58.md)

ليس إصدار Stable.

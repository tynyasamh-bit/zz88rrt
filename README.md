# زقرت Z8RT — موقع البورتفوليو

موقع ثابت بصفحة واحدة: HTML + CSS + JavaScript عادي، بدون framework وبدون build.

## التشغيل محليًا
افتح `index.html` مباشرة، أو شغّل أي سيرفر ثابت في هذا المجلد (الشخصية المتحركة في الهيدر تحتاج سيرفر؛ من `file://` تطلع صورة ثابتة).

## الرفع على Vercel
1. في Vercel: **Add New → Project** واختر هذا الريبو.
2. **Framework Preset:** `Other` — اترك Build Command و Output Directory فاضية، و Root Directory هو جذر الريبو.
3. **Deploy.** كل `git push` على الفرع الرئيسي ينشر تلقائيًا.

إعدادات الكاش والهيدرز في `vercel.json`.

## الملفات
- `index.html` الصفحة
- `css/style.css` و `js/main.js`
- `content/site-content.json` مصدر النصوص والروابط
- `assets/` الشعارات والصور والفيديوهات

## باقي
- بعد ما يكون عندك الدومين: حدّث `https://z8rt.example` في `robots.txt` و `sitemap.xml`، وأضف `og:url` ورابط صورة كامل في وسوم المشاركة.
- فيديو برغي 4K (~34MB): الأفضل نسخة 1080p.

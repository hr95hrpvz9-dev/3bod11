# 3bod Ultimate

منصة لإدارة ونشر وحماية مشاريع Luau / Roblox — قيد البناء على مراحل.

## الحالة الحالية (المرحلة ١)

تم بناء الأساس فقط، فعلياً ومختبراً جزئياً:

- تسجيل حساب / تسجيل دخول / تسجيل خروج.
- جلسات محمية عبر كوكي HttpOnly + Secure + SameSite=Lax (التوكن نفسه لا يُخزَّن في القاعدة، فقط hash منه).
- كلمات المرور مشفّرة بـ PBKDF2 (150,000 iteration) + salt عشوائي لكل مستخدم — لا تُخزَّن كنص صريح أبداً.
- لوحة تحكم أولية (Overview فقط). بقية الأقسام (مشاريع، سورسات، محرك حماية، تراخيص...) غير مبنية بعد، وروابطها بالواجهة معطّلة عمداً (href="#") حتى لا تبدو كأنها تعمل.
- محرك الحماية (Rust) خارج النطاق حالياً — قرار صاحب المشروع.

## البنية

```
src/
  index.js        نقطة دخول الـ Worker
  router.js       توجيه: مسارات /api مقابل تمرير الباقي لملفات public الثابتة
  lib/
    crypto.js     تشفير كلمات المرور (PBKDF2) + sha256 للجلسات
    db.js         توليد معرّفات عشوائية
    response.js   مساعدات استجابة JSON
    session.js    إنشاء/تحقق/إنهاء الجلسة + كوكيز
  modules/
    auth.js       تسجيل / دخول / خروج / جلب المستخدم الحالي
migrations/
  0001_init.sql   جداول users و sessions (D1 / SQLite)
public/           الواجهة: HTML + CSS عادي بدون أي framework، RTL بالكامل
```

## ما تم التحقق منه فعلياً في هذه البيئة

- فحص صياغة كل ملفات JavaScript (`node --check`) — بدون أخطاء.
- تنفيذ ملف الـ migration فعلياً على قاعدة SQLite مؤقتة — الجداول تُنشأ بدون أخطاء.

## لم يُختبر بعد (يحتاج بيئة Cloudflare حقيقية)

- التشغيل الفعلي داخل Workers runtime (`wrangler dev` / النشر الحقيقي).
- دعم PBKDF2 عبر Web Crypto API ضمن بيئة Workers تحديداً (مدعوم حسب توثيق Cloudflare، لكن لم يُختبر هنا مباشرة).

## قبل النشر الفعلي (خطوات لاحقة، لم تُنفَّذ)

1. إنشاء قاعدة D1 حقيقية من لوحة Cloudflare، واستبدال `database_id` في `wrangler.toml`.
2. تنفيذ الـ migration على القاعدة الحقيقية:
   `wrangler d1 execute bod_ultimate_db --remote --file=./migrations/0001_init.sql`
3. ربط GitHub Actions بأسرار Cloudflare (API Token + Account ID) لنشر تلقائي بدون أي حاجة لـ Terminal — هذه هي المرحلة القادمة.

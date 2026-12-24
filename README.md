# كافيه البن — المرحلة الأولى

## المتطلبات
Node.js 22 أو أحدث، و pnpm (`npm i -g pnpm`)، و PostgreSQL مثبت محلياً (بدون Docker).

## التشغيل خطوة بخطوة
1. ثبّت PostgreSQL من postgresql.org واحفظ كلمة مرور المستخدم postgres.
2. انسخ `apps/api/.env.example` إلى `apps/api/.env` وضع كلمة المرور.
3. انسخ `apps/web/.env.example` إلى `apps/web/.env.local`.
4. `pnpm install`
5. `pnpm db:setup` (ينشئ قاعدة البيانات والجداول والبيانات الأولية)
6. `pnpm dev` ثم افتح http://localhost:3000

للتأكد من الخادم: http://localhost:4000/api/menu

## المراحل القادمة
2) المصادقة والصلاحيات  3) السلة والطلبات  4) الحجز وباقي الصفحات  5) لوحة التحكم  6) الاختبارات والنشر

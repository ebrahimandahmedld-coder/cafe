# الاختبار والنشر بدون Docker

## الاختبارات
    pnpm --filter api test        # وحدة
    pnpm --filter api test:e2e    # تحتاج PostgreSQL (استخدم قاعدة اختبار منفصلة)

## النشر على خادم Ubuntu
1. ثبّت Node.js 22 و PostgreSQL و Caddy، ثم `npm i -g pnpm pm2`.
2. اضبط `apps/api/.env`: ‏`NODE_ENV=production`، و`WEB_ORIGIN=https://example.com`، وسر JWT قوي، وكلمة مرور قوية للقاعدة.
3. اضبط `apps/web/.env.local`: ‏`API_URL=http://127.0.0.1:4000/api` و`NEXT_PUBLIC_API_URL=https://example.com/api`.
4. نفّذ:

        pnpm install
        pnpm --filter api exec prisma migrate deploy
        pnpm --filter api exec prisma generate
        pnpm -r build
        pm2 start "pnpm start" --name api --cwd apps/api
        pm2 start "pnpm start" --name web --cwd apps/web
        pm2 save && pm2 startup

ملاحظة: ارفع مجلد `apps/api/prisma/migrations` الذي أنشأه `db:setup` على جهازك.

5. ملف `/etc/caddy/Caddyfile` (شهادة HTTPS تلقائية):

        example.com {
          handle /api/* {
            reverse_proxy 127.0.0.1:4000
          }
          handle {
            reverse_proxy 127.0.0.1:3000
          }
        }

## قبل الإطلاق
- جدار حماية يسمح بالمنافذ 22 و80 و443 فقط.
- نسخ احتياطي يومي بـ `pg_dump`، وتجربة استعادته.
- `pnpm audit` دورياً.
- ناقص أمنياً: استعادة كلمة المرور، وتنظيف الجلسات المنتهية، وسجل تدقيق دائم، وCSP صارمة للسكربتات.

انسخ مجلد `apps/api/uploads` احتياطياً مع القاعدة، واضبط `SMTP_URL` لإرسال بريد الاستعادة.

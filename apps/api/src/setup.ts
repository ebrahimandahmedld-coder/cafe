import { INestApplication } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

/** إعدادات الأمان المشتركة بين التشغيل والاختبارات. المدخلات: التطبيق. */
export function setup(app: INestApplication): void {
  // خلف Reverse Proxy: نقرأ IP الزائر الحقيقي حتى يعمل حد الطلبات لكل زائر
  app.getHttpAdapter().getInstance().set('trust proxy', 'loopback');
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({ origin: process.env.WEB_ORIGIN, methods: ['GET', 'POST', 'PATCH', 'DELETE'], credentials: true });
  app.setGlobalPrefix('api');
  (app as NestExpressApplication).useStaticAssets('uploads', {
    prefix: '/api/uploads/',
    setHeaders: (res) => res.setHeader('Cross-Origin-Resource-Policy', 'same-site'),
  });
  app.enableShutdownHooks();
}

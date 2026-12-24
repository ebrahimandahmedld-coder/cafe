import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { setup } from './setup';

/** يشغّل الخادم. الأخطاء: يتوقف إذا نقص متغير إلزامي أو كان السر قصيراً. */
async function bootstrap(): Promise<void> {
  const { DATABASE_URL, WEB_ORIGIN, JWT_SECRET = '', PORT = '4000' } = process.env;
  if (!DATABASE_URL || !WEB_ORIGIN || JWT_SECRET.length < 32) throw new Error('Check DATABASE_URL, WEB_ORIGIN, JWT_SECRET');
  const app = await NestFactory.create(AppModule);
  setup(app);
  await app.listen(Number(PORT), process.env.NODE_ENV === 'production' ? '127.0.0.1' : '::');
}
bootstrap();

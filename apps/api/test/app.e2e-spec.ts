import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma.service';
import { setup } from '../src/setup';

/** اختبارات متكاملة على قاعدة بيانات حقيقية (استخدم قاعدة اختبار). */
describe('API', () => {
  let app: INestApplication;
  const email = `e2e-${Date.now()}@test.local`;
  const origin = process.env.WEB_ORIGIN as string;

  beforeAll(async () => {
    app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    setup(app);
    await app.init();
  });
  afterAll(async () => {
    await app.get(PrismaService).user.deleteMany({ where: { email } });
    await app.close();
  });

  it('المنيو متاح للجميع', () => request(app.getHttpServer()).get('/api/menu').expect(200));
  it('لوحة التحكم تتطلب دخولاً', () => request(app.getHttpServer()).get('/api/admin/overview').expect(401));
  it('العميل لا يدخل لوحة التحكم، وإعادة استخدام التوكن مرفوضة', async () => {
    const http = app.getHttpServer();
    const res = await request(http).post('/api/auth/register').set('Origin', origin).send({ name: 'اختبار', email, password: 'a-long-password' }).expect(201);
    const cookies = res.get('Set-Cookie') as string[];
    await request(http).get('/api/admin/overview').set('Cookie', cookies).expect(403);
    await request(http).post('/api/auth/refresh').set('Origin', origin).set('Cookie', cookies).expect(200);
    await request(http).post('/api/auth/refresh').set('Origin', origin).set('Cookie', cookies).expect(401);
  });
});

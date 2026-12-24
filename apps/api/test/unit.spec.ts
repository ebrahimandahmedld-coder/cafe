import { Prisma } from '@prisma/client';
import { OriginGuard } from '../src/guards';
import { OrdersController } from '../src/orders.controller';

/** يبني سياق طلب وهمي للحارس. */
const context = (method: string, origin: string) => ({ switchToHttp: () => ({ getRequest: () => ({ method, headers: { origin } }) }) }) as never;

describe('OriginGuard', () => {
  beforeAll(() => { process.env.WEB_ORIGIN = 'http://localhost:3000'; });
  it('يسمح بأصل الموقع ويرفض غيره', () => {
    expect(new OriginGuard().canActivate(context('POST', 'http://localhost:3000'))).toBe(true);
    expect(() => new OriginGuard().canActivate(context('POST', 'https://evil.test'))).toThrow();
  });
});

describe('Orders', () => {
  it('يحسب الإجمالي من أسعار القاعدة', async () => {
    const tx = {
      order: { findUnique: async () => null, create: async (args: { data: unknown }) => args.data },
      product: { findMany: async () => [{ id: 1, price: new Prisma.Decimal(75), options: [{ id: 2, type: 'SIZE', name: 'كبير', priceDelta: new Prisma.Decimal(15) }] }] },
    };
    const db = { $transaction: (run: (t: typeof tx) => unknown) => run(tx) };
    const order = await new OrdersController(db as never).create(
      { key: '3f2b8c1e-9a4d-4e6b-8f1a-2c5d7e9b0a11', phone: '01012345678', address: 'شارع الاختبار رقم 1', items: [{ productId: 1, quantity: 2, optionIds: [2] }] },
      { user: { id: 'u1' } },
    );
    expect(String((order as { total: unknown }).total)).toBe('180');
  });
});

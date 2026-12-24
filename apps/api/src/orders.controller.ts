import { BadRequestException, Body, ConflictException, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { newOrder } from '@cafe/shared';
import { OrderStatus, Prisma } from '@prisma/client';
import { z } from 'zod';
import { AuthGuard, Roles } from './guards';
import { PrismaService } from './prisma.service';

const statusBody = z.strictObject({ status: z.nativeEnum(OrderStatus) });

/** الانتقالات المسموحة بين حالات الطلب. */
const next: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PREPARING', 'CANCELLED'],
  PREPARING: ['DELIVERING', 'CANCELLED'],
  DELIVERING: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};
const include = { items: { include: { product: { select: { name: true } } } } };
type AuthRequest = { user: { id: string } };

@Controller('orders')
@UseGuards(AuthGuard)
export class OrdersController {
  /** حقن خدمة قاعدة البيانات. */
  constructor(private readonly db: PrismaService) {}

  /**
   * POST /api/orders — ينشئ طلباً (الدفع عند الاستلام).
   * المخرجات: الطلب. الأخطاء: 400 لمدخلات غير صالحة أو منتج غير متاح.
   * الأمان: الأسعار من القاعدة فقط، ومفتاح Idempotency يمنع تكرار الطلب.
   */
  @Post()
  async create(@Body() body: unknown, @Req() req: AuthRequest) {
    const parsed = newOrder.safeParse(body);
    if (!parsed.success) throw new BadRequestException('تأكد من رقم الهاتف والعنوان ومحتوى السلة');
    const { key, phone, address, items } = parsed.data;
    const where = { userId_idempotencyKey: { userId: req.user.id, idempotencyKey: key } };
    try {
      return await this.db.$transaction(async (tx) => {
        const existing = await tx.order.findUnique({ where, include });
        if (existing) return existing;
        const products = await tx.product.findMany({ where: { id: { in: items.map((i) => i.productId) }, available: true }, include: { options: true } });
        if (products.length !== new Set(items.map((i) => i.productId)).size) throw new BadRequestException('أحد المنتجات لم يعد متاحاً');
        const lines = items.map(({ productId, quantity, optionIds }) => {
          const product = products.find((p) => p.id === productId)!;
          const chosen = product.options.filter((o) => optionIds.includes(o.id));
          const sizes = chosen.filter((o) => o.type === 'SIZE').length;
          if (chosen.length !== optionIds.length || (product.options.some((o) => o.type === 'SIZE') && sizes !== 1)) {
            throw new BadRequestException('خيارات المنتج غير صالحة، أعد إضافته للسلة');
          }
          const unitPrice = chosen.reduce((sum, o) => sum.add(o.priceDelta), product.price);
          return { productId, quantity, unitPrice, options: chosen.map((o) => o.name).join('، ') };
        });
        const total = lines.reduce((sum, l) => sum.add(l.unitPrice.mul(l.quantity)), new Prisma.Decimal(0));
        return tx.order.create({
          data: { userId: req.user.id, idempotencyKey: key, phone, address, total, items: { create: lines } },
          include,
        });
      });
    } catch (error) {
      // طلبان متزامنان بنفس المفتاح: نعيد الطلب الأول
      if ((error as { code?: string }).code === 'P2002') return this.db.order.findUnique({ where, include });
      throw error;
    }
  }

  /** GET /api/orders/mine — طلبات المستخدم الحالي فقط (منع IDOR). */
  @Get('mine')
  mine(@Req() req: AuthRequest) {
    return this.db.order.findMany({ where: { userId: req.user.id }, include, orderBy: { createdAt: 'desc' }, take: 50 });
  }

  /**
   * PATCH /api/orders/:id/status — للموظف والمدير.
   * الأخطاء: 400 لحالة غير صالحة، 409 لانتقال غير مسموح.
   */
  @Patch(':id/status')
  @Roles('STAFF', 'ADMIN')
  async setStatus(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const parsed = statusBody.safeParse(body);
    if (!parsed.success) throw new BadRequestException();
    const { status } = parsed.data;
    const from = (Object.keys(next) as OrderStatus[]).filter((s) => next[s].includes(status));
    const result = await this.db.order.updateMany({ where: { id, status: { in: from } }, data: { status } });
    if (!result.count) throw new ConflictException('لا يمكن تغيير الحالة');
    return { id, status };
  }
}

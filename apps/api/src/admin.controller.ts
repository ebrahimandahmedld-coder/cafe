import { BadRequestException, Body, ConflictException, Controller, Get, Logger, Param, ParseIntPipe, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard, Roles } from './guards';
import { PrismaService } from './prisma.service';

const price = z.number().positive().max(100000).multipleOf(0.01);
const newProduct = z.strictObject({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(2).max(300),
  price,
  categoryId: z.number().int().positive(),
});
const editProduct = z.strictObject({ price: price.optional(), available: z.boolean().optional() });
const roleBody = z.strictObject({ role: z.enum(['ADMIN', 'STAFF', 'CUSTOMER']) });
type AuthRequest = { user: { id: string } };

/** يتحقق من المدخلات. الأخطاء: 400. */
function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw new BadRequestException('بيانات غير صالحة');
  return result.data;
}

/** مسارات الإدارة: للموظف والمدير، وبعضها للمدير فقط. */
@Controller('admin')
@UseGuards(AuthGuard)
@Roles('ADMIN', 'STAFF')
export class AdminController {
  private readonly audit = new Logger('Audit');

  /** حقن خدمة قاعدة البيانات. */
  constructor(private readonly db: PrismaService) {}

  /** GET /api/admin/overview — إحصائيات وأحدث الطلبات والحجوزات. */
  @Get('overview')
  async overview() {
    const user = { select: { name: true } };
    const [count, sales, orders, reservations] = await Promise.all([
      this.db.order.count(),
      this.db.order.aggregate({ where: { status: 'COMPLETED' }, _sum: { total: true } }),
      this.db.order.findMany({ take: 50, orderBy: { createdAt: 'desc' }, include: { user, items: { include: { product: { select: { name: true } } } } } }),
      this.db.reservation.findMany({ take: 50, orderBy: [{ date: 'desc' }, { hour: 'desc' }], include: { user } }),
    ]);
    return { count, sales: sales._sum.total ?? 0, orders, reservations };
  }

  /** GET /api/admin/catalog — التصنيفات وكل المنتجات (المدير فقط). */
  @Get('catalog') @Roles('ADMIN')
  catalog() {
    return this.db.category.findMany({ orderBy: { position: 'asc' }, include: { products: { orderBy: { id: 'asc' }, include: { options: true } } } });
  }

  /** POST /api/admin/products — منتج جديد. الأخطاء: 400، 409 لاسم مكرر. */
  @Post('products') @Roles('ADMIN')
  async createProduct(@Body() body: unknown, @Req() req: AuthRequest) {
    const data = parse(newProduct, body);
    try {
      const product = await this.db.product.create({ data });
      this.audit.log(`user=${req.user.id} created product=${product.id}`);
      return product;
    } catch {
      throw new ConflictException('تعذر الإضافة، تأكد أن الاسم غير مكرر');
    }
  }

  /** PATCH /api/admin/products/:id — تعديل السعر أو الإتاحة (بدل الحذف). */
  @Patch('products/:id') @Roles('ADMIN')
  async updateProduct(@Param('id', ParseIntPipe) id: number, @Body() body: unknown, @Req() req: AuthRequest) {
    const data = parse(editProduct, body);
    await this.db.product.updateMany({ where: { id }, data });
    this.audit.log(`user=${req.user.id} updated product=${id}`);
    return { ok: true };
  }

  /** GET /api/admin/users — المستخدمون دون بصمات كلمات المرور. */
  @Get('users') @Roles('ADMIN')
  users() {
    return this.db.user.findMany({ take: 100, orderBy: { createdAt: 'desc' }, select: { id: true, name: true, email: true, role: true } });
  }

  /** PATCH /api/admin/users/:id/role — تغيير الدور. الأمان: لا يغير المدير دوره. */
  @Patch('users/:id/role') @Roles('ADMIN')
  async setRole(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @Req() req: AuthRequest) {
    const { role } = parse(roleBody, body);
    if (id === req.user.id) throw new BadRequestException('لا يمكنك تغيير دورك');
    await this.db.user.updateMany({ where: { id }, data: { role } });
    this.audit.log(`user=${req.user.id} set role=${role} for=${id}`);
    return { ok: true };
  }
}

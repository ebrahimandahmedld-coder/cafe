import { Controller, Get, NotFoundException, Param, ParseIntPipe } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PrismaService } from './prisma.service';

// حد أعلى: صفحات Next.js تجلب المنيو من عنوان السيرفر نفسه لكل الزوار
@Throttle({ default: { limit: 2000, ttl: 60_000 } })
@Controller('menu')
export class MenuController {
  /** يستقبل خدمة قاعدة البيانات عبر حقن التبعيات. */
  constructor(private readonly db: PrismaService) {}

  /**
   * GET /api/menu
   * المخرجات: التصنيفات مرتبة مع منتجاتها المتاحة فقط.
   * الأخطاء: 500 عند تعذر الاتصال (دون كشف تفاصيل)، 429 عند تجاوز الحد.
   * الأمان: قراءة عامة، وتُحدد الحقول صراحةً لمنع تسريب بيانات داخلية.
   */
  @Get()
  getMenu() {
    return this.db.category.findMany({
      orderBy: { position: 'asc' },
      select: {
        id: true,
        name: true,
        products: {
          where: { available: true },
          select: { id: true, name: true, description: true, price: true, image: true },
        },
      },
    });
  }

  /** GET /api/menu/:id — منتج متاح مع خياراته. الأخطاء: 404. */
  @Get(':id')
  async getProduct(@Param('id', ParseIntPipe) id: number) {
    const product = await this.db.product.findFirst({
      where: { id, available: true },
      select: { id: true, name: true, description: true, price: true, options: { select: { id: true, type: true, name: true, priceDelta: true }, orderBy: { id: 'asc' } } },
    });
    if (!product) throw new NotFoundException();
    return product;
  }
}

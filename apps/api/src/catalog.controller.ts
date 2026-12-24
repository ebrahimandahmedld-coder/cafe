import { BadRequestException, Body, Controller, Delete, Param, ParseIntPipe, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { z } from 'zod';
import { AuthGuard, Roles } from './guards';
import { PrismaService } from './prisma.service';

const category = z.strictObject({ name: z.string().trim().min(2).max(50) });
const option = z.strictObject({ type: z.enum(['SIZE', 'EXTRA']), name: z.string().trim().min(1).max(50), priceDelta: z.number().min(0).max(1000) });

/** يحدد نوع الصورة من محتواها الفعلي لا من اسمها. المخرجات: الامتداد أو null. */
export function imageType(b: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

/** إدارة التصنيفات والخيارات والصور (المدير فقط). */
@Controller('admin')
@UseGuards(AuthGuard)
@Roles('ADMIN')
export class CatalogController {
  /** حقن قاعدة البيانات. */
  constructor(private readonly db: PrismaService) {}

  /** POST /api/admin/categories — تصنيف جديد. الأخطاء: 400. */
  @Post('categories')
  addCategory(@Body() body: unknown) {
    const parsed = category.safeParse(body);
    if (!parsed.success) throw new BadRequestException('اسم غير صالح');
    return this.db.category.upsert({ where: { name: parsed.data.name }, update: {}, create: { ...parsed.data, position: 100 } });
  }

  /** POST /api/admin/products/:id/options — حجم أو إضافة. الأخطاء: 400. */
  @Post('products/:id/options')
  addOption(@Param('id', ParseIntPipe) productId: number, @Body() body: unknown) {
    const parsed = option.safeParse(body);
    if (!parsed.success) throw new BadRequestException('خيار غير صالح');
    const { name, type, priceDelta } = parsed.data;
    return this.db.productOption.upsert({ where: { productId_name: { productId, name } }, update: { type, priceDelta }, create: { productId, name, type, priceDelta } });
  }

  /** DELETE /api/admin/options/:id — يحذف خياراً. */
  @Delete('options/:id')
  async removeOption(@Param('id', ParseIntPipe) id: number) {
    await this.db.productOption.deleteMany({ where: { id } });
    return { ok: true };
  }

  /** POST /api/admin/products/:id/image — حتى 2MB، باسم عشوائي. الأخطاء: 400، 413. */
  @Post('products/:id/image')
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 2 * 1024 * 1024, files: 1 } }))
  async upload(@Param('id', ParseIntPipe) id: number, @UploadedFile() file?: Express.Multer.File) {
    const ext = file && imageType(file.buffer);
    if (!file || !ext) throw new BadRequestException('ارفع صورة JPG أو PNG أو WEBP');
    const image = `${randomUUID()}.${ext}`;
    await mkdir('uploads', { recursive: true });
    await writeFile(`uploads/${image}`, file.buffer);
    await this.db.product.update({ where: { id }, data: { image } });
    return { image };
  }
}

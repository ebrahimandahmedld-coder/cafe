import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();
const menu: Record<string, [string, string, number][]> = {
  'قهوة ساخنة': [['إسبريسو', 'جرعة مركزة بقوام كثيف', 45], ['فلات وايت', 'إسبريسو مزدوج مع حليب مخملي', 75]],
  'مشروبات باردة': [['كولد برو', 'منقوع على البارد 18 ساعة', 80], ['آيس لاتيه', 'إسبريسو وحليب وثلج', 78]],
  'حلويات': [['تشيز كيك', 'مخبوزة يومياً', 95], ['كرواسون زبدة', 'طبقات هشة', 55]],
};

/** يملأ قاعدة البيانات ببيانات أولية. آمن عند تكرار التشغيل (upsert). */
async function main(): Promise<void> {
  for (const [position, [name, items]] of Object.entries(menu).entries()) {
    const category = await db.category.upsert({ where: { name }, update: {}, create: { name, position } });
    for (const [n, description, price] of items) {
      await db.product.upsert({ where: { name: n }, update: {}, create: { name: n, description, price, categoryId: category.id } });
    }
  }
  const drinks = await db.product.findMany({ where: { category: { name: { in: ['قهوة ساخنة', 'مشروبات باردة'] } } } });
  for (const { id: productId } of drinks) {
    for (const [name, type, priceDelta] of [['وسط', 'SIZE', 0], ['كبير', 'SIZE', 15], ['شوت إضافي', 'EXTRA', 20]] as const) {
      await db.productOption.upsert({ where: { productId_name: { productId, name } }, update: {}, create: { productId, name, type, priceDelta } });
    }
  }
}
main().finally(() => db.$disconnect());

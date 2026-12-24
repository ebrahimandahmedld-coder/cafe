import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/** خدمة الاتصال بقاعدة البيانات (نسخة واحدة للتطبيق كله). */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  /** تغلق الاتصال عند إيقاف التطبيق. المخرجات: Promise فارغ. */
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}

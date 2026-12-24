import { BadRequestException, Body, ConflictException, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { reservation as schema } from '@cafe/shared';
import { AuthGuard } from './guards';
import { PrismaService } from './prisma.service';

const SEATS = 40;
type AuthRequest = { user: { id: string } };

/** يعيد الوقت بتوقيت القاهرة بصيغة "YYYY-MM-DD HH" للمقارنة. */
const cairo = (d: Date): string =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).format(d);

@Controller('reservations')
@UseGuards(AuthGuard)
export class ReservationsController {
  /** حقن خدمة قاعدة البيانات. */
  constructor(private readonly db: PrismaService) {}

  /**
   * POST /api/reservations — حجز لمدة ساعة.
   * الأخطاء: 400 لموعد غير صالح، 409 لاكتمال المقاعد أو تكرار الحجز.
   * الأمان: معاملة Serializable تمنع تجاوز السعة عند الطلبات المتزامنة.
   */
  @Post()
  async create(@Body() body: unknown, @Req() req: AuthRequest) {
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new BadRequestException('بيانات الحجز غير صالحة');
    const { date, hour, guests } = parsed.data;
    const slot = `${date} ${String(hour).padStart(2, '0')}`;
    if (slot <= cairo(new Date()) || slot > cairo(new Date(Date.now() + 30 * 864e5))) {
      throw new BadRequestException('اختر موعداً قادماً خلال 30 يوماً');
    }
    try {
      return await this.db.$transaction(async (tx) => {
        const taken = await tx.reservation.aggregate({ where: { date, hour }, _sum: { guests: true } });
        if ((taken._sum.guests ?? 0) + guests > SEATS) throw new ConflictException('الموعد مكتمل');
        return tx.reservation.create({ data: { userId: req.user.id, date, hour, guests } });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'P2002') throw new ConflictException('لديك حجز في هذا الموعد');
      if (code === 'P2034') throw new ConflictException('ازدحام على الموعد، حاول مرة أخرى');
      throw error;
    }
  }

  /** GET /api/reservations/mine — حجوزات المستخدم فقط. */
  @Get('mine')
  mine(@Req() req: AuthRequest) {
    return this.db.reservation.findMany({ where: { userId: req.user.id }, orderBy: [{ date: 'desc' }, { hour: 'desc' }], take: 20 });
  }

  /** DELETE /api/reservations/:id — يلغي حجز صاحبه فقط (منع IDOR). */
  @Delete(':id')
  async cancel(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    await this.db.reservation.deleteMany({ where: { id, userId: req.user.id } });
    return { ok: true };
  }
}

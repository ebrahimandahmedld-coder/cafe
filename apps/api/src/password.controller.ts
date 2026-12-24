import { BadRequestException, Body, Controller, HttpCode, Logger, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { createTransport } from 'nodemailer';
import { z } from 'zod';
import { PrismaService } from './prisma.service';

const forgot = z.strictObject({ email: z.string().trim().toLowerCase().email() });
const reset = z.strictObject({ token: z.string().min(20).max(100), password: z.string().min(10).max(128) });
/** بصمة التوكن؛ لا يُخزن التوكن نفسه. */
const sha256 = (v: string): string => createHash('sha256').update(v).digest('hex');

@Controller('password')
@Throttle({ default: { limit: 3, ttl: 60_000 } })
export class PasswordController {
  private readonly log = new Logger('Password');

  /** حقن قاعدة البيانات. */
  constructor(private readonly db: PrismaService) {}

  /**
   * POST /api/password/forgot — يرسل رابطاً صالحاً 30 دقيقة.
   * الأمان: نفس الرد سواء وُجد الحساب أم لا.
   */
  @Post('forgot') @HttpCode(200)
  async forgot(@Body() body: unknown) {
    const parsed = forgot.safeParse(body);
    if (!parsed.success) throw new BadRequestException('بريد غير صالح');
    const user = await this.db.user.findUnique({ where: { email: parsed.data.email } });
    if (user) {
      const token = randomBytes(32).toString('base64url');
      await this.db.passwordReset.deleteMany({ where: { userId: user.id } });
      await this.db.passwordReset.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 30 * 60_000) } });
      // لا ننتظر الإرسال حتى لا يكشف زمن الرد وجود الحساب
      void this.send(user.email, `${process.env.WEB_ORIGIN}/reset#${token}`).catch(() => this.log.error('Email failed'));
    }
    return { ok: true };
  }

  /** POST /api/password/reset — يغير كلمة المرور ويلغي كل الجلسات. الأخطاء: 400. */
  @Post('reset') @HttpCode(200)
  async reset(@Body() body: unknown) {
    const parsed = reset.safeParse(body);
    if (!parsed.success) throw new BadRequestException('كلمة المرور 10 أحرف على الأقل');
    const passwordHash = await argon2.hash(parsed.data.password, { type: argon2.argon2id });
    await this.db.$transaction(async (tx) => {
      const row = await tx.passwordReset.findUnique({ where: { tokenHash: sha256(parsed.data.token) } });
      const claimed = row && (await tx.passwordReset.deleteMany({ where: { tokenHash: row.tokenHash, expiresAt: { gt: new Date() } } }));
      if (!row || !claimed?.count) throw new BadRequestException('الرابط غير صالح أو منتهي');
      await tx.user.update({ where: { id: row.userId }, data: { passwordHash } });
      await tx.session.deleteMany({ where: { userId: row.userId } });
    });
    return { ok: true };
  }

  /** يرسل البريد. بدون SMTP_URL يطبع الرابط في التطوير فقط. */
  private async send(to: string, link: string): Promise<void> {
    if (process.env.SMTP_URL) {
      await createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM, to, subject: 'استعادة كلمة المرور', text: link });
    } else if (process.env.NODE_ENV !== 'production') this.log.warn(`Reset link: ${link}`);
  }
}

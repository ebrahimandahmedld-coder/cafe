import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { PrismaService } from './prisma.service';

/** يحسب بصمة SHA-256 للتوكن؛ لا يُخزن التوكن نفسه في القاعدة. */
const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');

@Injectable()
export class AuthService {
  private readonly dummyHash = argon2.hash('dummy-password');

  /** حقن قاعدة البيانات وخدمة JWT. */
  constructor(private readonly db: PrismaService, private readonly jwt: JwtService) {}

  /**
   * ينشئ حساب عميل. الدور لا يُقبل من المستخدم أبداً.
   * المخرجات: توكنات الجلسة. الأخطاء: 409 إذا كان البريد مستخدماً.
   */
  async register(name: string, email: string, password: string) {
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    try {
      const user = await this.db.user.create({ data: { name, email, passwordHash } });
      return this.issue(user.id, randomUUID());
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') throw new ConflictException('تعذر استخدام هذا البريد');
      throw error;
    }
  }

  /**
   * يتحقق من بيانات الدخول. المخرجات: توكنات. الأخطاء: 401 برسالة موحدة.
   * الأمان: يتحقق من بصمة وهمية عند غياب المستخدم لتقليل كشف الحسابات بالتوقيت.
   */
  async login(email: string, password: string) {
    const user = await this.db.user.findUnique({ where: { email } });
    const valid = await argon2.verify(user?.passwordHash ?? (await this.dummyHash), password);
    if (!user || !valid) throw new UnauthorizedException('البريد أو كلمة المرور غير صحيحة');
    return this.issue(user.id, randomUUID());
  }

  /**
   * يدوّر Refresh Token. المدخلات: التوكن الحالي. الأخطاء: 401.
   * الأمان: إعادة استخدام توكن قديم تلغي كل جلسات العائلة.
   */
  async refresh(token = '') {
    const session = await this.db.session.findUnique({ where: { tokenHash: sha256(token) } });
    if (!session || session.expiresAt < new Date()) throw new UnauthorizedException();
    const claimed = await this.db.session.updateMany({ where: { id: session.id, usedAt: null }, data: { usedAt: new Date() } });
    if (claimed.count === 0) {
      await this.db.session.deleteMany({ where: { family: session.family } });
      throw new UnauthorizedException();
    }
    return this.issue(session.userId, session.family);
  }

  /** يلغي جلسة الجهاز الحالي. المدخلات: Refresh Token (اختياري). */
  async logout(token = ''): Promise<void> {
    const session = await this.db.session.findUnique({ where: { tokenHash: sha256(token) } });
    if (session) await this.db.session.deleteMany({ where: { family: session.family } });
  }

  /** يصدر Access Token (15 دقيقة) و Refresh Token (7 أيام) ويخزن بصمته. */
  private async issue(userId: string, family: string) {
    const refresh = randomBytes(48).toString('base64url');
    await this.db.session.create({
      data: { userId, family, tokenHash: sha256(refresh), expiresAt: new Date(Date.now() + 7 * 864e5) },
    });
    return { access: await this.jwt.signAsync({ sub: userId }), refresh };
  }
}

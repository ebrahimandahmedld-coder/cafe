import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { PrismaService } from './prisma.service';

/** يحدد الأدوار المسموحة لمسار. مثال: @Roles('ADMIN') */
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);

/** حماية CSRF: يرفض طلبات التعديل القادمة من أصل غير أصل الموقع. */
@Injectable()
export class OriginGuard implements CanActivate {
  /** المخرجات: true عند السماح. الأخطاء: 403. */
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.headers.origin === process.env.WEB_ORIGIN) return true;
    throw new ForbiddenException();
  }
}

/** يتحقق من تسجيل الدخول والدور. */
@Injectable()
export class AuthGuard implements CanActivate {
  /** حقن التبعيات. */
  constructor(private readonly jwt: JwtService, private readonly db: PrismaService, private readonly reflector: Reflector) {}

  /**
   * يقرأ الكوكي ويجلب المستخدم من القاعدة (ليسري تغيير الدور فوراً).
   * الأخطاء: 401 لغير المسجل، 403 لدور غير مسموح.
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    let id: string;
    try {
      id = (await this.jwt.verifyAsync<{ sub: string }>(req.cookies?.access)).sub;
    } catch {
      throw new UnauthorizedException();
    }
    const user = await this.db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true } });
    if (!user) throw new UnauthorizedException();
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', [context.getHandler(), context.getClass()]);
    if (roles && !roles.includes(user.role)) throw new ForbiddenException();
    req.user = user;
    return true;
  }
}

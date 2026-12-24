import { BadRequestException, Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CookieOptions, Request, Response } from 'express';
import { credentials, registration } from '@cafe/shared';
import { z } from 'zod';
import { AuthService } from './auth.service';
import { AuthGuard } from './guards';

/** يتحقق من المدخلات ويرفض الحقول الزائدة. الأخطاء: 400. */
function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw new BadRequestException('بيانات غير صالحة');
  return result.data;
}

/** إعدادات الكوكي الآمنة. المدخلات: العمر بالمللي ثانية والمسار. */
const cookie = (maxAge: number, path: string): CookieOptions => ({
  httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge, path,
});

/** يضع توكني الجلسة في كوكيز لا يصل إليها JavaScript. */
function setCookies(res: Response, tokens: { access: string; refresh: string }) {
  res.cookie('access', tokens.access, cookie(15 * 60_000, '/api'));
  res.cookie('refresh', tokens.refresh, cookie(7 * 864e5, '/api/auth'));
  return { ok: true };
}

@Controller('auth')
export class AuthController {
  /** حقن خدمة المصادقة. */
  constructor(private readonly auth: AuthService) {}

  /** POST /api/auth/register — حساب جديد (5 محاولات بالدقيقة). */
  @Post('register') @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async register(@Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    const data = parse(registration, body);
    return setCookies(res, await this.auth.register(data.name, data.email, data.password));
  }

  /** POST /api/auth/login — دخول (5 محاولات بالدقيقة ضد التخمين). */
  @Post('login') @HttpCode(200) @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async login(@Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    const data = parse(credentials, body);
    return setCookies(res, await this.auth.login(data.email, data.password));
  }

  /** POST /api/auth/refresh — تجديد الجلسة. */
  @Post('refresh') @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return setCookies(res, await this.auth.refresh(req.cookies?.refresh));
  }

  /** POST /api/auth/logout — خروج ومسح الكوكيز. */
  @Post('logout') @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.refresh);
    res.clearCookie('access', { path: '/api' });
    res.clearCookie('refresh', { path: '/api/auth' });
  }

  /** GET /api/auth/me — بيانات المستخدم الحالي دون كلمة المرور. */
  @Get('me') @UseGuards(AuthGuard)
  me(@Req() req: Request & { user: unknown }) {
    return req.user;
  }
}

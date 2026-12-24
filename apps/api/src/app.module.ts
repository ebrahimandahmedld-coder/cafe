import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthGuard, OriginGuard } from './guards';
import { OrdersController } from './orders.controller';
import { ReservationsController } from './reservations.controller';
import { AdminController } from './admin.controller';
import { CatalogController } from './catalog.controller';
import { PasswordController } from './password.controller';
import { MenuController } from './menu.controller';
import { PrismaService } from './prisma.service';

/** الوحدة الرئيسية: تسجل المتحكمات وتفرض حد 100 طلب في الدقيقة. */
@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    JwtModule.register({ secret: process.env.JWT_SECRET, signOptions: { expiresIn: '15m' } })],
  controllers: [MenuController, AuthController, OrdersController, ReservationsController, AdminController, CatalogController, PasswordController],
  providers: [PrismaService, AuthService, AuthGuard, { provide: APP_GUARD, useClass: OriginGuard }, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { BookingsModule } from './bookings/bookings.module';
import { ChildrenModule } from './children/children.module';
import { HealthModule } from './health/health.module';
import { LessonPackagesModule } from './lesson-packages/lesson-packages.module';
import { PrismaModule } from './prisma/prisma.module';
import { SessionsModule } from './sessions/sessions.module';

@Module({
  imports: [
    PrismaModule,
    HealthModule,
    AuthModule,
    ChildrenModule,
    LessonPackagesModule,
    SessionsModule,
    BookingsModule,
  ],
})
export class AppModule {}

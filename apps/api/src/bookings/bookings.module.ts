import { Module } from '@nestjs/common';
import { ChildrenModule } from '../children/children.module';
import { LessonPackagesModule } from '../lesson-packages/lesson-packages.module';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';

@Module({
  imports: [ChildrenModule, LessonPackagesModule],
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}

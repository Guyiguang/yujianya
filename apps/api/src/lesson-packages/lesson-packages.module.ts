import { Module } from '@nestjs/common';
import { ChildrenModule } from '../children/children.module';
import { LessonPackagesController } from './lesson-packages.controller';
import { LessonPackagesService } from './lesson-packages.service';

@Module({
  imports: [ChildrenModule],
  controllers: [LessonPackagesController],
  providers: [LessonPackagesService],
  exports: [LessonPackagesService],
})
export class LessonPackagesModule {}

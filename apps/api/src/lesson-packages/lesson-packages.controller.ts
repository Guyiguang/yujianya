import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { CreateLessonPackageDto } from './dto/create-lesson-package.dto';
import { LessonPackagesService } from './lesson-packages.service';

@ApiTags('lesson-packages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('lesson-packages')
export class LessonPackagesController {
  constructor(private readonly lessonPackagesService: LessonPackagesService) {}

  @Post()
  @ApiOperation({ summary: '购买课时包（写入流水 PURCHASE）' })
  create(
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateLessonPackageDto,
  ) {
    return this.lessonPackagesService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: '我的课时包列表' })
  findAll(@CurrentUser('sub') userId: string) {
    return this.lessonPackagesService.findAllForUser(userId);
  }
}

import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ChildrenService } from './children.service';
import { CreateChildDto } from './dto/create-child.dto';

@ApiTags('children')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('children')
export class ChildrenController {
  constructor(private readonly childrenService: ChildrenService) {}

  @Post()
  @ApiOperation({ summary: '添加孩子' })
  create(
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateChildDto,
  ) {
    return this.childrenService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: '我的孩子列表' })
  findAll(@CurrentUser('sub') userId: string) {
    return this.childrenService.findAllForUser(userId);
  }
}

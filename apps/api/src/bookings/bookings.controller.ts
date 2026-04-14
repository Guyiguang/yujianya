import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@ApiTags('bookings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @ApiOperation({ summary: '预约课节（不占扣课时，核销时扣）' })
  create(
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingsService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: '我的预约列表' })
  findAll(@CurrentUser('sub') userId: string) {
    return this.bookingsService.findAllForUser(userId);
  }

  @Post(':id/complete')
  @ApiOperation({
    summary: '核销（扣 1 课时 + 写 CONSUME 流水，可选 Idempotency-Key）',
  })
  complete(
    @CurrentUser('sub') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.bookingsService.complete(userId, id, idempotencyKey);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: '取消预约（仅 PENDING）' })
  cancel(
    @CurrentUser('sub') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.bookingsService.cancel(userId, id);
  }
}

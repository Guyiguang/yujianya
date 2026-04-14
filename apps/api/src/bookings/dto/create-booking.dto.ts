import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateBookingDto {
  @ApiProperty()
  @IsUUID()
  sessionId!: string;

  @ApiProperty()
  @IsUUID()
  childId!: string;

  @ApiProperty({ description: '扣课时来源包' })
  @IsUUID()
  packageId!: string;
}

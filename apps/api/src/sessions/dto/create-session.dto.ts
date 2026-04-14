import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateSessionDto {
  @ApiProperty({ example: '感统课' })
  @IsString()
  @MaxLength(128)
  title!: string;

  @ApiProperty()
  @IsDateString()
  startsAt!: string;

  @ApiProperty()
  @IsDateString()
  endsAt!: string;

  @ApiProperty({ example: 8 })
  @IsInt()
  @Min(1)
  @Max(500)
  capacity!: number;

  @ApiProperty({ example: '李老师' })
  @IsString()
  @MaxLength(64)
  teacherName!: string;

  @ApiPropertyOptional({ example: 'A 教室' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  locationLabel?: string;
}

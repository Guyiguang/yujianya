import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateChildDto {
  @ApiProperty({ example: '小明' })
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  name!: string;

  @ApiPropertyOptional({ example: '2020-06-01' })
  @IsOptional()
  @IsDateString()
  birthDate?: string;
}

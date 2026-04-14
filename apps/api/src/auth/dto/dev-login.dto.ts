import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class DevLoginDto {
  @ApiProperty({ example: '13800138000' })
  @IsString()
  @Matches(/^1\d{10}$/, { message: '请输入 11 位中国大陆手机号' })
  phone!: string;
}

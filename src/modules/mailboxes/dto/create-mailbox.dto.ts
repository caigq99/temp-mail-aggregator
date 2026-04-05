import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CreateMailboxDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  provider?: string;
}

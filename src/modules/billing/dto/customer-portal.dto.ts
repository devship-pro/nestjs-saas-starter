import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CustomerPortalDto {
  @ApiProperty({ example: 'uuid-of-tenant' })
  @IsUUID()
  tenantId: string;
}

export class CustomerPortalResponseDto {
  @ApiProperty({ example: 'https://billing.stripe.com/session/...' })
  url: string;
}
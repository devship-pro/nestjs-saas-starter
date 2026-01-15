import { IsString, IsNotEmpty, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCheckoutDto {
  @ApiProperty({ example: 'price_1234567890', description: 'Stripe Price ID' })
  @IsString()
  @IsNotEmpty()
  priceId: string;

  @ApiProperty({ example: 'uuid-of-tenant', description: 'Tenant to subscribe' })
  @IsUUID()
  tenantId: string;
}
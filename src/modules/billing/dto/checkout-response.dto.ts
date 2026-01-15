import { ApiProperty } from '@nestjs/swagger';

export class CheckoutResponseDto {
  @ApiProperty({ example: 'https://checkout.stripe.com/...' })
  url: string;

  @ApiProperty({ example: 'cs_test_...' })
  sessionId: string;
}
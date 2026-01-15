import { Expose } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { SubscriptionStatus } from '../entities/subscription.entity';

export class SubscriptionResponseDto {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  tenantId: string;

  @Expose()
  @ApiProperty({ enum: SubscriptionStatus })
  status: SubscriptionStatus;

  @Expose()
  @ApiProperty()
  stripePriceId: string;

  @Expose()
  @ApiProperty()
  currentPeriodStart: Date;

  @Expose()
  @ApiProperty()
  currentPeriodEnd: Date;

  @Expose()
  @ApiProperty()
  cancelAtPeriodEnd: boolean;

  @Expose()
  @ApiProperty()
  createdAt: Date;
}
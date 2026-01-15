import { Expose } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { TenantStatus, SubscriptionPlan } from '../entities/tenant.entity';

export class TenantResponseDto {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  slug: string;

  @Expose()
  @ApiProperty()
  logo: string | null;

  @Expose()
  @ApiProperty({ enum: TenantStatus })
  status: TenantStatus;

  @Expose()
  @ApiProperty({ enum: SubscriptionPlan })
  plan: SubscriptionPlan;

  @Expose()
  @ApiProperty()
  ownerId: string;

  @Expose()
  @ApiProperty()
  trialEndsAt: Date | null;

  @Expose()
  @ApiProperty()
  createdAt: Date;
}
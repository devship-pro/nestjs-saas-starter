import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Subscription } from './entities/subscription.entity';
import { BillingController } from './controllers/billing.controller';
import { BillingService } from './services/billing.service';
import { StripeProvider } from './providers/stripe.provider';
import { LemonSqueezyProvider } from './providers/lemonsqueezy.provider';
import { TenantsModule } from '../tenants/tenants.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Subscription]),
    TenantsModule,
  ],
  controllers: [BillingController],
  providers: [BillingService, StripeProvider, LemonSqueezyProvider],
  exports: [BillingService],
})
export class BillingModule {}
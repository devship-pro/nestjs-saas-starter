import { Injectable, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PaymentProvider, PAYMENT_PROVIDER, CheckoutResult } from '../interfaces/payment-provider.interface';
import { Subscription } from '../entities/subscription.entity';
import { StripeProvider } from '../providers/stripe.provider';
import { LemonSqueezyProvider } from '../providers/lemonsqueezy.provider';

@Injectable()
export class BillingService {
  private provider: PaymentProvider;
  private providerName: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly stripeProvider: StripeProvider,
    private readonly lemonSqueezyProvider: LemonSqueezyProvider,
  ) {
    this.providerName = this.configService.get<string>('payment.defaultProvider', 'lemonsqueezy');
    this.provider = this.providerName === 'stripe' 
      ? this.stripeProvider 
      : this.lemonSqueezyProvider;
  }

  async createCheckoutSession(
    tenantId: string,
    priceId: string,
    userEmail: string,
  ): Promise<CheckoutResult> {
    return this.provider.createCheckoutSession(tenantId, priceId, userEmail);
  }

  async getSubscription(tenantId: string): Promise<Subscription> {
    return this.provider.getSubscription(tenantId);
  }

  async createCustomerPortalSession(tenantId: string): Promise<{ url: string }> {
    if (this.provider.createCustomerPortalSession) {
      return this.provider.createCustomerPortalSession(tenantId);
    }
    throw new Error('Customer portal not supported by this provider');
  }

  async cancelSubscription(tenantId: string): Promise<void> {
    if (this.provider.cancelSubscription) {
      return this.provider.cancelSubscription(tenantId);
    }
    throw new Error('Direct cancellation not supported - use customer portal');
  }

  async handleWebhook(signature: string, payload: Buffer | string): Promise<void> {
    return this.provider.handleWebhook(signature, payload);
  }

  getProviderName(): string {
    return this.providerName;
  }

  // Access specific provider when needed
  getStripeProvider(): StripeProvider {
    return this.stripeProvider;
  }

  getLemonSqueezyProvider(): LemonSqueezyProvider {
    return this.lemonSqueezyProvider;
  }
}
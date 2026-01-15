import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import {
  lemonSqueezySetup,
  createCheckout,
  cancelSubscription,
} from '@lemonsqueezy/lemonsqueezy.js';
import * as crypto from 'crypto';

import { PaymentProvider, CheckoutResult } from '../interfaces/payment-provider.interface';
import { Subscription, SubscriptionStatus } from '../entities/subscription.entity';
import { TenantsService } from '../../tenants/services/tenants.service';
import { SubscriptionPlan } from '../../tenants/entities/tenant.entity';

@Injectable()
export class LemonSqueezyProvider implements PaymentProvider {
  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
    private readonly tenantsService: TenantsService,
    private readonly configService: ConfigService,
  ) {
    lemonSqueezySetup({
      apiKey: this.configService.getOrThrow<string>('payment.lemonSqueezy.apiKey'),
      onError: (error) => console.error('LemonSqueezy Error:', error),
    });
  }

  async createCheckoutSession(
    tenantId: string,
    variantId: string,
    userEmail: string,
  ): Promise<CheckoutResult> {
    await this.tenantsService.findById(tenantId);
    const storeId = this.configService.getOrThrow<string>('payment.lemonSqueezy.storeId');
    const frontendUrl = this.configService.getOrThrow<string>('app.frontendUrl');

    let subscription = await this.subscriptionRepository.findOne({
      where: { tenantId },
    });

    if (!subscription) {
      subscription = this.subscriptionRepository.create({
        tenantId,
        stripeCustomerId: `ls_${tenantId}`,
        status: SubscriptionStatus.INCOMPLETE,
      });
      await this.subscriptionRepository.save(subscription);
    }

    const { data, error } = await createCheckout(storeId, variantId, {
      checkoutData: {
        email: userEmail,
        custom: {
          tenant_id: tenantId,
        },
      },
      productOptions: {
        redirectUrl: `${frontendUrl}/billing/success`,
      },
    });

    if (error || !data) {
      throw new BadRequestException('Failed to create checkout session');
    }

    return { url: data.data.attributes.url };
  }

  async getSubscription(tenantId: string): Promise<Subscription> {
    const subscription = await this.subscriptionRepository.findOne({
      where: { tenantId },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    return subscription;
  }

  async cancelSubscription(tenantId: string): Promise<void> {
    const subscription = await this.getSubscription(tenantId);

    if (!subscription.stripeSubscriptionId) {
      throw new BadRequestException('No active subscription found');
    }

    const { error } = await cancelSubscription(subscription.stripeSubscriptionId);

    if (error) {
      throw new BadRequestException('Failed to cancel subscription');
    }

    subscription.cancelAtPeriodEnd = true;
    await this.subscriptionRepository.save(subscription);
  }

  async handleWebhook(signature: string, payload: Buffer | string): Promise<void> {
    const webhookSecret = this.configService.getOrThrow<string>(
      'payment.lemonSqueezy.webhookSecret',
    );

    const payloadString = typeof payload === 'string' ? payload : payload.toString();

    const hmac = crypto.createHmac('sha256', webhookSecret);
    const digest = hmac.update(payloadString).digest('hex');

    if (signature !== digest) {
      throw new BadRequestException('Invalid webhook signature');
    }

    const event = JSON.parse(payloadString);
    const eventName = event.meta.event_name;

    switch (eventName) {
      case 'subscription_created':
        await this.handleSubscriptionCreated(event);
        break;
      case 'subscription_updated':
        await this.handleSubscriptionUpdated(event);
        break;
      case 'subscription_cancelled':
        await this.handleSubscriptionCancelled(event);
        break;
      case 'subscription_payment_failed':
        await this.handlePaymentFailed(event);
        break;
    }
  }

  private async handleSubscriptionCreated(event: any): Promise<void> {
    const tenantId = event.meta.custom_data?.tenant_id;
    if (!tenantId) return;

    const subscriptionData = event.data;
    const attributes = subscriptionData.attributes;

    let subscription = await this.subscriptionRepository.findOne({
      where: { tenantId },
    });

    if (!subscription) {
      subscription = this.subscriptionRepository.create({
        tenantId,
        stripeCustomerId: `ls_customer_${attributes.customer_id}`,
      });
    }

    subscription.stripeSubscriptionId = subscriptionData.id;
    subscription.stripePriceId = `ls_variant_${attributes.variant_id}`;
    subscription.status = this.mapLsStatus(attributes.status);
    subscription.currentPeriodStart = new Date(attributes.created_at);
    subscription.currentPeriodEnd = new Date(attributes.renews_at);

    await this.subscriptionRepository.save(subscription);
    await this.updateTenantPlan(tenantId, subscription.status);
  }

  private async handleSubscriptionUpdated(event: any): Promise<void> {
    const subscriptionData = event.data;
    const attributes = subscriptionData.attributes;

    const subscription = await this.subscriptionRepository.findOne({
      where: { stripeSubscriptionId: subscriptionData.id },
    });

    if (!subscription) return;

    subscription.status = this.mapLsStatus(attributes.status);
    subscription.currentPeriodEnd = new Date(attributes.renews_at);
    subscription.cancelAtPeriodEnd = attributes.cancelled;

    await this.subscriptionRepository.save(subscription);
    await this.updateTenantPlan(subscription.tenantId, subscription.status);
  }

  private async handleSubscriptionCancelled(event: any): Promise<void> {
    const subscriptionData = event.data;

    const subscription = await this.subscriptionRepository.findOne({
      where: { stripeSubscriptionId: subscriptionData.id },
    });

    if (!subscription) return;

    subscription.status = SubscriptionStatus.CANCELED;
    subscription.canceledAt = new Date();

    await this.subscriptionRepository.save(subscription);
    await this.updateTenantPlan(subscription.tenantId, SubscriptionStatus.CANCELED);
  }

  private async handlePaymentFailed(event: any): Promise<void> {
    const subscriptionData = event.data;

    const subscription = await this.subscriptionRepository.findOne({
      where: { stripeSubscriptionId: subscriptionData.id },
    });

    if (!subscription) return;

    subscription.status = SubscriptionStatus.PAST_DUE;
    await this.subscriptionRepository.save(subscription);
  }

  private mapLsStatus(lsStatus: string): SubscriptionStatus {
    const statusMap: Record<string, SubscriptionStatus> = {
      active: SubscriptionStatus.ACTIVE,
      cancelled: SubscriptionStatus.CANCELED,
      past_due: SubscriptionStatus.PAST_DUE,
      unpaid: SubscriptionStatus.UNPAID,
      on_trial: SubscriptionStatus.TRIALING,
      paused: SubscriptionStatus.INCOMPLETE,
      expired: SubscriptionStatus.CANCELED,
    };

    return statusMap[lsStatus] || SubscriptionStatus.INCOMPLETE;
  }

  private async updateTenantPlan(tenantId: string, status: SubscriptionStatus): Promise<void> {
    const plan = status === SubscriptionStatus.ACTIVE
      ? SubscriptionPlan.PROFESSIONAL
      : SubscriptionPlan.FREE;

    await this.tenantsService.update(tenantId, { plan });
  }
}
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PRICE_TO_PLAN } from '../constants/price-plans';
import {
  PaymentProvider,
  CheckoutResult,
} from '../interfaces/payment-provider.interface';
import {
  Subscription,
  SubscriptionStatus,
} from '../entities/subscription.entity';
import { TenantsService } from '../../tenants/services/tenants.service';
import { SubscriptionPlan } from '../../tenants/entities/tenant.entity';

@Injectable()
export class StripeProvider implements PaymentProvider {
  private stripe: Stripe;

  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
    private readonly tenantsService: TenantsService,
    private readonly configService: ConfigService,
  ) {
    this.stripe = new Stripe(
      this.configService.getOrThrow<string>('payment.stripe.secretKey'),
    );
  }

  private async getOrCreateCustomer(
    tenantId: string,
    email: string,
  ): Promise<string> {
    const existing = await this.subscriptionRepository.findOne({
      where: { tenantId },
    });

    if (existing?.stripeCustomerId) {
      return existing.stripeCustomerId;
    }

    const tenant = await this.tenantsService.findById(tenantId);
    const customer = await this.stripe.customers.create({
      email,
      name: tenant.name,
      metadata: { tenantId: tenant.id },
    });

    return customer.id;
  }

  async createCheckoutSession(
    tenantId: string,
    priceId: string,
    userEmail: string,
  ): Promise<CheckoutResult> {
    const tenant = await this.tenantsService.findById(tenantId);
    const customerId = await this.getOrCreateCustomer(tenantId, userEmail);

    let subscription = await this.subscriptionRepository.findOne({
      where: { tenantId },
    });

    if (!subscription) {
      subscription = this.subscriptionRepository.create({
        tenantId,
        stripeCustomerId: customerId,
        status: SubscriptionStatus.INCOMPLETE,
      });
      await this.subscriptionRepository.save(subscription);
    }

    const frontendUrl =
      this.configService.getOrThrow<string>('app.frontendUrl');

    const session = await this.stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${frontendUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/billing/canceled`,
      metadata: { tenantId: tenant.id },
    });

    if (!session.url) {
      throw new BadRequestException('Failed to create checkout session');
    }

    return { url: session.url, sessionId: session.id };
  }

  async createCustomerPortalSession(
    tenantId: string,
  ): Promise<{ url: string }> {
    const subscription = await this.subscriptionRepository.findOne({
      where: { tenantId },
    });

    if (!subscription?.stripeCustomerId) {
      throw new NotFoundException('No billing account found for this tenant');
    }

    const frontendUrl =
      this.configService.getOrThrow<string>('app.frontendUrl');

    const session = await this.stripe.billingPortal.sessions.create({
      customer: subscription.stripeCustomerId,
      return_url: `${frontendUrl}/billing`,
    });

    return { url: session.url };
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

  async handleWebhook(
    signature: string,
    payload: Buffer | string,
  ): Promise<void> {
    const webhookSecret = this.configService.getOrThrow<string>(
      'payment.stripe.webhookSecret',
    );

    let event: Stripe.Event;

    try {
      const buffer =
        typeof payload === 'string' ? Buffer.from(payload) : payload;
      event = this.stripe.webhooks.constructEvent(
        buffer,
        signature,
        webhookSecret,
      );
    } catch (err) {
      throw new BadRequestException('Webhook signature verification failed');
    }

    console.log('Event type:', event.type);

    switch (event.type) {
      case 'checkout.session.completed':
        console.log('Processing checkout.session.completed');
        await this.handleCheckoutComplete(
          event.data.object as Stripe.Checkout.Session,
        );
        break;
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        console.log('Processing subscription created/updated');
        await this.handleSubscriptionUpdate(
          event.data.object as Stripe.Subscription,
        );
        break;
      case 'customer.subscription.deleted':
        console.log('Processing subscription deleted');
        await this.handleSubscriptionDeleted(
          event.data.object as Stripe.Subscription,
        );
        break;
      case 'invoice.payment_failed':
        console.log('Processing payment failed');
        await this.handlePaymentFailed(event.data.object as Stripe.Invoice);
        break;
      default:
        console.log('Unhandled event type:', event.type);
    }
  }

  private async handleCheckoutComplete(
    session: Stripe.Checkout.Session,
  ): Promise<void> {
    console.log('Session metadata:', session.metadata);
    console.log('Session subscription:', session.subscription);

    const tenantId = session.metadata?.tenantId;
    if (!tenantId) {
      console.log('ERROR: No tenantId in metadata!');
      return;
    }

    const subscription = await this.subscriptionRepository.findOne({
      where: { tenantId },
    });

    console.log('Found subscription:', subscription?.id);

    if (subscription && session.subscription) {
      subscription.stripeSubscriptionId = session.subscription as string;
      await this.subscriptionRepository.save(subscription);
      console.log(
        'Saved stripeSubscriptionId:',
        subscription.stripeSubscriptionId,
      );
    } else {
      console.log(
        'Could not update - subscription:',
        !!subscription,
        'session.subscription:',
        !!session.subscription,
      );
    }
  }

  private async handleSubscriptionUpdate(
    stripeSubscription: Stripe.Subscription,
  ): Promise<void> {
    console.log('Stripe subscription ID:', stripeSubscription.id);
    console.log('Stripe status:', stripeSubscription.status);

    // First try to find by stripeSubscriptionId
    let subscription = await this.subscriptionRepository.findOne({
      where: { stripeSubscriptionId: stripeSubscription.id },
    });

    // If not found, try to find by customer ID
    if (!subscription) {
      console.log('Not found by subscriptionId, trying customerId...');
      const customerId =
        typeof stripeSubscription.customer === 'string'
          ? stripeSubscription.customer
          : stripeSubscription.customer.id;

      subscription = await this.subscriptionRepository.findOne({
        where: { stripeCustomerId: customerId },
      });
      console.log('Found by customerId:', subscription?.id);
    }

    if (!subscription) {
      console.log('ERROR: No subscription found!');
      return;
    }

    // Update all fields
    subscription.stripeSubscriptionId = stripeSubscription.id;
    subscription.status = this.mapStripeStatus(stripeSubscription.status);
    subscription.stripePriceId =
      stripeSubscription.items.data[0]?.price.id ?? null;
    subscription.currentPeriodStart = new Date(
      stripeSubscription.items.data[0]?.current_period_start * 1000,
    );
    subscription.currentPeriodEnd = new Date(
      stripeSubscription.items.data[0]?.current_period_end * 1000,
    );
    subscription.cancelAtPeriodEnd = stripeSubscription.cancel_at_period_end;
    subscription.canceledAt = stripeSubscription.canceled_at
      ? new Date(stripeSubscription.canceled_at * 1000)
      : null;

    await this.subscriptionRepository.save(subscription);
    const stripePriceId = stripeSubscription.items.data[0]?.price.id ?? null


    await this.updateTenantPlan(subscription.tenantId, stripePriceId);
  }

  private async handleSubscriptionDeleted(
    stripeSubscription: Stripe.Subscription,
  ): Promise<void> {
    const subscription = await this.subscriptionRepository.findOne({
      where: { stripeSubscriptionId: stripeSubscription.id },
    });

    if (!subscription) return;

    subscription.status = SubscriptionStatus.CANCELED;
    subscription.canceledAt = new Date();

    await this.subscriptionRepository.save(subscription);
    await this.updateTenantPlan(
      subscription.tenantId,
      null,
    );
  }

  private async handlePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
    const subId = invoice.parent?.subscription_details?.subscription;
    if (!subId) return;

    const subscriptionId = typeof subId === 'string' ? subId : subId.id;

    const subscription = await this.subscriptionRepository.findOne({
      where: { stripeSubscriptionId: subscriptionId },
    });

    if (subscription) {
      subscription.status = SubscriptionStatus.PAST_DUE;
      await this.subscriptionRepository.save(subscription);
    }
  }

  private mapStripeStatus(
    stripeStatus: Stripe.Subscription.Status,
  ): SubscriptionStatus {
    const statusMap: Record<string, SubscriptionStatus> = {
      active: SubscriptionStatus.ACTIVE,
      canceled: SubscriptionStatus.CANCELED,
      past_due: SubscriptionStatus.PAST_DUE,
      unpaid: SubscriptionStatus.UNPAID,
      trialing: SubscriptionStatus.TRIALING,
      incomplete: SubscriptionStatus.INCOMPLETE,
      incomplete_expired: SubscriptionStatus.CANCELED,
      paused: SubscriptionStatus.INCOMPLETE,
    };

    return statusMap[stripeStatus] || SubscriptionStatus.INCOMPLETE;
  }

  private async updateTenantPlan(tenantId: string, stripePriceId: string | null): Promise<void> {
  let plan = SubscriptionPlan.FREE;

  if (stripePriceId && PRICE_TO_PLAN[stripePriceId]) {
    plan = PRICE_TO_PLAN[stripePriceId];
  }

  await this.tenantsService.update(tenantId, { plan });
}
}

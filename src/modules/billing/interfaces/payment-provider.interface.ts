import { Subscription } from '../entities/subscription.entity';

export interface CheckoutResult {
  url: string;
  sessionId?: string;
}

export interface PaymentProvider {
  createCheckoutSession(
    tenantId: string,
    priceId: string,
    userEmail: string,
  ): Promise<CheckoutResult>;

  getSubscription(tenantId: string): Promise<Subscription>;

  createCustomerPortalSession?(tenantId: string): Promise<{ url: string }>;

  cancelSubscription?(tenantId: string): Promise<void>;

  handleWebhook(signature: string, payload: Buffer | string): Promise<void>;
}

export const PAYMENT_PROVIDER = 'PAYMENT_PROVIDER';
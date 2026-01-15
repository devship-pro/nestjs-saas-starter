import { SubscriptionPlan } from '../../tenants/entities/tenant.entity';

// Map your Stripe Price IDs to your plans
// Update these with your actual Stripe Price IDs!
export const PRICE_TO_PLAN: Record<string, SubscriptionPlan> = {
  'price_starter_xxx': SubscriptionPlan.FREE,
  'price_pro_xxx': SubscriptionPlan.PROFESSIONAL,
  'price_enterprise_xxx': SubscriptionPlan.ENTERPRISE,
};

// Reverse mapping: Plan to Price ID
export const PLAN_TO_PRICE: Record<SubscriptionPlan, string | null> = {
  [SubscriptionPlan.FREE]: 'price_starter_xxx',
  [SubscriptionPlan.PROFESSIONAL]: 'price_pro_xxx',
  [SubscriptionPlan.ENTERPRISE]: 'price_enterprise_xxx',
};
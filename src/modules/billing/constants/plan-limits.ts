import { SubscriptionPlan } from '../../tenants/entities/tenant.entity';

export const PLAN_USER_LIMITS: Record<SubscriptionPlan, number> = {
  [SubscriptionPlan.FREE]: 3,
  [SubscriptionPlan.PROFESSIONAL]: 50,
  [SubscriptionPlan.ENTERPRISE]: 999999, // Unlimited
};
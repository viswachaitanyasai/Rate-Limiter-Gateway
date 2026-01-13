// default plan limits. You can tune as needed.
export const PLAN_DEFAULTS = {
  basic: { limit_per_minute: 50, limit_per_day: 1000 },
  premium: { limit_per_minute: 200, limit_per_day: 5000 }
};

export function getLimitsForPlan(plan) {
  return PLAN_DEFAULTS[plan] || PLAN_DEFAULTS.basic;
}

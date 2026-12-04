const { query } = require("../config/db");
const { formatSubscription } = require("./authService");
const AppError = require("../utils/appError");
const { requireNonEmptyString } = require("../utils/validators");

function formatPlan(row) {
  return {
    id: row.id,
    name: row.name,
    priceInr: row.price_inr,
    billingPeriod: row.billing_period,
    description: row.description,
    features: Array.isArray(row.features) ? row.features : [],
    isPopular: row.is_popular,
    sortOrder: row.sort_order
  };
}

async function listPlans() {
  const result = await query(
    `SELECT *
     FROM public.subscription_plans
     ORDER BY sort_order ASC`
  );
  return result.rows.map(formatPlan);
}

async function getCurrentSubscription(profileId) {
  const result = await query(
    `SELECT us.plan_id, us.status, us.activated_at, us.updated_at,
            sp.name AS plan_name, sp.price_inr, sp.billing_period
     FROM public.user_subscriptions us
     JOIN public.subscription_plans sp ON sp.id = us.plan_id
     WHERE us.profile_id = $1`,
    [profileId]
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Subscription record not found.");
  }
  return formatSubscription(result.rows[0]);
}

async function updateCurrentSubscription(profileId, planIdInput) {
  const planId = requireNonEmptyString(planIdInput, "planId", 32).toLowerCase();

  const planRes = await query(
    "SELECT * FROM public.subscription_plans WHERE id = $1",
    [planId]
  );
  const plan = planRes.rows[0];
  if (!plan) {
    throw new AppError(404, "Subscription plan not found.");
  }

  // Paid plans cannot be self-activated without verified payment
  if (plan.price_inr > 0) {
    throw new AppError(
      403,
      "Paid subscription plans cannot be activated without verified payment.",
      "PAYMENT_REQUIRED"
    );
  }

  await query(
    `INSERT INTO public.user_subscriptions (profile_id, plan_id, status, activated_at)
     VALUES ($1, $2, 'active', NOW())
     ON CONFLICT (profile_id) DO UPDATE SET
       plan_id = EXCLUDED.plan_id,
       status = 'active',
       activated_at = NOW()`,
    [profileId, plan.id]
  );

  return getCurrentSubscription(profileId);
}

module.exports = {
  formatPlan,
  listPlans,
  getCurrentSubscription,
  updateCurrentSubscription
};

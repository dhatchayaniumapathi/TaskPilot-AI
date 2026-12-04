const express = require("express");
const { requireAuth } = require("../middleware/auth");
const {
  listPlans,
  getCurrentSubscription,
  updateCurrentSubscription
} = require("../services/subscriptionService");

const router = express.Router();

// Public catalog of subscription plans
router.get("/plans", async (req, res, next) => {
  try {
    const plans = await listPlans();
    res.status(200).json({ plans });
  } catch (err) {
    next(err);
  }
});

// Authenticated user's current subscription (read-only view)
router.get("/current", requireAuth, async (req, res, next) => {
  try {
    const subscription = await getCurrentSubscription(req.profile.id);
    res.status(200).json({ subscription });
  } catch (err) {
    next(err);
  }
});

// Authenticated user subscription change (free tier only; paid tiers blocked without payment)
router.put("/current", requireAuth, async (req, res, next) => {
  try {
    const { planId } = req.body || {};
    const subscription = await updateCurrentSubscription(req.profile.id, planId);
    res.status(200).json({ subscription });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

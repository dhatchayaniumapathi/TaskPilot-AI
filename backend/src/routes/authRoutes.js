const express = require("express");
const { signup, login, logout } = require("../services/authService");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.post("/signup", async (req, res, next) => {
  try {
    const { fullName, email, password, education, gradYear } = req.body || {};
    const result = await signup({ fullName, email, password, education, gradYear });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const result = await login({ email, password });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

router.post("/logout", requireAuth, async (req, res, next) => {
  try {
    const result = await logout(req.auth.accessToken);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.status(200).json({
    user: {
      id: req.auth.authUserId,
      email: req.auth.email
    },
    profile: req.profile,
    subscription: req.subscription
  });
});

module.exports = router;

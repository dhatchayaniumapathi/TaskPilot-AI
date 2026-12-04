const express = require("express");
const { requireAuth } = require("../middleware/auth");
const {
  listApplications,
  createApplication,
  updateApplication,
  updateApplicationStatus,
  deleteApplication
} = require("../services/applicationService");

const router = express.Router();

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const applications = await listApplications(req.profile.id, { status, search });
    res.status(200).json({ applications });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const application = await createApplication(req.profile.id, req.body || {});
    res.status(201).json({ application });
  } catch (err) {
    next(err);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const application = await updateApplication(req.profile.id, req.params.id, req.body || {});
    res.status(200).json({ application });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body || {};
    const application = await updateApplicationStatus(req.profile.id, req.params.id, status);
    res.status(200).json({ application });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const result = await deleteApplication(req.profile.id, req.params.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

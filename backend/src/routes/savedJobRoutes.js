const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { listSavedJobs, saveJob, unsaveJob } = require("../services/savedJobService");

const router = express.Router();

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const savedJobs = await listSavedJobs(req.profile.id);
    res.status(200).json({ savedJobs });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { jobId } = req.body || {};
    const savedJob = await saveJob(req.profile.id, jobId);
    res.status(201).json({ savedJob });
  } catch (err) {
    next(err);
  }
});

router.delete("/:jobId", async (req, res, next) => {
  try {
    const result = await unsaveJob(req.profile.id, req.params.jobId);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

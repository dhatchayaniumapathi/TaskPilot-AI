const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { listJobs, getJobById } = require("../services/jobService");
const { listProjects } = require("../services/projectService");
const { analyzeJobMatch } = require("../services/aiMatchService");
const { requireNonEmptyString } = require("../utils/validators");
const AppError = require("../utils/appError");

const router = express.Router();
const JOB_ID_REGEX = /^[a-zA-Z0-9_-]{1,100}$/;

router.get("/", async (req, res, next) => {
  try {
    const { search, workMode, roleType } = req.query;
    const jobs = await listJobs({ search, workMode, roleType });
    res.status(200).json({ jobs });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const job = await getJobById(req.params.id);
    res.status(200).json({ job });
  } catch (err) {
    next(err);
  }
});

router.post("/:id/ai-match", requireAuth, async (req, res, next) => {
  try {
    const jobId = requireNonEmptyString(req.params.id, "Job ID", 100);
    if (!JOB_ID_REGEX.test(jobId)) {
      throw new AppError(400, "Job ID contains invalid characters.");
    }

    const job = await getJobById(jobId);
    const projects = await listProjects(req.profile.id);

    const match = await analyzeJobMatch({
      student: {
        skills: req.profile.skills,
        education: req.profile.education,
        gradYear: req.profile.gradYear,
        projects
      },
      job
    });

    res.status(200).json({
      jobId: job.id,
      match
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

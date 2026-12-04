const express = require("express");
const { listJobs, getJobById } = require("../services/jobService");

const router = express.Router();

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

module.exports = router;

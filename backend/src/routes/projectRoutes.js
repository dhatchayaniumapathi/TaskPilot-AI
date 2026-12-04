const express = require("express");
const { requireAuth } = require("../middleware/auth");
const {
  listProjects,
  createProject,
  updateProject,
  deleteProject
} = require("../services/projectService");

const router = express.Router();

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const projects = await listProjects(req.profile.id);
    res.status(200).json({ projects });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const project = await createProject(req.profile.id, req.body || {});
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const project = await updateProject(req.profile.id, req.params.id, req.body || {});
    res.status(200).json({ project });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const result = await deleteProject(req.profile.id, req.params.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

const express = require("express");
const multer = require("multer");
const { requireAuth } = require("../middleware/auth");
const { updateProfile } = require("../services/profileService");
const {
  MAX_RESUME_BYTES,
  uploadResume,
  downloadResumeFile,
  deleteResume
} = require("../services/resumeService");
const AppError = require("../utils/appError");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_RESUME_BYTES,
    files: 1
  }
});

function handleResumeUploadMiddleware(req, res, next) {
  upload.single("resume")(req, res, (err) => {
    if (!err) {
      return next();
    }
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(new AppError(400, "Resume file size must be 5 MB or smaller."));
      }
      return next(new AppError(400, err.message || "Invalid file upload."));
    }
    return next(err);
  });
}

router.use(requireAuth);

router.get("/", (req, res) => {
  res.status(200).json({
    profile: req.profile,
    subscription: req.subscription
  });
});

router.put("/", async (req, res, next) => {
  try {
    const updated = await updateProfile(req.profile.id, req.body || {});
    res.status(200).json({
      profile: updated
    });
  } catch (err) {
    next(err);
  }
});

router.post("/resume", handleResumeUploadMiddleware, async (req, res, next) => {
  try {
    const updated = await uploadResume({
      profileId: req.profile.id,
      authUserId: req.auth.authUserId,
      file: req.file
    });
    res.status(200).json({ profile: updated });
  } catch (err) {
    next(err);
  }
});

router.get("/resume/file", async (req, res, next) => {
  try {
    const { buffer, fileName } = await downloadResumeFile({
      profileId: req.profile.id,
      authUserId: req.auth.authUserId
    });
    const isDownload = req.query.download === "1" || req.query.download === "true";
    const dispositionType = isDownload ? "attachment" : "inline";
    const safeHeaderName = fileName.replace(/"/g, "");

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Length", String(buffer.length));
    res.setHeader("Content-Disposition", `${dispositionType}; filename="${safeHeaderName}"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
});

router.delete("/resume", async (req, res, next) => {
  try {
    const updated = await deleteResume({
      profileId: req.profile.id,
      authUserId: req.auth.authUserId
    });
    res.status(200).json({ profile: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

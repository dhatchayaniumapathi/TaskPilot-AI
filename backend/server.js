const path = require("path");
const express = require("express");
const env = require("./src/config/env");
const { verifyDatabaseConnection } = require("./src/config/db");
const authRoutes = require("./src/routes/authRoutes");
const profileRoutes = require("./src/routes/profileRoutes");
const projectRoutes = require("./src/routes/projectRoutes");
const jobRoutes = require("./src/routes/jobRoutes");
const savedJobRoutes = require("./src/routes/savedJobRoutes");
const applicationRoutes = require("./src/routes/applicationRoutes");
const subscriptionRoutes = require("./src/routes/subscriptionRoutes");
const AppError = require("./src/utils/appError");

const app = express();
const FRONTEND_DIR = path.resolve(__dirname, "..", "frontend");

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

// Serve only public frontend assets explicitly so server files and .env are never exposed
app.use("/css", express.static(path.join(FRONTEND_DIR, "css")));
app.use("/js", express.static(path.join(FRONTEND_DIR, "js")));
app.use("/assets", express.static(path.join(FRONTEND_DIR, "assets")));

app.get("/", (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

// Backend liveness check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "taskpilot-ai-backend",
    environment: env.nodeEnv,
    timestamp: new Date().toISOString()
  });
});

// Database connection verification endpoint (does not expose credentials)
app.get("/api/health/db", async (req, res) => {
  const verification = await verifyDatabaseConnection();
  const statusCode = verification.ok ? 200 : verification.configured ? 503 : 500;
  res.status(statusCode).json(verification);
});

// Supabase Auth routes
app.use("/api/auth", authRoutes);

// Phase 3 Resource APIs
app.use("/api/profile", profileRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/saved-jobs", savedJobRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/subscriptions", subscriptionRoutes);

// Centralized API error handler (never leaks secrets or stack traces)
app.use((err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.code ? { code: err.code } : {})
    });
  }

  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON request body." });
  }

  console.error("[server] Unexpected error:", err && err.message ? err.message : "Unknown error");
  return res.status(500).json({ error: "Internal server error." });
});

if (require.main === module) {
  app.listen(env.port, () => {
    console.log(`TaskPilot server running at http://localhost:${env.port}`);
  });
}

module.exports = app;

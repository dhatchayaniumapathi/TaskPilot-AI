const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

const ROOT_ENV_PATH = path.resolve(__dirname, "../../../.env");
const BACKEND_ENV_PATH = path.resolve(__dirname, "../../.env");
const envPath = fs.existsSync(ROOT_ENV_PATH) ? ROOT_ENV_PATH : BACKEND_ENV_PATH;

dotenv.config({ path: envPath });

function parseBoolean(value, defaultValue) {
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }
  return String(value).trim().toLowerCase() === "true";
}

function parsePositiveInt(value, defaultValue) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : defaultValue;
}

const env = {
  port: parsePositiveInt(process.env.PORT, 3000),
  nodeEnv: process.env.NODE_ENV || "development",
  databaseUrl: (process.env.DATABASE_URL || "").trim(),
  dbSsl: parseBoolean(process.env.DB_SSL, true),
  dbSslRejectUnauthorized: parseBoolean(process.env.DB_SSL_REJECT_UNAUTHORIZED, false),
  dbPoolMax: parsePositiveInt(process.env.DB_POOL_MAX, 10),
  dbIdleTimeoutMs: parsePositiveInt(process.env.DB_IDLE_TIMEOUT_MS, 30000),
  dbConnectionTimeoutMs: parsePositiveInt(process.env.DB_CONNECTION_TIMEOUT_MS, 15000),
  supabaseUrl: (process.env.SUPABASE_URL || "").trim(),
  supabaseAnonKey: (process.env.SUPABASE_ANON_KEY || "").trim(),
  supabaseServiceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim(),
  geminiApiKey: (process.env.GEMINI_API_KEY || "").trim(),
  geminiModel: (process.env.GEMINI_MODEL || "").trim() || "gemini-3.5-flash-lite"
};

module.exports = env;

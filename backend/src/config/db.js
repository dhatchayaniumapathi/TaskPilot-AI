const { Pool } = require("pg");
const env = require("./env");

let pool = null;

const CORE_TABLES = [
  "subscription_plans",
  "jobs",
  "student_profiles",
  "student_projects",
  "saved_jobs",
  "applications",
  "user_subscriptions"
];

function buildSslConfig() {
  if (!env.dbSsl) {
    return false;
  }
  return {
    rejectUnauthorized: env.dbSslRejectUnauthorized
  };
}

function sanitizeDbError(err) {
  const raw = err && err.message ? err.message : "Unknown database error";
  // Redact any embedded credentials in URLs if echoed by driver/errors
  return raw.replace(/postgres(?:ql)?:\/\/[^@\s]+@/gi, "postgresql://[REDACTED]@");
}

function isDatabaseConfigured() {
  return Boolean(env.databaseUrl);
}

function getPool() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is not set. Add it to your server-side .env file.");
  }

  if (!pool) {
    pool = new Pool({
      connectionString: env.databaseUrl,
      ssl: buildSslConfig(),
      max: env.dbPoolMax,
      idleTimeoutMillis: env.dbIdleTimeoutMs,
      connectionTimeoutMillis: Math.max(env.dbConnectionTimeoutMs, 15000)
    });

    pool.on("error", (err) => {
      console.error("[db] Unexpected PostgreSQL pool error:", sanitizeDbError(err));
    });
  }

  return pool;
}

async function query(text, params = []) {
  return getPool().query(text, params);
}

async function inspectCoreTables(client) {
  const result = await client.query(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public'
       AND table_name = ANY($1::text[])`,
    [CORE_TABLES]
  );

  const existing = new Set(result.rows.map((row) => row.table_name));
  return CORE_TABLES.reduce((acc, tableName) => {
    acc[tableName] = existing.has(tableName);
    return acc;
  }, {});
}

async function verifyDatabaseConnection() {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      configured: false,
      message: "DATABASE_URL is not configured in .env"
    };
  }

  let client;
  try {
    client = await getPool().connect();
    const infoResult = await client.query(
      "SELECT NOW() AS server_time, current_database() AS database_name, version() AS pg_version"
    );
    const row = infoResult.rows[0];
    const tables = await inspectCoreTables(client);

    return {
      ok: true,
      configured: true,
      database: row.database_name,
      serverTime: row.server_time,
      pgVersion: row.pg_version.split(",")[0],
      tables
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      message: sanitizeDbError(err),
      code: err && err.code ? err.code : undefined
    };
  } finally {
    if (client) {
      client.release();
    }
  }
}

async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

module.exports = {
  CORE_TABLES,
  isDatabaseConfigured,
  getPool,
  query,
  verifyDatabaseConnection,
  closePool
};

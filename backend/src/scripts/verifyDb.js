const { verifyDatabaseConnection, closePool } = require("../config/db");

async function main() {
  console.log("Verifying Supabase PostgreSQL connection...");
  const result = await verifyDatabaseConnection();

  if (!result.ok) {
    console.error("Database verification failed:");
    console.error(JSON.stringify(result, null, 2));
    process.exitCode = 1;
    await closePool();
    return;
  }

  console.log("Database connection verified successfully:");
  console.log(JSON.stringify(result, null, 2));
  await closePool();
}

main().catch(async (err) => {
  console.error("Unexpected error during verification:", err.message);
  await closePool();
  process.exit(1);
});

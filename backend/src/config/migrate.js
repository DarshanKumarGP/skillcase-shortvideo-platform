/**
 * One-shot migration runner.
 * Reads src/models/schema.sql and executes it against DATABASE_URL.
 * Run with: npm run migrate
 */
const fs = require("fs");
const path = require("path");
const { pool } = require("./db");

async function migrate() {
  const schemaPath = path.join(__dirname, "..", "models", "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");

  console.log("Running migration: src/models/schema.sql ...");

  try {
    await pool.query(sql);
    console.log("✅ Migration complete. All tables and indexes are ready.");
  } catch (err) {
    console.error("❌ Migration failed:", err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

migrate();

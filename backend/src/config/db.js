const { Pool } = require("pg");
require("dotenv").config();

if (!process.env.DATABASE_URL) {
  // Fail fast and loud — a missing DB config should never surface later as a cryptic error.
  console.error("FATAL: DATABASE_URL is not set. Check your .env file.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err);
});

/**
 * Run a query using a single connection from the pool.
 * Use this for simple, single-statement queries.
 */
const query = (text, params) => pool.query(text, params);

/**
 * Acquire a dedicated client for multi-statement transactions.
 * Caller is responsible for releasing the client (see utils/transaction.js
 * for the standard wrapper — prefer that over using this directly).
 */
const getClient = () => pool.connect();

module.exports = { pool, query, getClient };

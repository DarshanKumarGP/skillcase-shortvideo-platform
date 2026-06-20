const { getClient } = require("../config/db");

/**
 * Run a sequence of queries inside a single DB transaction.
 *
 * Usage:
 *   const result = await withTransaction(async (client) => {
 *     await client.query('...', [...]);
 *     const res = await client.query('...', [...]);
 *     return res.rows[0];
 *   });
 *
 * Automatically BEGINs, COMMITs on success, ROLLBACKs on any thrown error,
 * and always releases the client back to the pool.
 */
async function withTransaction(callback) {
  const client = await getClient();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

module.exports = withTransaction;

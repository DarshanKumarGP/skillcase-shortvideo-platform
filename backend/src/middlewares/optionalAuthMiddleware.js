const { verifyToken } = require("../utils/jwt");
const { query } = require("../config/db");

/**
 * Like authMiddleware, but never blocks the request.
 * If a valid Bearer token is present, req.user is populated.
 * If absent or invalid, the request simply proceeds with req.user = undefined.
 *
 * Used on routes that are public but want to personalize the response
 * for logged-in users (e.g. GET /videos/:id returning liked_by_me).
 */
async function optionalAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next();
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = verifyToken(token);
    const { rows } = await query(
      "SELECT id, name, email, created_at FROM users WHERE id = $1",
      [decoded.sub]
    );
    if (rows.length > 0) {
      req.user = rows[0];
    }
  } catch (err) {
    // Invalid/expired token on a public route — just proceed unauthenticated.
  }

  next();
}

module.exports = optionalAuthMiddleware;

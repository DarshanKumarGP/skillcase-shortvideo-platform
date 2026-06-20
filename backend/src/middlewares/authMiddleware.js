const { verifyToken } = require("../utils/jwt");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { query } = require("../config/db");

/**
 * Protects a route — requires a valid "Bearer <token>" Authorization header.
 * On success, attaches the authenticated user's id and basic info to req.user.
 */
const authMiddleware = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Authentication required. No token provided.", 401);
  }

  const token = authHeader.split(" ")[1];

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    throw new AppError("Invalid or expired token.", 401);
  }

  const { rows } = await query(
    "SELECT id, name, email, created_at FROM users WHERE id = $1",
    [decoded.sub]
  );

  if (rows.length === 0) {
    throw new AppError("User belonging to this token no longer exists.", 401);
  }

  req.user = rows[0];
  next();
});

module.exports = authMiddleware;

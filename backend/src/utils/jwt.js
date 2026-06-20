const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

/**
 * Sign a new JWT for a given user id.
 * Keep the payload minimal — never put sensitive data in a JWT,
 * since it's only base64-encoded, not encrypted.
 */
function signToken(userId) {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verify a token and return its decoded payload.
 * Throws if invalid/expired — caller (authMiddleware) handles the error.
 */
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = { signToken, verifyToken };

const bcrypt = require("bcrypt");
const { query } = require("../config/db");
const { signToken } = require("../utils/jwt");
const AppError = require("../utils/AppError");

const SALT_ROUNDS = 10;

/**
 * Register a new user.
 * - Checks for an existing email first (clean 409 instead of relying solely
 *   on the DB unique constraint, though that constraint is also a safety net).
 * - Hashes the password with bcrypt before storing.
 */
async function registerUser({ name, email, password }) {
  const existing = await query("SELECT id FROM users WHERE email = $1", [email]);
  if (existing.rows.length > 0) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, created_at`,
    [name, email, passwordHash]
  );

  const user = rows[0];
  const token = signToken(user.id);

  return { user, token };
}

/**
 * Authenticate a user by email + password and issue a JWT.
 */
async function loginUser({ email, password }) {
  const { rows } = await query(
    "SELECT id, name, email, password_hash, created_at FROM users WHERE email = $1",
    [email]
  );

  if (rows.length === 0) {
    throw new AppError("Invalid email or password.", 401);
  }

  const userRow = rows[0];
  const isMatch = await bcrypt.compare(password, userRow.password_hash);

  if (!isMatch) {
    throw new AppError("Invalid email or password.", 401);
  }

  const token = signToken(userRow.id);

  const user = {
    id: userRow.id,
    name: userRow.name,
    email: userRow.email,
    created_at: userRow.created_at,
  };

  return { user, token };
}

module.exports = { registerUser, loginUser };

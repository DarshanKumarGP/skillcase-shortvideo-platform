const asyncHandler = require("../utils/asyncHandler");
const authService = require("../services/authService");

/**
 * POST /auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const { user, token } = await authService.registerUser({ name, email, password });

  res.status(201).json({
    success: true,
    message: "Registered successfully.",
    data: { user, token },
  });
});

/**
 * POST /auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, token } = await authService.loginUser({ email, password });

  res.status(200).json({
    success: true,
    message: "Logged in successfully.",
    data: { user, token },
  });
});

/**
 * GET /auth/me  (protected — req.user set by authMiddleware)
 */
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});

module.exports = { register, login, getMe };

const { validationResult } = require("express-validator");
const AppError = require("../utils/AppError");

/**
 * Run after express-validator's check(...) chains in a route.
 * Collects all validation errors and throws a single AppError(400)
 * with a readable combined message.
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }

  const message = errors
    .array()
    .map((e) => e.msg)
    .join(", ");

  next(new AppError(message, 400));
}

module.exports = validate;

/**
 * Wraps an async route handler so any thrown/rejected error is forwarded
 * to next(), reaching the centralized error middleware automatically.
 * Avoids repeating try/catch in every controller function.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;

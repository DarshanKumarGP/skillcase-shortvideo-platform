/**
 * Operational error with an HTTP status code attached.
 * Throw this anywhere in services/controllers; the centralized error
 * middleware (middlewares/errorHandler.js) knows how to format it.
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;

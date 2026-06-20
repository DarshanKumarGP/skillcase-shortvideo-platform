/**
 * Centralized error-handling middleware.
 * Must be registered LAST in server.js, after all routes.
 *
 * - Operational errors (AppError instances, e.g. "Invalid credentials")
 *   are sent to the client with their intended status code and message.
 * - Unexpected/programmer errors are logged in full server-side but the
 *   client only receives a generic 500 message (avoids leaking internals).
 */
function errorHandler(err, req, res, next) {
  // Known PostgreSQL error codes we want to translate into friendly messages.
  if (err.code === "23505") {
    // unique_violation
    return res.status(409).json({
      success: false,
      message: "This record already exists (duplicate entry).",
    });
  }

  if (err.code === "23503") {
    // foreign_key_violation
    return res.status(400).json({
      success: false,
      message: "Referenced record does not exist.",
    });
  }

  const statusCode = err.isOperational ? err.statusCode : 500;
  const message = err.isOperational ? err.message : "Something went wrong on the server.";

  if (!err.isOperational) {
    // Full detail goes to server logs only.
    console.error("UNEXPECTED ERROR:", err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = errorHandler;

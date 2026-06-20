const express = require("express");
const cors = require("cors");
const path = require("path");

const authRoutes = require("./routes/authRoutes");
const videoRoutes = require("./routes/videoRoutes");
const engagementRoutes = require("./routes/engagementRoutes");
const errorHandler = require("./middlewares/errorHandler");
const AppError = require("./utils/AppError");

const app = express();

// ---------------------------------------------------------------------
// Core middleware
// ---------------------------------------------------------------------
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ---------------------------------------------------------------------
// Static video serving (Express static middleware, as required by spec)
// Files placed in /uploads are served at http://localhost:5000/uploads/<file>
// ---------------------------------------------------------------------
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

// ---------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------
app.get("/health", (req, res) => {
  res.status(200).json({ success: true, message: "Server is healthy." });
});

// ---------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------
app.use("/auth", authRoutes);
app.use("/videos", videoRoutes);
// Engagement routes are mounted on the SAME /videos prefix so endpoints
// resolve to /videos/:id/like, /videos/:id/comment, etc., as per spec.
app.use("/videos", engagementRoutes);

// ---------------------------------------------------------------------
// 404 handler for unmatched routes
// ---------------------------------------------------------------------
app.use((req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
});

// ---------------------------------------------------------------------
// Centralized error handler — must be last
// ---------------------------------------------------------------------
app.use(errorHandler);

module.exports = app;

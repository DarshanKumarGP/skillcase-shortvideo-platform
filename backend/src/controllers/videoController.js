const asyncHandler = require("../utils/asyncHandler");
const videoService = require("../services/videoService");

/**
 * POST /videos (protected)
 * Expects a JSON body referencing an already-downloaded file in /uploads,
 * e.g. { title, description, category, file_path: "/uploads/sample1.mp4" }.
 * (Per the assignment, the 3 provided videos are downloaded ahead of time
 * via scripts/downloadVideos.js, then registered through this endpoint —
 * see README for the exact flow.)
 */
const createVideo = asyncHandler(async (req, res) => {
  const { title, description, category, file_path } = req.body;

  const video = await videoService.createVideo({
    title,
    description,
    category,
    filePath: file_path,
    uploadedBy: req.user.id,
  });

  res.status(201).json({
    success: true,
    message: "Video created successfully.",
    data: { video },
  });
});

/**
 * GET /videos
 * Optional ?category=xyz query filter.
 */
const getAllVideos = asyncHandler(async (req, res) => {
  const { category } = req.query;
  const videos = await videoService.getAllVideos({ category });

  res.status(200).json({
    success: true,
    data: { videos },
  });
});

/**
 * GET /videos/:id
 * If the request is authenticated, includes liked_by_me / bookmarked_by_me.
 */
const getVideoById = asyncHandler(async (req, res) => {
  const video = await videoService.getVideoById(req.params.id, req.user?.id || null);

  res.status(200).json({
    success: true,
    data: { video },
  });
});

module.exports = { createVideo, getAllVideos, getVideoById };

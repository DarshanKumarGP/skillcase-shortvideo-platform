const asyncHandler = require("../utils/asyncHandler");
const engagementService = require("../services/engagementService");

/**
 * POST /videos/:id/like (protected)
 */
const likeVideo = asyncHandler(async (req, res) => {
  const result = await engagementService.likeVideo(req.params.id, req.user.id);

  res.status(201).json({
    success: true,
    message: "Video liked.",
    data: result,
  });
});

/**
 * DELETE /videos/:id/like (protected) — unlike, symmetric counterpart.
 */
const unlikeVideo = asyncHandler(async (req, res) => {
  const result = await engagementService.unlikeVideo(req.params.id, req.user.id);

  res.status(200).json({
    success: true,
    message: "Video unliked.",
    data: result,
  });
});

/**
 * POST /videos/:id/comment (protected)
 */
const addComment = asyncHandler(async (req, res) => {
  const { content } = req.body;
  const comment = await engagementService.addComment(req.params.id, req.user.id, content);

  res.status(201).json({
    success: true,
    message: "Comment added.",
    data: { comment: { ...comment, author_name: req.user.name } },
  });
});

/**
 * GET /videos/:id/comments (public)
 */
const getComments = asyncHandler(async (req, res) => {
  const comments = await engagementService.getComments(req.params.id);

  res.status(200).json({
    success: true,
    data: { comments },
  });
});

/**
 * POST /videos/:id/bookmark (protected)
 */
const bookmarkVideo = asyncHandler(async (req, res) => {
  const result = await engagementService.bookmarkVideo(req.params.id, req.user.id);

  res.status(201).json({
    success: true,
    message: "Video bookmarked.",
    data: result,
  });
});

module.exports = { likeVideo, unlikeVideo, addComment, getComments, bookmarkVideo };

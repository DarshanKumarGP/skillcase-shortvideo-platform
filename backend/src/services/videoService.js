const { query } = require("../config/db");
const AppError = require("../utils/AppError");

/**
 * Create a new video record. file_path is the relative static path
 * (e.g. "/uploads/sample1.mp4") that the frontend will use directly
 * as the <video src>.
 */
async function createVideo({ title, description, category, filePath, uploadedBy }) {
  const { rows } = await query(
    `INSERT INTO videos (title, description, category, file_path, uploaded_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, title, description, category, file_path, like_count, created_at`,
    [title, description || null, category, filePath, uploadedBy]
  );
  return rows[0];
}

/**
 * Return all videos ordered by newest first, optionally filtered by category.
 * Uses the idx_videos_created_at and idx_videos_category indexes.
 */
async function getAllVideos({ category } = {}) {
  if (category) {
    const { rows } = await query(
      `SELECT id, title, description, category, file_path, like_count, created_at
       FROM videos
       WHERE category = $1
       ORDER BY created_at DESC`,
      [category]
    );
    return rows;
  }

  const { rows } = await query(
    `SELECT id, title, description, category, file_path, like_count, created_at
     FROM videos
     ORDER BY created_at DESC`
  );
  return rows;
}

/**
 * Fetch a single video by id, including whether the requesting user
 * (if authenticated) has liked/bookmarked it — useful for the frontend
 * to render correct initial button states.
 */
async function getVideoById(videoId, userId = null) {
  const { rows } = await query(
    `SELECT id, title, description, category, file_path, like_count, created_at
     FROM videos WHERE id = $1`,
    [videoId]
  );

  if (rows.length === 0) {
    throw new AppError("Video not found.", 404);
  }

  const video = rows[0];

  if (userId) {
    const [likeRes, bookmarkRes] = await Promise.all([
      query("SELECT 1 FROM likes WHERE user_id = $1 AND video_id = $2", [userId, videoId]),
      query("SELECT 1 FROM bookmarks WHERE user_id = $1 AND video_id = $2", [userId, videoId]),
    ]);
    video.liked_by_me = likeRes.rows.length > 0;
    video.bookmarked_by_me = bookmarkRes.rows.length > 0;
  }

  return video;
}

module.exports = { createVideo, getAllVideos, getVideoById };

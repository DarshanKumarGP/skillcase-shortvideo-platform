const { query } = require("../config/db");
const withTransaction = require("../utils/withTransaction");
const AppError = require("../utils/AppError");

/**
 * Toggle-free, idempotent-style LIKE.
 * Uses a transaction: insert the like row, then atomically increment
 * like_count on the video — both succeed or both roll back together.
 *
 * Duplicate prevention relies on the composite primary key
 * (user_id, video_id) on the likes table: a second INSERT for the same
 * pair raises a unique_violation (23505), which we catch here and turn
 * into a clean 409 rather than letting it bubble up as a raw DB error.
 */
async function likeVideo(videoId, userId) {
  return withTransaction(async (client) => {
    const videoCheck = await client.query("SELECT id FROM videos WHERE id = $1", [videoId]);
    if (videoCheck.rows.length === 0) {
      throw new AppError("Video not found.", 404);
    }

    try {
      await client.query(
        "INSERT INTO likes (user_id, video_id) VALUES ($1, $2)",
        [userId, videoId]
      );
    } catch (err) {
      if (err.code === "23505") {
        throw new AppError("You have already liked this video.", 409);
      }
      throw err;
    }

    // Atomic increment — done in SQL, not "read then write" in JS, so
    // concurrent likes from different users can never race/overwrite each other.
    const { rows } = await client.query(
      `UPDATE videos SET like_count = like_count + 1
       WHERE id = $1
       RETURNING like_count`,
      [videoId]
    );

    return { liked: true, like_count: rows[0].like_count };
  });
}

/**
 * Remove a like (unlike) — symmetric atomic decrement.
 * Exposed for completeness; not strictly required by the spec but makes
 * the like system correct/reversible rather than one-directional.
 */
async function unlikeVideo(videoId, userId) {
  return withTransaction(async (client) => {
    const deleteRes = await client.query(
      "DELETE FROM likes WHERE user_id = $1 AND video_id = $2",
      [userId, videoId]
    );

    if (deleteRes.rowCount === 0) {
      throw new AppError("You have not liked this video.", 409);
    }

    const { rows } = await client.query(
      `UPDATE videos SET like_count = GREATEST(like_count - 1, 0)
       WHERE id = $1
       RETURNING like_count`,
      [videoId]
    );

    return { liked: false, like_count: rows[0].like_count };
  });
}

/**
 * Add a comment to a video.
 * Returns the raw inserted row; the controller attaches author_name
 * from req.user (already available from authMiddleware) to avoid an
 * extra DB round trip.
 */
async function addComment(videoId, userId, content) {
  const videoCheck = await query("SELECT id FROM videos WHERE id = $1", [videoId]);
  if (videoCheck.rows.length === 0) {
    throw new AppError("Video not found.", 404);
  }

  const { rows } = await query(
    `INSERT INTO comments (user_id, video_id, content)
     VALUES ($1, $2, $3)
     RETURNING id, user_id, video_id, content, created_at`,
    [userId, videoId, content]
  );

  return rows[0];
}

/**
 * Get all comments for a video, newest first, joined with the author's name.
 */
async function getComments(videoId) {
  const { rows } = await query(
    `SELECT c.id, c.content, c.created_at, c.user_id, u.name AS author_name
     FROM comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.video_id = $1
     ORDER BY c.created_at DESC`,
    [videoId]
  );
  return rows;
}

/**
 * Bookmark a video. Duplicate prevention via composite primary key,
 * same pattern as likeVideo.
 */
async function bookmarkVideo(videoId, userId) {
  const videoCheck = await query("SELECT id FROM videos WHERE id = $1", [videoId]);
  if (videoCheck.rows.length === 0) {
    throw new AppError("Video not found.", 404);
  }

  try {
    await query("INSERT INTO bookmarks (user_id, video_id) VALUES ($1, $2)", [
      userId,
      videoId,
    ]);
  } catch (err) {
    if (err.code === "23505") {
      throw new AppError("You have already bookmarked this video.", 409);
    }
    throw err;
  }

  return { bookmarked: true };
}

module.exports = {
  likeVideo,
  unlikeVideo,
  addComment,
  getComments,
  bookmarkVideo,
};

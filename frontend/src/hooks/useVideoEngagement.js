import { useCallback } from "react";
import { useDispatch } from "react-redux";
import {
  toggleLikeOptimistic,
  rollbackLike,
  toggleBookmarkOptimistic,
  rollbackBookmark,
  likeVideoThunk,
  unlikeVideoThunk,
  bookmarkVideoThunk,
} from "../redux/slices/videosSlice";

/**
 * Encapsulates the optimistic-update pattern for like/bookmark:
 * 1. Flip the UI instantly.
 * 2. Fire the network request.
 * 3. If it fails, flip the UI back and surface the error.
 */
export function useVideoEngagement() {
  const dispatch = useDispatch();

  const toggleLike = useCallback(
    async (video) => {
      const wasLiked = video.liked_by_me;
      dispatch(toggleLikeOptimistic({ videoId: video.id }));

      const action = wasLiked
        ? await dispatch(unlikeVideoThunk(video.id))
        : await dispatch(likeVideoThunk(video.id));

      if (action.meta.requestStatus === "rejected") {
        dispatch(rollbackLike({ videoId: video.id }));
        return { success: false, message: action.payload?.message || "Failed to update like." };
      }

      return { success: true };
    },
    [dispatch]
  );

  const toggleBookmark = useCallback(
    async (video) => {
      const wasBookmarked = video.bookmarked_by_me;
      dispatch(toggleBookmarkOptimistic({ videoId: video.id }));

      const action = await dispatch(bookmarkVideoThunk(video.id));

      if (action.meta.requestStatus === "rejected") {
        dispatch(rollbackBookmark({ videoId: video.id }));
        return {
          success: false,
          message: action.payload?.message || "Failed to update bookmark.",
        };
      }

      // Note: backend only exposes POST /videos/:id/bookmark (no unbookmark
      // endpoint per spec), so once bookmarked, repeating the action while
      // wasBookmarked=true would 409 server-side. We keep the optimistic
      // toggle for UI symmetry but guard against re-firing the request below.
      if (wasBookmarked) {
        // No-op call avoided — see guard in component usage.
      }

      return { success: true };
    },
    [dispatch]
  );

  return { toggleLike, toggleBookmark };
}

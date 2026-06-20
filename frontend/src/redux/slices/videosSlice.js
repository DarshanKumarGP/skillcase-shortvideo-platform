import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  getAllVideosRequest,
  likeVideoRequest,
  unlikeVideoRequest,
  bookmarkVideoRequest,
} from "../../api/videoApi";

const initialState = {
  items: [],
  status: "idle", // idle | loading | succeeded | failed
  error: null,
};

export const fetchVideos = createAsyncThunk(
  "videos/fetchVideos",
  async (category, { rejectWithValue }) => {
    try {
      const { data } = await getAllVideosRequest(category);
      return data.data.videos;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

/**
 * Optimistic-update thunk for liking a video.
 * The reducer flips liked/like_count immediately (see toggleLikeOptimistic
 * dispatched by the component BEFORE this thunk fires), and this thunk
 * reconciles with the server afterward. If the request fails, the
 * component is responsible for dispatching the rollback action.
 */
export const likeVideoThunk = createAsyncThunk(
  "videos/likeVideo",
  async (videoId, { rejectWithValue }) => {
    try {
      const { data } = await likeVideoRequest(videoId);
      return { videoId, like_count: data.data.like_count };
    } catch (err) {
      return rejectWithValue({ videoId, message: err.message });
    }
  }
);

export const unlikeVideoThunk = createAsyncThunk(
  "videos/unlikeVideo",
  async (videoId, { rejectWithValue }) => {
    try {
      const { data } = await unlikeVideoRequest(videoId);
      return { videoId, like_count: data.data.like_count };
    } catch (err) {
      return rejectWithValue({ videoId, message: err.message });
    }
  }
);

export const bookmarkVideoThunk = createAsyncThunk(
  "videos/bookmarkVideo",
  async (videoId, { rejectWithValue }) => {
    try {
      await bookmarkVideoRequest(videoId);
      return { videoId };
    } catch (err) {
      return rejectWithValue({ videoId, message: err.message });
    }
  }
);

const videosSlice = createSlice({
  name: "videos",
  initialState,
  reducers: {
    /**
     * Flip like state instantly in the UI, before the network request
     * resolves. This is what makes the Like button feel instant.
     */
    toggleLikeOptimistic(state, action) {
      const { videoId } = action.payload;
      const video = state.items.find((v) => v.id === videoId);
      if (!video) return;

      if (video.liked_by_me) {
        video.liked_by_me = false;
        video.like_count = Math.max(0, video.like_count - 1);
      } else {
        video.liked_by_me = true;
        video.like_count += 1;
      }
    },
    /**
     * Revert an optimistic like toggle if the server request failed.
     */
    rollbackLike(state, action) {
      const { videoId } = action.payload;
      const video = state.items.find((v) => v.id === videoId);
      if (!video) return;

      if (video.liked_by_me) {
        video.liked_by_me = false;
        video.like_count = Math.max(0, video.like_count - 1);
      } else {
        video.liked_by_me = true;
        video.like_count += 1;
      }
    },
    toggleBookmarkOptimistic(state, action) {
      const { videoId } = action.payload;
      const video = state.items.find((v) => v.id === videoId);
      if (!video) return;
      video.bookmarked_by_me = !video.bookmarked_by_me;
    },
    rollbackBookmark(state, action) {
      const { videoId } = action.payload;
      const video = state.items.find((v) => v.id === videoId);
      if (!video) return;
      video.bookmarked_by_me = !video.bookmarked_by_me;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVideos.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchVideos.fulfilled, (state, action) => {
        state.status = "succeeded";
        // Initialize client-only fields used by the UI.
        state.items = action.payload.map((v) => ({
          ...v,
          liked_by_me: v.liked_by_me ?? false,
          bookmarked_by_me: v.bookmarked_by_me ?? false,
        }));
      })
      .addCase(fetchVideos.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      // Reconcile authoritative like_count from server once it responds.
      .addCase(likeVideoThunk.fulfilled, (state, action) => {
        const video = state.items.find((v) => v.id === action.payload.videoId);
        if (video) video.like_count = action.payload.like_count;
      })
      .addCase(unlikeVideoThunk.fulfilled, (state, action) => {
        const video = state.items.find((v) => v.id === action.payload.videoId);
        if (video) video.like_count = action.payload.like_count;
      });
  },
});

export const {
  toggleLikeOptimistic,
  rollbackLike,
  toggleBookmarkOptimistic,
  rollbackBookmark,
} = videosSlice.actions;

export default videosSlice.reducer;

import api from "./axiosClient";

export const getAllVideosRequest = (category) =>
  api.get("/videos", { params: category ? { category } : {} });

export const getVideoByIdRequest = (id) => api.get(`/videos/${id}`);

export const createVideoRequest = (payload) => api.post("/videos", payload);

export const likeVideoRequest = (id) => api.post(`/videos/${id}/like`);

export const unlikeVideoRequest = (id) => api.delete(`/videos/${id}/like`);

export const addCommentRequest = (id, content) =>
  api.post(`/videos/${id}/comment`, { content });

export const getCommentsRequest = (id) => api.get(`/videos/${id}/comments`);

export const bookmarkVideoRequest = (id) => api.post(`/videos/${id}/bookmark`);

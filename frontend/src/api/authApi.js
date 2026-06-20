import api from "./axiosClient";

export const registerRequest = (payload) => api.post("/auth/register", payload);

export const loginRequest = (payload) => api.post("/auth/login", payload);

export const getMeRequest = () => api.get("/auth/me");

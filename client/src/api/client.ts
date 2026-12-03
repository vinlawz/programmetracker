import axios from "axios";

// In local dev, Vite proxies "/api" to the backend (see vite.config.ts), so the relative
// path works as-is. In production the client and server are typically deployed separately
// (e.g. client on Vercel, server on Render), so VITE_API_URL must point at the full API origin.
const apiOrigin = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");
const baseURL = apiOrigin ? `${apiOrigin}/api` : "/api";

export const api = axios.create({
  baseURL,
});

// Attach the JWT (if present) to every outgoing request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On an expired/invalid token, clear local auth state and bounce to login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

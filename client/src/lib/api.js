import axios from "axios";

// In production the server hosts this website, so the API is on the same address ("").
// In development the API runs separately on port 8080. VITE_API_URL overrides both.
export const API_URL = (import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:8080" : "")).replace(/\/$/, "");
const TOKEN_KEY = "sy_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 30000 });

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Human-readable message from an axios error. */
export function errorMessage(err, fallback = "Something went wrong. Please try again.") {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === "ECONNABORTED") return "The server took too long to respond.";
  if (err?.message === "Network Error") return "Cannot reach the server. Check your connection.";
  return fallback;
}

/** Turn an API image path (/api/images/...) into a full URL. External URLs pass through. */
export const assetUrl = (path) => (!path ? null : path.startsWith("/") ? `${API_URL}${path}` : path);

export default api;

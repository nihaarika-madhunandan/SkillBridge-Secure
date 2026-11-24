import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    } else if (!err.response) {
      err.response = {
        status: 503,
        data: { success: false, error: "Backend server is unreachable. Please ensure the server is running." }
      };
    } else if (err.response.status === 502 || err.response.status === 503) {
      err.response.data = (err.response.data && typeof err.response.data === "object" && err.response.data.error)
        ? err.response.data
        : { success: false, error: "Backend server is starting or returned 502 Bad Gateway. Please try again." };
    }
    return Promise.reject(err);
  }
);

export default api;

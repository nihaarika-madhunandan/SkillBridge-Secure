import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

let csrfToken = null;
let csrfPromise = null;

const SAFE_METHODS = new Set(["get", "head", "options"]);

export const setCsrfToken = (token) => {
  csrfToken = token || null;
};

export const clearCsrfToken = () => {
  csrfToken = null;
};

export const ensureCsrfToken = async () => {
  if (csrfToken) return csrfToken;
  if (!csrfPromise) {
    csrfPromise = api
      .get("/auth/csrf")
      .then((res) => {
        csrfToken = res.data?.data?.csrfToken || null;
        return csrfToken;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
};

api.interceptors.request.use(async (config) => {
  config.withCredentials = true;
  if (!SAFE_METHODS.has(String(config.method || "get").toLowerCase())) {
    const token = await ensureCsrfToken();
    if (token) config.headers["X-CSRF-Token"] = token;
  }
  return config;
});

api.interceptors.response.use(
  (res) => {
    const token = res.data?.csrfToken || res.data?.data?.csrfToken;
    if (token) setCsrfToken(token);
    return res;
  },
  (err) => {
    if (err.response?.status === 401 && !err.config?.skipAuthRedirect) {
      window.dispatchEvent(new Event("sb:auth-expired"));
      if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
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

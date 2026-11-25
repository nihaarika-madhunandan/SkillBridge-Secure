import api from "./api";

const dashboardService = {
  getStats: () => api.get("/dashboard/stats"),
  getActivity: () => api.get("/dashboard/activity"),
  getNotifications: (params) => api.get("/dashboard/notifications", { params }),
  getNotificationCount: () => api.get("/dashboard/notifications/count"),
  markRead: (id) => api.put(`/dashboard/notifications/${id}/read`),
  markAllRead: () => api.put("/dashboard/notifications/read-all"),
  getProgress: () => api.get("/dashboard/progress"),
};

export default dashboardService;

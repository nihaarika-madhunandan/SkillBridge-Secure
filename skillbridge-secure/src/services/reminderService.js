import api from "./api";

const reminderService = {
  getAll: (params) => api.get("/reminders", { params }),
  getStats: () => api.get("/reminders/stats"),
  getUpcoming: (limit = 5) => api.get("/reminders/upcoming", { params: { limit } }),
  getById: (id) => api.get(`/reminders/${id}`),
  create: (data) => api.post("/reminders", data),
  update: (id, data) => api.put(`/reminders/${id}`, data),
  remove: (id) => api.delete(`/reminders/${id}`),
};

export default reminderService;

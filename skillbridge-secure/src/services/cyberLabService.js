import api from "./api";

const cyberLabService = {
  getAll: (params) => api.get("/cyberlabs", { params }),
  getById: (id) => api.get(`/cyberlabs/${id}`),
  getStats: () => api.get("/cyberlabs/stats"),
  getLeaderboard: () => api.get("/cyberlabs/leaderboard"),
  create: (data) => api.post("/cyberlabs", data),
  update: (id, data) => api.put(`/cyberlabs/${id}`, data),
  remove: (id) => api.delete(`/cyberlabs/${id}`),
};

export default cyberLabService;

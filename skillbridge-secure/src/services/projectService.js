import api from "./api";

const uploadConfig = (data) =>
  data instanceof FormData ? { headers: { "Content-Type": undefined } } : {};

const projectService = {
  getAll: (params) => api.get("/projects", { params }),
  getById: (id) => api.get(`/projects/${id}`),
  getStats: () => api.get("/projects/stats"),
  create: (data) => api.post("/projects", data, uploadConfig(data)),
  update: (id, data) => api.put(`/projects/${id}`, data, uploadConfig(data)),
  remove: (id) => api.delete(`/projects/${id}`),
};

export default projectService;

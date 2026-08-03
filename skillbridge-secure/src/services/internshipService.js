import api from "./api";

const internshipService = {
  getAll: (params) => api.get("/internships", { params }),
  getById: (id) => api.get(`/internships/${id}`),
  getStats: () => api.get("/internships/stats"),
  create: (data) => api.post("/internships", data),
  update: (id, data) => api.put(`/internships/${id}`, data),
  remove: (id) => api.delete(`/internships/${id}`),
};

export default internshipService;

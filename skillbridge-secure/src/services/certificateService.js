import api from "./api";

const certificateService = {
  getAll: (params) => api.get("/certificates", { params }),
  getById: (id) => api.get(`/certificates/${id}`),
  getStats: () => api.get("/certificates/stats"),
  create: (formData) =>
    api.post("/certificates", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  update: (id, data) => api.put(`/certificates/${id}`, data),
  remove: (id) => api.delete(`/certificates/${id}`),
};

export default certificateService;

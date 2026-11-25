import api from "./api";

const uploadConfig = (data) =>
  data instanceof FormData ? { headers: { "Content-Type": undefined } } : {};

const certificateService = {
  getAll: (params) => api.get("/certificates", { params }),
  getById: (id) => api.get(`/certificates/${id}`),
  getStats: () => api.get("/certificates/stats"),
  create: (formData) => api.post("/certificates", formData, uploadConfig(formData)),
  update: (id, data) => api.put(`/certificates/${id}`, data, uploadConfig(data)),
  remove: (id) => api.delete(`/certificates/${id}`),
};

export default certificateService;

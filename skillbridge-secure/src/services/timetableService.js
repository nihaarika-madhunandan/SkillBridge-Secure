import api from "./api";

const timetableService = {
  getAll: (params) => api.get("/timetable", { params }),
  getById: (id) => api.get(`/timetable/${id}`),
  create: (data) => api.post("/timetable", data),
  update: (id, data) => api.put(`/timetable/${id}`, data),
  remove: (id) => api.delete(`/timetable/${id}`),
};

export default timetableService;

import api from "./api";

const adminService = {
  getUsers: (params) => api.get("/admin/users", { params }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getCertificates: (params) => api.get("/admin/certificates", { params }),
  approveCertificate: (id, status) =>
    api.put(`/admin/certificates/${id}`, { status }),
  getAnalytics: () => api.get("/admin/analytics"),
  getCyberLabReports: () => api.get("/admin/cyberlab-reports"),
};

export default adminService;

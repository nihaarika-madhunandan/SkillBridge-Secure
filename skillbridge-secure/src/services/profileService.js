import api from "./api";

const uploadConfig = (data) =>
  data instanceof FormData ? { headers: { "Content-Type": undefined } } : {};

const profileService = {
  getProfile: () => api.get("/profile"),
  updateProfile: (data) => api.put("/profile", data),
  uploadPhoto: (formData) => api.post("/profile/photo", formData, uploadConfig(formData)),
  uploadResume: (formData) => api.post("/profile/resume", formData, uploadConfig(formData)),
  deleteAccount: () => api.delete("/profile"),
  changePassword: (data) => api.put("/auth/change-password", data),
};

export default profileService;

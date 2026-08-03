import api from "./api";

const profileService = {
  getProfile: () => api.get("/profile"),
  updateProfile: (data) => api.put("/profile", data),
  uploadPhoto: (formData) =>
    api.post("/profile/photo", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  uploadResume: (formData) =>
    api.post("/profile/resume", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  deleteAccount: () => api.delete("/profile"),
};

export default profileService;

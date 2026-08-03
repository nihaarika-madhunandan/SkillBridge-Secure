import api from "./api";

const passwordService = {
  analyze: (password) => api.post("/password/analyze", { password }),
};

export default passwordService;

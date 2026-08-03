import api from "./api";

const urlService = {
  analyze: (url) => api.post("/url/analyze", { url }),
};

export default urlService;

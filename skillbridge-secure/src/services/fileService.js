import api from "./api";

export const getUploadUrl = (path) => {
  if (!path) return null;
  const normalized = String(path).replace(/\\/g, "/");
  const markerIndex = normalized.lastIndexOf("/uploads/");
  const relative = markerIndex !== -1
    ? normalized.slice(markerIndex + "/uploads/".length)
    : normalized.replace(/^\/+/, "");
  const segments = relative.split("/").filter(Boolean).map((segment) => encodeURIComponent(segment));
  return segments.length ? `/api/uploads/${segments.join("/")}` : null;
};

export const fetchUploadBlobUrl = async (path) => {
  const url = getUploadUrl(path);
  if (!url) return null;
  const res = await api.get(url, { responseType: "blob" });
  return URL.createObjectURL(res.data);
};

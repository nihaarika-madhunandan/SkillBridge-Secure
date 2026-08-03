export const INTERNSHIP_STATUSES = [
  { value: "", label: "All Statuses" },
  { value: "applied", label: "Applied" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
];

export const PROJECT_STATUSES = [
  { value: "", label: "All Statuses" },
  { value: "planned", label: "Planned" },
  { value: "in-progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

export const CERT_STATUSES = [
  { value: "", label: "All Statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

export const CYBER_PLATFORMS = [
  { value: "", label: "All Platforms" },
  { value: "tryhackme", label: "TryHackMe" },
  { value: "hackthebox", label: "Hack The Box" },
  { value: "portswigger", label: "PortSwigger" },
  { value: "overthewire", label: "OverTheWire" },
  { value: "other", label: "Other" },
];

export const DIFFICULTY_LEVELS = [
  { value: "", label: "All Difficulties" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
  { value: "insane", label: "Insane" },
];

export const STATUS_COLORS = {
  applied: "info",
  ongoing: "primary",
  completed: "success",
  rejected: "danger",
  planned: "secondary",
  "in-progress": "warning",
  pending: "warning",
  approved: "success",
  rejected: "danger",
  easy: "success",
  medium: "warning",
  hard: "danger",
  insane: "dark",
};

export const STRENGTH_COLORS = {
  weak: "#dc3545",
  medium: "#ffc107",
  strong: "#28a745",
  "very-strong": "#0d6efd",
};

export const NAV_ITEMS = [
  { path: "/dashboard", label: "Dashboard", icon: "\u2302" },
  { path: "/projects", label: "Projects", icon: "\u2699" },
  { path: "/internships", label: "Internships", icon: "\u2605" },
  { path: "/certificates", label: "Certificates", icon: "\u2606" },
  { path: "/cyberlabs", label: "Cyber Labs", icon: "\u26C1" },
  { path: "/password-checker", label: "Password Checker", icon: "\u26BF" },
  { path: "/url-checker", label: "URL Checker", icon: "\u260E" },
  { path: "/profile", label: "Profile", icon: "\u263A" },
];

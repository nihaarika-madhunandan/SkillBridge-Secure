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
  dismissed: "secondary",
  easy: "success",
  medium: "warning",
  hard: "danger",
  insane: "dark",
  low: "info",
  high: "danger",
  urgent: "danger",
};

export const DAYS_OF_WEEK = [
  { value: "monday", label: "Monday", short: "Mon" },
  { value: "tuesday", label: "Tuesday", short: "Tue" },
  { value: "wednesday", label: "Wednesday", short: "Wed" },
  { value: "thursday", label: "Thursday", short: "Thu" },
  { value: "friday", label: "Friday", short: "Fri" },
  { value: "saturday", label: "Saturday", short: "Sat" },
  { value: "sunday", label: "Sunday", short: "Sun" },
];

export const TIMETABLE_CATEGORIES = [
  { value: "class", label: "Class / Lecture" },
  { value: "study", label: "Self Study" },
  { value: "lab", label: "Cyber Lab" },
  { value: "project", label: "Project Work" },
  { value: "internship", label: "Internship" },
  { value: "exam", label: "Exam Prep" },
  { value: "personal", label: "Personal" },
  { value: "other", label: "Other" },
];

export const TIMETABLE_COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#06b6d4",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#3b82f6",
];

export const REMINDER_CATEGORIES = [
  { value: "assignment", label: "Assignment" },
  { value: "exam", label: "Exam" },
  { value: "project_deadline", label: "Project Deadline" },
  { value: "interview", label: "Interview" },
  { value: "personal", label: "Personal Task" },
];

export const REMINDER_PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export const REMINDER_LEAD_TIMES = [
  { value: 0, label: "At due date & time" },
  { value: 15, label: "15 minutes before" },
  { value: 30, label: "30 minutes before" },
  { value: 60, label: "1 hour before" },
  { value: 1440, label: "1 day before" },
];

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

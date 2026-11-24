export const SWEET_MESSAGE_CATEGORIES = {
  welcome: [
    { icon: "\u2728", text: "Welcome! Every small step counts toward your future." },
    { icon: "\uD83D\uDC4B", text: "Great to see you! Ready to make progress today?" },
    { icon: "\uD83C\uDF1F", text: "A fresh session, a fresh opportunity — you've got this!" },
    { icon: "\uD83D\uDE80", text: "You're doing amazing! Let's make today productive." },
  ],
  motivational: [
    { icon: "\uD83C\uDF1F", text: "You're doing amazing!" },
    { icon: "\uD83D\uDE80", text: "One step closer to your dream career!" },
    { icon: "\uD83C\uDF31", text: "Keep learning, keep growing!" },
    { icon: "\uD83D\uDCAA", text: "Consistency builds mastery — keep up the great momentum!" },
  ],
  study: [
    { icon: "\uD83D\uDCDA", text: "Keep learning, keep growing! Focused sessions build lasting skill." },
    { icon: "\u23F3", text: "Every hour you invest in learning compounds over time." },
    { icon: "\uD83C\uDFAF", text: "Planned study turns big goals into achievable daily wins!" },
    { icon: "\uD83D\uDCA1", text: "Curiosity today becomes expertise tomorrow!" },
  ],
  cybersecurity: [
    { icon: "\uD83D\uDEE1\uFE0F", text: "Sharp defense starts with daily practice — keep securing!" },
    { icon: "\uD83D\uDD10", text: "One lab at a time, you're building real security instincts!" },
    { icon: "\uD83E\uDDE9", text: "Great security habits protect both your code and your career!" },
    { icon: "\u26E8", text: "Stay curious, stay secure — you're leveling up!" },
  ],
  productivity: [
    { icon: "\u2705", text: "Goal checked off! Look at that momentum." },
    { icon: "\uD83C\uDFC6", text: "Another task completed — you're doing amazing!" },
    { icon: "\uD83D\uDCC5", text: "Organized schedules free your mind for deeper work!" },
    { icon: "\u26A1", text: "Task finished! One step closer to your dream career!" },
  ],
};

const GLOBAL_COOLDOWN_KEY = "sb_sweet_last_global_ts";
const TRIGGER_COOLDOWN_PREFIX = "sb_sweet_trigger_";
const LAST_MSG_PREFIX = "sb_sweet_last_msg_";
const DEFAULT_GLOBAL_COOLDOWN_MS = 25000;

/**
 * Picks a message from a category without repeating the previous pick in that category.
 */
export function getSweetMessage(category = "motivational") {
  const pool = SWEET_MESSAGE_CATEGORIES[category] || SWEET_MESSAGE_CATEGORIES.motivational;
  let lastIndex = -1;
  try {
    const raw = sessionStorage.getItem(`${LAST_MSG_PREFIX}${category}`);
    if (raw !== null) lastIndex = parseInt(raw, 10);
  } catch {
    // Ignore storage unavailability
  }

  let idx = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && idx === lastIndex) {
    idx = (idx + 1) % pool.length;
  }

  try {
    sessionStorage.setItem(`${LAST_MSG_PREFIX}${category}`, String(idx));
  } catch {
    // Ignore storage unavailability
  }

  return pool[idx];
}

/**
 * Checks whether an automated sweet toast should be displayed based on global and per-trigger cooldowns.
 */
export function canShowSweetToast(triggerKey = "general", cooldownMs = 60000, respectGlobalCooldown = true) {
  const now = Date.now();
  try {
    if (respectGlobalCooldown) {
      const lastGlobal = parseInt(sessionStorage.getItem(GLOBAL_COOLDOWN_KEY) || "0", 10);
      if (now - lastGlobal < DEFAULT_GLOBAL_COOLDOWN_MS) {
        return false;
      }
    }

    const lastTrigger = parseInt(sessionStorage.getItem(`${TRIGGER_COOLDOWN_PREFIX}${triggerKey}`) || "0", 10);
    if (now - lastTrigger < cooldownMs) {
      return false;
    }

    sessionStorage.setItem(GLOBAL_COOLDOWN_KEY, String(now));
    sessionStorage.setItem(`${TRIGGER_COOLDOWN_PREFIX}${triggerKey}`, String(now));
    return true;
  } catch {
    return true;
  }
}

export function getAllCategories() {
  return Object.keys(SWEET_MESSAGE_CATEGORIES);
}

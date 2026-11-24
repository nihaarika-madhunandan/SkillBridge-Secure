import { createContext, useState, useCallback } from "react";
import { canShowSweetToast, getSweetMessage } from "../utils/sweetMessages";

const ToastContext = createContext(null);

let toastId = 0;

const TYPE_META = {
  success: { cls: "sb-toast-success", icon: "\u2713", label: "Success" },
  error: { cls: "sb-toast-error", icon: "\u26A0", label: "Notice" },
  warning: { cls: "sb-toast-warning", icon: "\u26A0", label: "Heads up" },
  info: { cls: "sb-toast-info", icon: "\uD83D\uDD14", label: "Update" },
  sweet: { cls: "sb-toast-sweet", icon: "\u2728", label: "Keep Going" },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = "success", options = {}) => {
    const id = ++toastId;
    const duration = options.duration || (type === "sweet" ? 4500 : 4000);
    const meta = TYPE_META[type] || TYPE_META.info;
    const toastObj = {
      id,
      message,
      type,
      icon: options.icon || meta.icon,
      title: options.title || meta.label,
      duration,
    };

    setToasts((prev) => [...prev.slice(-2), toastObj]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  /**
   * Displays a sweet, motivational toast governed by global & per-trigger cooldowns.
   * Returns true if shown, false if throttled so the caller never spams the user.
   */
  const showSweetToast = useCallback((category = "motivational", options = {}) => {
    const {
      triggerKey = category,
      cooldownMs = 60000,
      respectGlobalCooldown = true,
      prefix = "",
      title = "SkillBridge Boost",
    } = options;

    if (!canShowSweetToast(triggerKey, cooldownMs, respectGlobalCooldown)) {
      return false;
    }

    const picked = getSweetMessage(category);
    const fullMessage = prefix ? `${prefix} ${picked.text}` : picked.text;
    showToast(fullMessage, "sweet", { icon: picked.icon, title, duration: 4800 });
    return true;
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, showSweetToast }}>
      {children}
      <div
        className="sb-toast-container position-fixed top-0 end-0 p-3"
        style={{ zIndex: 9999 }}
        aria-live="polite"
      >
        {toasts.map((toast) => {
          const meta = TYPE_META[toast.type] || TYPE_META.info;
          return (
            <div
              key={toast.id}
              className={`sb-toast ${meta.cls} show`}
              role="status"
            >
              <div className="sb-toast-icon" aria-hidden="true">{toast.icon}</div>
              <div className="sb-toast-content">
                <div className="sb-toast-title">{toast.title}</div>
                <div className="sb-toast-message">{toast.message}</div>
              </div>
              <button
                type="button"
                className="sb-toast-close"
                aria-label="Close notification"
                onClick={() => removeToast(toast.id)}
              >
                {"\u00D7"}
              </button>
              <div
                className="sb-toast-progress"
                style={{ animationDuration: `${toast.duration}ms` }}
              />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export default ToastContext;

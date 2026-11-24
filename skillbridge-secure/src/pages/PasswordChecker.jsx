import { useState } from "react";
import passwordService from "../services/passwordService";
import useToast from "../hooks/useToast";

const STRENGTH_CONFIG = {
  weak: { color: "#dc3545", label: "Weak", width: "25%", bgClass: "bg-danger" },
  medium: { color: "#ffc107", label: "Medium", width: "50%", bgClass: "bg-warning" },
  strong: { color: "#28a745", label: "Strong", width: "75%", bgClass: "bg-success" },
  "very-strong": { color: "#0d6efd", label: "Very Strong", width: "100%", bgClass: "bg-primary" },
};

export default function PasswordChecker() {
  const { showToast, showSweetToast } = useToast();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const analyze = async () => {
    if (!password) return showToast("Enter a password to analyze", "warning");
    setLoading(true);
    try {
      const res = await passwordService.analyze(password);
      if (res.data.success) {
        setResult(res.data.data);
        if (["strong", "very-strong"].includes(res.data.data?.strength)) {
          showSweetToast("cybersecurity", {
            triggerKey: "password-strong",
            cooldownMs: 90000,
            prefix: "Strong password!",
            title: "Cyber Hygiene",
          });
        }
      }
    } catch { showToast("Analysis failed", "error"); }
    finally { setLoading(false); }
  };

  const strength = result ? STRENGTH_CONFIG[result.strength] || STRENGTH_CONFIG.weak : null;

  return (
    <div className="password-checker-page">
      <h2 className="mb-2">{"\uD83D\uDD11"} Password Strength Checker</h2>
      <p className="text-muted mb-4">Analyze your password strength and get security recommendations</p>
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="glass-card p-4">
            <div className="mb-3">
              <label className="form-label">Enter Password</label>
              <div className="input-group">
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-control form-control-lg"
                  placeholder="Type your password..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && analyze()}
                />
                <button className="btn btn-outline-secondary" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? "\uD83D\uDC41" : "\uD83D\uDE48"}
                </button>
              </div>
            </div>
            <button className="btn btn-primary-gradient w-100" onClick={analyze} disabled={loading}>
              {loading ? <><span className="spinner-border spinner-border-sm me-2" /> Analyzing...</> : "Analyze Password"}
            </button>
          </div>
        </div>

        {result && (
          <div className="col-lg-6">
            <div className="glass-card p-4">
              <h5 className="mb-3">Analysis Results</h5>
              <div className="strength-display mb-4">
                <div className="d-flex justify-content-between mb-2">
                  <span className="fw-bold">Strength: {strength?.label}</span>
                  <span className="fw-bold">{result.score}/100</span>
                </div>
                <div className="progress" style={{ height: "16px" }}>
                  <div
                    className={`progress-bar ${strength?.bgClass}`}
                    style={{ width: strength?.width, transition: "width 0.5s ease" }}
                  />
                </div>
              </div>

              <div className="mb-3">
                <h6>{"\u23F1"} Estimated Crack Time</h6>
                <p className="fw-bold text-primary fs-5">{result.crackTime || "Instant"}</p>
              </div>

              <div className="mb-3">
                <h6 className="mb-2">Checks</h6>
                <div className="checks-grid">
                  {[
                    { label: "Length (8+)", pass: result.length_ok },
                    { label: "Uppercase", pass: result.has_uppercase },
                    { label: "Lowercase", pass: result.has_lowercase },
                    { label: "Numbers", pass: result.has_numbers },
                    { label: "Special Characters", pass: result.has_symbols },
                    { label: "No Repeated Chars", pass: !result.has_repeated },
                    { label: "No Sequential", pass: !result.has_sequential },
                  ].map((check, i) => (
                    <div key={i} className="check-item d-flex align-items-center gap-2 py-1">
                      <span className={check.pass ? "text-success" : "text-danger"}>
                        {check.pass ? "\u2713" : "\u2717"}
                      </span>
                      <span className={check.pass ? "" : "text-muted"}>{check.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {result.suggestions && result.suggestions.length > 0 && (
                <div>
                  <h6 className="mb-2">{"\uD83D\uDCA1"} Suggestions</h6>
                  <ul className="list-unstyled">
                    {result.suggestions.map((s, i) => (
                      <li key={i} className="py-1 small">{"\u2022"} {s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

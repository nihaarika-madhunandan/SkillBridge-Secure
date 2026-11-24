import { useState } from "react";
import urlService from "../services/urlService";
import useToast from "../hooks/useToast";

const STATUS_CONFIG = {
  safe: { color: "#28a745", label: "Safe", icon: "\u2713" },
  warning: { color: "#ffc107", label: "Warning", icon: "\u26A0" },
  danger: { color: "#dc3545", label: "Danger", icon: "\u26D4" },
};

export default function URLChecker() {
  const { showToast, showSweetToast } = useToast();
  const [url, setUrl] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const analyze = async () => {
    if (!url.trim()) return showToast("Enter a URL to check", "warning");
    setLoading(true);
    try {
      const res = await urlService.analyze(url);
      if (res.data.success) {
        setResult(res.data.data);
        if (res.data.data?.status === "safe") {
          showSweetToast("cybersecurity", {
            triggerKey: "url-safe",
            cooldownMs: 90000,
            prefix: "Verified URL!",
            title: "Safe Browsing",
          });
        }
      }
    } catch { showToast("Analysis failed", "error"); }
    finally { setLoading(false); }
  };

  const status = result ? STATUS_CONFIG[result.status] || STATUS_CONFIG.warning : null;

  return (
    <div className="url-checker-page">
      <h2 className="mb-2">{"\uD83D\uDD17"} URL Safety Checker</h2>
      <p className="text-muted mb-4">Check if a URL is safe before clicking</p>
      <div className="glass-card p-4 mb-4">
        <div className="input-group input-group-lg">
          <span className="input-group-text bg-transparent">{"\uD83D\uDD17"}</span>
          <input
            type="url"
            className="form-control"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && analyze()}
          />
          <button className="btn btn-primary-gradient" onClick={analyze} disabled={loading}>
            {loading ? <><span className="spinner-border spinner-border-sm me-2" /> Checking...</> : "Check URL"}
          </button>
        </div>
      </div>

      {result && (
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="glass-card p-4">
              <div className="d-flex align-items-center gap-3 mb-4">
                <div
                  className="safety-badge"
                  style={{ backgroundColor: status?.color, width: 80, height: 80, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <span className="text-white fs-1">{status?.icon}</span>
                </div>
                <div>
                  <h3 className="mb-0" style={{ color: status?.color }}>{status?.label}</h3>
                  <p className="text-muted mb-0">Safety Score: {result.score || 0}/100</p>
                </div>
              </div>

              <div className="mb-4">
                <div className="progress" style={{ height: "12px" }}>
                  <div
                    className="progress-bar"
                    style={{ width: `${result.score || 0}%`, backgroundColor: status?.color }}
                  />
                </div>
              </div>

              <h6>Analysis Details</h6>
              <div className="row g-3">
                {[
                  { label: "HTTPS", value: result.is_https ? "Yes" : "No", pass: result.is_https },
                  { label: "Domain", value: result.domain || "Unknown" },
                  { label: "Has IP Address", value: result.has_ip ? "Yes (Suspicious)" : "No", pass: !result.has_ip },
                  { label: "Suspicious Keywords", value: result.has_suspicious_keywords ? "Detected" : "None", pass: !result.has_suspicious_keywords },
                  { label: "Special Characters", value: result.has_special_chars ? "Many" : "Normal", pass: !result.has_special_chars },
                  { label: "Unsafe Patterns", value: result.has_unsafe_patterns ? "Detected" : "None", pass: !result.has_unsafe_patterns },
                ].map((item, i) => (
                  <div key={i} className="col-md-6">
                    <div className="d-flex justify-content-between align-items-center p-2 rounded" style={{ backgroundColor: "var(--code-bg)" }}>
                      <span className="small">{item.label}</span>
                      <span className={`small fw-bold ${item.pass === false ? "text-danger" : item.pass === true ? "text-success" : ""}`}>
                        {item.value}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="glass-card p-4">
              <h6>{"\uD83D\uDCCB"} URL Details</h6>
              <div className="url-detail-item py-2 border-bottom">
                <small className="text-muted d-block">Full URL</small>
                <small className="word-break">{result.url || url}</small>
              </div>
              <div className="url-detail-item py-2 border-bottom">
                <small className="text-muted d-block">Protocol</small>
                <small>{result.is_https ? "HTTPS (Secure)" : "HTTP (Not Secure)"}</small>
              </div>
              <div className="url-detail-item py-2">
                <small className="text-muted d-block">Last Checked</small>
                <small>{new Date().toLocaleString()}</small>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

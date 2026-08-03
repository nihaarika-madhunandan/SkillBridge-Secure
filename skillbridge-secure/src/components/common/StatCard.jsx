export default function StatCard({ title, value, icon, color = "primary", trend }) {
  return (
    <div className="stat-card glass-card">
      <div className="stat-card-body">
        <div className="stat-icon" style={{ backgroundColor: `var(--${color}-rgb, rgba(102,126,234,0.15))` }}>
          <span style={{ fontSize: "1.5rem" }}>{icon}</span>
        </div>
        <div className="stat-info">
          <h3 className="stat-value">{value ?? 0}</h3>
          <p className="stat-title">{title}</p>
        </div>
      </div>
      {trend !== undefined && (
        <div className={`stat-trend ${trend >= 0 ? "trend-up" : "trend-down"}`}>
          {trend >= 0 ? "\u2191" : "\u2193"} {Math.abs(trend)}%
        </div>
      )}
    </div>
  );
}

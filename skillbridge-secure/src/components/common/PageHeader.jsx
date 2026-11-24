export default function PageHeader({ title, subtitle, actionLabel, onAction }) {
  return (
    <div className="page-header d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
      <div>
        <h2 className="page-title fw-bold" style={{ letterSpacing: "-0.02em" }}>{title}</h2>
        {subtitle && <p className="page-subtitle text-muted mb-0 mt-1">{subtitle}</p>}
      </div>
      {actionLabel && onAction && (
        <button className="btn btn-primary-gradient shadow-sm" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

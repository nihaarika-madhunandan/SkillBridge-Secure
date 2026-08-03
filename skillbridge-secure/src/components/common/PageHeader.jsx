export default function PageHeader({ title, subtitle, actionLabel, onAction }) {
  return (
    <div className="page-header d-flex justify-content-between align-items-center mb-4">
      <div>
        <h2 className="page-title">{title}</h2>
        {subtitle && <p className="page-subtitle text-muted mb-0">{subtitle}</p>}
      </div>
      {actionLabel && onAction && (
        <button className="btn btn-primary-gradient" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

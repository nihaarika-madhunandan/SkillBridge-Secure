export default function EmptyState({ icon = "\uD83D\uDCED", title, message, actionLabel, onAction }) {
  return (
    <div className="empty-state text-center py-5">
      <div className="empty-state-icon">{icon}</div>
      <h4 className="mt-3">{title}</h4>
      {message && <p className="text-muted">{message}</p>}
      {actionLabel && onAction && (
        <button className="btn btn-primary-gradient mt-3" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

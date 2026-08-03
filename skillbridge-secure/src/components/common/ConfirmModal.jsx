export default function ConfirmModal({ show, onHide, onConfirm, title, message, confirmText = "Confirm", variant = "danger" }) {
  if (!show) return null;

  return (
    <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className={`modal-content glass-card border-0`}>
          <div className="modal-header border-0">
            <h5 className="modal-title">{title}</h5>
            <button className="btn-close" onClick={onHide} />
          </div>
          <div className="modal-body">
            <p>{message}</p>
          </div>
          <div className="modal-footer border-0">
            <button className="btn btn-secondary" onClick={onHide}>Cancel</button>
            <button className={`btn btn-${variant}`} onClick={() => { onConfirm(); onHide(); }}>
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

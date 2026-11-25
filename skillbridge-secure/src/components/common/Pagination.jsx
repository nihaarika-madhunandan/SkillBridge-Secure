export default function Pagination({ currentPage, totalPages, onPageChange }) {
  const safeTotalPages = Math.max(1, parseInt(totalPages, 10) || 1);
  const safeCurrentPage = Math.min(Math.max(parseInt(currentPage, 10) || 1, 1), safeTotalPages);

  if (safeTotalPages <= 1) return null;

  const pages = [];
  const start = Math.max(1, safeCurrentPage - 2);
  const end = Math.min(safeTotalPages, safeCurrentPage + 2);

  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <nav className="d-flex justify-content-center mt-4">
      <ul className="pagination">
        <li className={`page-item ${safeCurrentPage === 1 ? "disabled" : ""}`}>
          <button
            className="page-link"
            disabled={safeCurrentPage === 1}
            onClick={() => { if (safeCurrentPage > 1) onPageChange(safeCurrentPage - 1); }}
          >
            {"\u00AB"}
          </button>
        </li>
        {start > 1 && (
          <>
            <li className="page-item">
              <button className="page-link" onClick={() => onPageChange(1)}>1</button>
            </li>
            {start > 2 && <li className="page-item disabled"><span className="page-link">...</span></li>}
          </>
        )}
        {pages.map((p) => (
          <li key={p} className={`page-item ${p === safeCurrentPage ? "active" : ""}`}>
            <button className="page-link" onClick={() => onPageChange(p)}>{p}</button>
          </li>
        ))}
        {end < safeTotalPages && (
          <>
            {end < safeTotalPages - 1 && <li className="page-item disabled"><span className="page-link">...</span></li>}
            <li className="page-item">
              <button className="page-link" onClick={() => onPageChange(safeTotalPages)}>{safeTotalPages}</button>
            </li>
          </>
        )}
        <li className={`page-item ${safeCurrentPage === safeTotalPages ? "disabled" : ""}`}>
          <button
            className="page-link"
            disabled={safeCurrentPage === safeTotalPages}
            onClick={() => { if (safeCurrentPage < safeTotalPages) onPageChange(safeCurrentPage + 1); }}
          >
            {"\u00BB"}
          </button>
        </li>
      </ul>
    </nav>
  );
}

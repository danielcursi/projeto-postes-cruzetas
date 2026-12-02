import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, totalPages, total, onPageChange, loading }) {
  const safeTotalPages = Math.max(1, totalPages || 1);
  const canPrev = page > 1 && !loading;
  const canNext = page < safeTotalPages && !loading;

  return (
    <nav className="pagination" aria-label="Paginação do histórico">
      <p className="pagination__info">
        Página <strong>{page}</strong> de <strong>{safeTotalPages}</strong>
        <span aria-hidden="true">•</span>
        {total} {total === 1 ? 'registro' : 'registros'}
      </p>
      <div className="pagination__actions">
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={() => onPageChange(page - 1)}
          disabled={!canPrev}
        >
          <ChevronLeft size={16} aria-hidden="true" />
          Anterior
        </button>
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={() => onPageChange(page + 1)}
          disabled={!canNext}
        >
          Próxima
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

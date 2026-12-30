/*
 * Projet : CloudCollectionApp
 * Date de creation : 2026-12-30
 * Auteurs : OpenAI ChatGPT, Codex, Binda Sébastien
 * Licence : Apache 2.0
 * Description : controles de pagination reutilisables pour les listes.
 */

/**
 * Affiche les controles de pagination d'une liste.
 *
 * @param {Object} props - Configuration de la pagination.
 * @param {Object|null} props.pagination - Etat et callbacks de pagination.
 * @param {number} props.rowCount - Nombre de lignes actuellement affichees.
 * @param {string} props.ariaLabel - Libelle accessible du bloc.
 * @returns {import("react").JSX.Element|null} Controles ou absence de pagination.
 */
function ListPagination({ pagination, rowCount = 0, ariaLabel = "Pagination de la liste" }) {
  if (!pagination) {
    return null;
  }

  const page = Number.isFinite(pagination.page) ? pagination.page : 0;
  const size = Number.isFinite(pagination.size) ? pagination.size : rowCount;
  const totalPages = Math.max(1, pagination.totalPages || 1);
  const totalElements = pagination.totalElements;
  const sizeOptions = pagination.sizeOptions || [];
  const canGoPrevious = page > 0 && !pagination.isLoading;
  const canGoNext = page + 1 < totalPages && !pagination.isLoading;

  return (
    <div className="tablePagination" aria-label={ariaLabel}>
      <div className="tablePaginationSummary">
        <span>
          Page {page + 1} / {totalPages}
        </span>
        {Number.isFinite(totalElements) ? <span>{totalElements} elements</span> : null}
      </div>
      <div className="tablePaginationControls">
        {sizeOptions.length > 0 && pagination.onSizeChange ? (
          <label>
            <span>Taille</span>
            <select
              value={size}
              disabled={pagination.isLoading}
              onChange={(event) => pagination.onSizeChange(Number(event.target.value))}
            >
              {sizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <button
          type="button"
          disabled={!canGoPrevious}
          onClick={() => pagination.onPageChange?.(page - 1)}
        >
          Precedent
        </button>
        <button
          type="button"
          disabled={!canGoNext}
          onClick={() => pagination.onPageChange?.(page + 1)}
        >
          Suivant
        </button>
      </div>
    </div>
  );
}

export default ListPagination;

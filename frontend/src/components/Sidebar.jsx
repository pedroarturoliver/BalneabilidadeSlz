import { StatusBadge } from './StatusBadge.jsx';
import { STATUS } from '../utils/status.js';

const FILTERS = [{ key: 'TODOS', label: 'Todas' }, ...Object.entries(STATUS).map(([key, s]) => ({ key, label: s.label }))];

export function Sidebar({
  isLoading,
  isError,
  visiblePoints,
  selectedPoint,
  statusFilter,
  setStatusFilter,
  search,
  setSearch,
  selectPoint,
}) {
  return (
    <aside className="sidebar">
      <input
        className="search"
        type="search"
        placeholder="Buscar praia ou ponto..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="filters" role="tablist">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            role="tab"
            aria-selected={statusFilter === f.key}
            className={statusFilter === f.key ? 'chip active' : 'chip'}
            onClick={() => setStatusFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading && <p className="muted">Carregando pontos...</p>}
      {isError && <p className="error">Não foi possível carregar os dados.</p>}

      <ul className="point-list">
        {visiblePoints.map((p) => (
          <li key={p.code}>
            <button
              className={selectedPoint?.code === p.code ? 'point-card selected' : 'point-card'}
              onClick={() => selectPoint(p.code)}
            >
              <div>
                <strong>{p.beach}</strong>
                <span className="muted small">Ponto {p.code}</span>
              </div>
              <StatusBadge status={p.status} />
            </button>
          </li>
        ))}
        {!isLoading && visiblePoints.length === 0 && (
          <li className="muted">Nenhum ponto encontrado.</li>
        )}
      </ul>
    </aside>
  );
}

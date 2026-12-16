import { StatusBadge } from './StatusBadge.jsx';
import { STATUS, formatPeriod, reportName } from '../utils/status.js';
import '../styles/map.css';

const FILTERS = [
  { key: 'TODOS', label: 'Todas' },
  ...Object.entries(STATUS).map(([key, { label }]) => ({ key, label })),
];

export function Sidebar({
  isLoading,
  isError,
  visiblePoints,
  selectedPoint,
  statusFilter,
  setStatusFilter,
  beaches,
  beachFilter,
  setBeachFilter,
  search,
  setSearch,
  selectPoint,
  summary,
  reportId,
  setReportId,
  isReportLoading,
}) {
  return (
    <aside className="map-sidebar" aria-labelledby="map-sidebar-heading">
      <h1 id="map-sidebar-heading">Pontos monitorados</h1>
      {reportId && summary?.report && (
        <div className="report-notice" role="status">
          {isReportLoading ? (
            <span>Carregando laudo…</span>
          ) : (
            <span>
              Você está vendo o <strong>{reportName(summary.report)}</strong> (
              {formatPeriod(summary.report)}).
            </span>
          )}
          <button type="button" onClick={() => setReportId(null)}>
            Voltar ao mais recente
          </button>
        </div>
      )}
      <input
        className="point-search"
        type="search"
        aria-label="Buscar praia ou ponto"
        placeholder="Buscar praia ou ponto…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <select
        className="beach-filter"
        aria-label="Filtrar por praia"
        value={beachFilter}
        onChange={(e) => setBeachFilter(e.target.value)}
      >
        <option value="TODAS">Todas as praias</option>
        {beaches.map(({ name, count }) => (
          <option key={name} value={name}>
            {name} ({count} {count === 1 ? 'ponto' : 'pontos'})
          </option>
        ))}
      </select>

      <div className="point-filters" role="group" aria-label="Filtrar por balneabilidade">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={statusFilter === key}
            onClick={() => setStatusFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="point-results">
        {isLoading && (
          <p className="point-feedback" role="status">
            Carregando pontos…
          </p>
        )}
        {isError && (
          <p className="point-feedback error" role="alert">
            Não foi possível carregar os dados.
          </p>
        )}
        {!isLoading && !isError && visiblePoints.length === 0 && (
          <div className="point-feedback" role="status">
            {search.trim() || beachFilter !== 'TODAS' ? (
              <>
                <strong>Nenhum ponto encontrado</strong>
                <p>Tente outra praia, outro código de ponto ou outro filtro.</p>
              </>
            ) : statusFilter !== 'TODOS' ? (
              <>
                <strong>Nenhum ponto com este status</strong>
                <p>Escolha outro filtro para ver os pontos no mapa.</p>
              </>
            ) : (
              <strong>Nenhum ponto monitorado disponível</strong>
            )}
          </div>
        )}

        {visiblePoints.length > 0 && (
          <ul className="point-list">
            {visiblePoints.map((point) => (
              <li key={point.code}>
                <button
                  type="button"
                  className="point-card"
                  aria-pressed={selectedPoint?.code === point.code}
                  onClick={() => selectPoint(point.code)}
                >
                  <span className="point-card-text">
                    <strong>{point.beach}</strong>
                    <span>Ponto {point.code}</span>
                  </span>
                  <StatusBadge status={point.status} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

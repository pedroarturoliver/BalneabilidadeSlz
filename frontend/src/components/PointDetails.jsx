import { usePointHistory } from '../hooks/useBalneability.js';
import { StatusBadge } from './StatusBadge.jsx';
import { formatDate, getStatus } from '../utils/status.js';

export function PointDetails({ point, onClose }) {
  const { data, isLoading } = usePointHistory(point.code);

  return (
    <section className="details" aria-label={`Detalhes de ${point.beach}`}>
      <header className="details-header">
        <div>
          <h2>{point.beach}</h2>
          <span className="muted small">
            Ponto {point.code} · Coleta em {formatDate(point.sampledAt)}
          </span>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Fechar">
          ×
        </button>
      </header>

      <StatusBadge status={point.status} />
      {point.description && <p>{point.description}</p>}

      <h3>Histórico</h3>
      {isLoading && <p className="muted">Carregando...</p>}

      <div className="history-strip">
        {data?.history.map((h, i) => (
          <span
            key={i}
            className="history-cell"
            title={`${formatDate(h.sampledAt)} — ${getStatus(h.status).label}`}
            style={{ background: getStatus(h.status).color }}
          />
        ))}
      </div>

      <ul className="history-list">
        {data?.history.slice(0, 8).map((h, i) => (
          <li key={i}>
            <span>{formatDate(h.sampledAt)}</span>
            <StatusBadge status={h.status} />
            {h.report?.sourceUrl && (
              <a href={h.report.sourceUrl} target="_blank" rel="noreferrer">
                Laudo
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

import { useEffect, useRef } from 'react';
import { usePointHistory } from '../hooks/useBalneability.js';
import { StatusBadge } from './StatusBadge.jsx';
import { formatDate, getStatus } from '../utils/status.js';

export function PointDetails({ point, onClose }) {
  const { data, isLoading, isError } = usePointHistory(point.code);
  const history = data?.history ?? [];
  const closeButton = useRef(null);
  const selectionTrigger = useRef(null);

  useEffect(() => {
    if (document.activeElement !== closeButton.current) {
      selectionTrigger.current = document.activeElement;
    }
    closeButton.current?.focus();
  }, [point.code]);

  function closeDetails() {
    selectionTrigger.current?.focus();
    onClose();
  }

  return (
    <section
      className="point-details"
      aria-labelledby="point-details-heading"
      onKeyDown={(event) => {
        if (event.key === 'Escape') closeDetails();
      }}
    >
      <header className="point-details-header">
        <div>
          <h2 id="point-details-heading">{point.beach}</h2>
          <p>
            Ponto {point.code}
            {point.sampledAt && ` · Coleta em ${formatDate(point.sampledAt)}`}
          </p>
        </div>
        <button
          ref={closeButton}
          type="button"
          className="point-details-close"
          onClick={closeDetails}
          aria-label="Fechar detalhes do ponto"
        >
          ×
        </button>
      </header>

      <StatusBadge status={point.status} descriptive />
      {point.description && <p className="point-description">{point.description}</p>}

      <div className="point-history">
        <h3>Histórico</h3>
        {isLoading && <p className="muted" role="status">Carregando histórico…</p>}
        {isError && <p className="error" role="alert">Não foi possível carregar o histórico.</p>}
        {!isLoading && !isError && history.length === 0 && (
          <p className="muted">Nenhuma coleta registrada para este ponto.</p>
        )}
        {history.length > 0 && (
          <>
            <div className="point-history-strip" aria-hidden="true">
              {history.map((entry, index) => (
                <span
                  key={index}
                  title={`${formatDate(entry.sampledAt)} · ${getStatus(entry.status).label}`}
                  style={{ background: getStatus(entry.status).color }}
                />
              ))}
            </div>

            <ul className="point-history-list">
              {history.slice(0, 8).map((entry, index) => (
                <li key={index}>
                  <span>{formatDate(entry.sampledAt)}</span>
                  <StatusBadge status={entry.status} />
                  {entry.report?.sourceUrl && (
                    <a href={entry.report.sourceUrl} target="_blank" rel="noreferrer">
                      Laudo
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

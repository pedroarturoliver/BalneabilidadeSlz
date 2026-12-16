import { useEffect, useRef } from 'react';
import { usePointHistory } from '../hooks/useBalneability.js';
import { StatusBadge } from './StatusBadge.jsx';
import { formatPeriod, getStatus, reportName } from '../utils/status.js';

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
            {point.report && ` · ${reportName(point.report)}: ${formatPeriod(point.report)}`}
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

      {/* Só esta parte rola: o cabeçalho com o botão de fechar fica sempre visível */}
      <div className="point-details-body">
        <StatusBadge status={point.status} descriptive />
        {point.description && <p className="point-description">{point.description}</p>}
        <a
          className="point-map-link"
          href={`https://www.google.com/maps/search/?api=1&query=${point.coordinates.lat},${point.coordinates.lng}`}
          target="_blank"
          rel="noreferrer"
        >
          Abrir este local no Google Maps ↗
        </a>

        <div className="point-history">
          <h3>Histórico{history.length > 0 && ` (últimos ${history.length} laudos)`}</h3>
          {isLoading && (
            <p className="muted" role="status">
              Carregando histórico…
            </p>
          )}
          {isError && (
            <p className="error" role="alert">
              Não foi possível carregar o histórico.
            </p>
          )}
          {!isLoading && !isError && history.length === 0 && (
            <p className="muted">Nenhuma coleta registrada para este ponto.</p>
          )}
          {history.length > 0 && (
            <>
              <div className="point-history-strip" aria-hidden="true">
                {history.map((entry, index) => (
                  <span
                    key={index}
                    title={`${reportName(entry.report)} · ${formatPeriod(entry.report)} · ${getStatus(entry.status).label}`}
                    style={{ background: getStatus(entry.status).color }}
                  />
                ))}
              </div>

              <ul className="point-history-list">
                {history.map((entry, index) => (
                  <li
                    key={entry.report?.id ?? index}
                    aria-current={entry.report?.id === point.report?.id ? 'true' : undefined}
                  >
                    <span className="point-history-report">
                      <strong>{reportName(entry.report)}</strong>
                      <span>{formatPeriod(entry.report ?? { issuedAt: entry.sampledAt })}</span>
                    </span>
                    <StatusBadge status={entry.status} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

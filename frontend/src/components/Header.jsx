import { useEffect, useRef, useState } from 'react';
import logo from '../assets/balneabilidade-slz.svg';
import { useReports } from '../hooks/useBalneability.js';
import { formatPeriod, reportName } from '../utils/status.js';

const SEMA_URL = 'https://sema.ma.gov.br/laudos-de-balneabilidade';

export function Header({ pages, activePath, onNavigate, controller }) {
  return (
    <header className="site-header">
      <a className="brand-bar" href="/" onClick={(event) => onNavigate(event, '/')}>
        <img src={logo} alt="BalneabilidadeSlz — Mapa" />
      </a>

      <div className="header-toolbar">
        <nav className="site-nav" aria-label="Navegação principal">
          {pages.map(({ path, label }) => (
            <a
              key={path}
              href={path}
              aria-current={path === activePath ? 'page' : undefined}
              onClick={(event) => onNavigate(event, path)}
            >
              {label}
            </a>
          ))}
        </nav>
        {activePath === '/' && <ReportSummary {...controller} />}
      </div>
    </header>
  );
}

function ReportSummary({
  summary,
  isReportLoading,
  statusFilter,
  setStatusFilter,
  reportId,
  setReportId,
}) {
  // Clicar no filtro já ativo volta a mostrar todos os pontos
  const toggle = (status) => setStatusFilter(statusFilter === status ? 'TODOS' : status);

  return (
    <div className="header-stats" role="group" aria-label="Resumo do laudo">
      <button
        type="button"
        className="stat stat-ok"
        aria-pressed={statusFilter === 'PROPRIA'}
        onClick={() => toggle('PROPRIA')}
        title="Mostrar só os pontos próprios"
      >
        <span className="stat-label">Próprias</span>
        <span className="stat-value">{summary?.counts?.PROPRIA ?? '—'}</span>
      </button>
      <button
        type="button"
        className="stat stat-bad"
        aria-pressed={statusFilter === 'IMPROPRIA'}
        onClick={() => toggle('IMPROPRIA')}
        title="Mostrar só os pontos impróprios"
      >
        <span className="stat-label">Impróprias</span>
        <span className="stat-value">{summary?.counts?.IMPROPRIA ?? '—'}</span>
      </button>
      <ReportPicker
        report={isReportLoading ? null : summary?.report}
        isLoading={isReportLoading}
        isLatest={!reportId}
        reportId={reportId ?? summary?.lastReport?.id}
        lastReportId={summary?.lastReport?.id}
        onSelect={setReportId}
      />
    </div>
  );
}

/** Card do laudo exibido: abre a lista de todos os laudos, com filtro de data e paginação. */
function ReportPicker({
  report,
  isLoading: isReportLoading,
  isLatest,
  reportId,
  lastReportId,
  onSelect,
}) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const container = useRef(null);
  const trigger = useRef(null);
  const { data, isLoading, isError, isPlaceholderData } = useReports({ page, from, to });
  const reports = data?.items ?? [];
  const pages = data?.pages ?? 1;
  const invalidRange = Boolean(from && to && from > to);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!container.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  function choose(id) {
    // O mais recente volta ao modo "último laudo" (acompanha laudos novos)
    onSelect(id === lastReportId ? null : id);
    close();
  }

  // Mudar o filtro volta para a primeira página
  function changeFilter(setter) {
    return (event) => {
      setter(event.target.value);
      setPage(1);
    };
  }

  function clearFilter() {
    setFrom('');
    setTo('');
    setPage(1);
  }

  return (
    <div
      className="report-picker"
      ref={container}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) close();
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="stat stat-report"
        aria-expanded={open}
        aria-controls="report-list"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="stat-label">
          {isReportLoading ? 'Carregando laudo' : isLatest ? 'Último laudo' : 'Laudo exibido'}
          {report?.number && `: ${report.number}`}
          <span className="stat-chevron" aria-hidden="true">
            ▾
          </span>
        </span>
        <span className="stat-value stat-date">
          {isReportLoading ? 'Carregando…' : formatPeriod(report)}
        </span>
      </button>

      {open && (
        <div className="report-popover" id="report-list">
          <p className="report-popover-title">Escolha um laudo para ver no mapa</p>

          <fieldset className="report-filter">
            <legend>Data do laudo</legend>
            <label>
              De
              <input
                type="date"
                value={from}
                max={to || undefined}
                onChange={changeFilter(setFrom)}
              />
            </label>
            <label>
              Até
              <input
                type="date"
                value={to}
                min={from || undefined}
                onChange={changeFilter(setTo)}
              />
            </label>
            {(from || to) && (
              <button type="button" className="report-filter-clear" onClick={clearFilter}>
                Limpar
              </button>
            )}
          </fieldset>

          {isLoading && <p className="report-popover-feedback">Carregando laudos…</p>}
          {isError && (
            <p className="report-popover-feedback error">Não foi possível carregar os laudos.</p>
          )}
          {invalidRange && (
            <p className="report-popover-feedback error">A data inicial é depois da final.</p>
          )}
          {!isLoading && !isError && !invalidRange && reports.length === 0 && (
            <p className="report-popover-feedback">Nenhum laudo nesse período.</p>
          )}

          <ul className="report-list" aria-busy={isPlaceholderData}>
            {reports.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-pressed={item.id === reportId}
                  onClick={() => choose(item.id)}
                >
                  <span className="report-list-name">
                    {reportName(item)}
                    {item.id === lastReportId && (
                      <span className="report-list-tag">mais recente</span>
                    )}
                  </span>
                  <span className="report-list-period">{formatPeriod(item)}</span>
                </button>
              </li>
            ))}
          </ul>

          {pages > 1 && (
            <nav className="report-pagination" aria-label="Páginas de laudos">
              <button
                type="button"
                onClick={() => setPage((p) => p - 1)}
                disabled={page <= 1}
                aria-label="Página anterior"
              >
                ‹
              </button>
              <span aria-live="polite">
                Página {page} de {pages}
                {data?.total != null && ` · ${data.total} laudos`}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= pages}
                aria-label="Próxima página"
              >
                ›
              </button>
            </nav>
          )}

          <div className="report-popover-links">
            {report?.sourceUrl && (
              <a href={report.sourceUrl} target="_blank" rel="noreferrer">
                Abrir PDF deste laudo
              </a>
            )}
            <a href={SEMA_URL} target="_blank" rel="noreferrer">
              Todos os laudos na SEMA
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

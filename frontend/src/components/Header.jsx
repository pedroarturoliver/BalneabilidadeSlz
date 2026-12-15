import logo from '../assets/balneabilidade-slz.svg';
import { useSummary } from '../hooks/useBalneability.js';
import { formatDate } from '../utils/status.js';

export function Header({ pages, activePath, onNavigate }) {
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
        {activePath === '/' && <ReportSummary />}
      </div>
    </header>
  );
}

function ReportSummary() {
  const { data } = useSummary();
  const lastReportDate = data?.lastReport?.issuedAt;

  return (
    <dl className="header-stats" aria-label="Resumo do laudo">
      <div className="stat stat-ok">
        <dt>Próprias</dt>
        <dd>{data?.counts?.PROPRIA ?? '—'}</dd>
      </div>
      <div className="stat stat-bad">
        <dt>Impróprias</dt>
        <dd>{data?.counts?.IMPROPRIA ?? '—'}</dd>
      </div>
      <div className="stat">
        <dt>
          Último laudo:{' '}
          <a href="https://sema.ma.gov.br/laudos-de-balneabilidade" target="_blank" rel="noreferrer">
            SEMA
          </a>
        </dt>
        <dd className={lastReportDate ? 'stat-date' : undefined}>{formatDate(lastReportDate)}</dd>
      </div>
    </dl>
  );
}

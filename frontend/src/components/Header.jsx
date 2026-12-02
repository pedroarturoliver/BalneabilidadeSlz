import { useSummary } from '../hooks/useBalneability.js';
import { formatDate } from '../utils/status.js';

export function Header() {
  const { data } = useSummary();

  return (
    <header className="header">
      <div>
        <h1>Balneabilidade São Luís</h1>
        <p className="muted">Condições das praias segundo os laudos oficiais</p>
      </div>

      {data && (
        <div className="header-stats">
          <Stat label="Próprias" value={data.counts.PROPRIA} tone="ok" />
          <Stat label="Impróprias" value={data.counts.IMPROPRIA} tone="bad" />
          <div className="stat">
            <span className="stat-label">Último laudo</span>
            <span className="stat-value small">{formatDate(data.lastReport?.issuedAt)}</span>
          </div>
        </div>
      )}
    </header>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className={`stat stat-${tone}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  );
}

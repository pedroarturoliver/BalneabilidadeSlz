import { getStatus } from '../utils/status.js';

export function StatusBadge({ status }) {
  const { label, color } = getStatus(status);
  return (
    <span className="badge" style={{ '--badge-color': color }}>
      <span className="badge-dot" aria-hidden />
      {label}
    </span>
  );
}

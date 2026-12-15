import { STATUS, getStatus } from '../utils/status.js';

export function StatusBadge({ status, descriptive = false }) {
  const pointStatus = getStatus(status);
  const { label, color, description } = pointStatus;
  return (
    <span
      className={descriptive ? 'status-badge status-badge-description' : 'status-badge'}
      data-status={pointStatus === STATUS.SEM_DADOS ? 'SEM_DADOS' : status}
      style={{ '--badge-color': color }}
    >
      <span className="status-dot" aria-hidden="true" />
      {descriptive ? description : label}
    </span>
  );
}

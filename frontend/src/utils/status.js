export const STATUS = {
  PROPRIA: { label: 'Própria', color: 'var(--status-ok)', description: 'Própria para banho' },
  IMPROPRIA: {
    label: 'Imprópria',
    color: 'var(--status-bad)',
    description: 'Imprópria para banho',
  },
  SEM_DADOS: { label: 'Sem dados', color: 'var(--status-none)', description: 'Sem laudo recente' },
};

export const getStatus = (key) => STATUS[key] ?? STATUS.SEM_DADOS;

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—';

/** Período do laudo ("09/11/2026 a 09/12/2026"); sem período, a data de emissão. */
export function formatPeriod(report) {
  if (!report) return '—';
  const { periodStart, periodEnd, issuedAt } = report;
  if (periodStart && periodEnd) return `${formatDate(periodStart)} a ${formatDate(periodEnd)}`;
  return formatDate(periodEnd ?? periodStart ?? issuedAt);
}

export const reportName = (report) => (report?.number ? `Laudo ${report.number}` : 'Laudo');

export const STATUS = {
  PROPRIA: { label: 'Própria', color: 'var(--status-ok)', description: 'Própria para banho' },
  IMPROPRIA: { label: 'Imprópria', color: 'var(--status-bad)', description: 'Imprópria para banho' },
  SEM_DADOS: { label: 'Sem dados', color: 'var(--status-none)', description: 'Sem laudo recente' },
};

export const getStatus = (key) => STATUS[key] ?? STATUS.SEM_DADOS;

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—';

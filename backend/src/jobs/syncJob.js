import cron from 'node-cron';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { syncReports } from '../services/syncService.js';

/** Agenda a sincronização periódica dos laudos (configurável via SYNC_CRON). */
export function scheduleSyncJob() {
  if (env.SYNC_ON_START) {
    syncReports().catch((err) => logger.error({ err }, 'Erro na sincronização inicial'));
  }

  if (!env.SYNC_CRON) {
    logger.info('SYNC_CRON vazio: sincronização automática desativada');
    return null;
  }

  if (!cron.validate(env.SYNC_CRON)) {
    logger.error(`SYNC_CRON inválido: "${env.SYNC_CRON}"`);
    return null;
  }

  logger.info(`Sincronização agendada: "${env.SYNC_CRON}"`);
  return cron.schedule(
    env.SYNC_CRON,
    () => syncReports().catch((err) => logger.error({ err }, 'Erro no job de sincronização')),
    { timezone: 'America/Fortaleza' },
  );
}

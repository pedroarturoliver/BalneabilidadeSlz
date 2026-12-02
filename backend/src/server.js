import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { createApp } from './app.js';
import { scheduleSyncJob } from './jobs/syncJob.js';

async function bootstrap() {
  await connectDatabase();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`API rodando em http://localhost:${env.PORT}`);
  });

  const job = scheduleSyncJob();

  const shutdown = async (signal) => {
    logger.info(`${signal} recebido, encerrando...`);
    job?.stop();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  logger.fatal({ err }, 'Falha ao iniciar a aplicação');
  process.exit(1);
});

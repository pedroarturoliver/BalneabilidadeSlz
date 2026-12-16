import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

let connecting = null;

/** Conecta uma vez só (em funções serverless, a conexão é reaproveitada entre requisições). */
export function connectDatabase() {
  mongoose.set('strictQuery', true);
  connecting ??= mongoose
    .connect(env.MONGODB_URI)
    .then(() => logger.info('MongoDB conectado'))
    .catch((err) => {
      connecting = null; // permite tentar de novo na próxima requisição
      throw err;
    });
  return connecting;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}

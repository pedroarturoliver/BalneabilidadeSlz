/**
 * Importa laudos em PDF baixados manualmente (útil quando o site está fora do ar
 * ou com o certificado vencido).
 *
 *   npm run import                 → usa a pasta backend/laudos
 *   npm run import -- C:\pasta     → usa outra pasta
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { importLocalReports } from '../src/services/syncService.js';

const defaultDir = fileURLToPath(new URL('../laudos', import.meta.url));
// INIT_CWD = pasta onde o usuário rodou o npm (para caminhos relativos funcionarem)
const dir = process.argv[2]
  ? path.resolve(process.env.INIT_CWD ?? process.cwd(), process.argv[2])
  : defaultDir;

console.log(`Importando PDFs de ${dir}`);
await connectDatabase();
const summary = await importLocalReports(dir);
console.table(summary);
await disconnectDatabase();

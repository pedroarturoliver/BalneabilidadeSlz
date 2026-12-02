/** Executa a sincronização manualmente: npm run sync */
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { syncReports } from '../src/services/syncService.js';

await connectDatabase();
const summary = await syncReports({ limit: Number(process.argv[2] ?? 10) });
console.table(summary);
await disconnectDatabase();

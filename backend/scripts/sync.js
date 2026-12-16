/** Executa a sincronização manualmente: npm run sync */
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { syncReports } from '../src/services/syncService.js';

await connectDatabase();
// npm run sync              → 30 laudos mais recentes
// npm run sync 50           → 50 mais recentes
// npm run sync -- --ano 2026 → todos os laudos de 2026
// npm run sync -- --todos    → todos os laudos da página (os que falham ficam registrados como falha)
// --reprocessar              → baixa de novo os já processados e atualiza os que mudaram
//                              (ex.: npm run sync -- --ano 2026 --reprocessar)
const args = process.argv.slice(2);
const yearIndex = args.indexOf('--ano');
const year = yearIndex === -1 ? undefined : Number(args[yearIndex + 1]);
const limit = Number(
  args.find((a, i) => /^\d+$/.test(a) && (yearIndex === -1 || i !== yearIndex + 1)) ?? 30,
);
const summary = await syncReports({
  limit: args.includes('--todos') ? Infinity : limit,
  year,
  reprocess: args.includes('--reprocessar'),
});
console.table(summary);
await disconnectDatabase();

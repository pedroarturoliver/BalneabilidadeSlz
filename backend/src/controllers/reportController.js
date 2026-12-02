import { balneabilityService } from '../services/balneabilityService.js';
import { syncReports } from '../services/syncService.js';
import { renderReport, renderSummary } from '../views/reportView.js';

export const reportController = {
  async index(req, res) {
    const reports = await balneabilityService.listReports(req.validated.query);
    res.json(reports.map(renderReport));
  },

  async summary(_req, res) {
    res.json(renderSummary(await balneabilityService.getSummary()));
  },

  async sync(_req, res) {
    // Responde na hora e processa em segundo plano (PDFs podem demorar)
    syncReports().catch(() => {});
    res.status(202).json({ message: 'Sincronização iniciada' });
  },
};

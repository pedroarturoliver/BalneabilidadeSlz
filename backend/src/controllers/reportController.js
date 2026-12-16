import { balneabilityService } from '../services/balneabilityService.js';
import { renderReportPage, renderSummary } from '../views/reportView.js';

export const reportController = {
  async index(req, res) {
    const { page, limit } = req.validated.query;
    const { items, total } = await balneabilityService.listReports(req.validated.query);
    res.json(renderReportPage({ items, total, page, limit }));
  },

  async summary(req, res) {
    const { report } = req.validated.query;
    res.json(renderSummary(await balneabilityService.getSummary({ reportId: report })));
  },

  async sync(_req, res) {
    // Na Vercel a API roda como função serverless (com tempo limite): lá a sincronização
    // roda no GitHub Actions (.github/workflows/sync.yml)
    if (process.env.VERCEL) {
      res.status(501).json({ message: 'Na Vercel a sincronização roda pelo GitHub Actions' });
      return;
    }
    // Import sob demanda: o OCR (tesseract, pdf.js) só é carregado quando sincroniza
    const { syncReports } = await import('../services/syncService.js');
    // Responde na hora e processa em segundo plano (PDFs podem demorar)
    syncReports().catch(() => {});
    res.status(202).json({ message: 'Sincronização iniciada' });
  },
};

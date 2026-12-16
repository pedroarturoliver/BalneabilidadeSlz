import { pointRepository } from '../repositories/pointRepository.js';
import { measurementRepository } from '../repositories/measurementRepository.js';
import { reportRepository } from '../repositories/reportRepository.js';
import { AppError } from '../utils/AppError.js';

/** Regras de negócio de consulta. Não conhece HTTP nem formato de resposta. */
export const balneabilityService = {
  /**
   * Pontos com o status do laudo escolhido (reportId) ou, sem ele,
   * com o resultado mais recente de cada ponto.
   */
  async getPointsWithLatestStatus({ status, reportId } = {}) {
    const [points, measurements] = await Promise.all([
      pointRepository.findAllActive(),
      reportId ? this.measurementsOfReport(reportId) : measurementRepository.findLatestPerPoint(),
    ]);

    // Junta os dados do laudo (número e período) a cada resultado
    const reportIds = [...new Set(measurements.map((m) => String(m.report)))];
    const reports = await reportRepository.findByIds(reportIds);
    const reportsById = new Map(reports.map((r) => [String(r._id), r]));
    const latestByPoint = new Map(
      measurements.map((m) => [
        String(m.point),
        { ...m, report: reportsById.get(String(m.report)) },
      ]),
    );

    const merged = points.map((point) => ({
      point,
      latest: latestByPoint.get(String(point._id)) ?? null,
    }));

    return status ? merged.filter((i) => (i.latest?.status ?? 'SEM_DADOS') === status) : merged;
  },

  async measurementsOfReport(reportId) {
    const report = await this.getReport(reportId);
    return measurementRepository.findByReport(report._id);
  },

  async getReport(reportId) {
    const report = await reportRepository.findById(reportId).catch(() => null);
    if (!report || report.status !== 'processed') {
      throw AppError.notFound(`Laudo ${reportId} não encontrado`);
    }
    return report;
  },

  async getPointHistory(code, { limit } = {}) {
    const point = await pointRepository.findByCode(code);
    if (!point) throw AppError.notFound(`Ponto ${code} não encontrado`);
    const history = await measurementRepository.findHistoryByPoint(point._id, { limit });
    return { point, history };
  },

  /** Totais por status do laudo escolhido (ou dos resultados mais recentes). */
  async getSummary({ reportId } = {}) {
    const [items, lastReport, report] = await Promise.all([
      this.getPointsWithLatestStatus({ reportId }),
      reportRepository.findLatestProcessed(),
      reportId ? this.getReport(reportId) : null,
    ]);
    const counts = { PROPRIA: 0, IMPROPRIA: 0, SEM_DADOS: 0 };
    for (const { latest } of items) counts[latest?.status ?? 'SEM_DADOS'] += 1;
    return { total: items.length, counts, lastReport, report: report ?? lastReport };
  },

  listReports(pagination) {
    return reportRepository.list(pagination);
  },
};

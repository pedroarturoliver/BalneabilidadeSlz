import { pointRepository } from '../repositories/pointRepository.js';
import { measurementRepository } from '../repositories/measurementRepository.js';
import { reportRepository } from '../repositories/reportRepository.js';
import { AppError } from '../utils/AppError.js';

/** Regras de negócio de consulta. Não conhece HTTP nem formato de resposta. */
export const balneabilityService = {
  async getPointsWithLatestStatus({ status } = {}) {
    const [points, latest] = await Promise.all([
      pointRepository.findAllActive(),
      measurementRepository.findLatestPerPoint(),
    ]);
    const latestByPoint = new Map(latest.map((m) => [String(m.point), m]));

    const merged = points.map((point) => ({
      point,
      latest: latestByPoint.get(String(point._id)) ?? null,
    }));

    return status ? merged.filter((i) => (i.latest?.status ?? 'SEM_DADOS') === status) : merged;
  },

  async getPointHistory(code, { limit } = {}) {
    const point = await pointRepository.findByCode(code);
    if (!point) throw AppError.notFound(`Ponto ${code} não encontrado`);
    const history = await measurementRepository.findHistoryByPoint(point._id, { limit });
    return { point, history };
  },

  async getSummary() {
    const [items, lastReport] = await Promise.all([
      this.getPointsWithLatestStatus(),
      reportRepository.findLatestProcessed(),
    ]);
    const counts = { PROPRIA: 0, IMPROPRIA: 0, SEM_DADOS: 0 };
    for (const { latest } of items) counts[latest?.status ?? 'SEM_DADOS'] += 1;
    return { total: items.length, counts, lastReport };
  },

  listReports(pagination) {
    return reportRepository.list(pagination);
  },
};

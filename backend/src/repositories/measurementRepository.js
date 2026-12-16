import { Measurement } from '../models/Measurement.js';

export const measurementRepository = {
  /** Último resultado de cada ponto, em uma única consulta (aggregation). */
  findLatestPerPoint() {
    return Measurement.aggregate([
      { $sort: { sampledAt: -1, createdAt: -1 } },
      { $group: { _id: '$point', latest: { $first: '$$ROOT' } } },
      { $replaceRoot: { newRoot: '$latest' } },
    ]);
  },

  /** Resultados de um laudo específico (um por ponto). */
  findByReport(reportId) {
    return Measurement.find({ report: reportId }).lean();
  },

  findHistoryByPoint(pointId, { limit = 30 } = {}) {
    return Measurement.find({ point: pointId })
      .sort({ sampledAt: -1 })
      .limit(limit)
      .populate('report', 'title number periodStart periodEnd issuedAt sourceUrl')
      .lean();
  },

  /** Apaga as medições do laudo que não são destes pontos. */
  removeFromReport(reportId, keepPointIds) {
    return Measurement.deleteMany({ report: reportId, point: { $nin: keepPointIds } });
  },

  bulkUpsert(measurements) {
    if (!measurements.length) return Promise.resolve();
    return Measurement.bulkWrite(
      measurements.map((m) => ({
        updateOne: {
          filter: { point: m.point, report: m.report },
          update: { $set: m },
          upsert: true,
        },
      })),
    );
  },
};

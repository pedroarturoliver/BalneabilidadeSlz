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

  findHistoryByPoint(pointId, { limit = 30 } = {}) {
    return Measurement.find({ point: pointId })
      .sort({ sampledAt: -1 })
      .limit(limit)
      .populate('report', 'title issuedAt sourceUrl')
      .lean();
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

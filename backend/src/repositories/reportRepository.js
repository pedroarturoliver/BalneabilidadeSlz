import { Report } from '../models/Report.js';

export const reportRepository = {
  findByHash(fileHash) {
    return Report.findOne({ fileHash }).lean();
  },

  findLatestProcessed() {
    return Report.findOne({ status: 'processed' }).sort({ issuedAt: -1, createdAt: -1 }).lean();
  },

  list({ page = 1, limit = 20 } = {}) {
    return Report.find({ status: 'processed' })
      .sort({ issuedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
  },

  create(data) {
    return Report.create(data);
  },

  update(id, data) {
    return Report.findByIdAndUpdate(id, data, { new: true });
  },
};

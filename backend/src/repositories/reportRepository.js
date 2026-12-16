import { Report } from '../models/Report.js';

export const reportRepository = {
  findByHash(fileHash) {
    return Report.findOne({ fileHash }).lean();
  },

  /** Links e números (dos laudos informados) que já têm laudo processado no banco. */
  async findProcessedKeys(links) {
    const docs = await Report.find({
      status: 'processed',
      $or: [
        { sourceUrl: { $in: links.map((l) => l.url) } },
        { number: { $in: links.map((l) => l.number).filter(Boolean) } },
      ],
    })
      .select('sourceUrl number')
      .lean();
    return {
      urls: new Set(docs.map((d) => d.sourceUrl)),
      numbers: new Set(docs.map((d) => d.number).filter(Boolean)),
    };
  },

  /** Laudo processado que corresponde ao PDF baixado (mesmo hash, link ou número), com o Markdown. */
  findMatch({ fileHash, sourceUrl, number }) {
    return Report.findOne({
      status: 'processed',
      $or: [{ fileHash }, { sourceUrl }, ...(number ? [{ number }] : [])],
    })
      .select('+markdown')
      .lean();
  },

  /** Remove tentativas que falharam com este PDF (o hash é único). */
  removeFailedByHash(fileHash, exceptId) {
    return Report.deleteMany({ fileHash, status: 'failed', _id: { $ne: exceptId } });
  },

  /** Cria ou atualiza o laudo pelo hash do PDF (um laudo que falhou antes é reaproveitado). */
  upsertByHash(fileHash, data) {
    return Report.findOneAndUpdate(
      { fileHash },
      { ...data, fileHash },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();
  },

  findById(id) {
    return Report.findById(id).lean();
  },

  findByIds(ids) {
    return Report.find({ _id: { $in: ids } }).lean();
  },

  findLatestProcessed() {
    return Report.findOne({ status: 'processed' }).sort({ issuedAt: -1, createdAt: -1 }).lean();
  },

  /**
   * Laudos processados, do mais recente ao mais antigo, com paginação.
   * from/to: data do laudo (fim do período de monitoramento) dentro do intervalo.
   * Sem fim de período (erro de digitação no site), vale a data da coleta.
   */
  async list({ page = 1, limit = 20, from, to } = {}) {
    const [result] = await Report.aggregate([
      { $match: { status: 'processed' } },
      { $project: { markdown: 0 } },
      {
        $addFields: {
          _end: { $ifNull: ['$periodEnd', { $ifNull: ['$issuedAt', '$periodStart'] }] },
        },
      },
      {
        $match: {
          ...((from || to) && { _end: { ...(from && { $gte: from }), ...(to && { $lte: to }) } }),
        },
      },
      {
        $facet: {
          items: [
            { $sort: { _end: -1, number: -1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
          ],
          total: [{ $count: 'count' }],
        },
      },
    ]);
    return { items: result.items, total: result.total[0]?.count ?? 0 };
  },

  create(data) {
    return Report.create(data);
  },

  update(id, data) {
    return Report.findByIdAndUpdate(id, data, { new: true });
  },
};

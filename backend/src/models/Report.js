import mongoose from 'mongoose';

/** Um laudo (PDF) publicado pelo órgão ambiental. */
const reportSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true },
    sourceUrl: { type: String, required: true },
    // SHA-256 do arquivo: evita reprocessar o mesmo PDF
    fileHash: { type: String, required: true, unique: true },
    // Markdown gerado a partir do PDF (o PDF não é guardado). Usado para comparar
    // quando o laudo é baixado de novo; fica fora das consultas comuns (select: false).
    markdown: { type: String, select: false },
    number: { type: String, trim: true }, // ex.: "251/26"
    periodStart: { type: Date }, // início do período de monitoramento
    periodEnd: { type: Date }, // fim do período de monitoramento
    issuedAt: { type: Date }, // data de emissão do laudo
    status: {
      type: String,
      enum: ['pending', 'processed', 'failed'],
      default: 'pending',
    },
    error: { type: String },
    resultsCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

reportSchema.index({ issuedAt: -1 });
reportSchema.index({ sourceUrl: 1 });
reportSchema.index({ number: 1 });

export const Report = mongoose.model('Report', reportSchema);

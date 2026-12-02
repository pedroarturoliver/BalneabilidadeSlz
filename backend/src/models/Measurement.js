import mongoose from 'mongoose';

export const BATHING_STATUS = Object.freeze({
  PROPRIA: 'PROPRIA',
  IMPROPRIA: 'IMPROPRIA',
  SEM_DADOS: 'SEM_DADOS',
});

/** Resultado de um ponto de monitoramento em um laudo. */
const measurementSchema = new mongoose.Schema(
  {
    point: { type: mongoose.Schema.Types.ObjectId, ref: 'MonitoringPoint', required: true },
    report: { type: mongoose.Schema.Types.ObjectId, ref: 'Report', required: true },
    status: { type: String, enum: Object.values(BATHING_STATUS), required: true },
    sampledAt: { type: Date },
    // Linha original extraída do PDF, útil para auditoria
    rawText: { type: String },
  },
  { timestamps: true },
);

measurementSchema.index({ point: 1, report: 1 }, { unique: true });
measurementSchema.index({ point: 1, sampledAt: -1 });

export const Measurement = mongoose.model('Measurement', measurementSchema);

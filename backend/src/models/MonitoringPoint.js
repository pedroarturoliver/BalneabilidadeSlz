import mongoose from 'mongoose';

/**
 * Ponto de monitoramento (estação de coleta) de uma praia.
 * A localização usa GeoJSON para permitir consultas geoespaciais ($near, $geoWithin).
 */
const monitoringPointSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    beach: { type: String, required: true, trim: true },
    city: { type: String, default: 'São Luís' },
    description: { type: String, trim: true },
    // Nomes/apelidos que aparecem no PDF e devem ser associados a este ponto
    aliases: { type: [String], default: [] },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [longitude, latitude]
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

monitoringPointSchema.index({ location: '2dsphere' });

export const MonitoringPoint = mongoose.model('MonitoringPoint', monitoringPointSchema);

import { MonitoringPoint } from '../models/MonitoringPoint.js';

export const pointRepository = {
  findAllActive() {
    return MonitoringPoint.find({ active: true }).sort({ beach: 1, code: 1 }).lean();
  },

  findByCode(code) {
    return MonitoringPoint.findOne({ code: code.toUpperCase() }).lean();
  },

  findNear({ lng, lat, maxDistanceMeters = 5000 }) {
    return MonitoringPoint.find({
      active: true,
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: maxDistanceMeters,
        },
      },
    }).lean();
  },

  upsertByCode(data) {
    return MonitoringPoint.findOneAndUpdate({ code: data.code }, data, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  },
};

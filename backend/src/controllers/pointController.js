import { balneabilityService } from '../services/balneabilityService.js';
import {
  renderPointCollection,
  renderPointHistory,
  renderPointsAsGeoJSON,
} from '../views/pointView.js';

/** Controllers só orquestram: recebem a requisição, chamam o service (Model) e a View. */
export const pointController = {
  async index(req, res) {
    const { status, format, report } = req.validated.query;
    const items = await balneabilityService.getPointsWithLatestStatus({ status, reportId: report });
    res.json(format === 'geojson' ? renderPointsAsGeoJSON(items) : renderPointCollection(items));
  },

  async history(req, res) {
    const { limit } = req.validated.query;
    const result = await balneabilityService.getPointHistory(req.params.code, { limit });
    res.json(renderPointHistory(result));
  },
};

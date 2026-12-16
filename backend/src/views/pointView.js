import { renderReport } from './reportView.js';

/**
 * Views: definem o formato público (JSON) que a API devolve.
 * Assim o frontend não depende da estrutura interna do MongoDB (_id, __v, etc.).
 */

export function renderPoint(point, latest = null) {
  const [lng, lat] = point.location.coordinates;
  return {
    code: point.code,
    beach: point.beach,
    city: point.city,
    description: point.description ?? null,
    coordinates: { lat, lng },
    status: latest?.status ?? 'SEM_DADOS',
    sampledAt: latest?.sampledAt ?? null,
    report: latest?.report?._id ? renderReport(latest.report) : null,
  };
}

export function renderPointCollection(items) {
  return items.map(({ point, latest }) => renderPoint(point, latest));
}

/** Versão GeoJSON — pronta para camadas de mapa (Leaflet, MapLibre). */
export function renderPointsAsGeoJSON(items) {
  return {
    type: 'FeatureCollection',
    features: items.map(({ point, latest }) => {
      const { coordinates, ...properties } = renderPoint(point, latest);
      return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [coordinates.lng, coordinates.lat] },
        properties,
      };
    }),
  };
}

export function renderPointHistory({ point, history }) {
  return {
    point: renderPoint(point, history[0]),
    history: history.map((m) => ({
      status: m.status,
      sampledAt: m.sampledAt,
      report: renderReport(m.report),
    })),
  };
}

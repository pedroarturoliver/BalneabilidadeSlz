import { useEffect } from 'react';
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from 'react-leaflet';
import { getStatus } from '../utils/status.js';

const SAO_LUIS_CENTER = [-2.4880, -44.2600];

export function BeachMap({ points, selectedPoint, onSelect }) {
  return (
    <MapContainer center={SAO_LUIS_CENTER} zoom={13} className="map" zoomControl>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {points.map((p) => {
        const { color, label } = getStatus(p.status);
        const isSelected = selectedPoint?.code === p.code;
        return (
          <CircleMarker
            key={p.code}
            center={[p.coordinates.lat, p.coordinates.lng]}
            radius={isSelected ? 13 : 9}
            pathOptions={{
              color: '#fff',
              weight: 2,
              fillColor: resolveCssVar(color),
              fillOpacity: 0.95,
            }}
            eventHandlers={{ click: () => onSelect(p.code) }}
          >
            <Tooltip direction="top" offset={[0, -8]}>
              <strong>{p.beach}</strong> — {label}
            </Tooltip>
          </CircleMarker>
        );
      })}

      <FlyToSelected point={selectedPoint} />
      <Legend />
    </MapContainer>
  );
}

function FlyToSelected({ point }) {
  const map = useMap();
  useEffect(() => {
    if (point) map.flyTo([point.coordinates.lat, point.coordinates.lng], 15, { duration: 0.8 });
  }, [point, map]);
  return null;
}

function Legend() {
  return (
    <div className="legend">
      {['PROPRIA', 'IMPROPRIA', 'SEM_DADOS'].map((key) => {
        const s = getStatus(key);
        return (
          <div key={key} className="legend-item">
            <span className="badge-dot" style={{ background: s.color }} />
            {s.description}
          </div>
        );
      })}
    </div>
  );
}

// O Leaflet desenha em SVG/canvas e não entende var(--x); resolvemos o valor real.
function resolveCssVar(value) {
  const name = /var\((--[^)]+)\)/.exec(value)?.[1];
  return name ? getComputedStyle(document.documentElement).getPropertyValue(name).trim() : value;
}

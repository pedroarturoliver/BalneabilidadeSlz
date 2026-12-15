import { useEffect, useRef } from 'react';
import { divIcon, point } from 'leaflet';
import {
  AttributionControl, MapContainer, Marker, TileLayer, Tooltip, ZoomControl, useMap,
} from 'react-leaflet';
import { STATUS, getStatus } from '../utils/status.js';

const SAO_LUIS_CENTER = [-2.4880, -44.2600];
const INITIAL_ZOOM = 13;
const SELECTED_ZOOM = 15;
const MARKER_CLEARANCE = 20;
const LEAFLET_ATTRIBUTION = '<a href="https://leafletjs.com">Leaflet</a>';

const markerIcons = Object.fromEntries(
  Object.keys(STATUS).map((status) => [status, divIcon({
    className: `beach-marker beach-marker-${status.toLowerCase()}`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  })]),
);

export function BeachMap({ points, selectedPoint, onSelect }) {
  return (
    <>
      <MapContainer
        center={SAO_LUIS_CENTER}
        zoom={INITIAL_ZOOM}
        zoomSnap={0.5}
        className="beach-map"
        zoomControl={false}
        attributionControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <AttributionControl prefix={LEAFLET_ATTRIBUTION} />
        <ZoomControl zoomInTitle="Ampliar" zoomOutTitle="Reduzir" />

        {points.map((point) => {
          const { label } = getStatus(point.status);
          const isSelected = selectedPoint?.code === point.code;
          return (
            <Marker
              key={point.code}
              position={[point.coordinates.lat, point.coordinates.lng]}
              title={`${point.beach}, ponto ${point.code} · ${label}`}
              icon={markerIcons[point.status] ?? markerIcons.SEM_DADOS}
              zIndexOffset={isSelected ? 1000 : 0}
              eventHandlers={{
                click: ({ target }) => {
                  target.getElement()?.focus({ preventScroll: true });
                  onSelect(point.code);
                },
              }}
            >
              <Tooltip direction="top" offset={[0, -14]}>
                <strong>{point.beach}</strong> · {label}
              </Tooltip>
            </Marker>
          );
        })}

        <MapViewport points={points} selectedPoint={selectedPoint} />
      </MapContainer>
      <Legend />
    </>
  );
}

function MapViewport({ points, selectedPoint }) {
  const map = useMap();
  const initialBoundsSet = useRef(false);

  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize({ debounceMoveend: true }));
    const container = map.getContainer();
    const updateMarkerSize = () => {
      container.classList.toggle('beach-map-overview', map.getZoom() < INITIAL_ZOOM);
    };

    observer.observe(container);
    map.on('zoomend', updateMarkerSize);
    updateMarkerSize();
    return () => {
      observer.disconnect();
      map.off('zoomend', updateMarkerSize);
    };
  }, [map]);

  useEffect(() => {
    if (initialBoundsSet.current || points.length === 0) return;
    initialBoundsSet.current = true;
    if (selectedPoint) return;

    map.fitBounds(points.map(({ coordinates }) => [coordinates.lat, coordinates.lng]), {
      maxZoom: INITIAL_ZOOM,
      paddingTopLeft: [20, 20],
      paddingBottomRight: [20, 100],
      animate: false,
    });
  }, [map, points, selectedPoint]);

  const latitude = selectedPoint?.coordinates.lat;
  const longitude = selectedPoint?.coordinates.lng;
  const selectedCode = selectedPoint?.code;

  useEffect(() => {
    if (!selectedCode) return;

    const coordinates = [latitude, longitude];
    const container = map.getContainer();
    const overlays = [...container.parentElement.querySelectorAll('.point-details, .map-legend')];
    const centerPixel = map.getSize().divideBy(2);
    const targetPixel = unobstructedPixel(container, overlays, centerPixel);
    const offset = targetPixel.subtract(centerPixel);
    const target = map.unproject(map.project(coordinates, SELECTED_ZOOM).subtract(offset), SELECTED_ZOOM);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const observer = new ResizeObserver(() => {
      const currentPixel = map.latLngToContainerPoint(coordinates);
      const visiblePixel = unobstructedPixel(container, overlays, currentPixel);
      if (currentPixel.distanceTo(visiblePixel) > 1) {
        map.panBy(currentPixel.subtract(visiblePixel), { animate: false });
      }
    });

    function watchLayout() {
      observer.observe(container);
      overlays.forEach((overlay) => observer.observe(overlay));
    }

    function stopWatching() {
      observer.disconnect();
      map.off('moveend', watchLayout);
    }

    function onMapKeyDown(event) {
      if (event.key.startsWith('Arrow')) stopWatching();
    }

    if (reducedMotion) {
      map.setView(target, SELECTED_ZOOM, { animate: false });
      watchLayout();
    } else {
      map.once('moveend', watchLayout);
      map.flyTo(target, SELECTED_ZOOM, { duration: 0.8 });
    }

    map.on('dragstart zoomstart boxzoomstart', stopWatching);
    container.addEventListener('keydown', onMapKeyDown);
    return () => {
      stopWatching();
      map.off('dragstart zoomstart boxzoomstart', stopWatching);
      container.removeEventListener('keydown', onMapKeyDown);
    };
  }, [map, selectedCode, latitude, longitude]);

  return null;
}

function unobstructedPixel(container, overlays, desired) {
  const viewport = container.getBoundingClientRect();
  const min = MARKER_CLEARANCE;
  const maxX = viewport.width - min;
  const maxY = viewport.height - min;
  const blocked = overlays.map((overlay) => {
    const bounds = overlay.getBoundingClientRect();
    return {
      left: bounds.left - viewport.left - min,
      right: bounds.right - viewport.left + min,
      top: bounds.top - viewport.top - min,
      bottom: bounds.bottom - viewport.top + min,
    };
  });

  const xStops = [desired.x, ...blocked.flatMap(({ left, right }) => [left, right])];
  const yStops = [desired.y, ...blocked.flatMap(({ top, bottom }) => [top, bottom])];
  let nearest = point(Math.max(min, Math.min(desired.x, maxX)), Math.max(min, Math.min(desired.y, maxY)));
  let shortestDistance = Infinity;

  // A posição mais próxima está no ponto desejado ou na borda de um obstáculo.
  for (const xStop of xStops) {
    for (const yStop of yStops) {
      const x = Math.max(min, Math.min(xStop, maxX));
      const y = Math.max(min, Math.min(yStop, maxY));
      if (blocked.some(({ left, right, top, bottom }) => x > left && x < right && y > top && y < bottom)) {
        continue;
      }
      const candidate = point(x, y);
      const distance = desired.distanceTo(candidate);
      if (distance < shortestDistance) {
        nearest = candidate;
        shortestDistance = distance;
      }
    }
  }

  return nearest;
}

function Legend() {
  return (
    <ul className="map-legend" aria-label="Legenda do mapa">
      {Object.entries(STATUS).map(([status, { color, description }]) => (
        <li key={status} data-status={status} style={{ '--badge-color': color }}>
          <span className="status-dot" aria-hidden="true" />
          {description}
        </li>
      ))}
    </ul>
  );
}

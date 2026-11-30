'use client';
import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

export const MUMBAI = [19.076, 72.8777];

// Pins are drawn in CSS (see .map-pin in globals.css): no image downloads, and colour = meaning.
export function pinIcon(kind = 'primary', label = '') {
  return L.divIcon({
    className: '',
    html: `<span class="map-pin map-pin-${kind}">${label ? `<b>${label}</b>` : ''}</span>`,
    iconSize: [30, 40],
    iconAnchor: [15, 38],
    popupAnchor: [0, -34],
  });
}

const isPoint = (p) => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number' && Number.isFinite(n));

function FitToMarkers({ points }) {
  const map = useMap();
  const key = JSON.stringify(points);
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], Math.max(map.getZoom(), 14));
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

/**
 * markers: [{ position: [lat, lng], label, kind: 'primary'|'ink'|'success', onClick }]
 * radius: optional circle (meters) around the first marker, e.g. the attendance zone.
 */
export default function Map({ markers = [], height = '250px', radius, zoom = 13, interactive = true }) {
  const valid = markers.filter((m) => isPoint(m.position));
  const points = valid.map((m) => m.position);

  return (
    <div className="map-frame" style={{ height }}>
      <MapContainer
        center={points[0] || MUMBAI}
        zoom={zoom}
        scrollWheelZoom={false}
        dragging={interactive}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitToMarkers points={points} />
        {valid.map((m, i) => (
          <Marker
            key={m.key || i}
            position={m.position}
            icon={pinIcon(m.kind, m.pinLabel)}
            eventHandlers={m.onClick ? { click: m.onClick } : undefined}
          >
            {m.label && <Popup>{m.label}</Popup>}
          </Marker>
        ))}
        {radius && valid[0] && (
          <Circle center={valid[0].position} radius={radius} pathOptions={{ color: '#b6573b', fillOpacity: 0.08 }} />
        )}
      </MapContainer>
      {valid.length === 0 && <div className="map-empty">Location not set yet</div>}
    </div>
  );
}

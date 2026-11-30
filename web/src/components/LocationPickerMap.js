'use client';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import { MUMBAI, pinIcon } from './Map';

function ClickToPlace({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function Recenter({ point }) {
  const map = useMap();
  useEffect(() => {
    if (point) map.setView(point, Math.max(map.getZoom(), 15));
  }, [point, map]);
  return null;
}

/** Leaflet half of LocationPicker (client-only). */
export default function LocationPickerMap({ point, onPick, height }) {
  return (
    <div className="map-frame" style={{ height }}>
      <MapContainer center={point || MUMBAI} zoom={point ? 15 : 11} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickToPlace onPick={onPick} />
        <Recenter point={point} />
        {point && (
          <Marker
            position={point}
            icon={pinIcon('primary')}
            draggable
            eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); onPick(p.lat, p.lng); } }}
          />
        )}
      </MapContainer>
    </div>
  );
}

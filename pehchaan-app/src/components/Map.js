'use client';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Leaflet's default marker images don't resolve through the bundler; point them at the CDN.
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const MUMBAI = [19.076, 72.8777];

/**
 * markers: [{ position: [lat, lng], label }]
 * radius: optional circle (meters) drawn around the first marker, e.g. the attendance zone.
 */
export default function Map({ markers = [], height = '250px', radius }) {
  const valid = markers.filter((m) => m.position?.every((n) => typeof n === 'number'));
  const center = valid[0]?.position || MUMBAI;

  return (
    <div style={{ height, width: '100%', borderRadius: '0.5rem', overflow: 'hidden', position: 'relative', zIndex: 1 }}>
      <MapContainer center={center} zoom={13} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {valid.map((m, i) => (
          <Marker key={i} position={m.position}>
            <Popup>{m.label}</Popup>
          </Marker>
        ))}
        {radius && valid[0] && <Circle center={valid[0].position} radius={radius} pathOptions={{ color: '#3b82f6' }} />}
      </MapContainer>
    </div>
  );
}

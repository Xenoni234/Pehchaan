import { useEffect } from "react"
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

export const MUMBAI: [number, number] = [19.076, 72.8777]

export type MapMarker = {
  position: [number | null | undefined, number | null | undefined]
  label?: string
  kind?: "primary" | "ink" | "success"
  pinLabel?: string
  key?: string
}

// Pins are drawn with CSS (.map-pin in index.css): no image downloads, colour carries meaning.
export function pinIcon(kind: MapMarker["kind"] = "primary", label = "") {
  return L.divIcon({
    className: "",
    html: `<span class="map-pin map-pin-${kind}">${label ? `<b>${label}</b>` : ""}</span>`,
    iconSize: [28, 38],
    iconAnchor: [14, 36],
    popupAnchor: [0, -32],
  })
}

const isPoint = (p: MapMarker["position"]): p is [number, number] =>
  typeof p[0] === "number" && typeof p[1] === "number" && Number.isFinite(p[0]) && Number.isFinite(p[1])

function FitToMarkers({ points }: { points: [number, number][] }) {
  const map = useMap()
  const key = JSON.stringify(points)
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], Math.max(map.getZoom(), 15))
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [32, 32], maxZoom: 15 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map])
  return null
}

/** Read-only map with brand pins; `radius` draws a circle (meters) around the first marker. */
export default function MapView({
  markers,
  height = 220,
  radius,
}: {
  markers: MapMarker[]
  height?: number | string
  radius?: number
}) {
  const valid = markers.filter((m) => isPoint(m.position)) as (MapMarker & { position: [number, number] })[]
  const points = valid.map((m) => m.position)
  return (
    <div className="map-frame" style={{ height }}>
      <MapContainer center={points[0] ?? MUMBAI} zoom={13} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitToMarkers points={points} />
        {valid.map((m, i) => (
          <Marker key={m.key ?? i} position={m.position} icon={pinIcon(m.kind, m.pinLabel)}>
            {m.label && <Popup>{m.label}</Popup>}
          </Marker>
        ))}
        {radius && valid[0] && (
          <Circle center={valid[0].position} radius={radius} pathOptions={{ color: "#b6573b", fillOpacity: 0.08 }} />
        )}
      </MapContainer>
      {valid.length === 0 && <div className="map-empty">Location not set yet</div>}
    </div>
  )
}

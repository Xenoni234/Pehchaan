import { useEffect, useRef, useState } from "react"
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet"
import "leaflet/dist/leaflet.css"
import { MUMBAI, pinIcon } from "./MapView"
import { getBrowserLocation, webApi } from "../../data/services/webApi"

export type PickedLocation = { latitude: number; longitude: number; label?: string; shortLabel?: string }
type GeocodeResult = { label: string; shortLabel: string; latitude: number; longitude: number }

function ClickToPlace({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) })
  return null
}

function Recenter({ point }: { point: [number, number] | null }) {
  const map = useMap()
  useEffect(() => {
    if (point) map.setView(point, Math.max(map.getZoom(), 15))
  }, [point, map])
  return null
}

/** Search an address, tap the map, drag the pin or use GPS. Same behaviour as the web app's picker. */
export default function LocationPicker({
  value,
  onChange,
  height = 230,
}: {
  value: PickedLocation | null
  onChange: (loc: PickedLocation) => void
  height?: number
}) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<GeocodeResult[]>([])
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const point: [number, number] | null =
    value && Number.isFinite(value.latitude) && Number.isFinite(value.longitude) ? [value.latitude, value.longitude] : null

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const search = (text: string) => {
    setQuery(text)
    window.clearTimeout(timer.current)
    if (text.trim().length < 3) return setResults([])
    timer.current = window.setTimeout(async () => {
      try {
        const list = await webApi<GeocodeResult[]>(`/api/geocode?q=${encodeURIComponent(text)}`)
        setResults(list)
        setMessage(list.length ? "" : "No matches. Try a landmark, or tap the map.")
      } catch (err) {
        setMessage((err as Error).message)
      }
    }, 450)
  }

  const pick = async (latitude: number, longitude: number, label?: string) => {
    setResults([])
    setMessage("")
    onChange({ latitude, longitude, label })
    if (!label) {
      try {
        const r = await webApi<{ label: string | null; shortLabel: string | null }>(`/api/geocode?lat=${latitude}&lon=${longitude}`)
        if (r.label) onChange({ latitude, longitude, label: r.label, shortLabel: r.shortLabel ?? undefined })
      } catch {
        /* address lookup is optional */
      }
    }
  }

  const useGps = async () => {
    setBusy(true)
    try {
      const c = await getBrowserLocation()
      await pick(c.latitude, c.longitude)
    } catch (err) {
      setMessage((err as Error).message)
    }
    setBusy(false)
  }

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", gap: 8 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <input
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Search area, street or landmark"
            aria-label="Search location"
            style={{ width: "100%", border: "1px solid #dce2e4", borderRadius: 4, padding: "11px 12px", fontSize: 13 }}
          />
          {results.length > 0 && (
            <ul className="suggest-list" role="listbox">
              {results.map((r) => (
                <li key={`${r.latitude},${r.longitude}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery(r.shortLabel || r.label)
                      pick(r.latitude, r.longitude, r.label)
                    }}
                  >
                    <strong>{r.shortLabel}</strong>
                    <span>{r.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button type="button" className="secondary-button" onClick={useGps} disabled={busy} style={{ whiteSpace: "nowrap" }}>
          {busy ? "Locating…" : "◎ My location"}
        </button>
      </div>
      <div className="map-frame" style={{ height }}>
        <MapContainer center={point ?? MUMBAI} zoom={point ? 15 : 11} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickToPlace onPick={(lat, lng) => pick(lat, lng)} />
          <Recenter point={point} />
          {point && (
            <Marker
              position={point}
              icon={pinIcon("primary")}
              draggable
              eventHandlers={{
                dragend: (e) => {
                  const p = (e.target as L.Marker).getLatLng()
                  pick(p.lat, p.lng)
                },
              }}
            />
          )}
        </MapContainer>
      </div>
      <p className="form-hint" style={{ margin: 0 }}>
        {message || (point ? "Drag the pin or tap the map to adjust." : "Search, tap the map or use your location to drop a pin.")}
      </p>
    </div>
  )
}

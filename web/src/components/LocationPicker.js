'use client';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { api, getBrowserLocation } from '@/lib/api-client';

const PickerMap = dynamic(() => import('./LocationPickerMap'), {
  ssr: false,
  loading: () => <div className="map-frame map-loading" style={{ height: 240 }}>Loading map…</div>,
});

/**
 * Pick a point by searching an address, tapping the map, dragging the pin or using GPS.
 * value: { latitude, longitude } | null. onChange({ latitude, longitude, label? }).
 */
export default function LocationPicker({ value, onChange, height = 240, placeholder = 'Search area, street or landmark' }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const timer = useRef(null);
  const point = value && Number.isFinite(value.latitude) && Number.isFinite(value.longitude) ? [value.latitude, value.longitude] : null;

  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (text) => {
    setQuery(text);
    clearTimeout(timer.current);
    if (text.trim().length < 3) {
      setResults([]);
      return;
    }
    timer.current = setTimeout(async () => {
      const res = await api(`/api/geocode?q=${encodeURIComponent(text)}`);
      if (res.ok) {
        setResults(res.data);
        setMessage(res.data.length ? '' : 'No matches. Try a nearby landmark, or tap the map.');
      } else setMessage(res.error);
    }, 450);
  };

  const pick = async (latitude, longitude, label) => {
    setResults([]);
    setMessage('');
    onChange({ latitude, longitude, label });
    if (!label) {
      const res = await api(`/api/geocode?lat=${latitude}&lon=${longitude}`);
      if (res.ok && res.data.label) onChange({ latitude, longitude, label: res.data.label, shortLabel: res.data.shortLabel });
    }
  };

  const useGps = async () => {
    setBusy(true);
    setMessage('');
    try {
      const c = await getBrowserLocation();
      await pick(c.latitude, c.longitude);
    } catch (err) {
      setMessage(err.message);
    }
    setBusy(false);
  };

  return (
    <div className="stack" style={{ gap: '0.6rem' }}>
      <div className="row" style={{ flexWrap: 'nowrap', gap: '0.5rem' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <input className="input" value={query} onChange={(e) => search(e.target.value)} placeholder={placeholder} aria-label="Search location" />
          {results.length > 0 && (
            <ul className="suggest-list" role="listbox">
              {results.map((r) => (
                <li key={`${r.latitude},${r.longitude}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery(r.shortLabel || r.label);
                      pick(r.latitude, r.longitude, r.label);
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
        <button type="button" className="btn btn-outline btn-sm" onClick={useGps} disabled={busy} style={{ whiteSpace: 'nowrap' }}>
          {busy ? 'Locating…' : '◎ My location'}
        </button>
      </div>
      <PickerMap point={point} onPick={(lat, lng) => pick(lat, lng)} height={height} />
      <p className="field-hint" style={{ margin: 0 }}>
        {message || (point ? 'Drag the pin or tap the map to adjust.' : 'Search, tap the map or use your location to drop a pin.')}
      </p>
    </div>
  );
}

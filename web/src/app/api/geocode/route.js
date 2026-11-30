import { NextResponse } from 'next/server';
import { jsonError, requireUser } from '@/lib/dal';

// Address search / reverse geocoding through OpenStreetMap Nominatim.
// Policy: identify the app, max ~1 request/second, cache results. Results are biased to India.
const NOMINATIM = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'Pehchaan/1.0 (verified worker booking demo; https://github.com/Xenoni234/Pehchaan)';
const cache = new Map();
const MAX_CACHE = 500;
let lastCall = 0;

async function politeFetch(url) {
  if (cache.has(url)) return cache.get(url);
  const wait = 1000 - (Date.now() - lastCall);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en-IN,en' } });
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);
  const data = await res.json();
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
  cache.set(url, data);
  return data;
}

const shortName = (r) => {
  const a = r.address || {};
  const area = a.suburb || a.neighbourhood || a.village || a.town || a.city_district;
  const city = a.city || a.town || a.state_district;
  return [area, city].filter(Boolean).join(', ') || r.display_name?.split(',').slice(0, 2).join(',');
};

// GET /api/geocode?q=Andheri  → [{ label, shortLabel, latitude, longitude }]
// GET /api/geocode?lat=19.1&lon=72.8 → { label, shortLabel }
export async function GET(request) {
  const { error } = await requireUser();
  if (error) return error;

  const params = new URL(request.url).searchParams;
  const q = params.get('q')?.trim();
  const lat = Number(params.get('lat'));
  const lon = Number(params.get('lon'));

  try {
    if (q) {
      if (q.length < 3) return NextResponse.json([]);
      const url = `${NOMINATIM}/search?format=jsonv2&addressdetails=1&limit=5&countrycodes=in&q=${encodeURIComponent(q)}`;
      const results = await politeFetch(url);
      return NextResponse.json(
        results.map((r) => ({ label: r.display_name, shortLabel: shortName(r), latitude: Number(r.lat), longitude: Number(r.lon) }))
      );
    }
    if (Number.isFinite(lat) && Number.isFinite(lon) && params.has('lat')) {
      const url = `${NOMINATIM}/reverse?format=jsonv2&addressdetails=1&zoom=17&lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}`;
      const r = await politeFetch(url);
      return NextResponse.json({ label: r.display_name || null, shortLabel: r.address ? shortName(r) : null });
    }
    return jsonError('Provide q, or lat and lon', 400);
  } catch (err) {
    console.error('Geocode error:', err.message);
    return jsonError('Address search is unavailable right now. Drop the pin on the map instead.', 503);
  }
}

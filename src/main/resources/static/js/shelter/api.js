const API = document.documentElement.dataset.apiUrl || '/api';
const KEY = document.body.dataset.maptilerKey;

async function get(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
const qs = o => new URLSearchParams(o).toString();

// PostgreSQL
export const fetchInBounds = (b, signal) => get(`${API}/shelters?` + qs({
  minLat: b.getSouth(), minLng: b.getWest(), maxLat: b.getNorth(), maxLng: b.getEast() }), signal);
export const searchShelters = (q, signal) => get(`${API}/shelters/search?` + qs({ q }), signal);
export const fetchDetail = (id, signal) => get(`${API}/shelters/${id}`, signal);

// Routing (서버 프록시)
export const fetchRoute = (from, to, signal) => get(`${API}/route?` + qs({
  fromLat: from.lat, fromLng: from.lng, toLat: to.lat, toLng: to.lng }), signal);

// MapTiler Geocoding (브라우저에서 직접, 키는 도메인 제한 필수)
export async function geocode(q, me, signal) {
  const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(q)}.json?` + qs({
    key: KEY, country: 'jp', language: 'ja,ko', limit: 5, proximity: `${me.lng},${me.lat}` });
  const data = await get(url, signal);
  return (data.features || []).map(f => ({
    name: f.place_name, lat: f.center[1], lng: f.center[0], bbox: f.bbox }));
}
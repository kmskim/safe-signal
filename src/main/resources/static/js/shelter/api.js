const API = document.documentElement.dataset.apiUrl || '/api';
const KEY = document.body.dataset.maptilerKey;

// HTTP 오류에 상태 코드(status)를 담아서 던짐 → 호출한 곳에서 401(미로그인)을 구분
const httpError = status => Object.assign(new Error(`HTTP ${status}`), { status });

async function get(url, signal) {
  const res = await fetch(url, { signal, credentials: 'same-origin' });
  if (!res.ok) throw httpError(res.status);
  return res.json();
}
async function send(method, url) {
  const headers = {};
  const token = document.querySelector('meta[name="_csrf"]')?.content;
  const header = document.querySelector('meta[name="_csrf_header"]')?.content;
  if (token && header) headers[header] = token;
  const res = await fetch(url, { method, headers, credentials: 'same-origin' });
  if (!res.ok) throw httpError(res.status);
}

const qs = o => new URLSearchParams(o).toString();

// 대피소 (MyBatis → PostgreSQL)
export const fetchInBounds = (b, signal) => get(`${API}/shelters?` + qs({
  minLat: b.getSouth(), minLng: b.getWest(), maxLat: b.getNorth(), maxLng: b.getEast() }), signal);
export const searchShelters = (q, c, signal) =>
  get(`${API}/shelters/search?` + qs({ q, lat: c.lat, lng: c.lng }), signal);
export const fetchDetail = (id, signal) => get(`${API}/shelters/${id}`, signal);
export const fetchByIds = (ids, signal) => get(`${API}/shelters/by-ids?` + qs({ ids: ids.join(',') }), signal);

// 찜 (로그인 회원)
export const fetchFavorites = signal => get(`${API}/me/favorites`, signal);
export const addFavorite = id => send('PUT', `${API}/me/favorites/${id}`);
export const removeFavorite = id => send('DELETE', `${API}/me/favorites/${id}`);

// 경로 (서버 프록시 → ORS)
export const fetchRoute = (from, to, signal) => get(`${API}/route?` + qs({
  fromLat: from.lat, fromLng: from.lng, toLat: to.lat, toLng: to.lng }), signal);

// MapTiler Geocoding
export async function geocode(q, me, signal) {
  const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(q)}.json?` + qs({
    key: KEY, country: 'jp', language: 'ja,ko', limit: 5, proximity: `${me.lng},${me.lat}` });
  const data = await get(url, signal);
  return (data.features || []).map(f => ({
    name: f.place_name, lat: f.center[1], lng: f.center[0], bbox: f.bbox }));
}
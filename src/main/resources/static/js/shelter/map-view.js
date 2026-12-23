import { visibleShelters, selected } from './state.js';
import { esc } from './util.js';

let map, pinLayer, routeLine, meMarker, placeMarker, pick, lastSelId = null;
const markers = new Map();

export function initMap({ onMoveEnd, onPick }) {
  const key = document.body.dataset.maptilerKey;
  pick = onPick;
  map = L.map('map', { zoomControl: false, minZoom: 10 }).setView([35.6896, 139.7006], 15);
  L.tileLayer(`https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${key}`, {
    tileSize: 512, zoomOffset: -1, maxZoom: 19,
    attribution: '&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> ' +
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  pinLayer = L.layerGroup().addTo(map);
  map.on('moveend', onMoveEnd);
  $('#zin').onclick = () => map.zoomIn();
  $('#zout').onclick = () => map.zoomOut();
}

export const getBounds = () => map.getBounds();
export const getZoom = () => map.getZoom();
export const flyToMe = me => map.flyTo([me.lat, me.lng], 16);

export function showPlace(r) {              // 장소 검색 결과로 이동
  placeMarker?.remove();
  placeMarker = L.marker([r.lat, r.lng]).bindPopup(esc(r.name)).addTo(map);
  r.bbox ? map.fitBounds([[r.bbox[1], r.bbox[0]], [r.bbox[3], r.bbox[2]]], { maxZoom: 16 })
         : map.flyTo([r.lat, r.lng], 16);
}

const pinIcon = (x, active) => L.divIcon({
  className: '',
  html: `<button class="map-pin spin ${x.type === 'TEMPORARY' ? 'amber' : ''} ${active ? 'active' : ''}"
           aria-label="${esc(x.name)}"><svg><use href="#${x.type === 'TEMPORARY' ? 'alert' : 'house'}"/></svg></button>`,
  iconSize: [36, 36], iconAnchor: [18, 36],
});

const REBUILD = ['shelters', 'results', 'filter', 'favs'];

export function renderMap(s, patch = {}) {
  if (!map) return;

  if (Object.keys(patch).some(k => REBUILD.includes(k))) {     // 핀 재생성
    pinLayer.clearLayers(); markers.clear();
    visibleShelters(s).forEach(x => {
      const m = L.marker([x.lat, x.lng], { icon: pinIcon(x, x.id === s.selId), keyboard: false })
        .on('click', () => pick(x.id)).addTo(pinLayer);
      m.shelter = x; markers.set(x.id, m);
    });
    if (patch.results?.length)                                  // 검색 결과 전체가 보이게
      map.fitBounds(L.latLngBounds(patch.results.map(r => [r.lat, r.lng])), { padding: [60, 60], maxZoom: 16 });
  }

  if ('selId' in patch) {                                       // 선택 강조만 교체
    for (const id of [lastSelId, s.selId]) {
      const m = markers.get(id);
      if (m) m.setIcon(pinIcon(m.shelter, id === s.selId));
    }
    lastSelId = s.selId;
  }

  if ('me' in patch) {
    meMarker?.remove();
    meMarker = L.marker([s.me.lat, s.me.lng], {
      icon: L.divIcon({ className: 'me-icon', iconSize: [24, 24],
        html: '<div class="current-marker"><span></span><small>내 위치</small></div>' }),
      interactive: false, zIndexOffset: -100 }).addTo(map);
  }

  if ('selId' in patch || 'route' in patch || 'me' in patch) drawRoute(s, patch);
}

function drawRoute(s, patch) {
  routeLine?.remove(); routeLine = null;
  const sel = selected(s); if (!sel) return;
  const a = [s.me.lat, s.me.lng], b = [sel.lat, sel.lng];
  const real = s.route?.id === sel.id;
  routeLine = L.polyline(real ? s.route.coords : [a, b],
    real ? { weight: 5 } : { weight: 4, dashArray: '6 8' }).addTo(map);   // 경로 도착 전엔 점선 직선
  if ('selId' in patch) map.fitBounds(L.latLngBounds([a, b]), { padding: [60, 60], maxZoom: 16 });
}
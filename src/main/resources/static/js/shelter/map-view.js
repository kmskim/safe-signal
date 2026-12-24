import { visibleShelters, selected } from './state.js';
import { esc } from './util.js';
import { addTiles } from './tile-layer.js';
import { NEAR_M } from './constants.js';

let map, pinLayer, routeLine, meMarker, placeMarker, pick, lastSelId = null;
const markers = new Map();


export function initMap({ onMoveEnd, onPick }) {
  pick = onPick;
  map = L.map('map', { zoomControl: false, minZoom: 10 }).setView([35.6896, 139.7006], 15);
  addTiles(map);
  pinLayer = L.markerClusterGroup({
    showCoverageOnHover: false, maxClusterRadius: 50, disableClusteringAtZoom: 17,
  }).addTo(map);
  map.on('moveend', onMoveEnd);
  $('#zin').onclick = () => map.zoomIn();
  $('#zout').onclick = () => map.zoomOut();
}

export const getCenter = () => map.getCenter();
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
  html: `<button class="map-pin spin ${x.type === 'TEMPORARY_STAY' ? 'amber' : ''} ${active ? 'active' : ''}"
           aria-label="${esc(x.name)}"><svg><use href="#${x.type === 'TEMPORARY_STAY' ? 'alert' : 'house'}"/></svg></button>`,
  iconSize: [36, 36], iconAnchor: [18, 36],
});

const REBUILD = ['shelters', 'results', 'filter', 'favs', 'favList'];

export function renderMap(s, patch = {}) {
 if (patch.results?.length) {                                // 가장 가까운 결과로만 이동
      const f = patch.results[0];                               // 서버가 지도 중심에서 가까운 순으로 정렬해 줌
      map.flyTo([f.lat, f.lng], Math.max(map.getZoom(), 15));
    }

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
    if (patch.filter === '찜한 곳') {                           // 찜한 곳이 모두 보이게
      const pts = visibleShelters(s).map(x => [x.lat, x.lng]);
      if (pts.length) map.fitBounds(pts, { padding: [60, 60], maxZoom: 16 });
    }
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

  // 선택한 대피소가 화면 밖일 때만 그곳으로 이동 (내 위치는 화면 이동에 쓰지 않음)
  if ('selId' in patch && !map.getBounds().contains([sel.lat, sel.lng]))
    map.flyTo([sel.lat, sel.lng], Math.max(map.getZoom(), 15));

  // 내 위치가 가까울 때만 경로선 표시
  if (sel.distanceM > NEAR_M) return;
  const real = s.route?.id === sel.id;
  const pts = real ? s.route.coords : [[s.me.lat, s.me.lng], [sel.lat, sel.lng]];
  routeLine = L.polyline(pts, real ? { weight: 5 } : { weight: 4, dashArray: '6 8' }).addTo(map);
}
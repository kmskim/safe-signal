import { getState, setState, subscribe, selected, findShelter } from './state.js';
import { fetchInBounds, searchShelters, fetchDetail, fetchRoute } from './api.js';
import { haversine } from './geo.js';
import { MIN_ZOOM_FETCH } from './constants.js';
import { loadFavs, toggleFav } from './favorites.js';
import { debounce } from './util.js';
import { renderList } from './list-view.js';
import { renderDetail } from './detail-view.js';
import { initMap, renderMap, getBounds, getZoom, showPlace, flyToMe } from './map-view.js';
import { initPlaceSearch } from './place-search.js';

let tt;
const toast = m => {
  const t = $('#toast'); t.innerHTML = m; t.classList.add('on');
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1600);
};

// 같은 종류의 요청이 겹치면 이전 요청을 취소 (응답 순서 꼬임 방지)
const ctl = {};
const signal = key => { ctl[key]?.abort(); ctl[key] = new AbortController(); return ctl[key].signal; };
const isAbort = e => e?.name === 'AbortError';

const nearest = list => {
  const { me } = getState();
  return list.reduce((b, x) => haversine(me, x) < haversine(me, b) ? x : b);
};

/* 마커: 지도 범위 → PostgreSQL */
const loadBounds = debounce(async () => {
  if (getState().results) return;                       // 이름 검색 중엔 범위 조회 안 함
  if (getZoom() < MIN_ZOOM_FETCH) { setState({ shelters: [] }); return; }
  try {
    const list = await fetchInBounds(getBounds(), signal('bounds'));
    setState({ shelters: list });
    if (getState().selId == null && list.length) selectShelter(nearest(list).id);
  } catch (e) { if (!isAbort(e)) toast('대피소를 불러오지 못했어요'); }
}, 400);

/* 선택 → 상세(PostgreSQL) + 경로(Routing API) */
function selectShelter(id) {
  setState({ selId: id, route: null });
  loadDetail(id); loadRoute();
}
async function loadDetail(id) {
  if (getState().details[id]) return;                   // 캐시
  try {
    const d = await fetchDetail(id, signal('detail'));
    setState({ details: { ...getState().details, [id]: d } });
  } catch (e) { if (!isAbort(e)) toast('상세 정보를 불러오지 못했어요'); }
}
async function loadRoute() {
  const s = getState(), sel = selected(s);
  if (!sel) return;
  try {
    const r = await fetchRoute(s.me, sel, signal('route'));
    setState({ route: { id: sel.id, ...r } });
  } catch (e) { /* 실패하면 직선 거리 기반 추정값이 그대로 표시됨 */ }
}

function favToast(id) {
  if (id == null) return;
  const name = findShelter(getState(), id)?.name ?? '';
  toast(toggleFav(id) ? `찜 목록에 추가했어요 · ${name}` : `찜을 해제했어요 · ${name}`);
}

function init() {
  initMap({ onMoveEnd: loadBounds, onPick: selectShelter });
  subscribe(renderList); subscribe(renderDetail); subscribe(renderMap);
  setState({ favs: loadFavs(), me: { ...getState().me } });   // 첫 렌더 + 내 위치 마커

  initPlaceSearch({ getMe: () => getState().me, onPick: showPlace, toast });

  $('#schips').onclick = e => { const c = e.target.closest('.chip'); if (c) setState({ filter: c.dataset.c }); };
  $('#slist').onclick = e => {
    const fb = e.target.closest('[data-fav]');
    if (fb) return favToast(+fb.dataset.fav);
    const r = e.target.closest('.srow');
    if (r) selectShelter(+r.dataset.id);
  };
  $('#slist').onkeydown = e => {
    const r = e.target.closest('.srow');
    if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); selectShelter(+r.dataset.id); }
  };
  $('#rfav').onclick = () => favToast(getState().selId);

  /* 대피소 이름 검색 → PostgreSQL LIKE */
  $('#sq').oninput = debounce(async e => {
    const q = e.target.value.trim();
    if (!q) { setState({ query: '', results: null }); loadBounds(); return; }
    try {
      setState({ query: q, results: await searchShelters(q, signal('search')) });
    } catch (err) { if (!isAbort(err)) toast('검색에 실패했어요'); }
  }, 300);

  /* 현재 위치 → Geolocation (저장은 선택) */
  $('#shelter-locate').onclick = () => {
    if (!navigator.geolocation) return toast('이 브라우저는 위치 기능을 지원하지 않아요');
    navigator.geolocation.getCurrentPosition(p => {
      const me = { lat: p.coords.latitude, lng: p.coords.longitude };
      setState({ me, meKnown: true, selId: null, route: null });   // 이동 후 loadBounds가 가장 가까운 곳을 자동 선택
      flyToMe(me);
      // 선택적 저장: 사용자가 동의한 경우에만 POST /api/me/location
    }, () => toast('위치 권한을 확인해 주세요'), { enableHighAccuracy: true, timeout: 8000 });
  };

  /* 길찾기: 외부 지도 앱으로 연결 (앱 내 경로선은 이미 표시됨) */
  $$('.go').forEach(b => b.onclick = () => {
    const { me } = getState(), sel = selected(getState());
    if (!sel) return;
    window.open(`https://www.google.com/maps/dir/?api=1&origin=${me.lat},${me.lng}` +
      `&destination=${sel.lat},${sel.lng}&travelmode=walking`, '_blank', 'noopener');
  });

  loadBounds();
}
init();
import { TYPE_LABEL, DEFAULT_ME } from './constants.js';
import { haversine } from './geo.js';

const state = {
  shelters: [],        // 현재 지도 범위의 마커
  results: null,       // 이름 검색 결과 (null이면 검색 중 아님)
  filter: '전체', query: '',
  selId: null,
  details: {},         // id → 상세 캐시
  route: null,         // { id, durationSec, distanceM, coords }
  favs: new Set(), favList: [],      // 찜 ID 집합 / 찜한 대피소 전체(마커 정보)
  me: { ...DEFAULT_ME }, meKnown: false, tooFar: false,
};
const subs = new Set();

export const getState = () => state;
export const subscribe = fn => { subs.add(fn); return () => subs.delete(fn); };
export const setState = patch => {
  Object.assign(state, patch);
  subs.forEach(fn => fn(state, patch));
};

const withDist = (x, me) => ({ ...x, distanceM: haversine(me, x) });

export const visibleShelters = s => {
  const fav = s.filter === '찜한 곳';
  return (fav ? s.favList : (s.results ?? s.shelters))
    .filter(x => fav || s.filter === '전체' || TYPE_LABEL[x.type] === s.filter)
    .map(x => withDist(x, s.me))
    .sort((a, b) => a.distanceM - b.distanceM);
};

export const findShelter = (s, id) =>
  s.details[id] ?? [...(s.results ?? []), ...s.shelters, ...s.favList].find(x => x.id === id);

export const selected = s => {
  const b = findShelter(s, s.selId);
  return b && withDist(b, s.me);
};
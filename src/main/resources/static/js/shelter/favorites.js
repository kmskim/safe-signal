import { getState, setState, findShelter } from './state.js';
import { fetchFavorites, addFavorite, removeFavorite, fetchByIds } from './api.js';

const KEY = 'tsa-fav-ids';            // 비로그인/체험회원 찜을 저장하는 localStorage 키
let serverMode = false;               // true: 서버 로그인 세션 있음 → 찜을 DB(favorite_shelter)에 저장

const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const writeLocal = ids => { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch {} };

// 페이지를 열 때 찜 목록 불러오기. 서버에 물어봐서 성공하면 DB 모드, 401이면 로컬 모드
export async function loadFavs() {
  try {
    let list = await fetchFavorites();               // 로그인 세션이 있으면 성공
    serverMode = true;

    // 비로그인/체험 때 로컬에 모아 둔 찜이 있으면 서버로 한 번 옮기고 로컬은 비움
    const local = readLocal();
    if (local.length) {
      await Promise.allSettled(local.map(id => addFavorite(id)));
      try { localStorage.removeItem(KEY); } catch {}
      list = await fetchFavorites();                 // 옮긴 결과를 반영해서 다시 조회
    }
    setState({ favs: new Set(list.map(x => x.id)), favList: list });
  } catch (e) {
    if (e.status !== 401) throw e;                   // 401이 아닌 오류는 호출한 곳에서 처리
    serverMode = false;                              // 로그인 세션 없음 → 이 브라우저에만 저장
    const ids = readLocal();
    setState({ favs: new Set(ids) });
    if (ids.length) setState({ favList: await fetchByIds(ids.slice(0, 100)) });
  }
}

// 하트 클릭: 화면을 먼저 바꾸고(낙관적 업데이트), 서버/로컬 저장이 실패하면 되돌림
export async function toggleFav(id) {
  const s = getState();
  const on = !s.favs.has(id);
  const base = findShelter(s, id);

  const favs = new Set(s.favs);
  on ? favs.add(id) : favs.delete(id);
  const rest = s.favList.filter(x => x.id !== id);
  setState({ favs, favList: on && base ? [base, ...rest] : rest });

  try {
    if (serverMode) await (on ? addFavorite(id) : removeFavorite(id));   // DB 저장 (PUT / DELETE)
    else writeLocal([...favs]);                                          // 로컬 저장
  } catch (e) {
    setState({ favs: s.favs, favList: s.favList });                      // 실패 → 원래대로
    throw e;
  }
  return on;
}
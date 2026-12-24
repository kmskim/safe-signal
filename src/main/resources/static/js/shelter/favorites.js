import { getState, setState, findShelter } from './state.js';
import { fetchFavorites, addFavorite, removeFavorite, fetchByIds } from './api.js';

const KEY = 'tsa-fav-ids';
const isMember = () => document.body.dataset.loggedIn === 'true';

const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const writeLocal = ids => { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch {} };

export async function loadFavs() {
  if (isMember()) {
    // 비로그인 때 모아 둔 찜을 한 번만 서버로 이전
    const local = readLocal();
    if (local.length) {
      await Promise.allSettled(local.map(addFavorite));
      try { localStorage.removeItem(KEY); } catch {}
    }
    const list = await fetchFavorites();
    setState({ favs: new Set(list.map(x => x.id)), favList: list });
  } else {
    const ids = readLocal();
    setState({ favs: new Set(ids) });
    if (ids.length) setState({ favList: await fetchByIds(ids.slice(0, 100)) });
  }
}

export async function toggleFav(id) {
  const s = getState();
  const on = !s.favs.has(id);
  const base = findShelter(s, id);

  // 낙관적 업데이트 (실패하면 되돌림)
  const favs = new Set(s.favs);
  on ? favs.add(id) : favs.delete(id);
  const rest = s.favList.filter(x => x.id !== id);
  setState({ favs, favList: on && base ? [base, ...rest] : rest });

  try {
    if (isMember()) await (on ? addFavorite(id) : removeFavorite(id));
    else writeLocal([...favs]);
  } catch (e) {
    setState({ favs: s.favs, favList: s.favList });
    throw e;
  }
  return on;
}
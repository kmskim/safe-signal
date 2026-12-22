import { getState, setState } from './state.js';

const KEY = 'tsa-fav-ids';

export const loadFavs = () => {
  try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); }
  catch { return new Set(); }
};

export function toggleFav(id) {
  const next = new Set(getState().favs);
  const on = !next.has(id);
  on ? next.add(id) : next.delete(id);
  try { localStorage.setItem(KEY, JSON.stringify([...next])); } catch {}
  setState({ favs: next });
  return on;
}
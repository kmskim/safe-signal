//place-search.js (Geocoding 자동완성)

import { geocode } from './api.js';
import { esc, debounce } from './util.js';

export function initPlaceSearch({ getMe, onPick, toast }) {
  const input = $('#map-q'), list = $('#geo-list');
  let items = [], ctl;
  const close = () => { list.hidden = true; };

  const run = debounce(async () => {
    const q = input.value.trim();
    if (q.length < 2) return close();                 // 쿼터 절약: 2글자 이상만
    ctl?.abort(); ctl = new AbortController();
    try {
      items = await geocode(q, getMe(), ctl.signal);
      list.innerHTML = items.map((r, i) => `<li role="option" data-i="${i}">${esc(r.name)}</li>`).join('')
        || '<li class="empty">검색 결과가 없어요</li>';
      list.hidden = false;
    } catch (e) { if (e.name !== 'AbortError') toast('장소 검색에 실패했어요'); }
  }, 350);

  input.addEventListener('input', run);
  list.addEventListener('click', e => {
    const li = e.target.closest('[data-i]'); if (!li) return;
    const r = items[+li.dataset.i];
    input.value = r.name; close(); onPick(r);
  });
  document.addEventListener('click', e => { if (!e.target.closest('.map-search')) close(); });
}
import { getState, visibleShelters, selected } from './state.js';
import { FILTERS, TYPE_LABEL } from './constants.js';
import { esc } from './util.js';
import { fmtKm, estWalkMin } from './geo.js';

const heart = on => `<svg class="i"><use href="#${on ? 'heartf' : 'heart'}"/></svg>`;

export function renderList(s = getState()) {
  const imgBase = document.documentElement.dataset.imagesUrl;
  const list = visibleShelters(s);

  $('#schips').innerHTML = FILTERS.map(c => {
    const fav = c === '찜한 곳';
    return `<button class="chip" data-c="${c}" aria-pressed="${c === s.filter}">` +
      (fav ? heart(1).replace('class="i"',
        'class="i" style="width:15px;height:15px;color:#FF6B81;vertical-align:-2px"') + ' ' : '') +
      c + (fav && s.favs.size ? `<span class="favcount">${s.favs.size}</span>` : '') + `</button>`;
  }).join('');

  $('#slist').innerHTML = list.map(x => {
    const f = s.favs.has(x.id);
    return `<div class="srow" role="button" tabindex="0" data-id="${x.id}" aria-current="${x.id === s.selId}">
      <img src="${imgBase}t${x.imageKey}.jpg" alt="">
      <span style="flex:1"><b>${esc(x.name)}</b>
        <small>${fmtKm(x.distanceM)}km · ${TYPE_LABEL[x.type]}</small></span>
      <button class="fav" data-fav="${x.id}" aria-pressed="${f}" aria-label="${esc(x.name)} 찜하기">${heart(f)}</button>
    </div>`;
  }).join('') || `<p style="color:var(--mute)">${
    s.query ? '검색 결과가 없어요.' :
    s.filter === '찜한 곳' ? '이 지도 범위에 찜한 대피소가 없어요.' :
    '이 지도 범위에 대피소가 없어요. 지도를 확대하거나 이동해 보세요.'}</p>`;

  // 하단 경로 바: 경로 API 결과가 있으면 실제 도보 시간, 없으면 직선 기준 추정
  const sel = selected(s);
  if (!sel) { $('#rtxt').textContent = '대피소를 선택해 주세요'; return; }
  const r = s.route?.id === sel.id ? s.route : null;
  const eta = r ? `도보 ${Math.ceil(r.durationSec / 60)}분 (${fmtKm(r.distanceM)}km)`
                : `직선 ${fmtKm(sel.distanceM)}km · 약 ${estWalkMin(sel.distanceM)}분`;
  $('#rtxt').innerHTML = `<b>${esc(sel.name)}</b> · ${eta}${s.meKnown ? '' : ' · 기본 위치 기준'}`;
  const f = s.favs.has(sel.id), rf = $('#rfav');
  rf.innerHTML = heart(f); rf.setAttribute('aria-pressed', f);
}
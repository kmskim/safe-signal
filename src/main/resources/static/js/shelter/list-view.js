import { getState, visibleShelters, selected } from './state.js';
import { FILTERS, TYPE_LABEL, MARKER_LIMIT, NEAR_M } from './constants.js';
import { esc, debounce, limitRows, keepInView } from './util.js';
import { fmtKm, estWalkMin } from './geo.js';

const VISIBLE_ROWS = 5;     // 목록에서 한 번에 보여 줄 대피소 수 (나머지는 스크롤)

const heart = on => `<svg class="i"><use href="#${on ? 'heartf' : 'heart'}"/></svg>`;

// 스크롤 영역 높이를 행 5개에 맞춤. 창 크기가 바뀌면 행 높이도 달라질 수 있어 다시 계산
const fitList = () => limitRows($('#slist'), '.srow', VISIBLE_ROWS);
window.addEventListener('resize', debounce(fitList, 150));

// s: 현재 상태, patch: 이번에 바뀐 값들 (selId가 바뀌었을 때만 선택 항목으로 스크롤)
export function renderList(s = getState(), patch = {}) {
  const imgBase = document.documentElement.dataset.imagesUrl;
  const list = visibleShelters(s);

  // 필터 칩
  $('#schips').innerHTML = FILTERS.map(c => {
    const fav = c === '찜한 곳';
    return `<button class="chip" data-c="${c}" aria-pressed="${c === s.filter}">` +
      (fav ? heart(1).replace('class="i"',
        'class="i" style="width:15px;height:15px;color:#FF6B81;vertical-align:-2px"') + ' ' : '') +
      c + (fav && s.favs.size ? `<span class="favcount">${s.favs.size}</span>` : '') + `</button>`;
  }).join('');

  // 안내 문구
  const hints = [];
  if (!s.meKnown) hints.push('현재 위치를 허용하면 내 위치 기준 거리로 보여요. (지금은 기본 위치 기준)');
  if (!s.results && s.filter !== '찜한 곳' && s.shelters.length >= MARKER_LIMIT)
    hints.push(`지도 중심에서 가까운 ${MARKER_LIMIT}곳까지만 표시돼요. 확대하면 더 자세히 보여요.`);
  const hintHtml = hints.map(h => `<p class="hint" style="color:var(--mute);font-size:13px;margin:6px 0">${h}</p>`).join('');

  const empty = s.query ? '검색 결과가 없어요.'
    : s.filter === '찜한 곳' ? '아직 찜한 대피소가 없어요. 하트를 눌러 저장해 보세요.'
    : s.tooFar ? '지도를 더 확대하면 대피소가 보여요.'
    : '이 지도 범위에 대피소가 없어요. 지도를 이동해 보세요.';

  // 목록: 다시 그리기 전에 스크롤 위치를 저장했다가 복원 (innerHTML을 바꾸면 맨 위로 돌아가기 때문)
  const box = $('#slist');
  const keep = box.scrollTop;
  box.innerHTML = hintHtml + (list.map(x => {
    const f = s.favs.has(x.id);
    const walk = x.distanceM <= NEAR_M ? ` · 도보 약 ${estWalkMin(x.distanceM)}분` : '';
    return `<div class="srow" role="button" tabindex="0" data-id="${x.id}" aria-current="${x.id === s.selId}">
      <img src="${imgBase}t${x.imageKey}.jpg" alt="">
      <span style="flex:1"><b>${esc(x.name)}</b>
        <small>${fmtKm(x.distanceM)}km${walk} · ${TYPE_LABEL[x.type] ?? '기타'}</small></span>
      <button class="fav" data-fav="${x.id}" aria-pressed="${f}" aria-label="${esc(x.name)} 찜하기">${heart(f)}</button>
    </div>`;
  }).join('') || `<p style="color:var(--mute)">${empty}</p>`);

  fitList();                                                       // 행 5개 높이로 제한
  box.querySelectorAll('img').forEach(img => {                     // 썸네일이 늦게 로드돼 행 높이가 바뀌면 다시 계산
    if (!img.complete) img.addEventListener('load', fitList, { once: true });
  });
  box.scrollTop = keep;                                            // 스크롤 위치 복원
  if ('selId' in patch)                                            // 지도 핀 등으로 선택이 바뀌면 그 항목이 보이게
    keepInView(box, box.querySelector('.srow[aria-current="true"]'));

  // 하단 경로 바: 경로 API 결과가 있으면 실제 도보 시간, 없으면 추정
  const sel = selected(s);
  if (!sel) { $('#rtxt').textContent = '대피소를 선택해 주세요'; return; }
  const far = sel.distanceM > NEAR_M;
  const r = s.route?.id === sel.id ? s.route : null;
  const eta = far ? `직선 ${fmtKm(sel.distanceM)}km · 현재 위치에서 멀어요`
            : r   ? `도보 ${Math.ceil(r.durationSec / 60)}분 (${fmtKm(r.distanceM)}km)`
                  : `직선 ${fmtKm(sel.distanceM)}km · 약 ${estWalkMin(sel.distanceM)}분`;
  $('#rtxt').innerHTML = `<b>${esc(sel.name)}</b> · ${eta}${s.meKnown ? '' : ' · 기본 위치 기준'}`;
  const f = s.favs.has(sel.id), rf = $('#rfav');
  rf.innerHTML = heart(f); rf.setAttribute('aria-pressed', f);
}
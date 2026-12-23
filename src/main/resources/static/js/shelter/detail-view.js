import { getState, selected } from './state.js';
import { esc } from './util.js';
import { fmtKm } from './geo.js';

export function renderDetail(s = getState()) {
  const el = $('#detail'), base = selected(s);
  if (!base) { el.innerHTML = '<p style="color:var(--mute)">대피소를 선택하면 상세 정보가 보여요.</p>'; return; }

  const d = s.details[base.id];
  const head = `<div class="p-title"><div><small>SELECTED</small><b>선택한 대피소</b></div>
    ${d?.open ? '<span class="open-badge">개방 중</span>' : ''}</div>
    <div class="d-name"><b>${esc(base.name)}</b></div>`;
  if (!d) { el.innerHTML = head + '<p style="color:var(--mute)">불러오는 중…</p>'; return; }

  const r = s.route?.id === d.id ? s.route : null;
  const color = d.usagePct > 80 ? '#c62f45' : d.usagePct > 55 ? '#d08a2c' : '#298b73';
  const cap = d.capacity == null ? '정보 없음'
    : `${d.capacity.toLocaleString()}명` + (d.usagePct == null ? '' :
      ` · 현재 ${d.usagePct}% 사용<div class="cap"><i style="width:${d.usagePct}%;background:${color}"></i></div>`);

  el.innerHTML = head + `<dl>
    <dt>종류</dt><dd>${esc(d.typeDetail ?? '-')}</dd>
    <dt>주소</dt><dd>${esc(d.addr ?? '-')}</dd>
    <dt>거리</dt><dd>직선 ${fmtKm(base.distanceM)}km${r ? ` · 도보 ${Math.ceil(r.durationSec / 60)}분` : ''}</dd>
    <dt>수용 인원</dt><dd>${cap}</dd>
    <dt>시설</dt><dd><span class="facil">${d.facilities.map(f => `<i>${esc(f)}</i>`).join('')}</span></dd>
  </dl>`;
}
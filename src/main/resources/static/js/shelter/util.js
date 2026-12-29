// util.js
export const esc = s => String(s ?? '').replace(/[&<>"']/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const debounce = (fn, ms = 250) => {
  let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
};

// 목록(el)이 한 번에 보여 줄 행 수를 n개로 제한하고, 나머지는 스크롤로 보게 함
// el은 CSS에서 position:relative; overflow-y:auto 여야 함 (행 높이를 직접 재서 정확히 n개 높이로 지정)
export function limitRows(el, rowSel, n) {
  const rows = el.querySelectorAll(rowSel);
  if (rows.length <= n) { el.style.maxHeight = ''; return; }          // n개 이하면 제한 없음
  const r = rows[n - 1];                                              // n번째 행의 아래 끝까지가 보이는 높이
  el.style.maxHeight = (r.offsetTop + r.offsetHeight + (parseFloat(getComputedStyle(el).paddingBottom) || 0)) + 'px';
}

// 선택한 행이 스크롤 영역 밖에 있으면 보이는 위치로 스크롤
export function keepInView(el, row) {
  if (!row) return;
  const top = row.offsetTop, bottom = top + row.offsetHeight;
  if (top < el.scrollTop) el.scrollTop = top;
  else if (bottom > el.scrollTop + el.clientHeight) el.scrollTop = bottom - el.clientHeight;
}
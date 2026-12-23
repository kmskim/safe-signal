{
// ===== 공통 값 =====
const LANG = { ko: '한국어', en: 'English', ja: '日本語', zh: '中文' };
let myFriendCode = '';     // 복사 버튼에서 쓸 친구코드 원본 (띄어쓰기 없는 8자리)
let isMember = false;      // 서버 로그인 회원인지 (체험 계정은 false)

// 날짜를 2026.12.22 형식으로 (서버가 2026-12-22T10:20:36 형식으로 보내도 처리)
const fmtDate = v => {
  if (!v) return '';
  const s = Array.isArray(v)
    ? `${v[0]}-${String(v[1]).padStart(2,'0')}-${String(v[2]).padStart(2,'0')}`
    : String(v);
  return s.slice(0, 10).replace(/-/g, '.');
};

const text  = (id, v)  => { const el = document.getElementById(id); if (el) el.textContent = v; };
const value = (id, v)  => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
const check = (id, on) => { const el = document.getElementById(id); if (el) el.checked = on; };

// 위치 공유 동의 시각 표시
const showAgreed = (yn, at) => text('m-loc-agreed', yn === 'Y' && at ? `마지막 동의: ${at}` : '');

// ===== 지역 목록 불러와서 '여행 지역' select 채우기 =====
async function loadRegions() {
  const sel = document.getElementById('m-region');
  if (!sel) return;
  try {
    const res = await fetch('/region/list');
    const list = await res.json();
    if (!Array.isArray(list) || !list.length) return;
    sel.innerHTML = '<option value="">선택 안 함</option>' +
      list.map(r => `<option value="${esc(r.regionCode)}">${esc(r.nameKo)}</option>`).join('');
  } catch (e) {}
}

// ===== 서버에서 내 정보를 받아 화면에 채우기 =====
async function loadMyInfo() {
  let data;
  try {
    const res = await fetch('/member/info');
    data = await res.json();
  } catch (e) {
    return;                      // 서버 연결 실패 → 시연 화면 그대로
  }
  if (!data.loggedIn) { isMember = false; return; }   // 로그인 안 했거나 체험 계정
  isMember = true;

  // 왼쪽 프로필 카드
  text('p-av', data.nickname ? data.nickname[0] : '?');
  text('p-name', data.nickname);
  const meta = document.getElementById('p-meta');
  if (meta) {
    const date = fmtDate(data.createdAt);
    meta.innerHTML = `${esc(data.email || '이메일 미등록')}<br>${date ? esc(date) + ' 가입' : ''}`;
  }
  text('p-lang', LANG[data.lang] || data.lang || '언어 미설정');
  text('p-region', data.regionName || '지역 미설정');

  // 친구코드: 4자리씩 띄워서 크게 표시 (예: G8DN P57N)
  myFriendCode = data.friendCode || '';
  text('p-fcode', myFriendCode ? myFriendCode.replace(/(.{4})(?=.)/, '$1 ') : '-');

  // 내 정보 수정 칸
  value('m-id', data.memberId);
  value('m-name', data.nickname);
  value('m-email', data.email || '');
  value('m-lang', data.lang || 'ko');
  value('m-region', data.regionCode || '');

  // 위치정보 / 알림 설정 (DB 값)
  check('m-locshare', data.locationShareYn === 'Y');
  showAgreed(data.locationShareYn, data.locationAgreedAt);
  check('m-alert', data.alertYn === 'Y');
}

// 지역 목록을 먼저 채운 다음 내 정보를 넣어야 '여행 지역'이 제대로 선택됨
(async () => { await loadRegions(); await loadMyInfo(); })();

// ===== 헤더의 "○○님" 이름도 바꾸기 =====
const updateHeaderName = name => {
  const n = String(name || '').replace(/[&<>"']/g, '');
  const user = document.querySelector('#auth-area .auth-user');
  if (user && n) user.innerHTML = `<b>${n[0]}</b>${n}님`;
  try { sessionStorage.setItem('jsafe-user', n); } catch (e) {}
};

// ===== 친구코드 복사 버튼 =====
$('#p-fcode-copy').onclick = async () => {
  const code = myFriendCode || $('#p-fcode').textContent.replace(/\s/g, '');
  if (!code || code === '-') { toast('친구코드를 불러오지 못했어요'); return; }
  try {
    await navigator.clipboard.writeText(code);
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = code; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (err) {}
    ta.remove();
  }
  toast(`친구코드 ${esc(code)}를 복사했어요`);
};

// ===== 내 정보 수정 → 서버에 저장 =====
$('#f-info').onsubmit = async e => {
  e.preventDefault();
  const form = e.target;

  // 체험 계정은 저장 안 함
  if (!isMember) {
    $('#p-name').textContent = $('#m-name').value.trim() || '여행자';
    $('#p-av').textContent = ($('#m-name').value.trim() || '여')[0];
    toast('체험 계정은 화면에서만 바뀌어요');
    return;
  }

  // 새 비밀번호를 입력했으면 현재 비밀번호도 있어야 함 (서버에서도 한 번 더 확인)
  const newPw = $('#m-newpw').value;
  if (newPw && !$('#m-curpw').value) { toast('비밀번호를 바꾸려면 현재 비밀번호를 입력해 주세요'); $('#m-curpw').focus(); return; }
  if (newPw && newPw !== $('#m-newpw2').value) { toast('새 비밀번호가 일치하지 않아요'); $('#m-newpw2').focus(); return; }

  const btn = form.querySelector('.cta');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/member/update', { method: 'POST', body: new FormData(form) });
    const data = await res.json();
    if (data.ok) {
      ['m-curpw', 'm-newpw', 'm-newpw2'].forEach(id => value(id, ''));   // 비밀번호 칸 비우기
      await loadMyInfo();                 // 최신 정보로 다시 채우기
      updateHeaderName(data.nickname);    // 헤더 이름도 변경
      toast(newPw ? '내 정보와 비밀번호를 저장했어요' : '내 정보를 저장했어요');
    } else {
      toast(esc(data.message || '저장 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.'));
    }
  } catch (err) {
    toast('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
  } finally {
    if (btn) btn.disabled = false;
  }
};

// ===== 이 기기에만 저장하는 설정 (DB 컬럼 없음) =====
const LOCAL_KEY = 'jsafe-local-settings';
const loadLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}'); } catch (e) { return {}; } };
const saveLocal = obj => { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(obj)); } catch (e) {} };
{
  const s = loadLocal();
  if (typeof s.locUse === 'boolean') check('m-locuse', s.locUse);
  if (typeof s.locDanger === 'boolean') check('m-locdanger', s.locDanger);
  if (s.quake) value('m-quake', s.quake);
}

// ===== 위치정보 설정 =====
$('#f-loc').onchange = async e => {
  const el = e.target;
  if (el.type !== 'checkbox') return;

  // 위치정보 사용, 위험할 때만 공유 → 이 기기에만 저장
  if (el.id === 'm-locuse' || el.id === 'm-locdanger') {
    const s = loadLocal();
    if (el.id === 'm-locuse') s.locUse = el.checked;
    if (el.id === 'm-locdanger') s.locDanger = el.checked;
    saveLocal(s);
    toast(el.checked ? '켰어요 (이 기기에만 저장)' : '껐어요 (이 기기에만 저장)');
    return;
  }

  // 친구에게 위치 공유 → 서버에 바로 저장
  if (el.id === 'm-locshare') {
    if (!isMember) { toast('체험 계정은 저장되지 않아요'); return; }
    const yn = el.checked ? 'Y' : 'N';
    el.disabled = true;
    try {
      const fd = new FormData();
      fd.append('locationShareYn', yn);
      const res = await fetch('/member/location', { method: 'POST', body: fd });
      const data = await res.json();
      if (data.ok) {
        showAgreed(data.locationShareYn, data.locationAgreedAt);
        toast(yn === 'Y' ? '친구에게 위치 공유를 켰어요' : '친구에게 위치 공유를 껐어요');
      } else {
        el.checked = !el.checked;      // 실패하면 스위치 원래대로
        toast(esc(data.message || '저장하지 못했어요. 잠시 후 다시 시도해 주세요.'));
      }
    } catch (err) {
      el.checked = !el.checked;
      toast('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      el.disabled = false;
    }
  }
};

// ===== 알림 설정 =====
// 알림 받을 재난 종류 체크박스 그리기 (이 기기에만 저장)
let pref = null;
try { pref = JSON.parse(localStorage.getItem('jsafe-disaster-prefs') || 'null'); } catch (e) {}
$('#disaster-prefs').innerHTML = JSafeDisasters.types.map(t =>
  `<label><input type="checkbox" value="${esc(t.id)}" ${((Array.isArray(pref) ? pref.includes(t.id) : t.defaultOn) ? 'checked' : '')}>${esc(t.label)}</label>`
).join('');

$('#f-alert').onsubmit = async e => {
  e.preventDefault();
  const form = e.target;

  // 1) 재난 종류 + 지진 기준 → 이 기기에만 저장
  try {
    localStorage.setItem('jsafe-disaster-prefs',
      JSON.stringify([...$('#disaster-prefs').querySelectorAll('input:checked')].map(i => i.value)));
  } catch (err) {}
  const s = loadLocal(); s.quake = $('#m-quake').value; saveLocal(s);

  // 2) 재난 알림 받기 → 서버에 저장
  if (!isMember) { toast('알림 설정을 저장했어요 (체험 계정은 이 기기에만)'); return; }

  const btn = form.querySelector('.cta');
  if (btn) btn.disabled = true;
  try {
    const fd = new FormData();
    fd.append('alertYn', $('#m-alert').checked ? 'Y' : 'N');
    const res = await fetch('/member/alert', { method: 'POST', body: fd });
    const data = await res.json();
    if (data.ok) {
      check('m-alert', data.alertYn === 'Y');
      toast(data.alertYn === 'Y' ? '알림 설정을 저장했어요 · 재난 알림 받기 켜짐' : '알림 설정을 저장했어요 · 재난 알림 받기 꺼짐');
    } else {
      toast(esc(data.message || '저장하지 못했어요. 잠시 후 다시 시도해 주세요.'));
    }
  } catch (err) {
    toast('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
  } finally {
    if (btn) btn.disabled = false;
  }
};

// ===== 회원탈퇴 (아직 시연 — 다음 단계에서 서버 연결) =====
$('#bye-ok').onchange = e => $('#bye').disabled = !e.target.checked;
$('#bye').onclick = () => { toast('시연이라 실제로 탈퇴되지 않아요'); };

}
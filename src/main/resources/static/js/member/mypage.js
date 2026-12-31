{
// ===== 공통 값 =====
const LANG = { ko: '한국어', en: 'English', ja: '日本語', zh: '中文' };
let myFriendCode = '';     // 복사 버튼, QR에서 쓸 친구코드 원본 (띄어쓰기 없는 8자리)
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

// ===== 저장된 내 위치 표시 =====
// 시부야역(DB 기본값)이면 "기본 위치"로 보고, 위치정보 사용 스위치는 꺼짐
const DEFAULT_LAT = 35.658514, DEFAULT_LNG = 139.70133;
const isDefaultLocation = loc => {
  if (!loc || loc.lat == null || loc.lng == null) return true;
  return Math.abs(Number(loc.lat) - DEFAULT_LAT) < 0.000001 && Math.abs(Number(loc.lng) - DEFAULT_LNG) < 0.000001;
};
const setLocSaved = (msg, kind) => {
  const el = document.getElementById('m-loc-saved');
  if (!el) return;
  el.textContent = msg || '';
  el.className = 'loc-saved' + (kind ? ' is-' + kind : '');
};
// 위치 표시 + 스위치 켜짐/꺼짐을 DB 위치에 맞추기
const showMyLocation = (loc, justNow) => {
  const real = !isDefaultLocation(loc);
  check('m-locuse', real);
  if (!loc || loc.lat == null || loc.lng == null) { setLocSaved('📍 저장된 위치가 없어요', 'default'); return; }
  if (!real) { setLocSaved('📍 기본 위치(시부야역)로 저장돼 있어요', 'default'); return; }
  const lat = Number(loc.lat), lng = Number(loc.lng);
  setLocSaved(`📍 저장된 위치: ${lat.toFixed(4)}, ${lng.toFixed(4)}${justNow ? ' · 방금 갱신' : ''}`, 'ok');
};

// ===== 친구코드 QR 만들기 =====
// QR 안에는 "지금 접속한 주소/friend/add?code=코드" 가 들어감
function renderQR(code) {
  const box = document.getElementById('p-qr');
  if (!box) return;
  box.innerHTML = '';
  if (!code) return;

  const url = `${location.origin}/friend/add?code=${encodeURIComponent(code)}`;
  if (window.QRCode) {
    new QRCode(box, {
      text: url, width: 148, height: 148,
      colorDark: '#1f2a37', colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
  } else {
    box.textContent = 'QR을 불러오지 못했어요';
  }

  // localhost로 접속 중이면 휴대폰에서 안 열린다고 안내
  const hint = document.getElementById('p-qr-hint');
  if (hint && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    hint.innerHTML = '지금은 <b>localhost</b>로 접속 중이라 휴대폰에서는 안 열려요.<br>같은 와이파이에서 PC의 IP 주소로 접속해 주세요.';
  }
}

// ===== 지역 목록 불러와서 '여행 지역' select 채우기 =====
async function loadRegions() {
  const sel = document.getElementById('m-region');
  if (!sel) return;
  try {
    const res = await fetch('/region/list');
    const list = await res.json();
    if (!Array.isArray(list) || !list.length) return;
    sel.innerHTML = '<option value="">선택 안 함</option>' +
      list.map(r => `<option value="${esc(r.regionCode)}" ${['ko','ja','en','zh'].map(l =>
        `data-ui-region-${l}="${esc(r['name' + l[0].toUpperCase() + l.slice(1)] || r.nameKo || '')}"`).join(' ')}>${esc(r.nameKo || '')}</option>`).join('');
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
  if (!data.loggedIn) { isMember = false; setLocSaved(''); return; }   // 로그인 안 했거나 체험 계정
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
  $('#p-region').dataset.savedRegion = data.regionCode || '';
  updateProfileLanguage();

  // 친구코드: 4자리씩 띄워서 크게 표시 (예: G8DN P57N) + QR
  myFriendCode = data.friendCode || '';
  text('p-fcode', myFriendCode ? myFriendCode.replace(/(.{4})(?=.)/, '$1 ') : '-');
  renderQR(myFriendCode);

  // 내 정보 수정 칸
  value('m-id', data.memberId);
  value('m-name', data.nickname);
  value('m-email', data.email || '');
  value('m-lang', window.JSafeI18n?.getLanguage() || data.lang || 'ko');
  value('m-region', data.regionCode || '');

  // 위치정보 / 알림 설정 (DB 값)
  check('m-locshare', data.locationShareYn === 'Y');
  showAgreed(data.locationShareYn, data.locationAgreedAt);
  check('m-alert', data.alertYn === 'Y');
  showMyLocation(data.myLocation, false);   // 저장된 내 위치 + 위치정보 사용 스위치
}

// Header language is saved separately; update only language labels, not unsaved form fields.
function updateProfileLanguage() {
  const lang = window.JSafeI18n?.getLanguage() || 'ko';
  text('p-lang', LANG[lang] || lang);
  const code = $('#p-region').dataset.savedRegion;
  if (!code) return;
  const option = Array.from($('#m-region').options).find(o => o.value === code);
  const label = option?.getAttribute('data-ui-region-' + lang);
  if (label) text('p-region', label);
}
document.addEventListener('jsafe:languagechange', e => {
  value('m-lang', e.detail.language);
  updateProfileLanguage();
});
document.addEventListener('jsafe:i18nready', updateProfileLanguage);

// 지역 목록을 먼저 채운 다음 내 정보를 넣어야 '여행 지역'이 제대로 선택됨
(async () => { await loadRegions(); await loadMyInfo(); })();

// 이 페이지에서 다시 로그인하면 내 정보 바로 다시 불러오기
document.addEventListener('auth', e => { if (e.detail) loadMyInfo(); });

// ===== 비밀번호 변경 후 돌아왔을 때: 로그인 창 자동으로 열기 =====
(() => {
  let flag = null;
  try { flag = sessionStorage.getItem('jsafe-pw-changed'); sessionStorage.removeItem('jsafe-pw-changed'); } catch (e) {}
  if (!flag) return;

  setTimeout(() => {
    // 로그인 창 위에 안내 문구 넣기 (이미 있으면 다시 안 넣음)
    const form = document.getElementById('f-login');
    if (form && !document.getElementById('pw-changed-notice')) {
      const p = document.createElement('p');
      p.id = 'pw-changed-notice';
      p.textContent = '비밀번호가 변경되었어요. 새 비밀번호로 다시 로그인해 주세요.';
      p.style.cssText = 'margin:0 0 14px;padding:12px 14px;border-radius:12px;background:#fbf3ea;'
                      + 'border:1px solid #ecd9c3;color:#8a5a2b;font-size:13.5px;font-weight:700;line-height:1.5';
      form.prepend(p);
    }
    // 로그인 버튼을 누른 것처럼 → common.js가 로그인 창을 열어 줌
    const btn = document.querySelector('[data-auth="login"]');
    if (btn) btn.click();
  }, 500);
})();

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

// ===== 친구코드로 추가 → 친구 추가 확인 화면으로 이동 =====
$('#f-addcode').onsubmit = e => {
  e.preventDefault();
  const code = $('#m-addcode').value.replace(/[\s-]/g, '').toUpperCase();
  if (code.length !== 8) { toast('친구코드 8자리를 입력해 주세요'); $('#m-addcode').focus(); return; }
  if (!isMember) { toast('친구 추가는 로그인한 회원만 할 수 있어요'); return; }
  if (code === myFriendCode) { toast('내 친구코드예요. 친구의 코드를 입력해 주세요'); return; }
  location.href = `/friend/add?code=${encodeURIComponent(code)}`;
};

// ===== 비밀번호 실시간 확인 =====
// 칸 아래 메시지 + 테두리 색 바꾸기 (state: 'ok' | 'err' | 'wait' | '')
const setPwState = (inputId, state, msg) => {
  const input = document.getElementById(inputId);
  const box = document.getElementById(inputId + '-msg');
  if (input) {
    input.classList.toggle('is-ok', state === 'ok');
    input.classList.toggle('is-err', state === 'err');
  }
  if (box) {
    box.className = 'pw-msg' + (state ? ' ' + state : '');
    box.textContent = msg ? (state === 'ok' ? '✓ ' : state === 'err' ? '✕ ' : '') + msg : '';
  }
};

let curPwOk = null;     // 현재 비밀번호 확인 결과 (null: 아직 모름, true: 맞음, false: 틀림)
let curPwSeq = 0;       // 마지막 요청만 반영하기 위한 번호
let curPwTimer = null;

// ① 현재 비밀번호: 입력을 멈추고 0.5초 뒤 서버에 확인
async function checkCurrentPw() {
  const pw = $('#m-curpw').value;
  if (!pw) { curPwOk = null; setPwState('m-curpw', '', ''); return null; }
  if (!isMember) { curPwOk = null; setPwState('m-curpw', 'wait', '체험 계정은 확인할 수 없어요'); return null; }

  const seq = ++curPwSeq;
  setPwState('m-curpw', 'wait', '확인하는 중이에요…');
  try {
    const fd = new FormData();
    fd.append('currentPassword', pw);
    const res = await fetch('/member/check-password', { method: 'POST', body: fd });
    const data = await res.json();
    if (seq !== curPwSeq) return curPwOk;   // 그사이 다시 입력했으면 이전 결과는 무시

    if (!data.ok) { curPwOk = null; setPwState('m-curpw', 'err', data.message || '확인하지 못했어요'); return null; }
    curPwOk = !!data.match;
    setPwState('m-curpw', curPwOk ? 'ok' : 'err', curPwOk ? '현재 비밀번호가 맞아요' : '현재 비밀번호가 맞지 않아요');
  } catch (e) {
    if (seq !== curPwSeq) return curPwOk;
    curPwOk = null;
    setPwState('m-curpw', 'err', '서버에 연결하지 못했어요');
  }
  validateNewPw();   // 새 비밀번호가 현재 비밀번호와 같은지도 다시 확인
  return curPwOk;
}

// ② 새 비밀번호: 길이, 현재 비밀번호와 같은지
function validateNewPw() {
  const pw = $('#m-newpw').value;
  if (!pw) { setPwState('m-newpw', '', ''); validateConfirm(); return true; }
  if (pw.length < 8) { setPwState('m-newpw', 'err', `8자 이상 입력해 주세요 (지금 ${pw.length}자)`); validateConfirm(); return false; }
  if (pw === $('#m-curpw').value) { setPwState('m-newpw', 'err', '현재 비밀번호와 달라야 해요'); validateConfirm(); return false; }
  setPwState('m-newpw', 'ok', '사용할 수 있는 비밀번호예요');
  validateConfirm();
  return true;
}

// ③ 새 비밀번호 확인: 일치하는지
function validateConfirm() {
  const pw = $('#m-newpw').value;
  const pw2 = $('#m-newpw2').value;
  if (!pw2) { setPwState('m-newpw2', '', ''); return !pw; }
  if (!pw) { setPwState('m-newpw2', 'wait', '새 비밀번호를 먼저 입력해 주세요'); return false; }
  if (pw !== pw2) { setPwState('m-newpw2', 'err', '비밀번호가 일치하지 않아요'); return false; }
  setPwState('m-newpw2', 'ok', '비밀번호가 일치해요');
  return true;
}

$('#m-curpw').addEventListener('input', () => {
  curPwOk = null;
  clearTimeout(curPwTimer);
  if (!$('#m-curpw').value) { setPwState('m-curpw', '', ''); validateNewPw(); return; }
  setPwState('m-curpw', 'wait', '입력이 끝나면 확인할게요');
  curPwTimer = setTimeout(checkCurrentPw, 500);
});
$('#m-newpw').addEventListener('input', validateNewPw);
$('#m-newpw2').addEventListener('input', validateConfirm);

// 비밀번호 칸과 메시지 모두 비우기
const resetPwFields = () => {
  ['m-curpw', 'm-newpw', 'm-newpw2'].forEach(id => { value(id, ''); setPwState(id, '', ''); });
  curPwOk = null;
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

  // 비밀번호를 바꾸려는 경우: 세 칸 모두 통과해야 저장
  const newPw = $('#m-newpw').value;
  const anyPw = $('#m-curpw').value || newPw || $('#m-newpw2').value;
  if (anyPw) {
    $('#pw-box').open = true;
    if (!$('#m-curpw').value) { setPwState('m-curpw', 'err', '현재 비밀번호를 입력해 주세요'); $('#m-curpw').focus(); return; }
    if (curPwOk === null) { clearTimeout(curPwTimer); await checkCurrentPw(); }
    if (curPwOk !== true) { $('#m-curpw').focus(); toast('현재 비밀번호를 확인해 주세요'); return; }
    if (!newPw) { setPwState('m-newpw', 'err', '새 비밀번호를 입력해 주세요'); $('#m-newpw').focus(); return; }
    if (!validateNewPw()) { $('#m-newpw').focus(); return; }
    if (!validateConfirm()) { $('#m-newpw2').focus(); return; }
  }

  const btn = form.querySelector('.form-actions .cta');
  if (btn) btn.disabled = true;
  try {
    const profileForm = new FormData(form);
    const submittedLanguage = profileForm.get('lang');
    const res = await fetch('/member/update', { method: 'POST', body: profileForm });
    const data = await res.json();

    if (data.ok && data.passwordChanged) {
      // 비밀번호가 바뀜 → 서버 세션은 이미 끝남 → 새로고침 후 로그인 창 열기
      try {
        sessionStorage.removeItem('jsafe-user');          // 헤더에 이전 이름이 남지 않게
        sessionStorage.setItem('jsafe-pw-changed', '1');  // 새로고침 후 로그인 창 열기 표시
      } catch (err) {}
      location.reload();
      return;
    }

    if (data.ok) {
      if (submittedLanguage && submittedLanguage !== window.JSafeI18n.getLanguage()) {
        window.JSafeI18n.setLanguage(submittedLanguage);
      }
      resetPwFields();                    // 비밀번호 칸과 메시지 비우기
      $('#pw-box').open = false;
      await loadMyInfo();                 // 최신 정보로 다시 채우기
      updateHeaderName(data.nickname);    // 헤더 이름도 변경
      toast('내 정보를 저장했어요');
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
// 위치정보 사용 스위치는 DB 위치로 정하므로 여기서 다루지 않음
const LOCAL_KEY = 'jsafe-local-settings';
const loadLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}'); } catch (e) { return {}; } };
const saveLocal = obj => { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(obj)); } catch (e) {} };
{
  const s = loadLocal();
  if (typeof s.locDanger === 'boolean') check('m-locdanger', s.locDanger);
  if (s.quake) value('m-quake', s.quake);
}

// ===== 위치를 서버에 저장 (켜기: 실제 위치 / 끄기: 기본 위치) =====
async function sendMyLocation(lat, lng) {
  const fd = new FormData();
  fd.append('lat', Number(lat).toFixed(6));
  fd.append('lng', Number(lng).toFixed(6));
  const res = await fetch('/member/my-location', { method: 'POST', body: fd });
  return res.json();
}

// 위치정보 사용 켜기 → 현재 위치를 받아서 저장
function turnOnLocation(el) {
  // 브라우저가 위치를 줄 수 없는 경우 (http IP 주소 등)
  if (!('geolocation' in navigator) || !window.isSecureContext) {
    el.checked = false;
    toast('이 주소에서는 위치를 받을 수 없어요. localhost나 https 주소로 접속해 주세요');
    return;
  }

  el.disabled = true;
  setLocSaved('📍 위치를 확인하고 있어요… 브라우저 창이 뜨면 [허용]을 눌러 주세요 (최대 30초)', 'wait');

  navigator.geolocation.getCurrentPosition(
    async pos => {
      try {
        const data = await sendMyLocation(pos.coords.latitude, pos.coords.longitude);
        if (data.ok) {
          showMyLocation(data.myLocation, true);
          toast('현재 위치를 저장했어요');
        } else {
          await loadMyInfo();   // 스위치·표시를 DB 상태로 되돌리기
          toast(esc(data.message || '위치를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'));
        }
      } catch (err) {
        await loadMyInfo();
        toast('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
      } finally {
        el.disabled = false;
      }
    },
    async err => {
      el.disabled = false;
      await loadMyInfo();       // 스위치·표시를 DB 상태로 되돌리기
      toast(err.code === 1
        ? '브라우저에서 위치를 막아 두었어요. 주소창 왼쪽 아이콘 → 위치 → 허용으로 바꿔 주세요'
        : '위치를 가져오지 못했어요. 잠시 후 다시 시도해 주세요');
    },
    // 처음 위치를 찾을 때는 오래 걸릴 수 있어서 30초까지 기다림, 5분 안에 받은 위치는 다시 씀
    { enableHighAccuracy: false, timeout: 30000, maximumAge: 300000 }
  );
}

// 위치정보 사용 끄기 → 저장된 내 위치를 지우고 기본 위치(시부야역)로
async function turnOffLocation(el) {
  if (!confirm(window.JSafeI18n.ui('위치정보 사용을 끌까요?\n저장된 내 위치를 지우고 기본 위치(시부야역)로 바꿔요.'))) {
    el.checked = true;          // 취소하면 스위치 원래대로
    return;
  }
  el.disabled = true;
  try {
    const data = await sendMyLocation(DEFAULT_LAT, DEFAULT_LNG);
    if (data.ok) {
      showMyLocation(data.myLocation, false);
      toast('위치정보 사용을 껐어요. 기본 위치(시부야역)로 바꿨어요');
    } else {
      await loadMyInfo();
      toast(esc(data.message || '저장하지 못했어요. 잠시 후 다시 시도해 주세요.'));
    }
  } catch (err) {
    await loadMyInfo();
    toast('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
  } finally {
    el.disabled = false;
  }
}

// ===== 위치정보 설정 =====
$('#f-loc').onchange = async e => {
  const el = e.target;
  if (el.type !== 'checkbox') return;

  // 위치정보 사용 → 켜면 현재 위치 저장, 끄면 기본 위치로 (DB에 저장)
  if (el.id === 'm-locuse') {
    if (!isMember) { toast(el.checked ? '켰어요 (체험 계정은 저장되지 않아요)' : '껐어요 (체험 계정은 저장되지 않아요)'); return; }
    if (el.checked) turnOnLocation(el);
    else await turnOffLocation(el);
    return;
  }

  // 위험할 때만 공유 → 이 기기에만 저장
  if (el.id === 'm-locdanger') {
    const s = loadLocal(); s.locDanger = el.checked; saveLocal(s);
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

// ===== 회원탈퇴 =====
// 비밀번호 입력 + 동의 체크를 둘 다 해야 버튼이 눌림
const updateByeButton = () => {
  $('#bye').disabled = !($('#bye-ok').checked && $('#bye-pw').value.trim());
};
$('#bye-ok').onchange = updateByeButton;
$('#bye-pw').addEventListener('input', updateByeButton);

$('#bye').onclick = async () => {
  // 체험 계정은 실제로 탈퇴되지 않음
  if (!isMember) { toast('체험 계정은 탈퇴할 수 없어요'); return; }

  if (!confirm(window.JSafeI18n.ui('정말 탈퇴할까요?\n친구 목록, 위치, 여행지, 찜한 대피소, 알림이 모두 지워지고 되돌릴 수 없어요.'))) return;

  const btn = $('#bye');
  btn.disabled = true;
  try {
    const fd = new FormData();
    fd.append('password', $('#bye-pw').value);
    const res = await fetch('/member/withdraw', { method: 'POST', body: fd });
    const data = await res.json();

    if (data.ok) {
      // 탈퇴 완료 → 로그인 표시 지우기, 다른 탭도 로그아웃, 홈에서 안내 문구
      try {
        sessionStorage.removeItem('jsafe-user');
        sessionStorage.setItem('jsafe-msg', '회원탈퇴가 완료됐어요. 그동안 J-Safe를 이용해 주셔서 감사해요.');
        localStorage.setItem('jsafe-logout', String(Date.now()));
      } catch (err) {}
      location.replace('/');   // 뒤로 가기로 마이페이지에 다시 오지 않게
      return;
    }

    toast(esc(data.message || '탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.'));
    $('#bye-pw').value = '';
    $('#bye-pw').focus();
    updateByeButton();
  } catch (err) {
    toast('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
    updateByeButton();
  }
};

}
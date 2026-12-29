{
// ===== 친구 안전관리 =====
// 화면 상태: ok(안전) / wait(확인 중) / danger(위험, 위치 표시)
// DB 안전 상태 → 화면 상태
//   HELP → danger,  SAFE → ok,  CHECKING·UNKNOWN(아직 안 알림)·그 외 → wait
const toView = s => s === 'HELP' ? 'danger' : s === 'SAFE' ? 'ok' : 'wait';

// 삭제 버튼 꾸미기 (이름표는 fr- 로 시작: 다른 css와 겹치지 않게)
(() => {
  const css = document.createElement('style');
  css.textContent = `
    .fl-nm .fr-del{
      display:inline-flex !important; align-items:center; gap:5px; align-self:flex-start;
      width:fit-content !important; height:auto !important; margin:8px 0 0 !important; padding:6px 13px !important;
      border:1.5px solid #f0b8c2 !important; border-radius:999px; background:#fff !important; color:#c62f45 !important;
      font-family:inherit; font-size:13px !important; font-weight:800; line-height:1.3; cursor:pointer;
      position:static !important; box-shadow:none !important; transition:background .15s, color .15s, border-color .15s}
    .fl-nm .fr-del svg{width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round}
    .fl-nm .fr-del:hover{background:#c62f45 !important; color:#fff !important; border-color:#c62f45 !important}
    .fl-nm .fr-del:disabled{opacity:.5; cursor:default}`;
  document.head.appendChild(css);
})();

// 휴지통 그림
const TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>';

// 체험 계정용 예시 친구 (로그인 회원은 DB의 실제 친구를 보여 줌)
const DEMO = [
  {a:'김',n:'김OO 엄마',s:'ok',t:'09:12',loc:'시부야',d:'2.1km'},
  {a:'박',n:'박OO 동생',s:'ok',t:'09:15',loc:'하라주쿠',d:'3.4km'},
  {a:'이',n:'이OO 친구',s:'danger',t:'09:18',loc:'시부야역 서쪽 출구 근처',d:'1.2km'},
  {a:'최',n:'최OO 아빠',s:'wait',t:'',loc:'',d:''}
];

let F = [];            // 지금 화면에 보여 주는 친구들
let myCode = '';       // 내 친구코드
let demo = false;      // 체험 계정인지
let tabF = 'all';
let loadSeq = 0;       // 여러 번 불러올 때 마지막 결과만 쓰기

const ST = {danger:'위험해요', wait:'확인 중', ok:'안전해요'}, ORD = {danger:0, wait:1, ok:2};
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const now = () => { const d = new Date(); return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); };

// ===== 친구 한 줄 =====
function row(f, i){
  const who = `<div class="fl-who" data-i="${i}"><span class="fl-av">${esc(f.a)}</span><span class="fl-nm"><b>${esc(f.n)}</b><span class="fl-badge ${f.s}"><i></i>${ST[f.s]}</span><button type="button" class="fr-del" data-del="${i}" aria-label="${esc(f.n)} 친구 삭제">${TRASH}친구 삭제</button></span></div>`;
  if (f.s == 'danger') return `<li class="fl-row danger">${who}
    <div class="fl-info"><span class="fl-loc">${ic('pin')}${esc(f.loc || '위치 확인 중')}</span><small>${f.d ? esc(f.d) + ' · ' : ''}${f.t ? esc(f.t) + ' ' : ''}도움 요청</small></div>
    <div class="fl-map" aria-hidden="true"><span class="fl-pin"></span></div>
    <div class="fl-act"><button class="fl-btn red" data-act="loc" data-i="${i}">${ic('pin')}위치 보기</button><button class="fl-btn" data-act="call" data-i="${i}">${ic('phone')}전화</button><button class="fl-btn" data-act="msg" data-i="${i}">${ic('chat')}메시지</button></div></li>`;
  if (f.s == 'wait') return `<li class="fl-row wait">${who}
    <div class="fl-info"><span class="fl-loc muted">${f.unknown ? '아직 안전 상태를 알리지 않았어요' : '아직 응답이 없어요'}</span><small>${f.t ? '마지막 확인 ' + esc(f.t) : '안전 확인 요청 전'}</small></div>
    <div class="fl-act"><button class="fl-btn" data-act="ask" data-i="${i}">${ic('send')}안전 확인 요청</button></div></li>`;
  return `<li class="fl-row ok">${who}
    <div class="fl-info"><span class="fl-loc">${ic('check')}${esc(f.loc || '위치 비공개')}${f.d ? ' · ' + esc(f.d) : ''}</span><small>${f.t ? esc(f.t) + ' ' : ''}안전 확인</small></div></li>`;
}

// ===== 목록·탭·위쪽 알림 그리기 =====
function drawF(){
  const cnt = {all:F.length, danger:0, wait:0, ok:0}; F.forEach(f => cnt[f.s]++);
  $('#fl-tabs').innerHTML = [['all','전체'],['danger','위험'],['wait','확인 중'],['ok','안전']]
    .map(([k,l]) => `<button role="tab" class="t-${k}" data-tab="${k}" aria-selected="${tabF==k}">${l}<em>${cnt[k]}</em></button>`).join('');

  const list = F.map((f,i) => [f,i]).filter(([f]) => tabF=='all' || f.s==tabF).sort((a,b) => ORD[a[0].s]-ORD[b[0].s] || a[1]-b[1]);
  $('#fl-list').innerHTML = !F.length
    ? '<li class="fl-empty">아직 친구가 없어요. 왼쪽 QR이나 친구코드로 친구를 추가해 보세요.</li>'
    : list.length ? list.map(([f,i]) => row(f,i)).join('') : '<li class="fl-empty">해당하는 친구가 없어요</li>';

  const d = F.filter(f => f.s=='danger'), al = $('#fl-alert');
  if (!F.length) {
    al.className = 'fl-alert calm';
    al.innerHTML = `<span class="fl-ai">${ic('people')}</span><div class="fl-at"><small>친구 안전관리</small><b>친구를 추가해 보세요</b><span>친구가 생기면 재난 때 서로의 안전 상태를 확인할 수 있어요</span></div>`;
    return;
  }
  al.className = 'fl-alert ' + (d.length ? 'on' : cnt.wait ? 'wait' : 'calm');
  al.innerHTML = d.length
    ? `<span class="fl-ai">${ic('alert')}</span><div class="fl-at"><small>긴급 · 위험 알림 ${d.length>1?`· ${d.length}명`:''}</small><b>${esc(d[0].n)}님이 도움을 요청했어요${d.length>1?` 외 ${d.length-1}명`:''}</b><span>${ic('pin')}${esc(d[0].loc||'위치 확인 중')}${d[0].d?' · 나와 '+esc(d[0].d):''}${d[0].t?' · '+esc(d[0].t):''}</span></div><div class="fl-aa"><button class="fl-btn white" data-act="loc" data-i="${F.indexOf(d[0])}">위치 보기 ${ic('arrow')}</button><button class="fl-btn ghost" data-act="call" data-i="${F.indexOf(d[0])}">${ic('phone')}전화하기</button></div>`
    : cnt.wait
      ? `<span class="fl-ai">${ic('people')}</span><div class="fl-at"><small>안전 확인 중</small><b>위험한 친구는 없어요</b><span>${cnt.wait}명이 아직 안전 상태를 알리지 않았어요</span></div>`
      : `<span class="fl-ai">${ic('check')}</span><div class="fl-at"><small>모두 안전</small><b>모든 친구가 안전해요</b><span>마지막 확인 ${now()}</span></div>`;
}

// ===== 내 안전 상태 표시 =====
// status: SAFE / HELP / UNKNOWN,  time: '12.27 21:30' 같은 글자
// 이름표는 ms- 로 시작 (다른 css의 safe, help, on과 겹치지 않게)
function drawMySafety(status, time){
  const box = $('#ms-now');
  box.classList.remove('ms-is-safe', 'ms-is-help');
  if (status === 'SAFE') {
    box.classList.add('ms-is-safe');
    $('#ms-text').textContent = '안전하다고 알렸어요';
  } else if (status === 'HELP') {
    box.classList.add('ms-is-help');
    $('#ms-text').textContent = '도움을 요청했어요';
  } else {
    $('#ms-text').textContent = '아직 알리지 않았어요';
  }
  $('#ms-time').textContent = time ? time + ' 에 바꿨어요' : '버튼을 눌러 친구들에게 알려 주세요';
  // 누른 버튼 진하게
  document.querySelectorAll('[data-safety]').forEach(b => b.classList.toggle('ms-on', b.dataset.safety === status));
}

// ===== 내 QR·코드 =====
function drawMyCode(){
  $('#my-code').textContent = myCode || '--------';
  const box = $('#myqr');
  box.innerHTML = '';
  if (!myCode) return;
  if (demo) { box.innerHTML = '<div style="padding:30px 6px;font-size:12px;color:#7a8594;text-align:center">회원가입하면<br>내 QR이 생겨요</div>'; return; }
  if (typeof QRCode === 'undefined') { box.textContent = myCode; return; }   // QR 라이브러리를 못 불러온 경우
  // 지금 접속한 주소 기준 (localhost / IP / 배포 주소 모두 자동)
  new QRCode(box, {
    text: location.origin + '/friend/add?code=' + encodeURIComponent(myCode),
    width: 200, height: 200, correctLevel: QRCode.CorrectLevel.M
  });
}

// ===== 서버에서 친구 목록 불러오기 =====
async function loadFriends(){
  const seq = ++loadSeq;
  let mySafety = 'UNKNOWN', mySafetyTime = '';
  try {
    const res = await fetch('/friend/api/list', { cache: 'no-store' });
    const data = await res.json();
    if (seq !== loadSeq) return;

    if (data.ok) {
      demo = false;
      myCode = data.myCode || '';
      mySafety = data.mySafety || 'UNKNOWN';
      mySafetyTime = data.mySafetyUpdatedAt || '';
      F = (data.friends || []).map(f => ({
        num: f.memberNum,                       // 친구 회원 번호 (삭제할 때 씀)
        a: (f.nickname || '?')[0],
        n: f.nickname,
        s: toView(f.safetyStatus),
        unknown: f.safetyStatus === 'UNKNOWN',
        t: f.safetyUpdatedAt || '',
        loc: f.locationShareYn === 'Y' ? '' : '위치 비공개',   // 실제 위치는 다음 단계(위치 표시)에서 연결
        d: '',
        code: f.friendCode
      }));
    } else {
      // 로그인 안 됨: 체험 계정이면 예시 친구, 아니면 비움 (common.js가 홈으로 보냄)
      let user = '';
      try { user = sessionStorage.getItem('jsafe-user') || ''; } catch (e) {}
      demo = user === '체험회원';
      myCode = demo ? 'DEMO0000' : '';
      F = demo ? DEMO.map(f => ({...f})) : [];
    }
  } catch (e) {
    if (seq !== loadSeq) return;
    $('#fl-list').innerHTML = '<li class="fl-empty">친구 목록을 불러오지 못했어요. 잠시 후 새로고침해 주세요.</li>';
    return;
  }
  $('#demo-chip').hidden = !demo;
  drawMySafety(mySafety, mySafetyTime);
  drawMyCode();
  drawF();
}

// ===== 내 안전 상태 버튼 =====
let savingSafety = false;
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-safety]');
  if (!b || savingSafety) return;
  const status = b.dataset.safety;   // SAFE 또는 HELP

  // 체험 계정: 화면에서만 바뀜
  if (demo) {
    drawMySafety(status, now());
    toast(status === 'HELP' ? '도움 요청을 보냈어요 (시연)' : '안전하다고 알렸어요 (시연)');
    return;
  }

  // 도움 요청은 실수로 누르지 않게 한 번 더 확인
  if (status === 'HELP' && !confirm('친구들에게 "도와주세요"를 알릴까요?')) return;

  savingSafety = true;
  document.querySelectorAll('[data-safety]').forEach(x => x.disabled = true);
  try {
    const fd = new FormData();
    fd.append('status', status);
    const res = await fetch('/friend/api/safety', { method: 'POST', body: fd });
    const data = await res.json();
    if (data.ok) {
      drawMySafety(data.mySafety, data.mySafetyUpdatedAt);
      toast(data.mySafety === 'HELP' ? '친구들에게 도움 요청을 알렸어요' : '친구들에게 안전하다고 알렸어요');
    } else {
      toast(data.message || '저장하지 못했어요. 잠시 후 다시 시도해 주세요');
    }
  } catch (err) {
    toast('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요');
  } finally {
    savingSafety = false;
    document.querySelectorAll('[data-safety]').forEach(x => x.disabled = false);
  }
});

// ===== 친구 삭제 버튼 =====
document.addEventListener('click', async e => {
  const del = e.target.closest('[data-del]');
  if (!del) return;
  e.stopPropagation();
  const i = +del.dataset.del, f = F[i];
  if (!f) return;

  if (!confirm(`${f.n}님을 친구 목록에서 삭제할까요?\n${f.n}님의 친구 목록에서도 나가 사라져요.`)) return;

  // 체험 계정: 화면에서만 지움
  if (demo) {
    F.splice(i, 1);
    drawF();
    toast(`${esc(f.n)}님을 삭제했어요 (시연)`);
    return;
  }

  del.disabled = true;
  try {
    const fd = new FormData();
    fd.append('friendNum', f.num);
    const res = await fetch('/friend/api/delete', { method: 'POST', body: fd });
    const data = await res.json();
    if (data.ok) {
      toast(`${esc(f.n)}님을 친구 목록에서 삭제했어요`);
      loadFriends();   // 서버에서 목록 다시 받기
    } else {
      toast(data.message || '삭제하지 못했어요. 잠시 후 다시 시도해 주세요');
      del.disabled = false;
    }
  } catch (err) {
    toast('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요');
    del.disabled = false;
  }
});

// ===== 클릭 (탭, 친구 버튼) =====
document.addEventListener('click', e => {
  const tb = e.target.closest('#fl-tabs [data-tab]');
  if (tb) { tabF = tb.dataset.tab; drawF(); return; }
  const a = e.target.closest('[data-act]');
  if (a) {
    const f = F[+a.dataset.i]; if (!f) return;
    toast({
      loc:  `${esc(f.n)}님의 위치 보기는 준비 중이에요`,
      call: `${esc(f.n)}님에게 전화 걸기는 준비 중이에요`,
      msg:  `${esc(f.n)}님에게 메시지 보내기는 준비 중이에요`,
      ask:  `${esc(f.n)}님에게 안전 확인 요청 보내기는 준비 중이에요`
    }[a.dataset.act]);
  }
});

// 내 친구코드 복사
$('#friend-copy').onclick = async () => {
  if (!myCode || demo) { toast('로그인하면 내 친구코드를 복사할 수 있어요'); return; }
  try { await navigator.clipboard.writeText(myCode); toast('친구코드를 복사했어요'); }
  catch (e) { toast('복사하지 못했어요. 코드를 직접 알려 주세요: ' + esc(myCode)); }
};

// QR 스캔 안내 (휴대폰 기본 카메라로 찍으면 친구 추가 화면이 바로 열림)
$('#scan').onclick = () => toast('휴대폰 기본 카메라로 친구의 QR을 찍으면 친구 추가 화면이 바로 열려요');

// 친구코드로 추가 → 친구 추가 확인 화면으로 이동
$('#add-form').onsubmit = e => {
  e.preventDefault();
  const code = $('#code-in').value.replace(/[\s-]/g, '').toUpperCase();
  if (!code) { toast('친구 코드를 입력하세요'); return; }
  if (code.length !== 8) { toast('친구코드는 8자리예요'); return; }
  if (demo) { toast('체험 계정은 친구를 추가할 수 없어요. 회원가입 후 이용해 주세요'); return; }
  if (code === myCode) { toast('내 친구코드예요. 친구의 코드를 입력해 주세요'); return; }
  location.href = '/friend/add?code=' + encodeURIComponent(code);
};

// 내 위치 공유 (서버 연결은 위치 표시 단계에서)
$('#share').onchange = e => toast(e.target.checked ? '내 위치 공유를 켰어요 (시연)' : '내 위치 공유를 껐어요 (시연)');

// 로그인·로그아웃하면 다시 불러오기 (common.js가 보내는 신호)
document.addEventListener('auth', loadFriends);
loadFriends();
}
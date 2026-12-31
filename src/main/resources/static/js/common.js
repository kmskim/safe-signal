// 공통: 모든 서브 페이지에서 사용
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const ic=n=>`<svg class="i"><use href="#${n}"/></svg>`;
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let _tt; function toast(m){const t=$('#toast');if(!t)return;t.innerHTML=m;t.classList.add('on');clearTimeout(_tt);_tt=setTimeout(()=>t.classList.remove('on'),2500)}
// 긴급 모드와 공통 도구는 shared-tools.js에서 관리
// 모바일 메뉴
{const menu=$('#menu-toggle'),nav=$('#nav');menu.onclick=()=>{const o=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(o));};}
// 준비 중 링크
document.addEventListener('click',e=>{const a=e.target.closest('[data-soon]');if(!a)return;e.preventDefault();toast(`${esc(a.dataset.soon)}은(는) 시연에서 생략했어요`)});

// ===== 로그인 / 회원가입 (서버 연결) =====
{
const dlg=document.getElementById('authdlg'), area=document.getElementById('auth-area');
const tab=t=>{dlg.querySelectorAll('[role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab==t));document.getElementById('f-login').hidden=t!='login';document.getElementById('f-join').hidden=t!='join';document.getElementById('auth-title').textContent=t=='login'?'로그인':'회원가입';};
const open=t=>{tab(t);if(!dlg.open)dlg.showModal();};

let serverLoggedIn = false;   // 서버 세션으로 로그인된 상태인지 (체험 계정은 false)

// ===== 화면 보여 주기 (로그인 확인이 끝난 뒤에만) =====
const showPage = () => document.body.classList.add('auth-ready');
// 혹시 확인이 오래 걸리면 4초 뒤에는 그냥 보여 줌 (화면이 계속 비어 있지 않게)
setTimeout(showPage, 4000);

// ===== 로그인 없이 머물러도 되는 경우 (페이지 열 때 바로 확인) =====
// 1) 친구 추가 화면처럼 로그인 전에도 열려야 하는 페이지
// 2) <body data-auth-optional> 이 붙은 페이지
// 3) 비밀번호 변경 직후 (마이페이지에서 로그인 창을 띄워야 함 — 표시는 mypage.js가 지움)
const PUBLIC_PATHS = ['/friend/add'];
let pwChangedFlow = false;
try { pwChangedFlow = !!sessionStorage.getItem('jsafe-pw-changed'); } catch (e) {}
const authOptional =
  PUBLIC_PATHS.some(p => location.pathname.startsWith(p)) ||
  document.body.hasAttribute('data-auth-optional') ||
  pwChangedFlow;

// 알림: 팝업이 열려 있으면 alert(토스트가 팝업 뒤에 가려지므로), 닫혀 있으면 토스트 (3초)
const notify = m => {
  if (dlg.open) { alert(window.JSafeI18n?.ui?.(m) ?? m); return; }
  const t = document.getElementById('toast');
  if (!t) { alert(window.JSafeI18n?.ui?.(m) ?? m); return; }
  t.textContent = m; t.classList.add('on');
  clearTimeout(_tt);
  _tt = setTimeout(() => t.classList.remove('on'), 3000);
};

// 로그아웃 상태 화면
const loggedOut=()=>{
  area.innerHTML='<button class="auth-login" data-auth="login">로그인</button><button class="auth-join" data-auth="join">회원가입</button>';
  document.body.classList.remove('logged');
  try{sessionStorage.removeItem('jsafe-user')}catch(e){}
  document.dispatchEvent(new CustomEvent('auth',{detail:null}));
};

// 로그인 상태 화면 (로그아웃 버튼 클릭은 아래 document 클릭에서 처리)
const loggedIn=name=>{
  const n=(name||'여행자').replace(/[&<>"']/g,'');
  area.innerHTML=`<span class="auth-user"><b>${n[0]}</b>${n}님</span><button type="button" class="auth-login" id="logout">로그아웃</button>`;
  document.body.classList.add('logged');
  try{sessionStorage.setItem('jsafe-user',n)}catch(e){}
  document.dispatchEvent(new CustomEvent('auth',{detail:n}));
};

// ===== 홈으로 보내기 (로그아웃·세션 만료·로그인 필요 공통) =====
let kicking = false;
const kickHome = msg => {
  if (kicking) return;
  kicking = true;
  serverLoggedIn = false;
  try {
    sessionStorage.removeItem('jsafe-user');
    sessionStorage.setItem('jsafe-msg', msg);   // 홈에서 보여 줄 문구
  } catch (e) {}
  location.replace('/');   // 뒤로 가기로 다시 이 페이지에 오지 않게
};

// 로그아웃: 버튼을 다시 그려도 동작하도록 문서 전체에서 클릭 감지
document.addEventListener('click', async e => {
  const lo = e.target.closest('#logout');
  if (!lo) return;
  e.preventDefault();
  lo.disabled = true;
  try { await fetch('/member/logout', { method: 'POST' }); } catch (err) {}   // 서버 세션 삭제
  try { localStorage.setItem('jsafe-logout', String(Date.now())); } catch (err) {}  // 다른 탭에도 알리기
  loggedOut();
  kickHome('로그아웃 되었습니다.');
});

// ===== 로그인 지킴이: 서버 세션이 끊기면 홈으로 =====
// (서버 재시작, 30분 동안 아무것도 안 함, 다른 탭에서 로그아웃한 경우)
async function checkSession() {
  if (!serverLoggedIn || kicking) return;          // 로그인 안 했거나 체험 계정이면 확인 안 함
  try {
    const res = await fetch('/member/me', { cache: 'no-store' });
    const data = await res.json();
    if (!data.loggedIn) kickHome('로그인 시간이 끝나 로그아웃되었어요. 다시 로그인해 주세요.');
  } catch (e) {}                                    // 서버가 꺼져 있으면 다음에 다시 확인
}
setInterval(checkSession, 60 * 1000);               // 1분마다 확인
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkSession(); });
window.addEventListener('focus', checkSession);     // 다른 창을 보다가 돌아왔을 때

// 다른 탭에서 로그아웃하면 이 탭도 바로 홈으로
window.addEventListener('storage', e => {
  if (e.key === 'jsafe-logout' && serverLoggedIn) kickHome('로그아웃 되었습니다.');
});

document.addEventListener('click',e=>{const b=e.target.closest('[data-auth]');if(b){e.preventDefault();open(b.dataset.auth)}const d=e.target.closest('[data-demo]');if(d){e.preventDefault();if(dlg.open)dlg.close();loggedIn('체험회원');showPage()}});
dlg.addEventListener('click',e=>{const t=e.target.closest('[data-tab]');if(t){e.preventDefault();tab(t.dataset.tab);}if(e.target===dlg)dlg.close();});
document.getElementById('auth-close').onclick=()=>dlg.close();

// 로그인 (서버 연결)
document.getElementById('f-login').onsubmit = async e => {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('.cta');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/member/login', { method: 'POST', body: new FormData(form) });
    const data = await res.json();
    if (data.ok) {
      dlg.close();
      form.reset();
      const notice = document.getElementById('pw-changed-notice');   // 비밀번호 변경 안내 지우기
      if (notice) notice.remove();
      serverLoggedIn = true;
      loggedIn(data.nickname);
      showPage();
      setTimeout(() => notify(`${data.nickname}님, 환영해요!`), 300);
    } else {
      notify(data.message || '로그인 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.');
    }
  } catch (err) {
    notify('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
  } finally {
    if (btn) btn.disabled = false;
  }
};

// 회원가입 (서버 연결) - 가입만 하고 로그인은 사용자가 직접
document.getElementById('f-join').onsubmit = async e => {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('.cta');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/member/join', { method: 'POST', body: new FormData(form) });
    const data = await res.json();
    if (data.ok) {
      dlg.close();
      form.reset();
      setTimeout(() => notify('회원가입이 완료됐어요! 로그인해 주세요.'), 300);
    } else {
      notify(data.message || '회원가입 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.');
    }
  } catch (err) {
    notify('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
  } finally {
    if (btn) btn.disabled = false;
  }
};

// 페이지를 열 때: 서버에 로그인 상태를 물어보고 화면 맞추기
(async()=>{
  // 이전 페이지에서 넘어온 안내 문구
  try{
    const msg=sessionStorage.getItem('jsafe-msg');
    if(msg){sessionStorage.removeItem('jsafe-msg');setTimeout(()=>notify(msg),400);}
  }catch(e){}

  // 바로 전까지 로그인돼 있었는지 (문구를 고르기 위해)
  let wasUser = '';
  try { wasUser = sessionStorage.getItem('jsafe-user') || ''; } catch (e) {}

  let data = null;
  try{
    const res=await fetch('/member/me', { cache: 'no-store' });
    data=await res.json();
  }catch(e){
    showPage();   // 서버에 연결이 안 되면 판단하지 않고 화면만 보여 줌 (켜진 뒤 다시 확인)
    return;
  }

  // 1) 서버 로그인 상태 → 화면을 로그인으로 하고 보여 줌
  if(data.loggedIn){serverLoggedIn=true;loggedIn(data.nickname);showPage();return;}

  // 2) 체험 계정 → 화면만 로그인 상태 유지
  if(wasUser==='체험회원'){loggedIn('체험회원');showPage();return;}
  try{sessionStorage.removeItem('jsafe-user')}catch(e){}

  // 3) 로그인 없이 머물러도 되는 페이지면 보여 주고 끝
  if(authOptional){showPage();return;}

  // 4) 그 외 서브 페이지 → 화면을 보여 주지 않고 바로 홈으로
  kickHome(wasUser
    ? '로그인 시간이 끝나 로그아웃되었어요. 다시 로그인해 주세요.'
    : '로그인이 필요한 페이지예요. 로그인해 주세요.');
})();
}
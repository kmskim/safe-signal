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

// 알림: 팝업이 열려 있으면 alert(토스트가 팝업 뒤에 가려지므로), 닫혀 있으면 토스트 (3초)
const notify = m => {
  if (dlg.open) { alert(m); return; }
  const t = document.getElementById('toast');
  if (!t) { alert(m); return; }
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

// 로그아웃: 버튼을 다시 그려도 동작하도록 문서 전체에서 클릭 감지
document.addEventListener('click', async e => {
  const lo = e.target.closest('#logout');
  if (!lo) return;
  e.preventDefault();
  lo.disabled = true;
  try { await fetch('/member/logout', { method: 'POST' }); } catch (err) {}   // 서버 세션 삭제
  loggedOut();
  try { sessionStorage.setItem('jsafe-msg', '로그아웃 되었습니다.'); } catch (err) {}  // 메인에서 보여 줄 문구
  location.href = '/';   // 로그아웃하면 메인으로 이동
});

document.addEventListener('click',e=>{const b=e.target.closest('[data-auth]');if(b){e.preventDefault();open(b.dataset.auth)}const d=e.target.closest('[data-demo]');if(d){e.preventDefault();if(dlg.open)dlg.close();loggedIn('체험회원')}});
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
      loggedIn(data.nickname);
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
  try{
    const msg=sessionStorage.getItem('jsafe-msg');
    if(msg){sessionStorage.removeItem('jsafe-msg');setTimeout(()=>notify(msg),400);}
  }catch(e){}
  try{
    const res=await fetch('/member/me');
    const data=await res.json();
    if(data.loggedIn){loggedIn(data.nickname);return;}
  }catch(e){}
  try{
    if(sessionStorage.getItem('jsafe-user')==='체험회원')loggedIn('체험회원');
    else sessionStorage.removeItem('jsafe-user');
  }catch(e){}
})();
}
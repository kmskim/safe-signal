// 공통: 모든 서브 페이지에서 사용
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const ic=n=>`<svg class="i"><use href="#${n}"/></svg>`;
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let _tt; function toast(m){const t=$('#toast');t.innerHTML=m;t.classList.add('on');clearTimeout(_tt);_tt=setTimeout(()=>t.classList.remove('on'),1800)}
// 긴급 모드와 공통 도구는 shared-tools.js에서 관리
// 모바일 메뉴
{const menu=$('#menu-toggle'),nav=$('#nav');menu.onclick=()=>{const o=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(o));};}
// 준비 중 링크
document.addEventListener('click',e=>{const a=e.target.closest('[data-soon]');if(!a)return;e.preventDefault();toast(`${esc(a.dataset.soon)}은(는) 시연에서 생략했어요`)});
// 로그인 / 회원가입 (시연)
{
const dlg=document.getElementById('authdlg'), area=document.getElementById('auth-area');
const tab=t=>{dlg.querySelectorAll('[role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab==t));document.getElementById('f-login').hidden=t!='login';document.getElementById('f-join').hidden=t!='join';document.getElementById('auth-title').textContent=t=='login'?'로그인':'회원가입';};
const open=t=>{tab(t);if(!dlg.open)dlg.showModal();};
const loggedIn=name=>{const n=(name||'여행자').replace(/[&<>"']/g,'');area.innerHTML=`<span class="auth-user"><b>${n[0]}</b>${n}님</span><button class="auth-login" id="logout">로그아웃</button>`;
  document.body.classList.add('logged');try{sessionStorage.setItem('jsafe-user',n)}catch(e){}
  document.dispatchEvent(new CustomEvent('auth',{detail:n}));
  document.getElementById('logout').onclick=()=>{area.innerHTML='<button class="auth-login" data-auth="login">로그인</button><button class="auth-join" data-auth="join">회원가입</button>';document.body.classList.remove('logged');try{sessionStorage.removeItem('jsafe-user')}catch(e){};document.dispatchEvent(new CustomEvent('auth',{detail:null}));scrollTo(0,0);};};

document.addEventListener('click',e=>{const b=e.target.closest('[data-auth]');if(b){e.preventDefault();open(b.dataset.auth)}const d=e.target.closest('[data-demo]');if(d){e.preventDefault();if(dlg.open)dlg.close();loggedIn('체험회원')}});
dlg.addEventListener('click',e=>{const t=e.target.closest('[data-tab]');if(t){e.preventDefault();tab(t.dataset.tab);}if(e.target===dlg)dlg.close();});
document.getElementById('auth-close').onclick=()=>dlg.close();
document.getElementById('f-login').onsubmit=e=>{e.preventDefault();dlg.close();loggedIn('여행자');};
document.getElementById('f-join').onsubmit=e=>{e.preventDefault();dlg.close();loggedIn(document.getElementById('j-name').value.trim());};
try{const u=sessionStorage.getItem('jsafe-user');if(u)loggedIn(u)}catch(e){}
}

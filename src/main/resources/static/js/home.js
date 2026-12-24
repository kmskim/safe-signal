const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const smooth = (a, b, n) => { const x = clamp((n-a)/(b-a)); return x*x*(3-2*x); };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage = $('.stage'), journey = $('.journey'), canvas = $('#motion');
const ctx = canvas.getContext('2d');
let w=0,h=0,dpr=1, mx=0,my=0, px=0,py=0, progress=0, lastFrame=0;
function resize(){
  w=stage.clientWidth;h=stage.clientHeight;dpr=Math.min(devicePixelRatio||1,1.75);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
addEventListener('resize',resize,{passive:true});resize();
stage.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){const r=stage.getBoundingClientRect();mx=(e.clientX-r.left)/r.width-.5;my=(e.clientY-r.top)/r.height-.5;}});
stage.addEventListener('pointerleave',()=>{mx=0;my=0});
// Soft atmosphere between the independently rendered film chapters.
function drawMotion(t,p){
  ctx.clearRect(0,0,w,h);
  if(reduced.matches)return;
  const amount=smooth(.36,.63,p)*(1-smooth(.82,1.0,p));
  if(amount<.01)return;
  const start=[w*.09,h*.76], a=[w*.39,h*.9], b=[w*.75,h*.55], end=[w*.91,h*.44];
  const at=s=>{const u=1-s;return [u*u*u*start[0]+3*u*u*s*a[0]+3*u*s*s*b[0]+s*s*s*end[0],u*u*u*start[1]+3*u*u*s*a[1]+3*u*s*s*b[1]+s*s*s*end[1]]};
  const endProgress=smooth(.18,.67,p);
  ctx.beginPath();ctx.moveTo(...start);
  for(let i=1;i<=80*endProgress;i++)ctx.lineTo(...at(i/80));
  ctx.lineWidth=7;ctx.strokeStyle='rgba(225,242,255,'+(amount*.08)+')';ctx.shadowColor='#d6eeff';ctx.shadowBlur=11;ctx.stroke();
  ctx.shadowBlur=0;ctx.lineWidth=1;ctx.strokeStyle='rgba(241,250,255,'+(amount*.33)+')';ctx.stroke();
  for(let i=0;i<3;i++){
    const q=(t*.00014+i/3)%1*endProgress;
    const [x,y]=at(q);
    const glow=ctx.createRadialGradient(x,y,0,x,y,14);
    glow.addColorStop(0,'rgba(245,253,255,'+(amount*.85)+')');glow.addColorStop(1,'rgba(230,247,255,0)');
    ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,14,0,2*Math.PI);ctx.fill();
    ctx.fillStyle='rgba(247,253,255,'+(amount*.87)+')';ctx.beginPath();ctx.arc(x,y,2.4,0,2*Math.PI);ctx.fill();
  }
}

const SEG=[[0,0,3200],[0,.68,4800],[.68,.68,3800],[.68,0,4500]];
const CYCLE=SEG.reduce((a,s)=>a+s[2],0);
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
let t0=null;
function autoP(t){if(t0===null)t0=t;let k=(t-t0)%CYCLE;for(const [a,b,d] of SEG){if(k<d)return a+(b-a)*ease(k/d);k-=d;}return 0;}
function dots(t){const k=((t-(t0||t))%CYCLE)/CYCLE;const bars=document.querySelectorAll('.scene-dots b');const half=(SEG[0][2]+SEG[1][2]+SEG[2][2]/2)/CYCLE;
  if(bars.length){const first=k<half;bars[0].style.setProperty('--f',first?Math.min(1,k/half):1);bars[1].style.setProperty('--f',first?0:Math.min(1,(k-half)/(1-half)));}}
function animate(t){
  const target=autoP(t);
  const dt=lastFrame?Math.min(50,t-lastFrame):16.67;lastFrame=t;
  const damping=1-Math.exp(-dt/175);
  progress+=(target-progress)*damping;
  if(Math.abs(target-progress)<.0007)progress=target;
  const p=reduced.matches?target:progress;
  px+=(mx-px)*.05;py+=(my-py)*.05;
  const intro=1-smooth(.12,.35,p), chapter=smooth(.33,.57,p)*(1-smooth(.76,.94,p));
  stage.style.setProperty('--intro-opacity',String(intro));stage.style.setProperty('--intro-y',(-p*60)+'px');
  stage.style.setProperty('--chapter-opacity',String(chapter));stage.style.setProperty('--chapter-y',((1-chapter)*35)+'px');
  stage.style.setProperty('--dock-opacity',String(1-smooth(.65,1.04,p)*.73));
  const reveal=smooth(.10,.45,p), aerial=smooth(.34,.76,p), map=smooth(.70,1,p), endWash=smooth(.84,1,p);
  stage.style.setProperty('--window-alpha',String(1-reveal));
  stage.style.setProperty('--window-scale',String(1+smooth(.08,.49,p)*.57));
  stage.style.setProperty('--coast-scale',String(1.015+smooth(.12,.73,p)*.21));
  stage.style.setProperty('--aerial-alpha',String(aerial));
  stage.style.setProperty('--aerial-scale',String(1.14-smooth(.30,.97,p)*.12));
  stage.style.setProperty('--map-alpha',String(map));
  stage.style.setProperty('--map-scale',String(1.14-map*.14));
  stage.style.setProperty('--wash',String(endWash*.42));
  stage.style.setProperty('--shadow-alpha',String(1-endWash));
  $('#scene-name').textContent=p<.32?'01 · THE WINDOW':p<.62?'02 · ABOVE THE COAST':'03 · A WAY TO SAFETY';
  $('.intro').style.pointerEvents=intro>.25?'auto':'none';
  $('.intro').inert=intro<=.25;
  $('.chapter').setAttribute('aria-hidden',chapter<.2?'true':'false');
  dots(t);
  if(!document.body.classList.contains('logged'))drawMotion(t,p);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

const menu=$('#menu-toggle'),nav=$('#nav');
menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
$$('#nav a').forEach(e=>e.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}));
{const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');let tt;const toast=m=>{const t=$('#toast');t.innerHTML=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),1800)};
document.addEventListener('click',e=>{const a=e.target.closest('[data-soon]');if(!a)return;e.preventDefault();toast(`${esc(a.dataset.soon)} 페이지는 메인 시안에 포함되지 않았어요`)});
document.addEventListener('click',e=>{const a=e.target.closest('a[href="#home"]');if(a){e.preventDefault();scrollTo({top:0,behavior:'smooth'})}});}
// ===== 로그인 후 메인: 내 위치 지도 =====
{
const $=s=>document.querySelector(s);
const ME=[35.6905,139.6983];
const NS=[{n:'신주쿠중앙공원',d:.9,m:11,t:'광역 피난장소 · 실외',x:33,y:74,ic:'house',ll:[35.6900,139.6903]},{n:'중앙초등학교',d:1.2,m:15,t:'지정 피난소 · 실내',x:70,y:72,ic:'house',ll:[35.6858,139.7040]},{n:'행복체육관',d:1.8,m:22,t:'지정 피난소 · 실내',x:24,y:30,ic:'house',ll:[35.6965,139.6935]},{n:'시민회관',d:2.1,m:25,t:'임시 체류 시설',x:82,y:26,ic:'alert',ll:[35.6968,139.7085]}];
let LF=null;
let ms=0;
function drawMM(){
  $('#mm-pins').innerHTML=NS.map((s,i)=>`<button class="map-pin ${s.ic=='alert'?'amber':''} ${i==ms?'active':''}" style="--x:${s.x}%;--y:${s.y}%" data-i="${i}" aria-label="${s.n}"><svg><use href="#${s.ic}"/></svg></button>`).join('');
  $('#mm-list').innerHTML=NS.map((s,i)=>`<li><button data-i="${i}" aria-current="${i==ms}"><span class="rk">${i+1}</span><span class="nm"><b>${s.n}</b><small>${s.t}</small></span><span class="ds"><b>${s.d}km</b><small>도보 ${s.m}분</small></span></button></li>`).join('');
  const s=NS[ms], d='M50 52 L'+((50+s.x)/2)+' '+(52+(s.y-52)*.25)+' L'+s.x+' '+s.y;
  $('#mm-route').setAttribute('d',d); $('#mm-rbg').setAttribute('d',d);
  if(LF){LF.mk.forEach((m,i)=>m.getElement()&&m.getElement().classList.toggle('on',i==ms));LF.line.setLatLngs([ME,[ME[0],(ME[1]+s.ll[1])/2],s.ll]);}
  $('#mm-rc').innerHTML=`<svg class="i"><use href="#walk"/></svg><div><b>${s.n}</b><small>도보 ${s.m}분 · ${s.d}km</small></div><a href="${document.documentElement.dataset.shelterUrl}" class="go-mini">길찾기 →</a>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('#mm-list [data-i], #mm-pins [data-i]');if(b){ms=+b.dataset.i;drawMM()}});
$('#mm-refresh').onclick=()=>{const t=new Date();$('#mm-time').textContent=String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');const m=$('#mm-map');m.classList.remove('ping');void m.offsetWidth;m.classList.add('ping')};
document.addEventListener('auth',e=>{if(e.detail){$('#mm-name').textContent=e.detail;scrollTo(0,0)}});
const em=()=>{const on=document.body.classList.contains('emergency');const b=$('#mm-badge');b.textContent=on?'위험':'주의';b.className='lvl-badge '+(on?'lv-danger':'lv-caution');$('#mm-lvltxt').textContent=on?'긴급 알림 화면 시연 · 실제 재난 아님':'시연 위치 · 재난 상황 예시'};
new MutationObserver(em).observe(document.body,{attributes:true,attributeFilter:['class']});
drawMM();
// 실제 지도 (Leaflet + 국토지리원 지도 타일). 타일을 못 불러오면 그린 지도를 그대로 보여 줌
function initLeaflet(){
  if(LF||!window.L||!(document.body.classList.contains('logged')||document.body.classList.contains('emergency')))return;
  try{
    const map=L.map('mm-leaflet',{zoomControl:false,attributionControl:true,scrollWheelZoom:false}).setView([35.6912,139.6990],15);L.control.zoom({position:'bottomleft'}).addTo(map);
    // 1순위: 일본 국토지리원 지도(키 필요 없음) / 실패하면 2순위: Esri 거리 지도(키 필요 없음)
    const SRC=[['https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',{maxZoom:18,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html">지리원 타일(国土地理院)</a>'}],
               ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Tiles &copy; Esri'}]];
    let si=0,tl=null,ok=false;
    const useSrc=i=>{if(tl)map.removeLayer(tl);let fails=0;tl=L.tileLayer(SRC[i][0],SRC[i][1]).addTo(map);
      tl.on('tileload',()=>{ok=true;$('#mm-map').classList.add('real')});
      tl.on('tileerror',()=>{if(!ok&&++fails>3&&i+1<SRC.length)useSrc(i+1)});};
    useSrc(0);
    const pin=s=>L.divIcon({className:'lf-pin'+(s.ic=='alert'?' amber':''),html:`<svg><use href="#${s.ic}"/></svg>`,iconSize:[36,36],iconAnchor:[18,18]});
    L.circle(ME,{radius:900,color:'#478da4',weight:1.5,fillColor:'#478da4',fillOpacity:.06}).addTo(map);
    L.marker(ME,{icon:L.divIcon({className:'lf-me',iconSize:[22,22],iconAnchor:[11,11]})}).addTo(map);
    const mk=NS.map((s,i)=>L.marker(s.ll,{icon:pin(s),title:s.n}).addTo(map).on('click',()=>{ms=i;drawMM()}));
    const line=L.polyline([ME,ME],{color:'#1f2a37',weight:5,dashArray:'2 10',lineCap:'round'}).addTo(map);
    LF={map,mk,line}; drawMM(); setTimeout(()=>map.invalidateSize(),50);
  }catch(e){}
}
document.addEventListener('auth',()=>setTimeout(initLeaflet,30));
window.addEventListener('load',()=>setTimeout(initLeaflet,30));
document.addEventListener('jsafe:mode',()=>setTimeout(()=>{initLeaflet();if(LF)LF.map.invalidateSize()},100));
}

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
  clearTimeout(notify._tt);
  notify._tt = setTimeout(() => t.classList.remove('on'), 3000);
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
  try { sessionStorage.setItem('jsafe-msg', '로그아웃 되었습니다.'); } catch (err) {}  // 새로고침 후 보여 줄 문구
  location.href = '/';   // 메인으로 새로고침 (지도 화면 등 상태 초기화)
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
      dlg.close();                       // 팝업 닫기
      form.reset();                      // 입력값 비우기 (자동 로그인 안 함)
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
  // 로그아웃 후 새로고침됐으면 안내 문구 표시
  try{
    const msg=sessionStorage.getItem('jsafe-msg');
    if(msg){sessionStorage.removeItem('jsafe-msg');setTimeout(()=>notify(msg),400);}
  }catch(e){}
  try{
    const res=await fetch('/member/me');
    const data=await res.json();
    if(data.loggedIn){loggedIn(data.nickname);return;}
  }catch(e){}
  // 서버 로그인이 아니면: 체험 계정만 화면 상태 유지, 나머지는 로그아웃 화면
  try{
    if(sessionStorage.getItem('jsafe-user')==='체험회원')loggedIn('체험회원');
    else sessionStorage.removeItem('jsafe-user');
  }catch(e){}
})();
}
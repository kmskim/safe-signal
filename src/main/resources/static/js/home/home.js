/* =====================================================================
 * home.js — J-Safe 홈 화면 스크립트
 *
 * 구성
 *  1) 인트로 연출 : 기차 창밖 풍경이 자동으로 바뀌는 애니메이션 (캔버스 + CSS 변수)
 *  2) 공통 UI     : 메뉴 열기/닫기, "준비 중" 토스트, 맨 위로 스크롤
 *  3) 내 위치 지도 : 로그인 후 메인. MapTiler 타일 + Leaflet,
 *                    내 위치는 member_location, 대피소는 "내가 찜한 대피소"
 *  4) 로그인/가입  : 서버(/member/*)와 연결
 * ===================================================================== */


/* ───────── 1) 인트로 연출 ───────── */

// 선택자 단축 함수: $('.a') = 첫 요소 1개, $$('.a') = 모든 요소를 배열로
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

// 수학 도우미
const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));  // n을 min~max 범위로 제한
// a~b 구간에서 0→1로 부드럽게 변하는 값(smoothstep). 장면 전환의 "서서히" 효과에 사용
const smooth = (a, b, n) => { const x = clamp((n-a)/(b-a)); return x*x*(3-2*x); };

// 사용자가 OS에서 "움직임 줄이기"를 켰는지 (켰으면 효과를 생략)
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// 인트로 무대, 여행 섹션, 반짝이는 선을 그릴 캔버스
const stage = $('.stage'), journey = $('.journey'), canvas = $('#motion');
const ctx = canvas.getContext('2d');

// w,h: 무대 크기 / dpr: 화면 선명도 배율 / mx,my: 마우스 위치(-0.5~0.5)
// px,py: 마우스를 부드럽게 따라가는 값 / progress: 현재 장면 진행도(0~1) / lastFrame: 이전 프레임 시각
let w=0,h=0,dpr=1, mx=0,my=0, px=0,py=0, progress=0, lastFrame=0;

// 창 크기가 바뀔 때 캔버스 크기를 무대에 맞추고 선명도(dpr)를 반영
function resize(){
  w=stage.clientWidth;h=stage.clientHeight;dpr=Math.min(devicePixelRatio||1,1.75);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
addEventListener('resize',resize,{passive:true});resize();

// 마우스 위치를 -0.5~0.5로 기록 (시차 효과용). 마우스가 벗어나면 0으로 복귀
stage.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){const r=stage.getBoundingClientRect();mx=(e.clientX-r.left)/r.width-.5;my=(e.clientY-r.top)/r.height-.5;}});
stage.addEventListener('pointerleave',()=>{mx=0;my=0});

// 장면 사이에 나타나는 은은한 "빛나는 곡선 + 이동하는 점" 효과를 캔버스에 그림
// t: 현재 시각(ms), p: 장면 진행도(0~1)
function drawMotion(t,p){
  ctx.clearRect(0,0,w,h);
  if(reduced.matches)return;                                   // 움직임 줄이기 설정이면 그리지 않음
  const amount=smooth(.36,.63,p)*(1-smooth(.82,1.0,p));         // 효과의 세기(중간 구간에서만 나타남)
  if(amount<.01)return;
  // 3차 베지어 곡선의 시작점, 제어점 2개, 끝점 (화면 비율 좌표)
  const start=[w*.09,h*.76], a=[w*.39,h*.9], b=[w*.75,h*.55], end=[w*.91,h*.44];
  // s(0~1)에 해당하는 곡선 위의 좌표를 계산
  const at=s=>{const u=1-s;return [u*u*u*start[0]+3*u*u*s*a[0]+3*u*s*s*b[0]+s*s*s*end[0],u*u*u*start[1]+3*u*u*s*a[1]+3*u*s*s*b[1]+s*s*s*end[1]]};
  const endProgress=smooth(.18,.67,p);                         // 곡선이 그려지는 길이(진행도에 따라 늘어남)
  // 곡선: 넓고 흐린 선 + 가늘고 밝은 선을 겹쳐서 빛나는 느낌
  ctx.beginPath();ctx.moveTo(...start);
  for(let i=1;i<=80*endProgress;i++)ctx.lineTo(...at(i/80));
  ctx.lineWidth=7;ctx.strokeStyle='rgba(225,242,255,'+(amount*.08)+')';ctx.shadowColor='#d6eeff';ctx.shadowBlur=11;ctx.stroke();
  ctx.shadowBlur=0;ctx.lineWidth=1;ctx.strokeStyle='rgba(241,250,255,'+(amount*.33)+')';ctx.stroke();
  // 곡선을 따라 흐르는 빛나는 점 3개
  for(let i=0;i<3;i++){
    const q=(t*.00014+i/3)%1*endProgress;
    const [x,y]=at(q);
    const glow=ctx.createRadialGradient(x,y,0,x,y,14);
    glow.addColorStop(0,'rgba(245,253,255,'+(amount*.85)+')');glow.addColorStop(1,'rgba(230,247,255,0)');
    ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,14,0,2*Math.PI);ctx.fill();
    ctx.fillStyle='rgba(247,253,255,'+(amount*.87)+')';ctx.beginPath();ctx.arc(x,y,2.4,0,2*Math.PI);ctx.fill();
  }
}

// 자동 재생 구간 [시작 진행도, 끝 진행도, 지속시간(ms)]
//  ① 처음 장면에 머무름(3.2초) → ② 0→0.68로 이동(4.8초) → ③ 0.68에 머무름(3.8초) → ④ 0으로 되돌아옴(4.5초)
const SEG=[[0,0,3200],[0,.68,4800],[.68,.68,3800],[.68,0,4500]];
const CYCLE=SEG.reduce((a,s)=>a+s[2],0);                       // 한 바퀴 전체 시간
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;              // 시작·끝이 부드러운 가속/감속 곡선
let t0=null;                                                   // 애니메이션 시작 시각
// 현재 시각 t에서의 "목표 진행도(0~1)"를 계산
function autoP(t){if(t0===null)t0=t;let k=(t-t0)%CYCLE;for(const [a,b,d] of SEG){if(k<d)return a+(b-a)*ease(k/d);k-=d;}return 0;}

// 하단 장면 표시 점(.scene-dots)의 채움 정도(--f)를 갱신 (첫 번째 장면 → 두 번째 장면)
function dots(t){const k=((t-(t0||t))%CYCLE)/CYCLE;const bars=document.querySelectorAll('.scene-dots b');const half=(SEG[0][2]+SEG[1][2]+SEG[2][2]/2)/CYCLE;
  if(bars.length){const first=k<half;bars[0].style.setProperty('--f',first?Math.min(1,k/half):1);bars[1].style.setProperty('--f',first?0:Math.min(1,(k-half)/(1-half)));}}

// 매 프레임 실행: 진행도를 계산하고, CSS 변수로 각 레이어의 투명도/확대를 지정
function animate(t){
  const target=autoP(t);                                        // 목표 진행도
  const dt=lastFrame?Math.min(50,t-lastFrame):16.67;lastFrame=t; // 프레임 간격(ms), 최대 50으로 제한
  const damping=1-Math.exp(-dt/175);                            // 프레임 속도와 무관한 부드러운 추적 계수
  progress+=(target-progress)*damping;                          // 현재 진행도가 목표를 서서히 따라감
  if(Math.abs(target-progress)<.0007)progress=target;
  const p=reduced.matches?target:progress;                      // 움직임 줄이기면 즉시 목표 값 사용
  px+=(mx-px)*.05;py+=(my-py)*.05;                              // 마우스 시차 값도 부드럽게
  // 문구 투명도: 소개 문구는 처음에 보였다가 사라지고, 두 번째 문구(chapter)는 중간에 나타났다 사라짐
  const intro=1-smooth(.12,.35,p), chapter=smooth(.33,.57,p)*(1-smooth(.76,.94,p));
  stage.style.setProperty('--intro-opacity',String(intro));stage.style.setProperty('--intro-y',(-p*60)+'px');
  stage.style.setProperty('--chapter-opacity',String(chapter));stage.style.setProperty('--chapter-y',((1-chapter)*35)+'px');
  stage.style.setProperty('--dock-opacity',String(1-smooth(.65,1.04,p)*.73));
  // 장면 레이어: 창문(reveal) → 해안 항공뷰(aerial) → 지도(map) → 마지막 흰 안개(endWash)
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
  // 하단 장면 이름 표시
  $('#scene-name').textContent=p<.32?'01 · THE WINDOW':p<.62?'02 · ABOVE THE COAST':'03 · A WAY TO SAFETY';
  // 소개 문구가 거의 사라지면 클릭/키보드 접근을 막음(보이지 않는 버튼이 눌리는 것 방지)
  $('.intro').style.pointerEvents=intro>.25?'auto':'none';
  $('.intro').inert=intro<=.25;
  $('.chapter').setAttribute('aria-hidden',chapter<.2?'true':'false');
  dots(t);
  if(!document.body.classList.contains('logged'))drawMotion(t,p); // 로그인 후에는 캔버스 효과를 그리지 않음
  requestAnimationFrame(animate);                                // 다음 프레임 예약
}
requestAnimationFrame(animate);


/* ───────── 2) 공통 UI ───────── */

// 모바일 메뉴 버튼: 누를 때마다 nav를 열고/닫고, 접근성 속성(aria-expanded)도 같이 갱신
const menu=$('#menu-toggle'),nav=$('#nav');
menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
// 메뉴 안의 링크를 누르면 메뉴를 닫음
$$('#nav a').forEach(e=>e.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}));

{
  // HTML 특수문자를 안전한 문자로 바꿈 (문구를 innerHTML에 넣을 때 XSS 방지)
  const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  let tt;
  // 화면 아래 알림 메시지를 1.8초 보여 주는 토스트
  const toast=m=>{const t=$('#toast');t.innerHTML=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),1800)};
  // data-soon 속성이 있는 링크: 이동하지 않고 "준비 중" 안내 토스트만 표시
  document.addEventListener('click',e=>{const a=e.target.closest('[data-soon]');if(!a)return;e.preventDefault();toast(`${esc(a.dataset.soon)} 페이지는 메인 시안에 포함되지 않았어요`)});
  // #home 링크: 페이지 맨 위로 부드럽게 스크롤
  document.addEventListener('click',e=>{const a=e.target.closest('a[href="#home"]');if(a){e.preventDefault();scrollTo({top:0,behavior:'smooth'})}});
}


/* ───────── 3) 내 위치 지도 (로그인 후 메인) ─────────
 * 흐름
 *  - 지도: MapTiler 타일 + Leaflet (지도·대피소 페이지와 같은 지도)
 *  - 내 위치: GET /api/me/location (member_location 테이블). 없으면 신주쿠 기본 위치
 *  - 대피소: GET /api/me/favorites (내가 찜한 대피소). 서버 로그인이 아니면(비로그인/체험회원)
 *            브라우저에 저장된 찜(localStorage)을 사용
 *  - 거리: 좌표로 직접 계산(하버사인), 이동 시간: 목록은 추정값, 선택한 1곳은 경로 API
 *  - 길찾기: 구글 지도 도보 길찾기를 새 탭으로 (지도·대피소 페이지와 동일)
 * ──────────────────────────────────────────────────── */
{
const $=s=>document.querySelector(s);                           // 이 블록 안에서 쓰는 선택자 단축 함수

// ---- 설정값 ----
const API=document.documentElement.dataset.apiUrl||'/api';      // 서버 API 기본 경로 (<html data-api-url>)
const SHELTER_URL=document.documentElement.dataset.shelterUrl||'/shelter'; // 지도·대피소 페이지 주소
const MAPTILER_KEY=document.body.dataset.maptilerKey||'';       // MapTiler 키 (<body data-maptiler-key>, 서버가 주입)
const TILE_STYLE='streets-v2';                                  // 지도 스타일 (js/shelter/tile-layer.js와 같은 값으로 유지)
const DEFAULT_ME={lat:35.6896,lng:139.7006};                    // 저장된 위치가 없을 때의 기본 위치(신주쿠역 근처)
const NEAR_M=20000;                                             // 내 위치에서 이 거리(20km)보다 멀면 도보 시간/경로선 생략
const SHOW=4;                                                   // 목록에 보여 줄 찜한 대피소 개수
const FAV_KEY='tsa-fav-ids';                                    // 비로그인 찜을 저장한 localStorage 키 (지도·대피소 페이지와 동일)
const TYPE_LABEL={SHELTER:'실내',EVACUATION_AREA:'실외',TEMPORARY_STAY:'임시대피소'}; // DB 유형 → 화면 표시

// ---- 도우미 함수 ----
// HTML 특수문자 이스케이프 (서버에서 온 이름을 innerHTML에 넣기 전에 반드시 사용)
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// 두 좌표 사이의 직선 거리(m). 지구를 구로 보고 계산(하버사인 공식)
const haversine=(a,b)=>{const R=6371000,rad=d=>d*Math.PI/180,dLat=rad(b.lat-a.lat),dLng=rad(b.lng-a.lng);
  const h=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLng/2)**2;return Math.round(2*R*Math.asin(Math.sqrt(h)))};
const fmtKm=m=>(m/1000).toFixed(1);                             // 미터 → "0.9" 같은 km 문자열
// 도보 추정 시간(분): 실제 길은 직선보다 길어서 1.3배 보정, 분당 80m로 계산 (근사값)
const estWalkMin=m=>Math.max(1,Math.ceil(m*1.3/80));
// 목록(el)을 행 n개 높이로 제한하고 나머지는 스크롤 (행 높이를 직접 재서 정확히 맞춤)
const limitRows=(el,sel,n)=>{const rows=el.querySelectorAll(sel);
  if(rows.length<=n){el.style.maxHeight='';return}
  const r=rows[n-1];el.style.maxHeight=(r.offsetTop+r.offsetHeight+(parseFloat(getComputedStyle(el).paddingBottom)||0))+'px'};
// 선택한 행이 스크롤 영역 밖이면 보이는 위치로 스크롤
const keepInView=(el,row)=>{if(!row)return;const top=row.offsetTop,bottom=top+row.offsetHeight;
  if(top<el.scrollTop)el.scrollTop=top;else if(bottom>el.scrollTop+el.clientHeight)el.scrollTop=bottom-el.clientHeight};
// 서버 변경 요청(PUT 등)에 필요한 CSRF 헤더 (Spring Security CSRF를 켠 경우에만 meta 값이 있음)
const csrfHeaders=()=>{const t=document.querySelector('meta[name="_csrf"]')?.content,h=document.querySelector('meta[name="_csrf_header"]')?.content;return t&&h?{[h]:t}:{}};
// JSON GET 요청. 실패하면 HTTP 상태 코드를 담은 오류를 던짐 (401 = 서버 로그인이 아님)
async function getJSON(url){const res=await fetch(url,{credentials:'same-origin'});
  if(!res.ok){const e=new Error('HTTP '+res.status);e.status=res.status;throw e}return res.json()}
// 화면 아래 알림 (이 블록 전용)
let tt;const toast=m=>{const t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),1800)};

// ---- 상태 ----
// me: 내 위치 / meKnown: 저장·확인된 실제 위치인지(false면 기본 위치) / favs: 찜한 대피소 /
// selId: 선택한 대피소 id / route: 선택한 대피소까지의 경로(경로 API 결과)
const st={me:{...DEFAULT_ME},meKnown:false,favs:[],selId:null,route:null};
let map=null,favLayer=null,meLayer=null,routeLine=null;         // Leaflet 지도와 레이어들
let loadSeq=0,routeSeq=0;                                       // 오래된 응답을 무시하기 위한 요청 번호

// 거리 계산을 붙이고 가까운 순으로 정렬한 찜 목록
const ranked=()=>st.favs.map(x=>({...x,distanceM:haversine(st.me,x)})).sort((a,b)=>a.distanceM-b.distanceM);
// 현재 선택된 대피소 (없으면 undefined)
const selected=()=>ranked().find(x=>x.id===st.selId);
// 위치 라벨(지도 왼쪽 위 작은 칩) 문구 변경
const setLoc=t=>{const e=$('#mm-loc-text');if(e)e.textContent=t};

// ---- 데이터 불러오기 ----
// 내 위치: member_location 테이블. 서버 로그인이 아니거나 저장된 값이 없으면 null → 기본 위치 사용
async function loadMyLocation(){
  try{const d=await getJSON(API+'/me/location');return d&&d.lat!=null&&d.lng!=null?{lat:d.lat,lng:d.lng}:null}
  catch(e){return null}
}
// 찜한 대피소: 서버 로그인이면 DB, 아니면(401) 브라우저에 저장된 찜 id로 조회
async function loadFavorites(){
  try{return await getJSON(API+'/me/favorites')}
  catch(e){if(e.status!==401)throw e}                           // 401이 아닌 오류는 호출한 곳에서 처리
  let ids=[];try{ids=JSON.parse(localStorage.getItem(FAV_KEY)||'[]')}catch(e){}
  return ids.length?getJSON(API+'/shelters/by-ids?ids='+ids.slice(0,100).join(',')):[];
}

// ---- 지도 그리기 ----
// 지도 마커 아이콘. 선택된 대피소는 'on' 클래스로 강조, 임시대피소는 주황색(amber)
const pinIcon=(s,on)=>L.divIcon({className:'lf-pin'+(s.type==='TEMPORARY_STAY'?' amber':'')+(on?' on':''),
  html:`<svg><use href="#${s.type==='TEMPORARY_STAY'?'alert':'house'}"/></svg>`,iconSize:[36,36],iconAnchor:[18,18]});

// 지도 생성(1회). 로그인 후 또는 긴급 모드일 때만 만들고, 성공하면 true
function initMap(){
  if(map)return true;
  if(!window.L||!(document.body.classList.contains('logged')||document.body.classList.contains('emergency')))return false;
  try{
    // zoomControl을 끄고 왼쪽 아래에 따로 추가, 스크롤 휠 확대는 끔(페이지 스크롤과 충돌 방지)
    map=L.map('mm-leaflet',{zoomControl:false,attributionControl:true,scrollWheelZoom:false}).setView([st.me.lat,st.me.lng],15);
    L.control.zoom({position:'bottomleft'}).addTo(map);
    // MapTiler 타일. tileSize 512 + zoomOffset -1 은 MapTiler 타일 규격에 맞춘 설정
    const tl=L.tileLayer(`https://api.maptiler.com/maps/${TILE_STYLE}/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`,{
      tileSize:512,zoomOffset:-1,minZoom:3,maxZoom:19,
      attribution:'&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
    // 첫 타일이 로드되면 .real 클래스를 붙여 "그림 지도" 대신 실제 지도를 보여 줌
    tl.on('tileload',()=>$('#mm-map').classList.add('real'));
    favLayer=L.layerGroup().addTo(map);                         // 대피소 마커 묶음
    meLayer=L.layerGroup().addTo(map);                          // 내 위치 표시 묶음
    setTimeout(()=>map.invalidateSize(),50);                    // 숨겨져 있던 영역이 보이게 된 뒤 크기 재계산
    return true;
  }catch(e){console.error('지도 초기화 실패',e);map=null;return false}
}

// 선택한 대피소까지 선을 그림. 경로 API 결과가 있으면 실제 길, 없으면 점선 직선
function drawRoute(){
  if(routeLine){routeLine.remove();routeLine=null}
  const s=selected();if(!s||s.distanceM>NEAR_M)return;          // 선택이 없거나 너무 멀면 선을 그리지 않음
  const real=st.route&&st.route.id===s.id;
  routeLine=L.polyline(real?st.route.coords:[[st.me.lat,st.me.lng],[s.lat,s.lng]],
    {color:'#1f2a37',weight:real?5:4,dashArray:real?null:'2 10',lineCap:'round'}).addTo(map);
}

// 지도 전체 다시 그리기: 내 위치, 찜한 대피소 마커, 경로. fit=true면 화면 범위도 맞춤
function renderMap(list,fit){
  meLayer.clearLayers();favLayer.clearLayers();
  L.circle([st.me.lat,st.me.lng],{radius:900,color:'#478da4',weight:1.5,fillColor:'#478da4',fillOpacity:.06}).addTo(meLayer);   // 내 주변 반경 표시
  L.marker([st.me.lat,st.me.lng],{icon:L.divIcon({className:'lf-me',iconSize:[22,22],iconAnchor:[11,11]}),interactive:false}).addTo(meLayer); // 내 위치 점
  list.forEach(s=>L.marker([s.lat,s.lng],{icon:pinIcon(s,s.id===st.selId),title:s.name}).on('click',()=>select(s.id)).addTo(favLayer)); // 핀을 누르면 선택
  drawRoute();
  if(fit){
    // 20km 안의 찜만 화면에 맞춤 (멀리 있는 찜 때문에 지도가 크게 축소되는 것을 방지)
    const near=list.filter(s=>s.distanceM<=NEAR_M).map(s=>[s.lat,s.lng]);
    near.length?map.fitBounds([[st.me.lat,st.me.lng],...near],{padding:[50,50],maxZoom:16}):map.setView([st.me.lat,st.me.lng],15);
  }
}

// ---- 목록과 경로 카드 그리기 ----
// 찜한 대피소 전체를 목록으로 그림. 한 번에 SHOW개만 보이고 나머지는 스크롤. toSel=true면 선택 항목이 보이게 스크롤
function renderList(list,toSel){
  const ul=$('#mm-list'),sub=$('#mm-sub');
  if(!list.length){                                             // 찜한 대피소가 없을 때: + 버튼 카드 → 지도·대피소 페이지
    if(sub)sub.textContent='';
    ul.style.maxHeight='';
    ul.innerHTML=`<li class="mm-empty-li"><a class="mm-empty" href="${esc(SHELTER_URL)}"><span class="mm-plus">+</span><span><b>찜한 대피소가 없어요</b><small>+ 버튼을 눌러 대피소를 찜하세요</small></span></a></li>`;
    return;
  }
  if(sub)sub.textContent=`찜 ${list.length}곳 · 가까운 순`;
  const keep=ul.scrollTop;                                      // 다시 그리기 전 스크롤 위치 저장 (innerHTML을 바꾸면 맨 위로 돌아가므로)
  // 번호, 이름/유형, 거리/도보 시간(20km 넘으면 시간 생략). 전체를 그리고 보이는 높이만 제한
  ul.innerHTML=list.map((s,i)=>`<li><button data-id="${s.id}" aria-current="${s.id===st.selId}"><span class="rk">${i+1}</span><span class="nm"><b>${esc(s.name)}</b><small>${TYPE_LABEL[s.type]||'기타'}</small></span><span class="ds"><b>${fmtKm(s.distanceM)}km</b><small>${s.distanceM<=NEAR_M?'도보 약 '+estWalkMin(s.distanceM)+'분':'먼 거리'}</small></span></button></li>`).join('');
  limitRows(ul,'li',SHOW);                                      // 행 4개 높이로 제한
  ul.scrollTop=keep;                                            // 스크롤 위치 복원
  if(toSel){const b=ul.querySelector('button[aria-current="true"]');keepInView(ul,b&&b.closest('li'))}   // 핀 클릭 등으로 선택이 바뀌면 그 항목이 보이게
}

function renderCard(){
  const rc=$('#mm-rc'),s=selected();
  if(!s){rc.style.display='none';rc.innerHTML='';return}        // 선택할 대피소가 없으면 카드 숨김
  rc.style.display='';
  const r=st.route&&st.route.id===s.id?st.route:null;           // 경로 API 결과가 이 대피소의 것인지 확인
  const eta=s.distanceM>NEAR_M?`직선 ${fmtKm(s.distanceM)}km · 내 위치에서 멀어요`
          :r?`도보 ${Math.ceil(r.durationSec/60)}분 · ${fmtKm(r.distanceM)}km`          // 정확한 시간(경로 API)
            :`도보 약 ${estWalkMin(s.distanceM)}분 · 직선 ${fmtKm(s.distanceM)}km`;     // 경로 응답 전/실패 시 추정값
  // 구글 지도 도보 길찾기 (지도·대피소 페이지와 같은 주소 형식)
  const url=`https://www.google.com/maps/dir/?api=1&origin=${st.me.lat},${st.me.lng}&destination=${s.lat},${s.lng}&travelmode=walking`;
  rc.innerHTML=`<svg class="i"><use href="#walk"/></svg><div><b>${esc(s.name)}</b><small>${eta}${st.meKnown?'':' · 기본 위치 기준'}</small></div><a href="${url}" target="_blank" rel="noopener" class="go-mini">길찾기 →</a>`;
}

// 지도 + 목록 + 카드를 한 번에 갱신 (toSel: 선택한 항목으로 목록 스크롤)
function render(fit,toSel){const list=ranked();renderMap(list,fit);renderList(list,toSel);renderCard()}

// 대피소를 선택(목록/핀 클릭): 화면 갱신 후 정확한 경로를 요청
function select(id){st.selId=id;st.route=null;render(false,true);loadRoute()}

// ---- 선택과 경로 ----
// 선택한 1곳만 경로 API(도보)를 호출 (무료 호출 한도를 아끼기 위해 목록 전체는 호출하지 않음)
async function loadRoute(){
  const s=selected();if(!s||s.distanceM>NEAR_M)return;           // 선택이 없거나 너무 멀면 호출 안 함
  const seq=++routeSeq;
  try{
    const r=await getJSON(`${API}/route?fromLat=${st.me.lat}&fromLng=${st.me.lng}&toLat=${s.lat}&toLng=${s.lng}`);
    if(seq!==routeSeq)return;                                   // 그 사이 다른 대피소를 눌렀다면 이 응답은 무시
    st.route={id:s.id,...r};drawRoute();renderCard();
  }catch(e){/* 실패하면 직선 기반 추정값이 그대로 표시됨 */}
}

// ---- 전체 불러오기: 내 위치 + 찜 목록 → 화면 갱신 ----
async function loadAndRender(){
  const seq=++loadSeq;
  const [loc,favs]=await Promise.allSettled([loadMyLocation(),loadFavorites()]);  // 두 요청을 동시에
  if(seq!==loadSeq)return;                                      // 더 최근 요청이 있으면 이 결과는 버림
  st.meKnown=loc.status==='fulfilled'&&!!loc.value;
  st.me=st.meKnown?loc.value:{...DEFAULT_ME};
  st.favs=favs.status==='fulfilled'?favs.value:[];
  if(favs.status==='rejected')toast('찜한 대피소를 불러오지 못했어요');
  setLoc(st.meKnown?'내 위치 · 회원 정보 기준':'기본 위치 · 신주쿠역 근처 (예시)');
  st.selId=ranked()[0]?.id??null;st.route=null;                 // 가장 가까운 찜을 기본 선택
  render(true);loadRoute();
}

// 지도 준비 → 데이터 로드. (이미 지도가 있으면 크기만 다시 계산하고 데이터를 새로 불러옴)
function ensureMap(){
  if(!initMap())return;                                         // 아직 지도를 만들 수 없는 상태(로그인 전 등)면 대기
  map.invalidateSize();
  loadAndRender();
}

// ---- 이벤트 ----
// 목록의 대피소 버튼을 누르면 선택 (이벤트 위임: 목록을 다시 그려도 동작)
document.addEventListener('click',e=>{const b=e.target.closest('#mm-list [data-id]');if(b)select(+b.dataset.id)});

// "위치 새로고침": 시각 갱신 + 브라우저 현재 위치로 이동 + (로그인 상태면) member_location에 저장
$('#mm-refresh').onclick=()=>{
  const t=new Date();$('#mm-time').textContent=String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');
  const m=$('#mm-map');m.classList.remove('ping');void m.offsetWidth;m.classList.add('ping');   // 반짝이는 애니메이션 다시 재생
  if(!map)return;
  if(!navigator.geolocation)return toast('이 브라우저는 위치 기능을 지원하지 않아요');
  navigator.geolocation.getCurrentPosition(p=>{
    st.me={lat:p.coords.latitude,lng:p.coords.longitude};st.meKnown=true;st.route=null;
    st.selId=ranked()[0]?.id??null;
    setLoc('현재 위치 · 방금 확인');
    render(true);loadRoute();
    // 서버에 내 위치 저장. 서버 로그인이 아니면 401로 실패하지만 화면에는 영향 없음
    fetch(`${API}/me/location?lat=${st.me.lat}&lng=${st.me.lng}`,{method:'PUT',headers:csrfHeaders(),credentials:'same-origin'}).catch(()=>{});
    toast('현재 위치로 새로고침했어요');
  },()=>toast('위치 권한을 확인해 주세요'),{enableHighAccuracy:true,timeout:8000});
};

// 로그인 완료(auth 이벤트): 환영 이름을 제목에 표시하고 맨 위로 이동
document.addEventListener('auth',e=>{if(e.detail){$('#mm-name').textContent=e.detail;scrollTo(0,0)}});

// 긴급 모드(body.emergency)일 때 상태 배지를 "위험"으로, 아니면 "주의"로 표시
const em=()=>{const on=document.body.classList.contains('emergency');const b=$('#mm-badge');b.textContent=on?'위험':'주의';b.className='lvl-badge '+(on?'lv-danger':'lv-caution');$('#mm-lvltxt').textContent=on?'긴급 알림 화면 시연 · 실제 재난 아님':'시연 위치 · 재난 상황 예시'};
new MutationObserver(em).observe(document.body,{attributes:true,attributeFilter:['class']});   // body의 class가 바뀔 때마다 실행

// 지도를 만드는 시점: 로그인(auth 이벤트) / 페이지 로드 완료 / 긴급 모드 전환
// Leaflet은 <head>에서 defer로 로드되므로, 이 스크립트가 실행될 때는 아직 없을 수 있어 이벤트 이후에 시도
document.addEventListener('auth',()=>setTimeout(ensureMap,30));
window.addEventListener('load',()=>setTimeout(ensureMap,30));
document.addEventListener('jsafe:mode',()=>setTimeout(()=>{if(map)map.invalidateSize();else ensureMap()},100));
}


/* ───────── 4) 로그인 / 회원가입 (서버 연결) ───────── */
{
const dlg=document.getElementById('authdlg'), area=document.getElementById('auth-area'); // 로그인 팝업(dialog), 헤더의 로그인 버튼 영역

// 팝업의 탭(로그인/회원가입) 전환: 선택 표시, 해당 폼만 보이게, 제목 변경
const tab=t=>{dlg.querySelectorAll('[role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab==t));document.getElementById('f-login').hidden=t!='login';document.getElementById('f-join').hidden=t!='join';document.getElementById('auth-title').textContent=t=='login'?'로그인':'회원가입';};
// 지정한 탭으로 팝업 열기
const open=t=>{tab(t);if(!dlg.open)dlg.showModal();};

// 알림: 팝업이 열려 있으면 alert(토스트가 팝업 뒤에 가려지므로), 닫혀 있으면 토스트 (3초)
const notify = m => {
  if (dlg.open) { alert(window.JSafeI18n?.ui?.(m) ?? m); return; }
  const t = document.getElementById('toast');
  if (!t) { alert(window.JSafeI18n?.ui?.(m) ?? m); return; }
  t.textContent = m; t.classList.add('on');
  clearTimeout(notify._tt);
  notify._tt = setTimeout(() => t.classList.remove('on'), 3000);
};

// 로그아웃 상태 화면: 헤더에 로그인/회원가입 버튼을 표시하고 body의 logged 클래스를 제거
const loggedOut=()=>{
  area.innerHTML='<button class="auth-login" data-auth="login">로그인</button><button class="auth-join" data-auth="join">회원가입</button>';
  document.body.classList.remove('logged');
  try{sessionStorage.removeItem('jsafe-user')}catch(e){}
  document.dispatchEvent(new CustomEvent('auth',{detail:null}));   // 다른 코드(지도 등)에 "로그아웃됨"을 알림
};

// 로그인 상태 화면: 헤더에 이름과 로그아웃 버튼을 표시하고 body에 logged 클래스를 추가
// (로그아웃 버튼 클릭은 아래 document 클릭에서 처리)
const loggedIn=name=>{
  const n=(name||'여행자').replace(/[&<>"']/g,'');               // 이름의 특수문자 제거(안전)
  area.innerHTML=`<span class="auth-user"><b>${n[0]}</b>${n}님</span><button type="button" class="auth-login" id="logout">로그아웃</button>`;
  document.body.classList.add('logged');
  try{sessionStorage.setItem('jsafe-user',n)}catch(e){}
  document.dispatchEvent(new CustomEvent('auth',{detail:n}));      // 다른 코드(지도 등)에 "로그인됨 + 이름"을 알림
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

// data-auth 버튼: 로그인/회원가입 팝업 열기 / data-demo 버튼: 서버 없이 "체험회원"으로 화면만 로그인 상태로 전환
document.addEventListener('click',e=>{const b=e.target.closest('[data-auth]');if(b){e.preventDefault();open(b.dataset.auth)}const d=e.target.closest('[data-demo]');if(d){e.preventDefault();if(dlg.open)dlg.close();loggedIn('체험회원')}});
// 팝업 안의 탭 클릭 / 팝업 바깥(배경) 클릭 시 닫기
dlg.addEventListener('click',e=>{const t=e.target.closest('[data-tab]');if(t){e.preventDefault();tab(t.dataset.tab);}if(e.target===dlg)dlg.close();});
document.getElementById('auth-close').onclick=()=>dlg.close();

// 로그인 (서버 연결): 폼을 /member/login 으로 전송, 성공하면 화면을 로그인 상태로 전환
document.getElementById('f-login').onsubmit = async e => {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('.cta');
  if (btn) btn.disabled = true;                                  // 중복 클릭 방지
  try {
    const res = await fetch('/member/login', { method: 'POST', body: new FormData(form) });
    const data = await res.json();
    if (data.ok) {
      dlg.close();
      form.reset();
      loggedIn(data.nickname);                                   // 헤더/지도 등 화면 갱신 (auth 이벤트 발생)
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
    const res=await fetch('/member/me');                         // 서버 세션에 로그인 정보가 있는지 확인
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

// 창 크기가 바뀌면 행 높이도 달라질 수 있어 다시 계산
window.addEventListener('resize',()=>limitRows($('#mm-list'),'li',SHOW));
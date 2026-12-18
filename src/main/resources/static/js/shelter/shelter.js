
{
//  선택한 대피소
const SH=[{n:'중앙초등학교',d:1.2,m:15,t:'실내',img:0},{n:'행복체육관',d:1.8,m:22,t:'실내',img:1},{n:'시민회관',d:2.1,m:25,t:'임시대피소',img:2},{n:'신주쿠중앙공원',d:0.9,m:11,t:'실외',img:1}];
let sf='전체', sel=0, favs=[];
try{favs=JSON.parse(localStorage.getItem('tsa-favs')||'[]')}catch(e){}
const saveF=()=>{try{localStorage.setItem('tsa-favs',JSON.stringify(favs))}catch(e){}};
let tt; const toast=m=>{const t=$('#toast');t.innerHTML=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),1600)};
const heart=on=>`<svg class="i"><use href="#${on?'heartf':'heart'}"/></svg>`;
function toggleFav(i){
  const on=!favs.includes(i); favs=on?[...favs,i]:favs.filter(x=>x!=i); saveF();
  toast(on?`${heart(1)} 찜 목록에 추가했어요 · ${SH[i].n}`:`찜을 해제했어요 · ${SH[i].n}`); drawS();
}
function drawS(){
  const q=$('#sq').value.trim(), list=SH.map((s,i)=>({...s,i})).filter(s=>(sf=='전체'||s.t==sf||(sf=='찜한 곳'&&favs.includes(s.i)))&&s.n.includes(q)).sort((a,b)=>a.d-b.d);
  $('#schips').innerHTML=['전체','실내','실외','임시대피소','찜한 곳'].map(c=>`<button class="chip" data-c="${c}" aria-pressed="${c==sf}">${c=='찜한 곳'?heart(1).replace('class="i"','class="i" style="width:15px;height:15px;color:#FF6B81;vertical-align:-2px"')+' ':''}${c}${c=='찜한 곳'&&favs.length?`<span class="favcount">${favs.length}</span>`:''}</button>`).join('');
  $('#slist').innerHTML=list.map(s=>{const f=favs.includes(s.i);return `<div class="srow" role="button" tabindex="0" data-i="${s.i}" aria-current="${s.i==sel}"><img src="${document.documentElement.dataset.imagesUrl}t${s.img}.jpg" alt=""><span style="flex:1"><b>${s.n}</b><small>${s.d}km · 도보 ${s.m}분 · ${s.t}</small></span><button class="fav" data-f="${s.i}" aria-pressed="${f}" aria-label="${s.n} 찜하기">${heart(f)}</button></div>`}).join('')||`<p style="color:var(--mute)">${sf=='찜한 곳'?'아직 찜한 대피소가 없어요. 하트를 눌러 저장해 보세요.':'조건에 맞는 대피소가 없어요.'}</p>`;
  const s=SH[sel], f=favs.includes(sel); $('#rtxt').innerHTML=`<b>${s.n}</b> · 도보 ${s.m}분 (${s.d}km)`;
  const rf=$('#rfav'); rf.innerHTML=heart(f); rf.setAttribute('aria-pressed',f);
  document.querySelectorAll('.spin').forEach(p=>{p.classList.toggle('active',+p.dataset.i==sel);p.setAttribute('aria-pressed',+p.dataset.i==sel)});
  const pin=document.querySelector('.spin[data-i="'+sel+'"]'), x=parseFloat(pin.style.getPropertyValue('--x')), y=parseFloat(pin.style.getPropertyValue('--y'));
  const d='M50 52 L'+((50+x)/2)+' '+(52+(y-52)*.25)+' L'+x+' '+y; $('#sroute').setAttribute('d',d); $('#sroute-bg').setAttribute('d',d);
}
$('#schips').onclick=e=>{const c=e.target.closest('.chip');if(c){sf=c.dataset.c;drawS()}};
$('#slist').onclick=e=>{const fb=e.target.closest('.fav');if(fb){toggleFav(+fb.dataset.f);return}const r=e.target.closest('.srow');if(r){sel=+r.dataset.i;drawS()}};
$('#slist').onkeydown=e=>{const r=e.target.closest('.srow');if(r&&e.target==r&&(e.key=='Enter'||e.key==' ')){e.preventDefault();sel=+r.dataset.i;drawS()}};
$('#rfav').onclick=()=>toggleFav(sel);
document.querySelectorAll('.spin').forEach(p=>p.onclick=()=>{sel=+p.dataset.i;drawS()});
$('#sq').oninput=drawS; drawS();

const INFO=[
 {addr:'신주쿠구 니시신주쿠 4-35',cap:'480명',pct:38,fac:['물·담요','화장실','영어 안내','휠체어'],type:'지정 피난소 (실내)'},
 {addr:'신주쿠구 오쿠보 3-5',cap:'1,200명',pct:61,fac:['물·담요','샤워','충전'],type:'지정 피난소 (실내)'},
 {addr:'신주쿠구 니시신주쿠 1-8',cap:'300명',pct:84,fac:['물','충전'],type:'임시 체류 시설'},
 {addr:'신주쿠구 니시신주쿠 2-11',cap:'20,000명',pct:12,fac:['넓은 광장','화장실'],type:'광역 피난장소 (실외)'}];
function drawDetail(){const s=SH[sel],d=INFO[sel];
 $('#detail').innerHTML=`<div class="p-title"><div><small>SELECTED</small><b>선택한 대피소</b></div><span class="open-badge">개방 중</span></div>
 <div class="d-name"><b>${s.n}</b></div>
 <dl><dt>종류</dt><dd>${d.type}</dd><dt>주소</dt><dd>${d.addr}</dd><dt>거리</dt><dd>${s.d}km · 도보 ${s.m}분</dd><dt>수용 인원</dt><dd>${d.cap} · 현재 ${d.pct}% 사용<div class="cap"><i style="width:${d.pct}%;background:${d.pct>80?'#c62f45':d.pct>55?'#d08a2c':'#298b73'}"></i></div></dd><dt>시설</dt><dd><span class="facil">${d.fac.map(f=>`<i>${f}</i>`).join('')}</span></dd></dl>`;}
const _ds=drawS; drawS=function(){_ds();drawDetail()}; drawDetail();
$('#shelter-locate').onclick=()=>{sel=SH.reduce((b,s,i)=>s.d<SH[b].d?i:b,0);drawS();toast('현재 위치에서 가장 가까운 대피소를 선택했어요')};
$('#zin').onclick=$('#zout').onclick=()=>toast('실제 구현에서는 Leaflet 지도로 확대·축소돼요');
$$('.go').forEach(b=>b.onclick=()=>toast(`${SH[sel].n}까지 도보 길찾기를 시작해요 (시연)`));

}


{
// 친구 — 상태: ok(안전) / wait(확인 중) / danger(위험, 위치 표시)
let F=[{a:'김',n:'김OO 엄마',s:'ok',t:'09:12',loc:'시부야',d:'2.1km'},{a:'박',n:'박OO 동생',s:'ok',t:'09:15',loc:'하라주쿠',d:'3.4km'},{a:'이',n:'이OO 친구',s:'danger',t:'09:18',loc:'시부야역 서쪽 출구 근처',d:'1.2km'},{a:'최',n:'최OO 아빠',s:'wait',t:'',loc:'',d:''}];
try{const sv=JSON.parse(sessionStorage.getItem('jsafe-friends-v2')||'null');if(Array.isArray(sv)&&sv.length&&sv[0].s)F=sv}catch(e){}
function storeF(){try{sessionStorage.setItem('jsafe-friends-v2',JSON.stringify(F))}catch(e){}}
const ST={danger:'위험해요',wait:'확인 중',ok:'안전해요'}, ORD={danger:0,wait:1,ok:2};
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let tabF='all';
function row(f,i){
  const who=`<button class="fl-who" data-i="${i}"><span class="fl-av">${esc(f.a)}</span><span class="fl-nm"><b>${esc(f.n)}</b><span class="fl-badge ${f.s}"><i></i>${ST[f.s]}</span></span></button>`;
  if(f.s=='danger') return `<li class="fl-row danger">${who}
    <div class="fl-info"><span class="fl-loc">${ic('pin')}${esc(f.loc||'위치 확인 중')}</span><small>${f.d?f.d+' · ':''}${f.t} 도움 요청</small></div>
    <div class="fl-map" aria-hidden="true"><span class="fl-pin"></span></div>
    <div class="fl-act"><button class="fl-btn red" data-act="loc" data-i="${i}">${ic('pin')}위치 보기</button><button class="fl-btn" data-act="call" data-i="${i}">${ic('phone')}전화</button><button class="fl-btn" data-act="msg" data-i="${i}">${ic('chat')}메시지</button></div></li>`;
  if(f.s=='wait') return `<li class="fl-row wait">${who}
    <div class="fl-info"><span class="fl-loc muted">아직 응답이 없어요</span><small>${f.t?'마지막 확인 '+f.t:'안전 확인 요청 전'}</small></div>
    <div class="fl-act"><button class="fl-btn" data-act="ask" data-i="${i}">${ic('send')}안전 확인 요청</button></div></li>`;
  return `<li class="fl-row ok">${who}
    <div class="fl-info"><span class="fl-loc">${ic('check')}${esc(f.loc||'위치 비공개')}${f.d?' · '+f.d:''}</span><small>${f.t} 안전 확인</small></div></li>`;
}
function drawF(){
  const cnt={all:F.length,danger:0,wait:0,ok:0}; F.forEach(f=>cnt[f.s]++);
  $('#fl-tabs').innerHTML=[['all','전체'],['danger','위험'],['wait','확인 중'],['ok','안전']].map(([k,l])=>`<button role="tab" class="t-${k}" data-tab="${k}" aria-selected="${tabF==k}">${l}<em>${cnt[k]}</em></button>`).join('');
  const list=F.map((f,i)=>[f,i]).filter(([f])=>tabF=='all'||f.s==tabF).sort((a,b)=>ORD[a[0].s]-ORD[b[0].s]||a[1]-b[1]);
  $('#fl-list').innerHTML=list.length?list.map(([f,i])=>row(f,i)).join(''):'<li class="fl-empty">해당하는 친구가 없어요</li>';
  const d=F.filter(f=>f.s=='danger'), al=$('#fl-alert');
  al.className='fl-alert '+(d.length?'on':cnt.wait?'wait':'calm');
  al.innerHTML=d.length
    ?`<span class="fl-ai">${ic('alert')}</span><div class="fl-at"><small>긴급 · 위험 알림 ${d.length>1?`· ${d.length}명`:''}</small><b>${esc(d[0].n)}님이 도움을 요청했어요${d.length>1?` 외 ${d.length-1}명`:''}</b><span>${ic('pin')}${esc(d[0].loc||'위치 확인 중')}${d[0].d?' · 나와 '+d[0].d:''} · ${d[0].t}</span></div><div class="fl-aa"><button class="fl-btn white" data-act="loc" data-i="${F.indexOf(d[0])}">위치 보기 ${ic('arrow')}</button><button class="fl-btn ghost" data-act="call" data-i="${F.indexOf(d[0])}">${ic('phone')}전화하기</button></div>`
    :cnt.wait?`<span class="fl-ai">${ic('people')}</span><div class="fl-at"><small>안전 확인 중</small><b>위험한 친구는 없어요</b><span>${cnt.wait}명이 아직 응답하지 않았어요</span></div>`
    :`<span class="fl-ai">${ic('check')}</span><div class="fl-at"><small>모두 안전</small><b>모든 친구가 안전해요</b><span>마지막 확인 09:20</span></div>`;
}
// 시연: 이름을 누르면 안전 → 위험 → 확인 중 순서로 바뀜
const NEXT={ok:'danger',danger:'wait',wait:'ok'}, SPOT=['신주쿠역 남쪽 출구','하라주쿠역 앞','시부야역 서쪽 출구 근처','요코하마 중화가','우에노 공원 입구','시나가와역 동쪽'];
document.addEventListener('click',e=>{
  const tb=e.target.closest('#fl-tabs [data-tab]'); if(tb){tabF=tb.dataset.tab;drawF();return}
  const w=e.target.closest('.fl-who'); if(w){const i=+w.dataset.i,f=F[i];f.s=NEXT[f.s];f.t=f.s=='wait'?'':'09:20';if(f.s=='danger'&&!f.loc)f.loc=SPOT[i%SPOT.length];if(f.s=='danger'&&!f.d)f.d='1.8km';storeF();drawF();return}
  const a=e.target.closest('[data-act]'); if(a){const f=F[+a.dataset.i];
    toast({loc:`${esc(f.n)}님의 위치를 지도에서 보여 줘요 (시연)`,call:`${esc(f.n)}님에게 전화를 걸어요 (시연)`,msg:`${esc(f.n)}님에게 메시지를 보내요 (시연)`,ask:`${esc(f.n)}님에게 안전 확인 요청을 보냈어요`}[a.dataset.act]);}
});
drawF();

// 가짜 QR (시연) — 실제 구현은 qrcode.js 라이브러리 사용
(function(){let n=21,c=7,g='';const r=(x,y)=>((x*73856093)^(y*19349663)^0x5bd1e995)>>>0;
 const fin=(x,y)=>{g+=`<rect x="${x}" y="${y}" width="7" height="7" fill="#1f2a37"/><rect x="${x+1}" y="${y+1}" width="5" height="5" fill="#fff"/><rect x="${x+2}" y="${y+2}" width="3" height="3" fill="#1f2a37"/>`};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const inF=(x<8&&y<8)||(x>12&&y<8)||(x<8&&y>12);if(!inF&&r(x,y)%3==0)g+=`<rect x="${x}" y="${y}" width="1" height="1" fill="#1f2a37"/>`}
 fin(0,0);fin(14,0);fin(0,14);$('#myqr').innerHTML=`<svg viewBox="0 0 21 21" shape-rendering="crispEdges">${g}</svg>`;})();
$('#friend-copy').onclick=()=>{try{navigator.clipboard.writeText('J7K-2QX')}catch(e){};toast('초대 코드를 복사했어요')};
$('#scan').onclick=()=>toast('카메라 스캔은 HTTPS 환경에서 동작해요 (시연)');
$('#add-form').onsubmit=e=>{e.preventDefault();const v=$('#code-in').value.trim();if(!v){toast('친구 코드를 입력하세요');return}const code=v.toUpperCase();if(F.some(f=>f.n==='새 친구 ('+code+')')){toast('이미 추가된 친구예요');return}F.push({a:code[0],n:'새 친구 ('+code+')',s:'wait',t:'',loc:'',d:''});storeF();$('#code-in').value='';drawF();toast('친구 요청을 보냈어요. 수락하면 상태가 보여요')};
$('#share').onchange=e=>toast(e.target.checked?'내 위치 공유를 켰어요':'내 위치 공유를 껐어요');

}

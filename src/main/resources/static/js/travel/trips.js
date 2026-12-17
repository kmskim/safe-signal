
{

const LV={safe:['안전','lv-safe'],caution:['주의','lv-caution'],danger:['위험','lv-danger']};
const REG={'신주쿠구':{lvl:'caution',risk:[['quake','지진','caution','09:12 진도 4 발생, 여진 가능성'],['rain','호우','safe','특보 없음'],['typhoon','태풍','safe','접근 중인 태풍 없음'],['fire','화재','safe','주변 화재 정보 없음']],news:[['quake','caution','지진 정보 · 진도 4','오늘 09:12','신주쿠구 진도 4 · 쓰나미 없음'],['typhoon','safe','강풍 주의보 해제','12.13 07:05','23구 전역 해제']]},
 '다이토구 (아사쿠사)':{lvl:'caution',risk:[['quake','지진','safe','진도 2 이하'],['rain','호우','caution','12.19 오후 많은 비 예보'],['typhoon','태풍','safe','접근 중인 태풍 없음'],['fire','화재','safe','주변 화재 정보 없음']],news:[['rain','caution','호우 주의보 예고','어제 18:40','12.19 오후 시간당 30mm 비 예상']]},
 '시부야구':{lvl:'safe',risk:[['quake','지진','safe','진도 3'],['rain','호우','safe','특보 없음'],['typhoon','태풍','safe','접근 중인 태풍 없음'],['fire','화재','safe','주변 화재 정보 없음']],news:[]},
 '미나토구':{lvl:'safe',risk:[['quake','지진','safe','진도 3'],['rain','호우','safe','특보 없음'],['typhoon','태풍','safe','접근 중인 태풍 없음'],['fire','화재','safe','주변 화재 정보 없음']],news:[]}};
let T=[{id:1,reg:'신주쿠구',s:'2026-12-14',e:'2026-12-18',memo:'호텔 그레이서리 신주쿠'},{id:2,reg:'다이토구 (아사쿠사)',s:'2026-12-19',e:'2026-12-20',memo:'센소지 근처 료칸'}], cur=1, editing=null, nid=3;
const fmt=d=>d.slice(5).replace('-','.');
function draw(){
  $('#tcards').innerHTML=T.map(t=>`<div class="tcard ${t.id==cur?'on':''}" data-id="${t.id}" tabindex="0"><span class="ti">${esc(t.reg[0])}</span><div><b>${esc(t.reg)}</b><small>${fmt(t.s)} – ${fmt(t.e)}${t.memo?' · '+esc(t.memo):''}</small></div><div class="tact"><span class="lvl-badge ${LV[REG[t.reg].lvl][1]}">${LV[REG[t.reg].lvl][0]}</span><button data-edit="${t.id}">수정</button><button class="del" data-del="${t.id}">삭제</button></div></div>`).join('')||'<p class="note">등록한 여행지가 없어요. 아래에서 추가하세요.</p>';
  const t=T.find(x=>x.id==cur); if(!t){$('#tr-name').textContent='여행지를 선택하세요';$('#tr-date').textContent='';$('#tr-lvl').textContent='';$('#risk-list').innerHTML='';$('#timeline').innerHTML='';return}
  const R=REG[t.reg];
  $('#tr-name').textContent=t.reg; $('#tr-date').textContent=`${fmt(t.s)} – ${fmt(t.e)}`;
  const b=$('#tr-lvl'); b.textContent=LV[R.lvl][0]; b.className='lvl-badge '+LV[R.lvl][1];
  $('#risk-list').innerHTML=JSafeDisasters.types.map(type=>{const r=R.risk.find(r=>r[0]===type.id),lvl=r?LV[r[2]]:['정보 없음','lv-unknown'];return `<li class="${lvl[1]}"><span class="ri">${ic(type.icon)}</span><b>${esc(type.label)}</b><span class="rbar"><i></i></span><em>${lvl[0]}</em><small>${r?esc(r[3]):'API 미연동'}</small></li>`}).join('');
  $('#timeline').innerHTML=R.news.length?R.news.map(n=>`<li class="${LV[n[1]][1]}"><span class="tl-ic">${ic(n[0])}</span><div class="tl-body"><div class="tl-top"><span class="lvl-badge ${LV[n[1]][1]}">${LV[n[1]][0]}</span><b>${n[2]}</b><time>${n[3]}</time></div><p>${n[4]}</p></div></li>`).join(''):'<p class="note">최근 7일 동안 이 지역에 발표된 재난 정보가 없어요.</p>';
}
$('#tcards').onclick=e=>{const ed=e.target.closest('[data-edit]'),dl=e.target.closest('[data-del]'),c=e.target.closest('.tcard');
  if(dl){const t=T.find(x=>x.id==dl.dataset.del);if(confirmDel(t)){T=T.filter(x=>x!==t);if(cur==t.id)cur=T[0]?.id;draw();toast('여행지를 삭제했어요')}return}
  if(ed){const t=T.find(x=>x.id==ed.dataset.edit);editing=t.id;$('#f-reg').value=t.reg;$('#f-s').value=t.s;$('#f-e').value=t.e;$('#f-memo').value=t.memo;$('#f-title').textContent='여행지 수정';$('#f-btn').firstChild.textContent='수정 완료 ';$('#f-cancel').hidden=false;$('#f-reg').focus();return}
  if(c){cur=+c.dataset.id;draw()}};
const confirmDel=t=>true;
$('#tform').onsubmit=e=>{e.preventDefault();const v={reg:$('#f-reg').value,s:$('#f-s').value,e:$('#f-e').value,memo:$('#f-memo').value.trim()};
  if(v.e<v.s){toast('종료일이 시작일보다 빨라요');return}
  if(editing){Object.assign(T.find(x=>x.id==editing),v);toast('여행지를 수정했어요')}else{T.push({id:nid,...v});cur=nid++;toast('여행지를 등록했어요')}
  resetForm();draw()};
function resetForm(){editing=null;$('#tform').reset();$('#f-title').textContent='새 여행지 등록';$('#f-btn').firstChild.textContent='등록하기 ';$('#f-cancel').hidden=true}
$('#f-cancel').onclick=resetForm;
draw();

}

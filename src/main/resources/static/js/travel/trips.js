/* =====================================================================
 * trips.js — 여행지 관리 (등록 / 수정 / 삭제)
 *
 *  - 저장소: 서버 로그인이면 DB(travel_spot), 서버 세션이 없으면(체험회원) 이 브라우저(localStorage)
 *  - 수정 중에는 삭제 버튼을 잠그고, 폼은 "수정 완료" 모드라 새 여행지가 등록되지 않음
 *  - 위험도/최근 재난정보는 아직 시연 데이터(REG) 그대로
 * ===================================================================== */
{

const API=document.documentElement.dataset.apiUrl||'/api';       // 서버 API 기본 경로

// ---- 표시용 상수 ----
// 위험 단계 [표시 문구, CSS 클래스]
const LV={safe:['안전','lv-safe'],caution:['주의','lv-caution'],danger:['위험','lv-danger'],unknown:['정보 없음','lv-unknown']};

// 지역별 시연용 위험도/재난정보 (재난 API 연동 전까지 사용)
const REG={'신주쿠구':{lvl:'caution',risk:[['quake','지진','caution','09:12 진도 4 발생, 여진 가능성'],['rain','호우','safe','특보 없음'],['typhoon','태풍','safe','접근 중인 태풍 없음'],['fire','화재','safe','주변 화재 정보 없음']],news:[['quake','caution','지진 정보 · 진도 4','오늘 09:12','신주쿠구 진도 4 · 쓰나미 없음'],['typhoon','safe','강풍 주의보 해제','12.13 07:05','23구 전역 해제']]},
 '다이토구 (아사쿠사)':{lvl:'caution',risk:[['quake','지진','safe','진도 2 이하'],['rain','호우','caution','12.19 오후 많은 비 예보'],['typhoon','태풍','safe','접근 중인 태풍 없음'],['fire','화재','safe','주변 화재 정보 없음']],news:[['rain','caution','호우 주의보 예고','어제 18:40','12.19 오후 시간당 30mm 비 예상']]},
 '시부야구':{lvl:'safe',risk:[['quake','지진','safe','진도 3'],['rain','호우','safe','특보 없음'],['typhoon','태풍','safe','접근 중인 태풍 없음'],['fire','화재','safe','주변 화재 정보 없음']],news:[]},
 '미나토구':{lvl:'safe',risk:[['quake','지진','safe','진도 3'],['rain','호우','safe','특보 없음'],['typhoon','태풍','safe','접근 중인 태풍 없음'],['fire','화재','safe','주변 화재 정보 없음']],news:[]}};
const NO_DATA={lvl:'unknown',risk:[],news:[]};                    // REG에 없는 지역(예: DB에 다른 이름이 저장된 경우)의 기본값

// 등록 가능한 지역: DB에 저장할 region_code와 대표 좌표(대략값)
// ⚠ code는 region 테이블의 도쿄도 코드와 같아야 함 (JIS 코드면 13)
const REGIONS={
  '신주쿠구':{code:'13',lat:35.693800,lng:139.703400},
  '시부야구':{code:'13',lat:35.664000,lng:139.698200},
  '미나토구':{code:'13',lat:35.658100,lng:139.751600},
  '다이토구 (아사쿠사)':{code:'13',lat:35.712600,lng:139.780000}};

// 체험 모드(서버 세션 없음) 기본 데이터와 저장 키
const LOCAL_KEY='jsafe-trips-demo';
const DEMO_SEED=[{id:1,reg:'신주쿠구',s:'2026-12-14',e:'2026-12-18',memo:'호텔 그레이서리 신주쿠'},{id:2,reg:'다이토구 (아사쿠사)',s:'2026-12-19',e:'2026-12-20',memo:'센소지 근처 료칸'}];

// ---- 서버 통신 ----
// Spring Security CSRF를 켠 경우에만 meta 값이 있음 (없으면 빈 객체)
const csrfHeaders=()=>{const t=document.querySelector('meta[name="_csrf"]')?.content,h=document.querySelector('meta[name="_csrf_header"]')?.content;return t&&h?{[h]:t}:{}};
// JSON 요청. 실패하면 HTTP 상태 코드(status)를 담은 오류를 던짐 (401 = 서버 로그인이 아님)
async function http(method,url,body){
  const res=await fetch(url,{method,credentials:'same-origin',
    headers:{...(body?{'Content-Type':'application/json'}:{}),...csrfHeaders()},
    body:body?JSON.stringify(body):undefined});
  if(!res.ok){const e=new Error('HTTP '+res.status);e.status=res.status;throw e}
  return res.status===204?null:res.json();                        // 삭제는 응답 본문이 없음(204)
}
// 서버(DTO) ↔ 화면(여행지 객체) 변환. 화면: {id, reg(지역), s(시작일), e(종료일), memo}
const fromDto=d=>({id:d.id,reg:d.spotName,s:d.startDate,e:d.endDate,memo:d.memo||''});
const toDto=v=>{const r=REGIONS[v.reg];return{spotName:v.reg,regionCode:r.code,lat:r.lat,lng:r.lng,startDate:v.s,endDate:v.e,memo:v.memo||null}};

// ---- 저장소: 서버가 되면 DB, 401이면 로컬(체험 모드) ----
let mode='server';                                                // 'server' | 'local'
let localList=[];                                                 // 체험 모드에서 쓰는 목록
const writeLocal=()=>{try{localStorage.setItem(LOCAL_KEY,JSON.stringify(localList))}catch(e){}};
const store={
  // 목록 불러오기: 서버에 물어보고 로그인 세션이 없으면 체험 모드로 전환
  async list(){
    try{const rows=await http('GET',API+'/me/trips');mode='server';return rows.map(fromDto)}
    catch(e){
      if(e.status!==401)throw e;
      mode='local';
      try{const v=JSON.parse(localStorage.getItem(LOCAL_KEY));localList=Array.isArray(v)?v:DEMO_SEED.map(x=>({...x}))}catch(err){localList=DEMO_SEED.map(x=>({...x}))}
      return localList.slice();
    }
  },
  async add(v){
    if(mode==='server')return fromDto(await http('POST',API+'/me/trips',toDto(v)));
    const t={id:Math.max(0,...localList.map(x=>x.id))+1,...v};localList.push(t);writeLocal();return t;
  },
  async update(id,v){
    if(mode==='server')return fromDto(await http('PUT',API+'/me/trips/'+id,toDto(v)));
    const t={id,...v};localList=localList.map(x=>x.id===id?t:x);writeLocal();return t;
  },
  async remove(id){
    if(mode==='server'){await http('DELETE',API+'/me/trips/'+id);return}
    localList=localList.filter(x=>x.id!==id);writeLocal();
  }};

// ---- 상태 ----
let T=[],            // 내 여행지 목록
    cur=null,        // 지금 선택해서 보고 있는 여행지 id
    editing=null,    // 수정 중인 여행지 id (null이면 새로 등록하는 상태)
    busy=false;      // 저장 요청 중 (중복 클릭 방지)
const fmt=d=>d?d.slice(5).replace('-','.'):'';                    // 2026-12-14 → 12.14

// ---- 화면 그리기 ----
function draw(){
  const lock=editing!==null;                                      // 수정 중이면 삭제 버튼을 잠금
  $('#tcards').innerHTML=T.map(t=>{const R=REG[t.reg]||NO_DATA;
    return `<div class="tcard ${t.id==cur?'on':''} ${t.id===editing?'editing':''}" data-id="${t.id}" tabindex="0"><span class="ti">${esc(t.reg[0])}</span><div><b>${esc(t.reg)}</b><small>${fmt(t.s)} – ${fmt(t.e)}${t.memo?' · '+esc(t.memo):''}</small></div><div class="tact"><span class="lvl-badge ${LV[R.lvl][1]}">${LV[R.lvl][0]}</span><button data-edit="${t.id}">수정</button><button class="del" data-del="${t.id}" ${lock?'disabled title="수정 중에는 삭제할 수 없어요"':''}>삭제</button></div></div>`}).join('')
    ||'<p class="note">등록한 여행지가 없어요. 아래에서 추가하세요.</p>';
  if(mode==='local')$('#tcards').insertAdjacentHTML('beforeend','<p class="note">체험 모드에서는 이 브라우저에만 저장돼요.</p>');

  const t=T.find(x=>x.id==cur),b=$('#tr-lvl');
  if(!t){                                                         // 선택한 여행지가 없을 때
    $('#tr-name').textContent='여행지를 선택하세요';$('#tr-date').textContent='';
    b.textContent='';b.style.display='none';                      // 빈 단계 뱃지는 숨김
    $('#risk-list').innerHTML='';$('#timeline').innerHTML='';return}
  const R=REG[t.reg]||NO_DATA;
  $('#tr-name').textContent=t.reg;$('#tr-date').textContent=`${fmt(t.s)} – ${fmt(t.e)}`;
  b.style.display='';b.textContent=LV[R.lvl][0];b.className='lvl-badge '+LV[R.lvl][1];
  // 재난 종류별 위험도 (JSafeDisasters.types 순서대로, 데이터가 없으면 "정보 없음")
  $('#risk-list').innerHTML=JSafeDisasters.types.map(type=>{const r=R.risk.find(r=>r[0]===type.id),lvl=r?LV[r[2]]:['정보 없음','lv-unknown'];return `<li class="${lvl[1]}"><span class="ri">${ic(type.icon)}</span><b>${esc(type.label)}</b><span class="rbar"><i></i></span><em>${lvl[0]}</em><small>${r?esc(r[3]):'API 미연동'}</small></li>`}).join('');
  $('#timeline').innerHTML=R.news.length?R.news.map(n=>`<li class="${LV[n[1]][1]}"><span class="tl-ic">${ic(n[0])}</span><div class="tl-body"><div class="tl-top"><span class="lvl-badge ${LV[n[1]][1]}">${LV[n[1]][0]}</span><b>${n[2]}</b><time>${n[3]}</time></div><p>${n[4]}</p></div></li>`).join(''):'<p class="note">최근 7일 동안 이 지역에 발표된 재난 정보가 없어요.</p>';
}

// ---- 폼 상태 ----
// 수정 모드로 전환: 폼에 값을 채우고 제목/버튼 문구를 바꾸고, 삭제 버튼을 잠금(draw)
function startEdit(t){
  editing=t.id;
  $('#f-reg').value=t.reg;$('#f-s').value=t.s;$('#f-e').value=t.e;$('#f-memo').value=t.memo;
  $('#f-title').textContent='여행지 수정';$('#f-btn').firstChild.textContent='수정 완료 ';$('#f-cancel').hidden=false;
  $('#f-reg').focus();draw();
}
// 등록 모드로 복귀 (등록 완료/수정 완료/취소 후). 호출한 쪽에서 draw()를 이어서 호출
function resetForm(){editing=null;$('#tform').reset();$('#f-title').textContent='새 여행지 등록';$('#f-btn').firstChild.textContent='등록하기 ';$('#f-cancel').hidden=true}
// 저장 중에는 버튼을 눌러도 반응하지 않게 막음
const setBusy=v=>{busy=v;$('#f-btn').disabled=v};
$('#f-cancel').onclick=()=>{resetForm();draw()};                  // 취소: 수정 모드 해제 → 삭제 버튼 다시 활성화

// ---- 카드 클릭: 삭제 / 수정 / 선택 ----
$('#tcards').onclick=async e=>{
  const ed=e.target.closest('[data-edit]'),dl=e.target.closest('[data-del]'),c=e.target.closest('.tcard');
  if(dl){
    if(editing!==null){toast('수정 중에는 삭제할 수 없어요');return}   // 수정 중 삭제 막기
    const t=T.find(x=>x.id==dl.dataset.del);if(!t||busy)return;
    if(!confirm(window.JSafeI18n.ui(`'${t.reg}' 여행지를 삭제할까요?`)))return;
    setBusy(true);
    try{
      await store.remove(t.id);
      T=T.filter(x=>x.id!==t.id);
      if(cur==t.id)cur=T[0]?.id??null;                            // 보던 여행지를 지웠으면 첫 번째로 이동
      draw();toast('여행지를 삭제했어요');
    }catch(err){toast(err.status===404?'이미 삭제됐거나 내 여행지가 아니에요':'삭제하지 못했어요. 잠시 후 다시 시도해 주세요')}
    finally{setBusy(false)}
    return}
  if(ed){const t=T.find(x=>x.id==ed.dataset.edit);if(t)startEdit(t);return}
  if(c){cur=+c.dataset.id;draw()}                                 // 카드를 누르면 그 여행지의 위험도를 보여 줌
};

// ---- 폼 제출: 수정 중이면 수정만, 아니면 새로 등록 ----
$('#tform').onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const v={reg:$('#f-reg').value,s:$('#f-s').value,e:$('#f-e').value,memo:$('#f-memo').value.trim()};
  if(!REGIONS[v.reg]){toast('지원하지 않는 지역이에요');return}
  if(v.e<v.s){toast('종료일이 시작일보다 빨라요');return}          // ISO 날짜 문자열은 그대로 비교해도 순서가 맞음
  setBusy(true);
  try{
    if(editing!==null){                                           // 수정 모드: 새 여행지를 만들지 않고 기존 것만 갱신
      const saved=await store.update(editing,v);
      T=T.map(x=>x.id===editing?saved:x);cur=saved.id;toast('여행지를 수정했어요');
    }else{                                                        // 등록 모드
      const saved=await store.add(v);
      T.push(saved);cur=saved.id;toast('여행지를 등록했어요');
    }
    resetForm();draw();
  }catch(err){
    toast(err.status===401?'로그인이 필요해요':err.status===404?'수정할 여행지를 찾을 수 없어요':'저장하지 못했어요. 입력값을 확인하고 다시 시도해 주세요');
  }finally{setBusy(false)}
};

// ---- 시작: 목록 불러오기 ----
(async()=>{
  $('#tcards').innerHTML='<p class="note">불러오는 중…</p>';
  try{T=await store.list()}catch(e){T=[];toast('여행지를 불러오지 못했어요')}
  cur=T[0]?.id??null;draw();
})();

}
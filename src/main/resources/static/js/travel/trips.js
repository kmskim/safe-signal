/* =====================================================================
 * trips.js — 여행지 관리 (등록 / 수정 / 삭제)
 *
 *  - 지역 목록: GET /api/regions (region 테이블의 region_code, name_ko)
 *  - 저장소: 서버 로그인이면 DB(travel_spot), 서버 세션이 없으면(체험회원) 이 브라우저(localStorage)
 *  - 서버에는 region_code만 보내고, 지역명(name_ko)은 서버가 region 테이블에서 찾음
 *  - 수정 중에는 삭제 버튼을 잠그고, 폼은 "수정 완료" 모드라 새 여행지가 등록되지 않음
 *  - 위험도/최근 재난정보는 아직 시연 데이터(REG)
 * ===================================================================== */
{

const API=document.documentElement.dataset.apiUrl||'/api';       // 서버 API 기본 경로

// ---- 표시용 상수 ----
// 위험 단계 [표시 문구, CSS 클래스]
const LV={safe:['안전','lv-safe'],caution:['주의','lv-caution'],danger:['위험','lv-danger'],unknown:['정보 없음','lv-unknown']};

// 체험 모드(서버 세션 없음) 저장 키
const LOCAL_KEY='jsafe-trips-demo';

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

// ---- 지역 목록 (region 테이블) ----
let regions=[];                                                   // [{code, nameKo}]
// 지역 코드를 기준으로 지역 이름을 가져온다.
const nameOf = code =>
    regions.find(r => String(r.code) === String(code))
        ?.nameKo ?? code;
// 지역 목록을 불러와 드롭다운(value=region_code, 글자=name_ko)을 채움
async function loadRegions() {
    // 서버에서 지역 목록 조회
    const data = await http('GET', API + '/regions');
    // 실제 서버 응답 확인
    console.table(data);
    // 서버의 변수명을 프론트엔드에서 사용하는 형태로 통일
    regions = data.map(r => ({
        code: String(
            r.code ?? r.regionCode ?? r.region_code ?? ''
        ).trim(),
        nameKo: r.nameKo ?? r.name_ko ?? ''
    }));
    // 잘못된 지역 코드가 있는지 확인
    if (regions.some(r => r.code.length !== 2)) {
        console.error('[TRIP] 잘못된 지역 코드:', regions);
        throw new Error('지역 코드 형식 오류');
    }
    // 지역 선택 드롭다운 생성
    $('#f-reg').innerHTML = regions.map(r => `
        <option value="${esc(r.code)}">
            ${esc(r.nameKo)}
        </option>
    `).join('');
}

// 서버 DTO를 화면 표시용 여행지 객체로 변환
const fromDto = d => ({
    id: d.id,
    code: String(d.regionCode),
    // 서버 지역명이 없으면 지역 목록에서 조회
    reg: d.regionName || nameOf(d.regionCode),
    s: d.startDate,
    e: d.endDate,
    memo: d.memo || ''
});
// 서버에는 region_code와 날짜/메모만 보냄 (지역명은 서버가 region 테이블에서 찾음)
// 화면의 여행지 객체를 서버에서 사용하는 DTO로 변환
const toDto = v => ({
    // 선택한 지역의 이름을 여행지 이름으로 전달
    spotName: nameOf(v.code),
    // 지역 고유 코드
    regionCode: String(v.code),
    // 위도 및 경도 (현재는 사용하지 않음)
    lat: null,
    lng: null,
    // 여행 시작일 및 종료일
    startDate: v.s,
    endDate: v.e,
    // 메모가 없으면 null로 저장
    memo: v.memo || null
});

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
      try{const v=JSON.parse(localStorage.getItem(LOCAL_KEY));localList=Array.isArray(v)?v:[]}catch(err){localList=[]}
      return localList.slice();
    }
  },
  async add(v){
    if(mode==='server')return fromDto(await http('POST',API+'/me/trips',toDto(v)));
    const t={id:Math.max(0,...localList.map(x=>x.id))+1,code:v.code,reg:nameOf(v.code),s:v.s,e:v.e,memo:v.memo};
    localList.push(t);writeLocal();return t;
  },
  async update(id,v){
    if(mode==='server')return fromDto(await http('PUT',API+'/me/trips/'+id,toDto(v)));
    const t={id,code:v.code,reg:nameOf(v.code),s:v.s,e:v.e,memo:v.memo};
    localList=localList.map(x=>x.id===id?t:x);writeLocal();return t;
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
/* =========================================================
 * 화면 렌더링
========================================================= */

function draw() {
    const lock = editing !== null;
    // 현재 선택한 여행지
    const t = T.find(x => x.id == cur);
    // 선택 지역이 변경되었으면 해당 지역의 재난정보 조회
    if (t) {
        loadRegionDisasters(t.code);
    } else if (regionDisasters.code !== null) {
        loadRegionDisasters(null);
    }

    /* =====================================================
     * 왼쪽 : 내 여행지 목록
    ===================================================== */
    $('#tcards').innerHTML = T.map(t => {
        const badge = disasterBadge(t.code);
        return `
            <div class="tcard
                ${t.id == cur ? 'on' : ''}
                ${t.id === editing ? 'editing' : ''}"
                data-id="${t.id}"
                tabindex="0">
                <span class="ti">
                    ${esc((t.reg || '?')[0])}
                </span>
                <div>
                    <b>${esc(t.reg)}</b>
                    <small>
                        ${fmt(t.s)} – ${fmt(t.e)}
                        ${t.memo ? ' · ' + esc(t.memo) : ''}
                    </small>
                </div>
                <div class="tact">
                    <span class="lvl-badge ${badge[1]}">
                        ${esc(badge[0])}
                    </span>
                    <button data-edit="${t.id}">
                        수정
                    </button>
                    <button
                        class="del"
                        data-del="${t.id}"
                        ${lock ? 'disabled' : ''}
                    >
                        삭제
                    </button>
                </div>
            </div>
        `;
    }).join('') || `
        <p class="note">
            등록한 여행지가 없어요.
            아래에서 추가하세요.
        </p>
    `;
    // 체험회원 안내
    if (mode === 'local') {
        $('#tcards').insertAdjacentHTML(
            'beforeend',
            '<p class="note">체험 모드에서는 이 브라우저에만 저장돼요.</p>'
        );
    }
    /* =====================================================
     * 선택한 여행지가 없는 경우
    ===================================================== */
    const b = $('#tr-lvl');
    if (!t) {
        $('#tr-name').textContent = '여행지를 선택하세요';
        $('#tr-date').textContent = '';
        b.textContent = '';
        b.style.display = 'none';
        $('#risk-list').innerHTML = '';
        $('#timeline').innerHTML = '';
        return;
    }
    /* =====================================================
     * 오른쪽 상단 : 선택 여행지 정보
    ===================================================== */
    $('#tr-name').textContent = t.reg;
    $('#tr-date').textContent =
        `${fmt(t.s)} – ${fmt(t.e)}`;
    const badge = disasterBadge(t.code);
    b.style.display = '';
    b.textContent = badge[0];
    b.className = 'lvl-badge ' + badge[1];
    /* =====================================================
     * 재난정보 로딩 상태 처리
    ===================================================== */
    if (regionDisasters.status === 'loading') {
        $('#risk-list').innerHTML = `
            <li class="note">
                지역 재난정보를 불러오는 중…
            </li>
        `;
        $('#timeline').innerHTML = `
            <li class="note">
                최근 재난정보를 불러오는 중…
            </li>
        `;
        return;
    }
    if (regionDisasters.status === 'error') {
        $('#risk-list').innerHTML = `
            <li class="note">
                재난정보를 불러오지 못했어요.
                여행지를 다시 선택해 주세요.
            </li>
        `;
        $('#timeline').innerHTML = `
            <li class="note">
                최근 재난정보 조회 실패
            </li>
        `;
        return;
    }
    /* =====================================================
     * 오른쪽 상단 : 발효 중인 재난 종류별 위험도
    ===================================================== */
    // 동일한 재난 종류를 하나의 그룹으로 묶는다.
    const groups = new Map();
    regionDisasters.active.forEach(d => {
        const code = String(
            d.disasterType ?? ''
        ).toUpperCase();
        if (!groups.has(code)) {
            groups.set(code, []);
        }
        groups.get(code).push(d);
    });
    $('#risk-list').innerHTML =
        [...groups.entries()].map(([code, disasters]) => {
            const type = disasterType(code);
            // 해당 재난 종류의 지역 위험도
            const levels = disasters.map(d =>
                severityInfo(d.severity)
            );
            // 중복 위험도 문구 제거
            const labels = [
                ...new Set(levels.map(x => x[0]))
            ];
            const levelText = labels.join(' · ');
            // 위험도가 서로 다르면 임의로 최고 등급을 정하지 않고
            // 실제 조회된 위험도들을 함께 표시한다.
            const cssClass = labels.length === 1
                ? levels[0][1]
                : 'lv-unknown';
            return `
                <li class="${cssClass}">
                    <span class="ri">
                        ${ic(type.icon)}
                    </span>
                    <b>${esc(type.name)}</b>
                    <span class="rbar">
                        <i></i>
                    </span>
                    <em>${esc(levelText)}</em>
                    <small>
                        발효 기록 ${disasters.length}건
                    </small>
                </li>
            `;
        }).join('') || `
            <li class="note">
                이 지역에 발효 중으로 등록된
                재난정보가 없어요.
            </li>
        `;
    /* =====================================================
     * 오른쪽 하단 : 최근 7일 재난정보
    ===================================================== */
    $('#timeline').innerHTML =
        regionDisasters.recent.map(d => {
            // 재난 코드 및 한국어 이름
            const code = String(
                d.disasterType ?? ''
            ).toUpperCase();
            const type = disasterType(code);
            // 해당 지역의 실제 위험도
            const level = severityInfo(d.severity);
            // 지진 여부 확인
            const isEarthquake =
                code === 'EARTHQUAKE' ||
                code === 'QUAKE';
            // 발표 일시를 우선 표시
            const date = d.reportedAt ?? d.occurredAt;
            const time = date
                ? String(date)
                    .replace('T', ' ')
                    .slice(0, 16)
                : '';
            // 지역별 raw_level 가져오기
            const rawLevel = String(
                d.rawLevel ?? ''
            ).replace(/^(震度|진도)\s*/, '');
            let description;
            // 지진인 경우 진도 + 위험도 표시
            if (isEarthquake) {
                description =
                    `진도 ${rawLevel || '정보 없음'}` +
                    ` · 위험도: ${level[0]}`;
            } else {
                // 지진 이외 재난은 위험도만 표시
                description = `위험도: ${level[0]}`;
            }
            return `
                <li class="${level[1]}">
                    <span class="tl-ic">
                        ${ic(type.icon)}
                    </span>
                    <div class="tl-body">
                        <div class="tl-top">
                            <span class="lvl-badge ${level[1]}">
                                ${esc(level[0])}
                            </span>
                            <b>
                                ${esc(type.name)} 정보
                            </b>
                            <time>
                                ${esc(time)}
                            </time>
                        </div>
                        <p>
                            ${esc(description)}
                        </p>
                    </div>
                </li>
            `;
        }).join('') || `
            <li class="note">
                최근 7일 동안 등록된
                이 지역의 재난정보가 없어요.
            </li>
        `;
}

// ---- 폼 상태 ----
// 수정 모드로 전환: 폼에 값을 채우고 제목/버튼 문구를 바꾸고, 삭제 버튼을 잠금(draw)
function startEdit(t){
  editing=t.id;
  $('#f-reg').value=t.code;$('#f-s').value=t.s;$('#f-e').value=t.e;$('#f-memo').value=t.memo;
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
    if(!confirm(`'${t.reg}' 여행지를 삭제할까요?`))return;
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
  // 여행지를 선택하면 해당 지역의 재난정보를 새로 조회한다.
  if (c) {
      cur = +c.dataset.id;
      const trip = T.find(x => x.id == cur);
      if (trip) {
          loadRegionDisasters(trip.code, true);
      }
      draw();
  }
};

// ---- 폼 제출: 수정 중이면 수정만, 아니면 새로 등록 ----
$('#tform').onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const v={code:$('#f-reg').value,s:$('#f-s').value,e:$('#f-e').value,memo:$('#f-memo').value.trim()};
  if(!v.code){toast('지역을 선택해 주세요');return}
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
    toast(err.status===401?'로그인이 필요해요':err.status===400?'지원하지 않는 지역이에요':err.status===404?'수정할 여행지를 찾을 수 없어요':'저장하지 못했어요. 입력값을 확인하고 다시 시도해 주세요');
  }finally{setBusy(false)}
};

// ---- 시작: 지역 목록 → 내 여행지 목록 순서로 불러오기 ----
(async()=>{
  $('#tcards').innerHTML='<p class="note">불러오는 중…</p>';
  try{await loadRegions()}
  catch(e){                                                       // 지역을 못 불러오면 등록할 수 없으므로 폼을 잠금
    $('#f-reg').innerHTML='<option value="">지역을 불러오지 못했어요</option>';$('#f-btn').disabled=true;
    toast('지역 목록을 불러오지 못했어요');
  }
  try{T=await store.list()}catch(e){T=[];toast('여행지를 불러오지 못했어요')}
  cur=T[0]?.id??null;draw();
})();

/* =========================================================
 * 실제 지역별 재난정보 관리
 * ========================================================= */

// DB 재난 유형 → 화면 표시 이름 및 아이콘
const DISASTER_TYPES = {

    EARTHQUAKE:  { name: '지진', icon: 'quake' },
    QUAKE:       { name: '지진', icon: 'quake' },
    TSUNAMI:     { name: '쓰나미', icon: 'alert' },

    HEAVY_RAIN:  { name: '호우', icon: 'rain' },
    LANDSLIDE:   { name: '토사재해', icon: 'alert' },
    STORM_SURGE: { name: '고조(高潮)', icon: 'alert' },
    STORM:       { name: '폭풍·강풍', icon: 'typhoon' },
    HEAVY_SNOW:  { name: '폭설', icon: 'alert' },
    WAVE:        { name: '파랑', icon: 'alert' },

    TYPHOON:     { name: '태풍', icon: 'typhoon' },
    FIRE:        { name: '화재', icon: 'fire' },
    HEATSTROKE:  { name: '열사병', icon: 'alert' }
};


// 재난 유형 정보 반환
function disasterType(code) {

    const key = String(code ?? '').toUpperCase();

    return DISASTER_TYPES[key] ?? {
        name: key || '기타 재난',
        icon: 'alert'
    };
}


// DB 위험도를 화면 표시 문구와 CSS 클래스로 변환
function severityInfo(severity) {

    const raw = String(severity ?? '').trim();

    const key = raw.toUpperCase();

    // 의미가 명확한 값만 기존 위험도 스타일에 연결
    const map = {
        SAFE: 'safe',
        CAUTION: 'caution',
        DANGER: 'danger',

        '안전': 'safe',
        '주의': 'caution',
        '위험': 'danger'
    };

    const level = map[key];

    if (level) {
        return LV[level];
    }

    // DB 위험도 기준을 확인하지 못한 값은
    // 임의로 안전·주의·위험으로 판단하지 않고 원문을 표시
    return [
        raw || '정보 없음',
        'lv-unknown'
    ];
}


// 재난정보 조회 상태
let regionDisasters = {

    code: null,

    status: 'idle',

    active: [],

    recent: []
};


// 이전 지역의 응답이 나중에 도착해서
// 현재 선택한 여행지 정보를 덮어쓰는 것을 방지
let disasterRequestSeq = 0;


/* =========================================================
 * 지역별 재난정보 서버 조회
========================================================= */

async function loadRegionDisasters(code, force = false) {

    // 여행지를 선택하지 않은 경우 초기화
    if (!code) {

        disasterRequestSeq++;

        regionDisasters = {
            code: null,
            status: 'idle',
            active: [],
            recent: []
        };

        return;
    }

    code = String(code);

    // 같은 지역을 그리는 과정에서 반복 요청 방지
    if (!force && regionDisasters.code === code) {
        return;
    }

    const requestId = ++disasterRequestSeq;

    // 이전 지역의 재난정보를 제거한다.
    regionDisasters = {

        code,

        status: 'loading',

        active: [],

        recent: []
    };

    try {

        // 기존 TripApiController에 추가한 API 호출
        const data = await http(
            'GET',
            API + '/me/trips/regions/'
                + encodeURIComponent(code)
                + '/disasters'
        );

        // 이미 다른 여행지를 선택했다면 응답 무시
        if (requestId !== disasterRequestSeq) {
            return;
        }

        regionDisasters = {

            code,

            status: 'ready',

            active: Array.isArray(data.active)
                ? data.active
                : [],

            recent: Array.isArray(data.recent)
                ? data.recent
                : []
        };

        // 재난정보를 받아온 후 화면 갱신
        draw();

    } catch (error) {

        if (requestId !== disasterRequestSeq) {
            return;
        }

        console.error('[TRIP] 재난정보 조회 실패:', error);

        regionDisasters = {

            code,

            status: 'error',

            active: [],

            recent: []
        };

        draw();
    }
}


// 여행지 카드와 상단 배지 표시 문구
function disasterBadge(code) {

    if (regionDisasters.code !== String(code)) {
        return ['미조회', 'lv-unknown'];
    }

    if (regionDisasters.status === 'loading') {
        return ['조회 중', 'lv-unknown'];
    }

    if (regionDisasters.status === 'error') {
        return ['조회 실패', 'lv-unknown'];
    }

    if (regionDisasters.active.length === 0) {
        return ['발효 기록 없음', 'lv-unknown'];
    }

    return [
        `발효 ${regionDisasters.active.length}건`,
        'lv-unknown'
    ];
}
}
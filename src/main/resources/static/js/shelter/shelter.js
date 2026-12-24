/* =========================================================
 * 1. 모듈 가져오기 (Import)
 * ========================================================= */

// 상태 관리 및 대피소 데이터 조회
import {
  getState,
  setState,
  subscribe,
  selected,
  findShelter
} from './state.js';

// 서버 API 호출
import {
  fetchInBounds,
  searchShelters,
  fetchDetail,
  fetchRoute
} from './api.js';

// 두 좌표 사이의 직선 거리 계산
import { haversine } from './geo.js';

// 지도 조회에 필요한 최소 확대 레벨, 경로 조회 거리 제한
import { MIN_ZOOM_FETCH, NEAR_M } from './constants.js';

// 대피소 즐겨찾기 관리
import { loadFavs, toggleFav } from './favorites.js';

// 연속적인 이벤트 실행을 지연시키는 유틸리티
import { debounce } from './util.js';

// 화면 렌더링
import { renderList } from './list-view.js';
import { renderDetail } from './detail-view.js';

// 장소 검색 기능
import { initPlaceSearch } from './place-search.js';

// 지도 관련 기능
import {
  initMap,
  renderMap,
  getBounds,
  getZoom,
  getCenter,
  showPlace,
  flyToMe
} from './map-view.js';


/* =========================================================
 * 2. 토스트 메시지
 * ========================================================= */

let tt;

// 사용자에게 작업 결과 또는 오류 메시지를 잠시 표시한다.
const toast = message => {

  const t = $('#toast');

  // 토스트 요소가 존재하지 않으면 실행하지 않는다.
  if (!t) return;

  // textContent를 사용하여 HTML 삽입을 방지한다.
  t.textContent = message;

  // CSS 클래스를 추가하여 토스트를 표시한다.
  t.classList.add('on');

  // 기존 타이머가 실행 중이라면 취소한다.
  clearTimeout(tt);

  // 1.6초 후 토스트를 숨긴다.
  tt = setTimeout(() => {
    t.classList.remove('on');
  }, 1600);
};


/* =========================================================
 * 3. 비동기 요청 관리
 * ========================================================= */

// 요청 종류별 AbortController를 저장한다.
//
// bounds : 지도 범위 대피소 조회
// search : 대피소 이름 검색
// detail : 대피소 상세 정보 조회
// route  : 대피소 이동 경로 조회

const ctl = {};

// 이전 요청을 취소하고 새로운 요청의 signal을 반환한다.
const signal = key => {

  // 동일한 종류의 이전 요청이 있으면 취소한다.
  ctl[key]?.abort();

  // 새로운 AbortController를 생성한다.
  ctl[key] = new AbortController();

  return ctl[key].signal;
};

// 특정 종류의 요청을 취소한다.
const abortRequest = key => {
  ctl[key]?.abort();
};

// 오류가 요청 취소에 의해 발생했는지 확인한다.
const isAbort = error => {
  return error?.name === 'AbortError';
};


/* =========================================================
 * 4. 가장 가까운 대피소 계산
 * ========================================================= */

// 현재 사용자 위치를 기준으로
// 전달받은 대피소 목록에서 가장 가까운 대피소를 찾는다.
const nearest = list => {

  const { me } = getState();

  // 대피소 목록이 비어 있으면 null 반환
  if (!list || list.length === 0) {
    return null;
  }

  // 각 대피소와 현재 위치 사이의 거리를 비교한다.
  return list.reduce((best, current) => {

    const bestDistance = haversine(me, best);
    const currentDistance = haversine(me, current);

    return currentDistance < bestDistance
      ? current
      : best;

  });
};


/* =========================================================
 * 5. 지도 범위 내 대피소 조회
 * ========================================================= */

// 지도가 이동하거나 확대·축소되면 실행된다.
//
// 지도 이동 이벤트가 짧은 시간 내에 반복적으로 발생할 수
// 있으므로 debounce를 사용하여 서버 요청 횟수를 줄인다.

const loadBounds = debounce(async () => {
  // 실제 이름 검색 중인 경우에만 지도 범위 조회를 제한한다.
  if (getState().query?.trim()) {
    return;
  }
  const zoom = getZoom();
  console.log('[SHELTER] 현재 지도 확대 레벨:', zoom);
  // 지도가 너무 축소되어 있으면 조회하지 않는다.
  if (zoom < MIN_ZOOM_FETCH) {
    abortRequest('bounds');
    setState({
      shelters: [],
      tooFar: true
    });
    console.log('[SHELTER] 지도 확대 필요');
    return;
  }
  const requestSignal = signal('bounds');
  try {
    // 현재 지도 화면의 좌표 범위를 가져온다.
    const bounds = getBounds();
    console.log('[SHELTER] 조회 범위:', bounds);
    // 서버에서 현재 지도 범위의 대피소를 조회한다.
    const list = await fetchInBounds(
      bounds,
      requestSignal
    );
    // 이전 요청이 취소되었다면 응답을 반영하지 않는다.
    if (requestSignal.aborted || getState().query) {
      return;
    }
    console.log('[SHELTER] 조회된 대피소:', list.length);
    // 지도 및 목록 화면 갱신
    setState({
      shelters: list,
      results: null,
      tooFar: false
    });
    // 현재 선택된 대피소 확인
    const currentId = getState().selId;
    // 기존 대피소가 현재 조회 범위에 존재하는지 확인
    const exists = list.some(x => x.id === currentId);
    // 기존 선택이 현재 범위에 없다면 초기화한다.
    if (!exists) {
      abortRequest('detail');
      abortRequest('route');
      setState({
        selId: null,
        route: null
      });
      // 새로운 범위에서 가장 가까운 대피소를 선택한다.
      if (list.length > 0) {
        const shelter = nearest(list);
        if (shelter) {
          selectShelter(shelter.id);
        }
      }
    }
  } catch (error) {
    if (!isAbort(error)) {
      console.error('[SHELTER] 범위 조회 실패:', error);
      toast('대피소를 불러오지 못했어요');
    }
  }
}, 400);


/* =========================================================
 * 6. 대피소 선택
 * ========================================================= */

// 지도 마커 또는 대피소 목록에서 대피소를 클릭하면 실행된다.
function selectShelter(id) {

  if (id == null) return;

  // 이전 상세 정보 및 경로 조회 요청을 취소한다.
  abortRequest('detail');
  abortRequest('route');

  // 선택된 대피소 ID를 저장하고 기존 경로를 초기화한다.
  setState({
    selId: id,
    route: null
  });

  // 상세 정보와 이동 경로를 각각 비동기로 조회한다.
  loadDetail(id);
  loadRoute();
}


/* =========================================================
 * 7. 대피소 상세 정보 조회
 * ========================================================= */

async function loadDetail(id) {

  // 이미 조회하여 저장된 상세 정보가 있다면
  // 서버에 다시 요청하지 않는다. (캐싱)
  if (getState().details[id]) {
    return;
  }

  const requestSignal = signal('detail');

  try {

    // 서버에서 대피소 상세 정보를 조회한다.
    const detail = await fetchDetail(
      id,
      requestSignal
    );

    // 취소된 요청의 응답은 반영하지 않는다.
    if (requestSignal.aborted) return;

    // 기존 상세 정보는 유지하면서
    // 새로 조회한 정보를 추가한다.
    setState({
      details: {
        ...getState().details,
        [id]: detail
      }
    });

  } catch (error) {

    if (!isAbort(error)) {

      console.error('대피소 상세 조회 오류:', error);

      toast('상세 정보를 불러오지 못했어요');
    }
  }
}


/* =========================================================
 * 8. 대피소 이동 경로 조회
 * ========================================================= */

async function loadRoute() {

  // 현재 상태와 선택된 대피소 정보를 가져온다.
  const s = getState();
  const sel = selected(s);

  // 선택된 대피소가 없으면 실행하지 않는다.
  if (!sel) return;

  // 설정된 거리보다 멀리 있는 대피소는
  // 실제 이동 경로 조회를 실행하지 않는다.
  if (sel.distanceM > NEAR_M) {
    return;
  }

  const requestSignal = signal('route');

  try {

    // 현재 위치에서 선택된 대피소까지의 경로를 조회한다.
    const r = await fetchRoute(
      s.me,
      sel,
      requestSignal
    );

    // 다른 대피소가 선택되거나 요청이 취소된 경우
    // 이전 경로를 화면에 반영하지 않는다.
    if (
      requestSignal.aborted ||
      getState().selId !== sel.id
    ) {
      return;
    }

    // 경로 정보를 전역 상태에 저장한다.
    setState({
      route: {
        ...r,
        id: sel.id
      }
    });

  } catch (error) {

    if (!isAbort(error)) {

      console.error('이동 경로 조회 오류:', error);

      // 실제 경로 조회에 실패하더라도
      // 화면에는 기존 직선 거리 기반 추정값을 유지한다.
    }
  }
}


/* =========================================================
 * 9. 즐겨찾기 (찜) 등록 및 해제
 * ========================================================= */

async function favToast(id) {

  // 선택된 대피소가 없는 경우 실행하지 않는다.
  if (id == null) return;

  // 토스트 메시지에 표시할 대피소 이름을 가져온다.
  const name = findShelter(getState(), id)?.name ?? '';

  try {

    // 즐겨찾기 상태를 반전시킨다.
    // true  : 즐겨찾기 등록
    // false : 즐겨찾기 해제
    const on = await toggleFav(id);

    toast(
      on
        ? `찜 목록에 추가했어요 · ${name}`
        : `찜을 해제했어요 · ${name}`
    );

  } catch (error) {

    console.error('즐겨찾기 처리 오류:', error);

    toast('찜 처리에 실패했어요. 로그인 상태를 확인해 주세요');
  }
}


/* =========================================================
 * 10. 사용자 현재 위치 조회
 * ========================================================= */

// silent가 true이면 위치 조회 실패 시 알림을 표시하지 않는다.
// 자동 위치 조회에 사용한다.

/* =========================================================
 * 사용자 현재 위치 조회
 * ========================================================= */

function locate() {

  console.log('[LOCATION] 현재 위치 조회 시작');

  // 브라우저의 위치 조회 기능 지원 여부 확인
  if (!navigator.geolocation) {

    toast('현재 위치를 조회할 수 없는 브라우저입니다.');

    return;
  }

  // 위치 정보 조회가 가능한 보안 환경인지 확인
  if (!window.isSecureContext) {

    toast('현재 위치 기능은 HTTPS 또는 localhost에서 사용할 수 있어요.');

    return;
  }

  const button = $('#shelter-locate');

  // 위치 조회 중 중복 클릭 방지
  button.disabled = true;

  navigator.geolocation.getCurrentPosition(

    /* 위치 조회 성공 */
    position => {

      button.disabled = false;

      const me = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };

      console.log('[LOCATION] 현재 위치:', me);

      // 이전 비동기 요청 취소
      abortRequest('bounds');
      abortRequest('search');
      abortRequest('detail');
      abortRequest('route');

      // 이름 검색 입력값 초기화
      $('#sq').value = '';

      // 현재 위치 및 지도 검색 상태 갱신
      setState({
        me,
        meKnown: true,
        query: '',
        results: null,
        selId: null,
        route: null,
        tooFar: false
      });

      // 사용자 위치로 지도 이동
      flyToMe(me);

      // 동일한 위치로 이동하는 경우를 대비한 재조회
      // 실제 지도 이동 완료 시에도 onMoveEnd가 실행된다.
      loadBounds();

      toast('현재 위치를 확인했어요');
    },

    /* 위치 조회 실패 */
    error => {

      button.disabled = false;

      console.error('[LOCATION] 위치 조회 실패:', error);

      switch (error.code) {

        case 1:
          toast('브라우저의 위치 권한을 허용해 주세요');
          break;

        case 2:
          toast('현재 위치를 확인할 수 없어요');
          break;

        case 3:
          toast('위치 조회 시간이 초과되었어요');
          break;

        default:
          toast('현재 위치 조회에 실패했어요');
      }
    },

    /* 위치 조회 옵션 */
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    }

  );
}


/* =========================================================
 * 11. 자동 위치 조회
 * ========================================================= */

// 이미 브라우저에서 위치 권한을 허용한 사용자에 한해서
// 페이지 접속 시 자동으로 현재 위치를 조회한다.
//
// 권한을 허용하지 않은 사용자에게는
// 접속과 동시에 권한 요청 창을 강제로 띄우지 않는다.

//자동위치불러오기 나중에 수정
/*async function autoLocate() {
  if (!navigator.permissions || !navigator.geolocation) {
    return;
  }
  try {
    const permission = await navigator.permissions.query({
      name: 'geolocation'
    });
    if (permission.state === 'granted') {

      locate({
        silent: true
      });
    }
  } catch (error) {
    console.warn('위치 권한 확인 실패:', error);
  }
}*/


/* =========================================================
 * 12. 대피소 이름 검색
 * ========================================================= */

// 입력할 때마다 서버에 요청하지 않도록
// 마지막 입력이 끝난 후 300ms 뒤에 검색한다.

const searchByName = debounce(async q => {

  // 검색어가 변경되었다면 예약된 이전 검색을 실행하지 않는다.
  if (!q || getState().query !== q) {
    return;
  }

  const requestSignal = signal('search');

  try {

    // 현재 지도 중심 좌표를 가져온다.
    const center = getCenter();

    // 대피소 이름과 지도 중심 좌표를 서버로 전달한다.
    const results = await searchShelters(
      q,
      {
        lat: center.lat,
        lng: center.lng
      },
      requestSignal
    );

    // 검색어가 변경되거나 요청이 취소되었다면
    // 이전 검색 결과를 반영하지 않는다.
    if (
      requestSignal.aborted ||
      getState().query !== q
    ) {
      return;
    }

    setState({
      query: q,
      results,
      tooFar: false
    });

  } catch (error) {

    if (!isAbort(error)) {

      console.error('대피소 이름 검색 오류:', error);

      toast('검색에 실패했어요');
    }
  }

}, 300);


/* =========================================================
 * 13. 페이지 초기화
 * ========================================================= */

function init() {

  /* -------------------------------------------------------
   * 지도 초기화
   * ------------------------------------------------------- */

  initMap({

    // 지도 이동 및 확대·축소가 완료되었을 때 실행
    onMoveEnd: loadBounds,

    // 지도 마커를 선택했을 때 실행
    onPick: selectShelter
  });


  /* -------------------------------------------------------
   * 상태 변경 감지
   * ------------------------------------------------------- */

  // 전역 상태가 변경될 때마다 각 화면을 갱신한다.
  subscribe(renderList);
  subscribe(renderDetail);
  subscribe(renderMap);


  /* -------------------------------------------------------
   * 최초 화면 렌더링
   * ------------------------------------------------------- */

  // 현재 위치 상태를 다시 저장하여 최초 렌더링을 실행한다.
  setState({
    me: {
      ...getState().me
    }
  });


  /* -------------------------------------------------------
   * 즐겨찾기 목록 조회
   * ------------------------------------------------------- */

  loadFavs().catch(error => {

    console.error('즐겨찾기 목록 조회 오류:', error);

    toast('찜 목록을 불러오지 못했어요');
  });


  /* -------------------------------------------------------
   * 장소 검색 초기화
   * ------------------------------------------------------- */

  initPlaceSearch({

    // 현재 사용자 위치 반환
    getMe: () => getState().me,

    // 장소 선택 시 지도에 해당 위치 표시
    onPick: showPlace,

    // 토스트 메시지 함수 전달
    toast
  });


  /* -------------------------------------------------------
   * 대피소 유형 필터
   * ------------------------------------------------------- */

  $('#schips').onclick = e => {

    const chip = e.target.closest('.chip');

    if (!chip) return;

    setState({
      filter: chip.dataset.c
    });
  };


  /* -------------------------------------------------------
   * 대피소 목록 클릭
   * ------------------------------------------------------- */

  $('#slist').onclick = e => {

    // 즐겨찾기 버튼이 클릭되었는지 확인한다.
    const fb = e.target.closest('[data-fav]');

    if (fb) {

      // dataset은 문자열이므로 + 연산자로 숫자로 변환한다.
      return favToast(+fb.dataset.fav);
    }

    // 대피소 목록 행이 클릭되었는지 확인한다.
    const row = e.target.closest('.srow');

    if (row) {
      selectShelter(+row.dataset.id);
    }
  };


  /* -------------------------------------------------------
   * 키보드 접근성
   * ------------------------------------------------------- */

  // 마우스뿐만 아니라 Enter 및 Space 키로도
  // 대피소를 선택할 수 있도록 한다.

  $('#slist').onkeydown = e => {

    const row = e.target.closest('.srow');

    if (
      row &&
      e.target === row &&
      (e.key === 'Enter' || e.key === ' ')
    ) {

      // Space 키 입력 시 페이지 스크롤 등을 방지한다.
      e.preventDefault();

      selectShelter(+row.dataset.id);
    }
  };


  /* -------------------------------------------------------
   * 상세 화면 즐겨찾기 버튼
   * ------------------------------------------------------- */

  $('#rfav').onclick = () => {

    favToast(getState().selId);
  };


  /* -------------------------------------------------------
   * 대피소 이름 검색 입력 이벤트
   * ------------------------------------------------------- */

  $('#sq').oninput = e => {

    // 입력값의 앞뒤 공백을 제거한다.
    const q = e.target.value.trim();

    // 이전 검색 요청을 즉시 취소한다.
    abortRequest('search');

    // 검색어가 비어 있으면 지도 범위 조회로 복귀한다.
    if (!q) {

      setState({
        query: '',
        results: null
      });

      loadBounds();

      return;
    }

    // 이름 검색 중에는 지도 범위 조회 요청을 취소한다.
    abortRequest('bounds');

    // 현재 검색어를 상태에 저장한다.
    setState({
      query: q
    });

    // debounce가 적용된 검색 함수를 실행한다.
    searchByName(q);
  };


  /* -------------------------------------------------------
   * 현재 위치 이동 버튼
   * ------------------------------------------------------- */

$('#shelter-locate').addEventListener('click', () => {
  console.log('[EVENT] 현재 위치 버튼 클릭');
  locate();
});

  /* -------------------------------------------------------
   * 외부 지도 길찾기 버튼
   * ------------------------------------------------------- */

  // .go 클래스를 가진 모든 버튼에 이벤트를 등록한다.
  $$('.go').forEach(button => {
    button.onclick = () => {
      const { me } = getState();
      const sel = selected(getState());
      // 선택된 대피소가 없으면 실행하지 않는다.
      if (!sel) return;
      // Google Maps 길찾기 URL 생성
      const url =
        'https://www.google.com/maps/dir/?api=1' +
        `&origin=${me.lat},${me.lng}` +
        `&destination=${sel.lat},${sel.lng}` +
        '&travelmode=walking';

      // 새로운 탭에서 도보 길찾기를 실행한다.
      window.open(
        url,
        '_blank',
        'noopener,noreferrer'
      );
    };
  });


  /* -------------------------------------------------------
   * 최초 대피소 조회 및 자동 위치 조회
   * ------------------------------------------------------- */

  loadBounds();
//autoLocate(); 자동위치
}
/* =========================================================
 * 14. 프로그램 실행
 * ========================================================= */

// HTML 문서의 로딩 상태를 확인한 후 초기화한다.

if (document.readyState === 'loading') {

  document.addEventListener('DOMContentLoaded', init);

} else {

  init();
}
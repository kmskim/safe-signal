/* =========================================================
 * 1. 모듈 가져오기
 * ========================================================= */

// 전역 상태 및 대피소 정보 조회
import {
  getState,
  visibleShelters,
  selected
} from './state.js';

// 대피소 필터, 유형 이름, 마커 개수 제한, 거리 제한
import {
  FILTERS,
  TYPE_LABEL,
  MARKER_LIMIT,
  NEAR_M
} from './constants.js';

// HTML 특수문자 이스케이프 처리
import { esc } from './util.js';

// 거리 형식 변환 및 예상 도보 시간 계산
import {
  fmtKm,
  estWalkMin
} from './geo.js';


/* =========================================================
 * 2. 즐겨찾기 아이콘 생성
 * ========================================================= */

// on === true  : 채워진 하트
// on === false : 비어 있는 하트

const heart = on =>
  `<svg class="i">
    <use href="#${on ? 'heartf' : 'heart'}"/>
  </svg>`;


/* =========================================================
 * 3. 대피소 목록 렌더링
 * ========================================================= */

// 전역 상태가 변경될 때마다 호출되는 함수다.
//
// shelter.js에서 subscribe(renderList)를 등록했으므로
// setState()가 실행되면 변경된 상태를 받아 화면을 갱신한다.

export function renderList(s = getState()) {

  // HTML의 data-images-url 속성에서 이미지 경로를 가져온다.
  const imgBase =
    document.documentElement.dataset.imagesUrl ?? '';

  // 현재 필터 및 검색 조건에 해당하는 대피소 목록을 가져온다.
  const list = visibleShelters(s);


  /* =======================================================
   * 4. 대피소 유형 필터 버튼 생성
   * ======================================================= */

  $('#schips').innerHTML = FILTERS.map(c => {

    // 현재 필터가 즐겨찾기 필터인지 확인한다.
    const fav = c === '찜한 곳';

    // 즐겨찾기 필터라면 하트 아이콘을 생성한다.
    const favIcon = fav
      ? heart(true).replace(
          'class="i"',
          'class="i" style="width:15px;height:15px;color:#FF6B81;vertical-align:-2px"'
        ) + ' '
      : '';

    // 즐겨찾기한 대피소가 있다면 개수를 표시한다.
    const favCount = fav && s.favs.size > 0
      ? `<span class="favcount">${s.favs.size}</span>`
      : '';

    // 현재 선택된 필터의 aria-pressed를 true로 설정한다.
    return `
      <button
        class="chip"
        data-c="${esc(c)}"
        aria-pressed="${c === s.filter}"
      >
        ${favIcon}
        ${esc(c)}
        ${favCount}
      </button>
    `;

  }).join('');


  /* =======================================================
   * 5. 지도 마커 개수 제한 안내
   * ======================================================= */

  // 대피소 개수가 지도 마커 제한을 초과했을 경우
  // 사용자에게 지도 표시 개수를 안내한다.

  const hintHtml = list.length > MARKER_LIMIT
    ? `
      <p style="color:var(--mute);font-size:12px;">
        검색된 대피소 ${list.length.toLocaleString()}개
        · 지도 마커 최대 ${MARKER_LIMIT.toLocaleString()}개
      </p>
    `
    : '';


  /* =======================================================
   * 6. 대피소 목록 HTML 생성
   * ======================================================= */

  const listHtml = list.map(x => {

    // 현재 대피소가 즐겨찾기에 등록되어 있는지 확인한다.
    const f = s.favs.has(x.id);

    // 가까운 대피소에만 예상 도보 시간을 표시한다.
    //
    // distanceM : 미터 단위 거리
    // NEAR_M    : 도보 시간 표시 기준 거리

    const walk = x.distanceM <= NEAR_M
      ? ` · 도보 약 ${estWalkMin(x.distanceM)}분`
      : '';

    // 대피소 유형에 해당하는 이름을 가져온다.
    // 등록되지 않은 유형은 '기타'로 표시한다.
    const typeLabel = TYPE_LABEL[x.type] ?? '기타';

    // 대피소 목록의 개별 HTML 요소를 반환한다.
    return `
      <div
        class="srow"
        role="button"
        tabindex="0"
        data-id="${x.id}"
        aria-current="${x.id === s.selId}"
      >

        <!-- 대피소 대표 이미지 -->
        <img
          src="${esc(imgBase)}t${esc(String(x.imageKey))}.jpg"
          alt=""
          loading="lazy"
        >

        <!-- 대피소 이름 및 거리 정보 -->
        <span style="flex:1;">

          <b>${esc(x.name)}</b>

          <small>
            ${fmtKm(x.distanceM)}km
            ${walk}
            · ${esc(typeLabel)}
          </small>

        </span>

        <!-- 즐겨찾기 버튼 -->
        <button
          class="fav"
          data-fav="${x.id}"
          aria-pressed="${f}"
          aria-label="${esc(x.name)} 찜하기"
        >
          ${heart(f)}
        </button>

      </div>
    `;

  }).join('');


  /* =======================================================
   * 7. 대피소 목록이 비어 있을 때의 안내
   * ======================================================= */

  let emptyMessage;

  // 이름 검색 결과가 없는 경우
  if (s.query) {

    emptyMessage = '검색 결과가 없어요.';

  // 지도 확대 레벨이 너무 낮은 경우
  } else if (s.tooFar) {

    emptyMessage =
      '대피소를 확인하려면 지도를 조금 더 확대해 주세요.';

  // 즐겨찾기 필터에서 결과가 없는 경우
  } else if (s.filter === '찜한 곳') {

    emptyMessage =
      '이 지도 범위에 찜한 대피소가 없어요.';

  // 일반적인 지도 범위 조회 결과가 없는 경우
  } else {

    emptyMessage =
      '이 지도 범위에 대피소가 없어요. 지도를 확대하거나 이동해 보세요.';
  }

  // 목록이 비어 있을 때 표시할 HTML
  const emptyHtml = `
    <p style="color:var(--mute);">
      ${emptyMessage}
    </p>
  `;

  // 마커 개수 안내와 대피소 목록을 화면에 출력한다.
  // listHtml이 비어 있으면 emptyHtml을 대신 출력한다.

  $('#slist').innerHTML =
    hintHtml + (listHtml || emptyHtml);


  /* =======================================================
   * 8. 하단 이동 경로 정보 갱신
   * ======================================================= */

  // 현재 선택된 대피소 정보를 가져온다.
  const sel = selected(s);

  // 하단 경로 텍스트 및 즐겨찾기 버튼 요소
  const rtxt = $('#rtxt');
  const rf = $('#rfav');


  /* -------------------------------------------------------
   * 선택된 대피소가 없는 경우
   * ------------------------------------------------------- */

  if (!sel) {

    rtxt.textContent = '대피소를 선택해 주세요';

    // 선택된 대피소가 없으므로 즐겨찾기 버튼을 비활성화한다.
    rf.innerHTML = heart(false);
    rf.setAttribute('aria-pressed', 'false');
    rf.disabled = true;

    return;
  }

  // 대피소가 선택되면 즐겨찾기 버튼을 활성화한다.
  rf.disabled = false;


  /* -------------------------------------------------------
   * 거리 제한 확인
   * ------------------------------------------------------- */

  // 현재 위치에서 대피소까지의 거리가
  // 설정된 거리 기준보다 먼지 확인한다.

  const far = sel.distanceM > NEAR_M;


  /* -------------------------------------------------------
   * 실제 이동 경로 확인
   * ------------------------------------------------------- */

  // 저장된 경로의 대피소 ID와
  // 현재 선택된 대피소의 ID가 동일한 경우에만 사용한다.
  //
  // 이전에 선택한 대피소의 이동 경로가
  // 다른 대피소에 표시되는 문제를 방지한다.

  const r = s.route?.id === sel.id
    ? s.route
    : null;


  /* -------------------------------------------------------
   * 예상 이동 시간 계산
   * ------------------------------------------------------- */

  let eta;

  // Case 1. 현재 위치로부터 너무 먼 대피소
  if (far) {

    eta =
      `직선 ${fmtKm(sel.distanceM)}km` +
      ` · 현재 위치에서 멀어요`;

  // Case 2. 실제 이동 경로 조회 성공
  } else if (r) {

    // 서버에서 반환한 초 단위 시간을 분으로 변환한다.
    const walkMin = Math.ceil(r.durationSec / 60);

    eta =
      `도보 ${walkMin}분` +
      ` (${fmtKm(r.distanceM)}km)`;

  // Case 3. 실제 경로가 없거나 아직 조회 중인 경우
  } else {

    const walkMin = estWalkMin(sel.distanceM);

    eta =
      `직선 ${fmtKm(sel.distanceM)}km` +
      ` · 약 ${walkMin}분`;
  }


  /* -------------------------------------------------------
   * 현재 위치 확인 여부
   * ------------------------------------------------------- */

  // 사용자의 실제 위치가 확인되지 않았다면
  // 기본 위치를 기준으로 계산한 거리임을 표시한다.

  const locationNotice = s.meKnown
    ? ''
    : ' · 기본 위치 기준';


  /* -------------------------------------------------------
   * 하단 경로 텍스트 출력
   * ------------------------------------------------------- */

  rtxt.innerHTML = `
    <b>${esc(sel.name)}</b>
    · ${eta}${locationNotice}
  `;


  /* =======================================================
   * 9. 하단 즐겨찾기 버튼 갱신
   * ======================================================= */

  // 현재 선택된 대피소의 즐겨찾기 여부를 확인한다.
  const f = s.favs.has(sel.id);

  // 즐겨찾기 여부에 따라 하트 아이콘을 변경한다.
  rf.innerHTML = heart(f);

  // 접근성 속성 갱신
  rf.setAttribute('aria-pressed', String(f));
}
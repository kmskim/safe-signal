export const TYPE_LABEL = {
  SHELTER: '실내',                // 지정 대피소 (학교·회관 등)
  EVACUATION_AREA: '실외',        // 대피 장소 (공원·광장 등)
  TEMPORARY_STAY: '임시대피소',   // 임시 체류 시설
};
export const FILTERS = ['전체', '실내', '실외', '임시대피소', '찜한 곳'];
export const DEFAULT_ME = { lat: 35.6896, lng: 139.7006 };   // 신주쿠
export const MIN_ZOOM_FETCH = 14;   // 이보다 멀리 축소하면 대피소를 조회하지 않음
export const MARKER_LIMIT = 500;    // 서버(MARKER_LIMIT)와 동일하게

export const NEAR_M = 20000;   // 내 위치가 이 거리보다 멀면 도보 시간·경로선을 표시하지 않음
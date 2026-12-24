const STYLE = 'streets-v2';   // 스타일 이름은 여기서만 관리

export function addTiles(map) {
  const key = document.body.dataset.maptilerKey;
  return L.tileLayer(`https://api.maptiler.com/maps/${STYLE}/{z}/{x}/{y}.png?key=${key}`, {
    tileSize: 512, zoomOffset: -1, minZoom: 3, maxZoom: 19,
    attribution: '&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> ' +
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
}
export const haversine = (a, b) => {
  const R = 6371000, rad = d => d * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 +
            Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));   // m (직선거리)
};
export const estWalkMin = m => Math.max(1, Math.ceil(m * 1.3 / 80));   // 근사값
export const fmtKm = m => (m / 1000).toFixed(1);
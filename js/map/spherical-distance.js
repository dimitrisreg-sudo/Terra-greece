export const earthRadius = 6371008.8;
const radians = degrees => degrees * Math.PI / 180;
export function horizontalDistance(start, end) {
  const dLat = radians(end[0] - start[0]);
  const dLon = radians(end[1] - start[1]);
  const hav = Math.sin(dLat / 2) ** 2 + Math.cos(radians(start[0])) * Math.cos(radians(end[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(Math.min(1, Math.max(0, hav))));
}

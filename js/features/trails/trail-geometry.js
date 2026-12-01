const earthRadius = 6371008.8;
const radians = degrees => degrees * Math.PI / 180;
const valid = point => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1])
  && Math.abs(point[0]) <= 90 && Math.abs(point[1]) <= 180;

export function horizontalDistance(start, end) {
  const dLat = radians(end[0] - start[0]);
  const dLon = radians(end[1] - start[1]);
  const hav = Math.sin(dLat / 2) ** 2 + Math.cos(radians(start[0])) * Math.cos(radians(end[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(Math.min(1, Math.max(0, hav))));
}

export function analyzeTrailGeometry(record, { deduplicate = true } = {}) {
  const segments = [];
  const edges = new Set();
  let length = 0;
  let duplicates = 0;
  let incomplete = Boolean(record?.geometryIncomplete || record?.route || !Array.isArray(record?.lines));
  let vertices = 0;
  for (const line of Array.isArray(record?.lines) ? record.lines : []) {
    if (!Array.isArray(line)) {
      incomplete = true;
      continue;
    }
    let previous;
    let segment;
    for (const coordinate of line) {
      if (++vertices > 24000) return { segments: [], length: undefined, duplicates, incomplete: true, limited: true };
      if (!valid(coordinate)) {
        incomplete = true;
        previous = segment = undefined;
        continue;
      }
      const point = [coordinate[0], coordinate[1]];
      if (previous) {
        const a = previous.join(',');
        const b = point.join(',');
        const distance = horizontalDistance(previous, point);
        if (distance > 0) {
          const key = a < b ? a + ';' + b : b + ';' + a;
          if (deduplicate && edges.has(key)) {
            duplicates++;
            segment = undefined;
          } else {
            if (deduplicate) edges.add(key);
            if (!segment) {
              segment = [{ point: previous, distance: length }];
              segments.push(segment);
            }
            length += distance;
            segment.push({ point, distance: length });
          }
        }
      }
      previous = point;
    }
  }
  return { segments, length: segments.length ? length : undefined, duplicates,
    incomplete: incomplete || segments.length > 1, limited: false };
}

const sampleLimit = 100;
export function planTrailSamples(geometry) {
  if (!geometry.length || geometry.segments.length * 2 > sampleLimit) return undefined;
  const countAt = step => geometry.segments.reduce((count, line) =>
    count + Math.ceil((line.at(-1).distance - line[0].distance) / step) + 1, 0);
  let step = 90;
  while (step <= 180 && countAt(step) > sampleLimit) step += 5;
  if (step > 180) return undefined;
  return geometry.segments.map(line => {
    const start = line[0].distance;
    const span = line.at(-1).distance - start;
    const intervals = Math.ceil(span / step);
    let cursor = 1;
    return Array.from({ length: intervals + 1 }, (_, index) => {
      const distance = index === intervals ? line.at(-1).distance : start + span * index / intervals;
      while (line[cursor].distance < distance) cursor++;
      const a = line[cursor - 1];
      const b = line[cursor];
      const ratio = (distance - a.distance) / (b.distance - a.distance);
      const delta = ((b.point[1] - a.point[1] + 540) % 360) - 180;
      return { distance, lat: a.point[0] + (b.point[0] - a.point[0]) * ratio,
        lng: ((a.point[1] + delta * ratio + 540) % 360) - 180 };
    });
  });
}

export const minimumTrailZoom = 13;
export const pathLimit = 160;
export const routeLimit = 40;

export function trailArea(bounds, zoom) {
  if (zoom < minimumTrailZoom) return undefined;
  const raw = [bounds.getSouth(), bounds.getWest(), bounds.getNorth(), bounds.getEast()];
  if (!raw.every(Number.isFinite)) return undefined;
  const bbox = raw.map((value, index) => {
    const round = index < 2 ? Math.floor : Math.ceil;
    return round(value * 10000) / 10000;
  });
  return boundedTrailArea(bbox) ? bbox.join(',') : undefined;
}

export function boundedTrailArea(bbox) {
  if (bbox.length !== 4 || !bbox.every(Number.isFinite)) return false;
  const [south, west, north, east] = bbox;
  const height = north - south;
  const width = east - west;
  return south >= -85 && north <= 85 && west >= -180 && east <= 180 && height > 0 && width > 0
    && height <= .32 && width <= .32 && height * width <= .075;
}

function linesOf(geometry, budget, coverage) {
  if (!Array.isArray(geometry)) {
    coverage.incomplete = true;
    return [];
  }
  const lines = [];
  let line = [];
  for (const point of geometry) {
    if (++budget.points > 24000) return lines;
    if (Number.isFinite(point?.lat) && Number.isFinite(point?.lon) && Math.abs(point.lat) <= 90 && Math.abs(point.lon) <= 180) {
      const previous = line.at(-1);
      if (!previous || previous[0] !== point.lat || previous[1] !== point.lon) line.push([point.lat, point.lon]);
    } else {
      coverage.incomplete = true;
      if (line.length >= 2) lines.push(line);
      line = [];
    }
  }
  if (line.length >= 2) lines.push(line);
  return lines;
}

function osmText(value) {
  return typeof value === 'string' ? value.trim().slice(0, 250) || undefined : undefined;
}

export function normalizeTrails(payload) {
  if (!Array.isArray(payload?.elements) || payload.remark) throw new Error('Incomplete Overpass response');
  const records = [];
  const keys = new Set();
  const budget = { points: 0 };
  const seen = { way: 0, relation: 0 };
  let limited = false;
  for (const entry of payload.elements) {
    const { type, id, tags } = entry ?? {};
    if (!Number.isSafeInteger(id) || id < 1) continue;
    const route = type === 'relation' && tags?.type === 'route' && tags.route === 'hiking';
    const path = type === 'way' && (tags?.highway === 'path'
      || (tags?.highway === 'footway' && (osmText(tags.sac_scale) || tags.hiking === 'yes')));
    if (!route && !path) continue;
    const key = type + '/' + id;
    if (keys.has(key)) continue;
    keys.add(key);
    if (++seen[type] > (route ? routeLimit : pathLimit)) {
      limited = true;
      continue;
    }
    const coverage = { incomplete: false };
    const lines = route
      ? (Array.isArray(entry.members) ? entry.members.slice(0, 500).filter(member => member?.type === 'way')
        .flatMap(member => linesOf(member.geometry, budget, coverage)) : [])
      : linesOf(entry.geometry, budget, coverage);
    if (route && entry.members?.length > 500) limited = true;
    if (budget.points > 24000) {
      limited = true;
      break;
    }
    if (!lines.length) continue;
    records.push({ key, id, type, route, lines, geometryIncomplete: coverage.incomplete, name: osmText(tags.name), ref: osmText(tags.ref),
      mappedType: route ? 'route=hiking' : 'highway=' + tags.highway,
      surface: osmText(tags.surface), classification: osmText(tags.sac_scale),
      markings: osmText(tags['osmc:symbol']) ?? osmText(tags.symbol) });
  }
  return { records, limited };
}

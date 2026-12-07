import { horizontalDistance } from '../trails/trail-geometry.js';

export const maxGpxBytes = 2 * 1024 * 1024;
export const maxRoutePoints = 10000;
export const maxRouteSegments = 100;
export const maxRouteLength = 1000000;

export function cleanName(value) {
  return Array.from(String(value ?? '')).filter(char => {
    const code = char.codePointAt(0);
    return code === 9 || code === 10 || code === 13 || (code >= 32 && code <= 0xd7ff)
      || (code >= 0xe000 && code <= 0xfffd) || code > 0xffff;
  }).slice(0, 120).join('').trim();
}

export function validPosition(point) {
  return Number.isFinite(point?.lat) && Number.isFinite(point?.lon)
    && Math.abs(point.lat) <= 90 && Math.abs(point.lon) <= 180;
}

export function decimal(value) {
  return typeof value === 'string' && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim()) ? Number(value) : NaN;
}

export function routeLength(segments) {
  let total = 0;
  for (const segment of segments) {
    for (let i = 1; i < segment.length; i++) {
      const a = segment[i - 1];
      const b = segment[i];
      total += horizontalDistance([a.lat, a.lon], [b.lat, b.lon]);
    }
  }
  return total;
}

export function validateRouteModel(model) {
  if (!['manual', 'gpx', 'gis'].includes(model?.source) || !Array.isArray(model.groups)
    || model.groups.length < 1 || model.groups.length > maxRouteSegments) throw new Error('Μη υποστηριζόμενη δομή διαδρομής.');
  let count = 0;
  let segments = 0;
  let length = 0;
  for (const group of model.groups) {
    if (!['track', 'route'].includes(group.type) || !Array.isArray(group.segments) || !group.segments.length
      || (group.type === 'route' && group.segments.length !== 1)) throw new Error('Μη υποστηριζόμενη δομή τμημάτων.');
    segments += group.segments.length;
    if (segments > maxRouteSegments) throw new Error('Υπέρβαση ορίου 100 τμημάτων.');
    for (const part of group.segments) {
      if (!Array.isArray(part) || (model.source !== 'manual' && !part.length)) throw new Error('Κενό ή άκυρο τμήμα.');
      count += part.length;
      if (count > maxRoutePoints) throw new Error('Υπέρβαση ορίου 10.000 σημείων.');
      if (!part.every(validPosition)) throw new Error('Συντεταγμένες εκτός των ορίων WGS84.');
    }
    length += routeLength(group.segments);
    if (length > maxRouteLength) throw new Error('Υπέρβαση ορίου συνολικού μήκους 1.000 km.');
  }
  return { count, segments, length };
}

export function emptyManualRoute() {
  return { source: 'manual', groups: [{ type: 'route', name: '', segments: [[]] }] };
}

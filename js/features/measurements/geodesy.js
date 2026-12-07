import { earthRadius, horizontalDistance } from '../../map/spherical-distance.js';

export const maxVertices = 250;
export const mercatorLimit = 85.0511287798;
const rad = Math.PI / 180;
const near = 1e-10;
const degenerate = 'Το πολύγωνο είναι εκφυλισμένο ή αριθμητικά ασαφές.';
const topology = 'Το περίγραμμα τέμνεται, εφάπτεται ή επικαλύπτεται.';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = v => Math.hypot(...v);
const unit = v => v.map(x => x / norm(v));
const angle = (a, b) => Math.atan2(norm(cross(a, b)), dot(a, b));

export function validatePoint(point) {
  if (!Number.isFinite(point?.lat) || Math.abs(point.lat) > 90
    || !Number.isFinite(point?.lon) || Math.abs(point.lon) > 180) {
    throw new Error('Δώσε πλάτος από −90 έως 90 και μήκος από −180 έως 180.');
  }
}

function vector({ lat, lon }) {
  const phi = lat * rad;
  const lambda = lon * rad;
  return [Math.cos(phi) * Math.cos(lambda), Math.cos(phi) * Math.sin(lambda), Math.sin(phi)];
}

function edgesOf(points, close) {
  if (!Array.isArray(points) || points.length > maxVertices) throw new Error('Μη έγκυρο πλήθος κορυφών.');
  points.forEach(validatePoint);
  const vectors = points.map(vector);
  const count = close ? points.length : Math.max(0, points.length - 1);
  let length = 0;
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % points.length;
    const arc = angle(vectors[i], vectors[j]);
    if (arc <= near) throw new Error('Διαδοχικές κορυφές συμπίπτουν ή είναι υπερβολικά κοντά.');
    if (Math.PI - arc <= near) throw new Error('Αντιποδικά σημεία δεν ορίζουν μοναδική γεωδαιτική ακμή.');
    length += horizontalDistance([points[i].lat, points[i].lon], [points[j].lat, points[j].lon]);
  }
  return { length, vectors };
}

export function measureDistance(points) {
  const { length } = edgesOf(points, false);
  return points.length < 2 ? undefined : length;
}

function orientation(a, b, p) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const signedDistance = (dx * (p[1] - a[1]) - dy * (p[0] - a[0])) / Math.hypot(dx, dy);
  return Math.abs(signedDistance) <= near ? 0 : Math.sign(signedDistance);
}

function onSegment(a, b, p) {
  return [0, 1].every(i => p[i] >= Math.min(a[i], b[i]) - near && p[i] <= Math.max(a[i], b[i]) + near);
}

function intersects(a, b, c, d) {
  const [u, v, w, x] = [orientation(a, b, c), orientation(a, b, d), orientation(c, d, a), orientation(c, d, b)];
  return (u * v < 0 && w * x < 0) || (!u && onSegment(a, b, c)) || (!v && onSegment(a, b, d))
    || (!w && onSegment(c, d, a)) || (!x && onSegment(c, d, b));
}

export function measurePolygon(points) {
  const { length, vectors } = edgesOf(points, points.length >= 3);
  if (points.length < 3) return undefined;
  const sum = vectors.reduce((acc, v) => acc.map((x, i) => x + v[i]), [0, 0, 0]);
  const center = unit(sum);
  if (norm(sum) <= near || vectors.some(v => dot(v, center) <= 1e-6)) {
    throw new Error('Το περίγραμμα δεν χωρά στο υποστηριζόμενο τοπικό ημισφαίριο.');
  }
  // The gnomonic chart maps minor great-circle arcs to straight segments.
  const east = unit(cross(Math.abs(center[2]) > .9 ? [1, 0, 0] : [0, 0, 1], center));
  const north = cross(center, east);
  const projected = vectors.map(v => [dot(v, east) / dot(v, center), dot(v, north) / dot(v, center)]);
  let steradians = 0;
  for (let i = 0; i < projected.length; i++) {
    const next = (i + 1) % projected.length;
    const previous = (i + projected.length - 1) % projected.length;
    const [a, b, c] = [projected[previous], projected[i], projected[next]];
    if (!orientation(a, b, c)) throw new Error(degenerate);
    for (let j = i + 2; j < projected.length; j++) {
      if (i === 0 && j === projected.length - 1) continue;
      if (intersects(b, c, projected[j], projected[(j + 1) % projected.length])) throw new Error(topology);
    }
    const [v, w] = [vectors[i], vectors[next]];
    // Evaluate the determinant in the tangent basis to avoid cancellation for small polygons.
    const det = (b[0] * c[1] - b[1] * c[0]) * dot(center, v) * dot(center, w);
    steradians += 2 * Math.atan2(det, 1 + dot(center, v) + dot(v, w) + dot(w, center));
  }
  if (Math.abs(steradians) < 1e-16) throw new Error(degenerate);
  return { perimeter: length, area: Math.abs(steradians) * earthRadius ** 2 };
}

export function displayPath(points, close, referenceLongitude) {
  if (!points.length) return [];
  let previous = referenceLongitude;
  const path = [];
  function append(lat, lon) {
    if (Math.abs(lat) > mercatorLimit) return false;
    previous = lon + 360 * Math.round((previous - lon) / 360);
    path.push([lat, previous]);
    return true;
  }
  if (!append(points[0].lat, points[0].lon)) return [];
  for (let i = 1; i < points.length + Number(close); i++) {
    const a = vector(points[i - 1]);
    const point = points[i % points.length];
    const b = vector(point);
    const arc = angle(a, b);
    if (Math.PI - arc <= near) return [];
    const steps = Math.max(1, Math.ceil(arc / rad));
    for (let j = 1; j < steps; j++) {
      const t = j / steps;
      const p = a.map((value, k) => value * Math.sin((1 - t) * arc) + b[k] * Math.sin(t * arc));
      if (!append(Math.atan2(p[2], Math.hypot(p[0], p[1])) / rad, Math.atan2(p[1], p[0]) / rad)) return [];
    }
    if (!append(point.lat, point.lon)) return [];
  }
  if (close && Math.abs(path[0][1] - previous) > near) return [];
  return path;
}

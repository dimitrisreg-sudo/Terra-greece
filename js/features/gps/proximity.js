import { validPosition } from '../routes/route-model.js';

const radius = 6371008.8;
const corridor = 25;
const maxUsefulAccuracy = 75;
const radians = Math.PI / 180;
const vector = ({ lat, lon }) => {
  const phi = lat * radians;
  const lambda = lon * radians;
  return [Math.cos(phi) * Math.cos(lambda), Math.cos(phi) * Math.sin(lambda), Math.sin(phi)];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = v => Math.hypot(...v);
const angle = (a, b) => Math.atan2(norm(cross(a, b)), dot(a, b));

export function routeEdges(segments = []) {
  const edges = [];
  for (const segment of segments) {
    let a;
    for (const point of segment) {
      if (!validPosition(point)) {
        a = undefined;
        continue;
      }
      const b = vector(point);
      if (a) {
        const axis = cross(a, b);
        const length = norm(axis);
        if (length > 1e-12 && dot(a, b) > -1 + 1e-12) edges.push({ a, b, normal: axis.map(value => value / length) });
      }
      a = b;
    }
  }
  return edges;
}

function segmentAngle(p, { a, b, normal }) {
  const axial = dot(p, normal);
  const projection = p.map((value, i) => value - axial * normal[i]);
  if (norm(projection) > 1e-12 && dot(cross(a, projection), normal) >= -1e-12
    && dot(cross(projection, b), normal) >= -1e-12) return angle(p, projection);
  return Math.min(angle(p, a), angle(p, b));
}

export function routeProximity(fix, edges) {
  if (!fix || !edges.length) return undefined;
  const position = vector(fix);
  let nearest = Infinity;
  for (const edge of edges) nearest = Math.min(nearest, segmentAngle(position, edge));
  const distance = radius * nearest;
  if (fix.accuracy > maxUsefulAccuracy) return { distance, state: 'uncertain' };
  if (distance + fix.accuracy <= corridor) return { distance, state: 'near' };
  if (distance - fix.accuracy > corridor) return { distance, state: 'off' };
  return { distance, state: 'uncertain' };
}

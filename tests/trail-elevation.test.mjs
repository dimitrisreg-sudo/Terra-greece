import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyzeTrailGeometry, horizontalDistance, planTrailSamples } from '../js/features/trails/trail-geometry.js';
import { createTrailElevationProvider, createTrailElevationRequest, summarizeTrailElevation } from '../js/features/trails/trail-elevation.js';

const a = [40, 22];
const b = [40.003, 22];
const c = [40.006, 22];
const signal = () => new AbortController().signal;
const points = values => [values.map((_, i) => ({ lat: 40 + i / 1000, lng: 22, distance: i * 90 }))];

test('horizontal distance follows the spherical geodesic, including the antimeridian', () => {
  assert.ok(Math.abs(horizontalDistance([0, 0], [1, 0]) - 111195) < 1);
  assert.ok(Math.abs(horizontalDistance([0, 179.5], [0, -179.5]) - 111195) < 1);
  assert.equal(horizontalDistance(a, a), 0);
});

test('missing vertices and disconnected member lines do not add distance or become continuous', () => {
  const d = [40.3, 22.1];
  const e = [40.303, 22.1];
  const result = analyzeTrailGeometry({ route: true, lines: [[a, b, null, d, e], [b, c]] });
  assert.equal(result.segments.length, 3);
  assert.ok(result.incomplete);
  assert.ok(Math.abs(result.length - (horizontalDistance(a, b) + horizontalDistance(d, e) + horizontalDistance(b, c))) < .01);
  const clipped = analyzeTrailGeometry({ geometryIncomplete: true, lines: [[a, b]] });
  assert.ok(clipped.incomplete);
  assert.equal(analyzeTrailGeometry({ lines: [[a, null, b]] }).length, undefined);
  assert.equal(analyzeTrailGeometry({ lines: [null] }).length, undefined);
});

test('exact duplicate, reversed, and partially shared edges are counted once', () => {
  const result = analyzeTrailGeometry({ route: true, lines: [[a, b, c], [c, b, a], [b, c, [40.009, 22]]] });
  assert.equal(result.duplicates, 3);
  assert.equal(result.segments.length, 2);
  assert.ok(Math.abs(result.length - horizontalDistance(a, [40.009, 22])) < .01);
});

test('sampling starts and ends on the source, preserves each part, and refuses oversize plans', () => {
  const geometry = analyzeTrailGeometry({ lines: [[a, b, c], [[41, 22], [41.004, 22]]] });
  const plan = planTrailSamples(geometry);
  assert.equal(plan.length, 2);
  assert.equal(plan[0][0].distance, 0);
  assert.equal(plan[0].at(-1).lat, c[0]);
  assert.equal(plan[1][0].distance, plan[0].at(-1).distance);
  assert.equal(plan[1][0].lat, 41);
  assert.ok(plan.every(line => line.every((point, index) => !index || point.distance - line[index - 1].distance <= 90)));
  assert.equal(planTrailSamples(analyzeTrailGeometry({ lines: [[[0, 0], [1, 0]]] })), undefined);
  assert.equal(analyzeTrailGeometry({ lines: [Array(24001).fill(a)] }).limited, true);
});

test('missing samples, sparse coverage and unaligned provider responses are explicit', () => {
  const elevations = [0, null, 2, NaN, 19300, 10, -9999, '20'];
  const sparse = summarizeTrailElevation(points(elevations), elevations, true);
  assert.equal(sparse.validCount, 3);
  assert.equal(sparse.minimum, undefined);
  assert.equal(sparse.ascent, undefined);
  assert.equal(sparse.segments[0][0].elevation, 0);
  assert.equal(sparse.segments[0][1].elevation, undefined);
  assert.throws(() => summarizeTrailElevation(points(elevations), [1], true), /Unaligned/);
  const partial = summarizeTrailElevation(points([20, 10, null, 30]), [20, 10, null, 30], true);
  assert.equal(partial.minimum, 10);
  assert.equal(partial.maximum, 30);
  assert.equal(partial.descent, undefined);
});

test('median and hysteresis suppress small oscillations and preserve sustained changes', () => {
  const flat = [100, 103, 99, 102, 98, 102, 100];
  const hill = [0, 15, 30, 45, 30, 15, 0];
  const noisy = summarizeTrailElevation(points(flat), flat, true);
  assert.deepEqual([noisy.ascent, noisy.descent], [0, 0]);
  const climb = summarizeTrailElevation(points(hill), hill, true);
  assert.deepEqual([climb.ascent, climb.descent], [30, 30]);
  assert.equal(climb.maximum, 45);
  assert.equal(summarizeTrailElevation(points(hill), hill, false).ascent, undefined);
  const split = [points(hill)[0].slice(0, 3), points(hill)[0].slice(3)];
  assert.equal(summarizeTrailElevation(split, hill, true).ascent, undefined);
});

test('provider caches successful geometry plans, handles rate limits, and rejects cancelled results', async () => {
  let now = 10000;
  let calls = 0;
  const elevations = [100, 110, 120, 130];
  const plan = points(elevations);
  const alternate = plan.map(part => part.map(point => ({ ...point, lng: 23 })));
  const provider = createTrailElevationProvider({ now: () => now, fetchElevations: async () => {
    if (++calls === 2) throw Object.assign(Error('limited'), { status: 429, retryAfter: '30' });
    return elevations;
  } });
  const first = await provider(plan, true, signal());
  assert.equal(await provider(points(elevations), true, signal()), first);
  now += 3000;
  await assert.rejects(provider(alternate, true, signal()), { retryAfter: 30 });
  now += 28000;
  await assert.rejects(provider(alternate, true, signal()), { retryAfter: 2 });
  now += 2000;
  await provider(alternate, true, signal());
  assert.equal(calls, 3);
  now += 16 * 60000;
  assert.notEqual(await provider(plan, true, signal()), first);
  const abort = new AbortController();
  const aborted = createTrailElevationProvider({ fetchElevations: async () => { abort.abort(); return elevations; } });
  await assert.rejects(aborted(plan, true, abort.signal), { name: 'AbortError' });
});

test('selection cancellation and stale responses cannot overwrite the active profile', async () => {
  const pending = [];
  const rendered = [];
  const controller = createTrailElevationRequest((_plan, _totals, active) =>
    new Promise((resolve, reject) => pending.push({ resolve, reject, active })), state => rendered.push(state));
  const first = controller.start([], false);
  const second = controller.start([], false);
  assert.equal(pending[0].active.aborted, true);
  pending[0].resolve({ stale: true });
  await first;
  pending[1].reject(new Error('offline'));
  await second;
  assert.deepEqual(rendered.map(state => state.status), ['loading', 'loading', 'error']);
});

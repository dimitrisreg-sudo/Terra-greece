import assert from 'node:assert/strict';
import { test } from 'node:test';
import { minimumTrailZoom, normalizeTrails, trailArea } from '../js/features/trails/trail-data.js';
import { createOverpassProvider } from '../js/features/trails/overpass.js';
import { createTrailController } from '../js/features/trails/trail-controller.js';

const point = (lat, lon) => ({ lat, lon });
const geometry = [point(40.09, 22.35), point(40.10, 22.36)];
const path = { type: 'way', id: 21, tags: { highway: 'path', surface: 'ground', route: 'hiking' }, geometry };
const route = { type: 'relation', id: 21, tags: { type: 'route', route: 'hiking', name: 'Δοκιμή', 'osmc:symbol': 'red:white:red_bar' },
  members: [{ type: 'way', geometry }] };
const bounds = (south, west, north, east) => ({ getSouth: () => south, getWest: () => west, getNorth: () => north, getEast: () => east });
const local = '40.07,22.3,40.12,22.4';
const signal = () => new AbortController().signal;

test('separates segments and hiking relations with missing tags and type-qualified identifiers', () => {
  const unrelated = { ...path, id: 30, tags: { highway: 'footway' } };
  const tracks = normalizeTrails({ elements: [path, route, unrelated, path] });
  assert.equal(tracks.limited, false);
  assert.deepEqual(tracks.records.map(record => [record.key, record.route, record.name, record.surface, record.classification]),
    [['way/21', false, undefined, 'ground', undefined], ['relation/21', true, 'Δοκιμή', undefined, undefined]]);
  assert.equal(tracks.records[0].mappedType, 'highway=path');
  assert.equal(tracks.records[1].mappedType, 'route=hiking');
  assert.equal(tracks.records[1].markings, 'red:white:red_bar');
});

test('rejects invalid line geometry, keeps gaps disconnected, and discloses result limits', () => {
  const fragmented = { ...path, geometry: [...geometry, null, point(40.11, 22.37), point(40.12, 22.38)] };
  const invalid = { ...path, id: 22, geometry: [point(999, 22), point(40, 1000), point(40, 22)] };
  const duplicated = { ...path, id: 23, geometry: [geometry[0], geometry[0]] };
  assert.deepEqual(normalizeTrails({ elements: [fragmented, invalid, duplicated] }).records[0].lines.map(line => line.length), [2, 2]);
  assert.equal(normalizeTrails({ elements: [fragmented, invalid, duplicated] }).records.length, 1);
  assert.equal(normalizeTrails({ elements: [fragmented] }).records[0].geometryIncomplete, true);
  assert.equal(normalizeTrails({ elements: Array.from({ length: 161 }, (_, i) => ({ ...path, id: i + 1 })) }).limited, true);
  assert.throws(() => normalizeTrails({ elements: [path], remark: 'runtime error' }), /Incomplete/);
});

test('bounds require sufficient zoom and reject wide, invalid, or wrapped longitude areas', () => {
  assert.equal(trailArea(bounds(40.07, 22.3, 40.12, 22.4), minimumTrailZoom), local);
  assert.equal(trailArea(bounds(40, 22, 40.1, 22.1), minimumTrailZoom - 1), undefined);
  for (const box of [bounds(34, 19, 42, 30), bounds(40, 179, 40.1, 181), bounds(40, 22, 40, 22.1),
    bounds(40, 22, 40.3, 22.3), bounds(NaN, 22, 40.1, 22.1)]) {
    assert.equal(trailArea(box, 17), undefined);
  }
});

test('provider caches by bounds, rejects unbounded queries, and respects Retry-After', async () => {
  let now = 100000;
  let calls = 0;
  const provider = createOverpassProvider({ now: () => now, fetcher: async url => {
    calls++;
    assert.match(url.searchParams.get('data'), /relation\["type"="route"\]\["route"="hiking"\]/);
    return calls === 1 ? Response.json({ elements: [path] }) : new Response('', { status: 429, headers: { 'Retry-After': '90' } });
  } });
  const result = await provider(local, signal());
  assert.equal(result.records.length, 1);
  assert.equal(await provider(local, signal()), result);
  await assert.rejects(provider('34,19,42,30', signal()), /Bounded/);
  const next = '40.07,22.31,40.12,22.4';
  await assert.rejects(provider(next, signal()), { retryAfter: 12 });
  now += 12000;
  await assert.rejects(provider(next, signal()), { retryAfter: 90 });
  now += 89000;
  await assert.rejects(provider(next, signal()), { retryAfter: 1 });
  assert.equal(calls, 2);
});

test('provider stops cancelled requests and reports failures and oversized payloads', async () => {
  const controller = new AbortController();
  const provider = createOverpassProvider({ fetcher: async (_url, { signal: active }) => {
    controller.abort();
    assert.equal(active.aborted, true);
    return Response.json({ elements: [] });
  } });
  await assert.rejects(provider(local, controller.signal), { name: 'AbortError' });
  await assert.rejects(createOverpassProvider({ fetcher: async () => new Response('', { status: 500 }) })(local, signal()), /HTTP 500/);
  await assert.rejects(createOverpassProvider({ fetcher: async () => new Response(' '.repeat(4 * 1024 * 1024 + 1)) })(local, signal()), /byte limit/);
});

test('controller toggles the layer, selects only existing geometry and rejects stale results', async () => {
  const handlers = {};
  let box = bounds(40.07, 22.3, 40.12, 22.4);
  const map = { getZoom: () => 15, getBounds: () => box, on: (event, fn) => { handlers[event] = fn; } };
  const selected = [];
  const visible = [];
  const painted = [];
  let pending;
  let last;
  const records = normalizeTrails({ elements: [path, route] });
  const controller = createTrailController({ map,
    layer: { setVisible: value => visible.push(value), setRecords: value => painted.push(value), select: value => selected.push(value?.key) },
    loadTrails: (_area, active) => new Promise(resolve => { pending = { active, resolve }; }),
  });
  const unsubscribe = controller.subscribe(state => { last = state; });
  controller.setEnabled(true);
  const first = controller.explore();
  handlers.movestart();
  box = bounds(40.08, 22.3, 40.13, 22.4);
  handlers.moveend();
  assert.equal(pending.active.aborted, true);
  pending.resolve(records);
  await first;
  assert.equal(painted.length, 0);
  const second = controller.explore();
  pending.resolve(records);
  await second;
  assert.equal(last.status, 'ready');
  controller.select('relation/21');
  controller.select('way/unknown');
  assert.equal(last.selected.key, 'relation/21');
  assert.equal(selected.at(-1), 'relation/21');
  controller.setEnabled(false);
  assert.deepEqual(visible, [true, false]);
  unsubscribe();
});


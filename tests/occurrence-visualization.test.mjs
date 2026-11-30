import assert from 'node:assert/strict';
import { test } from 'node:test';
import { occurrenceGrid } from '../js/features/species/occurrence-grid.js';
import { createOccurrenceData } from '../js/features/species/occurrence-data.js';
import { CELL_ZOOM, createOccurrenceClusterIndex } from '../js/map/occurrence-clusters.js';
import { distanceKm } from '../js/services/gbif-geography.js';

const point = { lat: 40.05, lng: 22.45 };
const nationwide = { radius: 0, month: '' };
const signal = () => new AbortController().signal;
const clusterOccurrenceCells = (cells, zoom) => createOccurrenceClusterIndex(cells)(zoom);
const makeRecord = (key, decimalLatitude, decimalLongitude, extra = {}) =>
  ({ key, decimalLatitude, decimalLongitude, occurrenceStatus: 'PRESENT', ...extra });

test('clustering conserves retained counts and expands nested groups through high zoom', () => {
  const records = [
    makeRecord('a', 40.01, 22.41), makeRecord('b', 40.08, 22.48),
    makeRecord('c', 40.14, 22.41), makeRecord('d', 40.41, 22.65),
  ];
  const cells = occurrenceGrid(records);
  assert.deepEqual(cells.map(cell => cell.count), [2, 1, 1]);
  const levels = [5, 9, 11, 19].map(zoom => clusterOccurrenceCells(cells, zoom));
  assert.deepEqual(levels.map(groups => groups.length), [1, 2, 3, 3]);
  for (const groups of levels) {
    assert.equal(groups.reduce((sum, group) => sum + group.count, 0), records.length);
    assert.equal(groups.reduce((sum, group) => sum + group.cells, 0), cells.length);
    assert.equal(groups.reduce((sum, group) => sum + group.unknownAccuracy, 0), records.length);
  }
  assert.deepEqual(levels[0][0].bounds, [[40, 22.4], [40.5, 22.7]]);
  assert.deepEqual(levels.at(-1).map(x => x.position), cells.map(x => x.position));
  assert.deepEqual(clusterOccurrenceCells([], CELL_ZOOM), []);
});

test('adjacent cells across a longitude boundary share a readable low-zoom marker', () => {
  const cells = occurrenceGrid([makeRecord(1, 39.95, 22.35), makeRecord(2, 39.95, 22.45)]);
  const atZoom = createOccurrenceClusterIndex(cells);
  assert.equal(atZoom(6).length, 1);
  assert.deepEqual(atZoom(6)[0].bounds, [[39.9, 22.3], [40, 22.5]]);
  assert.equal(atZoom(CELL_ZOOM).length, 2);
});

test('local radius and stated uncertainty match the biodiversity admission rules', () => {
  const close = 40.08;
  const distance = distanceKm(point, close, point.lng);
  const budget = (5 - distance) * 1000;
  const records = [
    makeRecord(1, close, point.lng, { coordinateUncertaintyInMeters: budget - 1 }),
    makeRecord(2, close, point.lng, { coordinateUncertaintyInMeters: budget + 1 }),
    makeRecord(3, 40.1, point.lng),
    makeRecord(4, 40.089, 22.502), // in the bounding box, outside a 5 km sphere
    makeRecord(5, 40.051, 22.451),
  ];
  const local = occurrenceGrid(records, { point, radius: 5 });
  assert.equal(local.length, 1);
  assert.equal(local[0].count, 2);
  assert.equal(local[0].unknownAccuracy, 1);
  assert.equal(occurrenceGrid(records).reduce((sum, cell) => sum + cell.count, 0), 5);
});

test('aggregation excludes sensitive and invalid data and deduplicates provider identifiers', () => {
  const make = (key, extra) => makeRecord(key, 40.02, 22.42, extra);
  const records = [
    make(1), make('1'), make(null, { datasetKey: 'A', occurrenceID: 'x' }),
    make(null, { datasetKey: 'A', occurrenceID: 'x' }), make(null, { datasetKey: 'B', occurrenceID: 'x' }),
    make(2, { informationWithheld: 'hidden' }), make(3, { dataGeneralizations: 'generalized' }),
    make(4, { decimalLongitude: NaN }), make(5, { issues: ['COUNTRY_COORDINATE_MISMATCH'] }),
    make(6, { occurrenceStatus: 'ABSENT' }), make(7, { decimalLatitude: 91 }), null, make(8, { issues: 'malformed' }),
  ];
  const [cell] = occurrenceGrid(records);
  assert.equal(cell.count, 3);
  assert.deepEqual(cell.position, [40.05, 22.45]);
  assert.equal(JSON.stringify(cell).includes('decimalLatitude'), false);
  const edge = occurrenceGrid([makeRecord(21, 90, 180), makeRecord(22, -90, -180)]);
  assert.deepEqual(edge.map(x => x.position), [[89.95, 179.95], [-89.95, -179.95]]);
});

test('a four-page sample separates retrieved, retained and provider totals and caches only aggregates', async t => {
  const offsets = [];
  t.mock.method(globalThis, 'fetch', url => {
    const offset = Number(new URL(url).searchParams.get('offset'));
    offsets.push(offset);
    const results = Array.from({ length: 300 }, (_, index) => {
      const id = offset + index;
      return makeRecord(id === 300 ? 0 : id, 36.001 + Math.floor(id / 30) / 10, 21.001 + (id % 30) / 10,
        id === 33 ? { informationWithheld: 'sensitive' } : {});
    });
    return Promise.resolve(Response.json({ count: 1400, results }));
  });
  const getOccurrences = createOccurrenceData();
  const first = await getOccurrences(nationwide, '522', signal(), () => {});
  assert.deepEqual(offsets, [0, 300, 600, 900]);
  assert.equal(first.retrieved, 1200);
  assert.equal(first.total, 1400);
  assert.equal(first.retained, 1198);
  assert.equal(first.cells.length, 1198);
  assert.equal(first.limited, true);
  for (const zoom of [5, 7, 10, 11, 19]) {
    assert.equal(clusterOccurrenceCells(first.cells, zoom).reduce((sum, group) => sum + group.count, 0), 1198);
  }
  assert.equal('records' in first, false);
  assert.equal(await getOccurrences(nationwide, '522', signal(), () => {}), first);
  assert.equal(offsets.length, 4);
});

test('empty samples stay empty and interrupted samples can be retried', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    calls++;
    const query = new URL(url).searchParams;
    if (query.get('speciesKey') === '23') return Response.json({ count: 0, results: [] });
    if (query.get('offset') === '300') return new Response(null, { status: 503 });
    return Response.json({ count: 400, results: Array.from({ length: 300 }, (_, i) => makeRecord(i, 40, 22)) });
  });
  const getOccurrences = createOccurrenceData();
  const empty = await getOccurrences(nationwide, '23', signal(), () => {});
  assert.equal(empty.retrieved, 0);
  assert.equal(empty.retained, 0);
  assert.equal(empty.limited, false);
  const partial = await getOccurrences(nationwide, '24', signal(), () => {});
  assert.equal(partial.interrupted, true);
  assert.equal(partial.limited, true);
  assert.equal(partial.retained, 300);
  await getOccurrences(nationwide, '24', signal(), () => {});
  assert.equal(calls, 5);
});

test('a superseded network response cannot be published or cached', async t => {
  const pending = [];
  t.mock.method(globalThis, 'fetch', () => new Promise(resolve => pending.push(resolve)));
  const getOccurrences = createOccurrenceData();
  const old = new AbortController();
  const request = getOccurrences(nationwide, '101', old.signal, () => {});
  old.abort();
  pending.shift()(Response.json({ count: 1, results: [makeRecord(1, 40, 22)] }));
  await assert.rejects(request, { name: 'AbortError' });
  const retry = getOccurrences(nationwide, '101', signal(), () => {});
  pending.shift()(Response.json({ count: 0, results: [] }));
  assert.equal((await retry).retained, 0);
});

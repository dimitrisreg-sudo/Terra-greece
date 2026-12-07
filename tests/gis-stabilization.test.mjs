import { test } from 'node:test';
import assert from 'node:assert/strict';
import proj4 from '../vendor/gis/proj4.js';
import { zipSync } from '../vendor/gis/fflate.mjs';
import { readDbf } from '../js/features/gis/dbf.js';
import { importVectors } from '../js/features/gis/import.js';
import { normalizeVector } from '../js/features/gis/geometry.js';
import { routeCopy } from '../js/features/gis/route-copy.js';

globalThis.self = globalThis; // The vendored build targets browser globals.
const utf = value => new TextEncoder().encode(value);
const greekName = [188, 237, 239, 236, 225];
const greekValue = [208, 222, 235, 233, 239];

function dbf(name, value, driver = 0) {
  const bytes = new Uint8Array(82);
  const view = new DataView(bytes.buffer);
  bytes[0] = 3;
  bytes[29] = driver;
  view.setUint32(4, 1, true);
  view.setUint16(8, 65, true);
  view.setUint16(10, 17, true);
  bytes.set(name, 32);
  bytes[43] = 67;
  bytes[48] = 16;
  bytes[64] = 13;
  bytes.fill(32, 65);
  bytes.set(value, 66);
  return bytes;
}

test('DBF validates accented Greek field names and values from CPG, LDID, and explicit choices', () => {
  const legacy = dbf(greekName, greekValue, 0xcb);
  const plain = dbf(greekName, greekValue);
  assert.deepEqual(readDbf(legacy, 1), [{ Όνομα: 'Πήλιο' }]);
  assert.deepEqual(readDbf(plain, 1, { cpg: '1253' }), [{ Όνομα: 'Πήλιο' }]);
  assert.deepEqual(readDbf(dbf(utf('Όνομα'), utf('Αλμυρός')), 1, { cpg: '65001' }), [{ Όνομα: 'Αλμυρός' }]);
  assert.throws(() => readDbf(plain, 1), error => error.previews[1][1].includes('Πήλιο'));
  assert.throws(() => readDbf(legacy, 1, { cpg: 'UTF-8' }), error => Boolean(error.previews));
  assert.deepEqual(readDbf(plain, 1, { encoding: 'windows-1253' }), [{ Όνομα: 'Πήλιο' }]);
  assert.throws(() => readDbf(plain, 1, { encoding: 'utf-8' }), /δεν αποκωδικοποιήθηκε/);
  assert.throws(() => readDbf(plain.slice(0, -1), 1), /δομή DBF/);
});

test('EPSG:2100 transformations agree with independent reference coordinates', () => {
  const sources = [[500000, 4200000], [394000, 4370000]];
  const reference = [[24.001702294, 37.950184731], [22.769335409, 39.475669115]];
  const result = normalizeVector(sources.map(coordinates => ({ geometry: { type: 'Point', coordinates } })), 2100, proj4);
  for (const [i, feature] of result.entries()) {
    assert.ok(feature.geometry.coordinates.every((value, j) => Math.abs(value - reference[i][j]) < .000001),
      JSON.stringify(feature.geometry.coordinates));
  }
});

test('line copy keeps every disconnected track segment and leaves the feature unchanged', () => {
  const feature = { geometry: { type: 'MultiLineString', coordinates: [[[24, 39], [24.01, 39]], [[24.2, 39], [24.21, 39]]] } };
  const expected = JSON.stringify(feature);
  const model = routeCopy(feature, 'Δοκιμή');
  assert.equal(model.groups[0].type, 'track');
  assert.equal(model.groups[0].segments.length, 2);
  model.groups[0].segments[0][0].lat = 0;
  assert.equal(JSON.stringify(feature), expected);
  assert.throws(() => routeCopy({ geometry: { type: 'Point', coordinates: [24, 39] } }, ''), /γραμμή/);
});

test('bounded imports reject dangerous names, archive expansion, excessive features and stale reads', async () => {
  const duplicate = zipSync({ 'test.shp': new Uint8Array(1), 'TEST.SHP': new Uint8Array(1) });
  await assert.rejects(importVectors([new File([duplicate], 'dup.zip')], proj4), /Αμφίσημη/);
  const unsafe = zipSync({ '../unsafe.shp': new Uint8Array(1) });
  await assert.rejects(importVectors([new File([unsafe], 'unsafe.zip')], proj4), /όνομα/);
  const large = zipSync({ 'large.shp': new Uint8Array(24 * 1024 * 1024 + 1) });
  await assert.rejects(importVectors([new File([large], 'large.zip')], proj4), /24 MiB/);
  const many = { type: 'FeatureCollection', features: Array(5001).fill({ geometry: { type: 'Point', coordinates: [24, 39] } }) };
  await assert.rejects(importVectors([new File([JSON.stringify(many)], 'large.geojson')], proj4), /5.000/);
  const controller = new AbortController();
  const slow = { name: 'slow.geojson', size: 2, async arrayBuffer() { controller.abort(); return new ArrayBuffer(2); } };
  await assert.rejects(importVectors([slow], proj4, { signal: controller.signal }), { name: 'AbortError' });
});

test('imports a synthetic regional ZIP with 1,000 Greek-labelled projected lines', async () => {
  const count = 1000;
  const shape = new Uint8Array(100 + count * 88);
  const index = new Uint8Array(100 + count * 8);
  const db = new Uint8Array(65 + count * 17);
  db.set(dbf(greekName, greekValue).slice(0, 65));
  new DataView(db.buffer).setUint32(4, count, true);
  for (const bytes of [shape, index]) {
    const header = new DataView(bytes.buffer);
    header.setInt32(0, 9994);
    header.setInt32(24, bytes.length / 2);
    header.setInt32(28, 1000, true);
    header.setInt32(32, 3, true);
    for (const [at, n] of [[36, 500000], [44, 4200000], [52, 501099], [60, 4200100]]) header.setFloat64(at, n, true);
  }
  const main = new DataView(shape.buffer);
  const offsets = new DataView(index.buffer);
  for (let i = 0; i < count; i++) {
    const at = 100 + i * 88;
    main.setInt32(at, i + 1);
    main.setInt32(at + 4, 40);
    main.setInt32(at + 8, 3, true);
    for (const [offset, value] of [[12, 500000 + i], [20, 4200000], [28, 500100 + i], [36, 4200100],
      [56, 500000 + i], [64, 4200000], [72, 500100 + i], [80, 4200100]]) main.setFloat64(at + offset, value, true);
    main.setInt32(at + 44, 1, true);
    main.setInt32(at + 48, 2, true);
    offsets.setInt32(100 + i * 8, at / 2);
    offsets.setInt32(104 + i * 8, 40);
    db.fill(32, 65 + i * 17, 82 + i * 17);
    db.set(greekValue, 66 + i * 17);
  }
  const { prj } = await import('./gis-fixture.mjs');
  const bytes = zipSync({ 'regional.shp': shape, 'regional.shx': index, 'regional.dbf': db,
    'regional.prj': utf(prj), 'regional.cpg': utf('1253') });
  const [layer] = await importVectors([new File([bytes], 'regional.zip')], proj4);
  assert.equal(layer.data.features.length, count);
  assert.equal(layer.data.features[999].properties.Όνομα, 'Πήλιο');
  assert.equal(layer.data.features[0].geometry.type, 'LineString');
  assert.ok(Math.abs(layer.data.features[0].geometry.coordinates[0][0] - 24.00170229423238) < 1e-8);
});

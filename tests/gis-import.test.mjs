import { test } from 'node:test';
import assert from 'node:assert/strict';
import proj4 from '../vendor/gis/proj4.js';
import { zipSync } from '../vendor/gis/fflate.mjs';
import { prjCrs, normalizeVector } from '../js/features/gis/geometry.js';
import { importVectors } from '../js/features/gis/import.js';

globalThis.self = globalThis; // The vendored build targets browser globals.
import { shapeFixture, prj } from './gis-fixture.mjs';
const file = (name, value) => new File([value], name);
const near = ([lon, lat], wanted) => {
  assert.ok(Math.abs(lon - wanted[0]) < .000001);
  assert.ok(Math.abs(lat - wanted[1]) < .000001);
};


test('PRJ recognizes Greek Grid and rejects inconsistent projection parameters', () => {
  assert.equal(prjCrs(prj, proj4), 2100);
  assert.throws(() => prjCrs(prj.replace('Meridian",24', 'Meridian",23'), proj4), /PRJ/);
});

test('projected GeoJSON normalizes XY coordinates and rejects unsupported CRS', async () => {
  const json = { type: 'Point', coordinates: [2671667.7790385657, 0], crs: { properties: { name: 'EPSG:3857' } } };
  const [layer] = await importVectors([file('web.geojson', JSON.stringify(json))], proj4);
  near(layer.data.features[0].geometry.coordinates, [24, 0]);
  json.crs.properties.name = 'EPSG:32634';
  await assert.rejects(importVectors([file('bad.json', JSON.stringify(json))], proj4), /EPSG/);
});

test('loose and zipped shapefiles preserve attributes and require the index and projection', async () => {
  const fixture = shapeFixture();
  const loose = await importVectors(Object.entries(fixture).map(([name, value]) => file(name, value)), proj4);
  const zipped = await importVectors([file('gis.zip', zipSync(fixture))], proj4);
  assert.deepEqual(loose, zipped);
  near(loose[0].data.features[0].geometry.coordinates, [24.00170229, 37.95018473]);
  assert.equal(loose[0].data.features[0].properties.NAME, 'Test');
  delete fixture['gis.shx'];
  await assert.rejects(importVectors([file('bad.zip', zipSync(fixture))], proj4), /SHX/);
});

test('all stated GeoJSON geometry types are accepted and malformed rings are rejected', () => {
  const line = [[20, 38], [21, 39]];
  const ring = [...line, [22, 38], line[0]];
  const geometry = { Point: line[0], MultiPoint: line, LineString: line, MultiLineString: [line],
    Polygon: [ring], MultiPolygon: [[ring]] };
  const result = normalizeVector(Object.entries(geometry).map(([type, coordinates]) => ({ geometry: { type, coordinates } })), 4326, proj4);
  assert.equal(result.length, 6);
  assert.throws(() => normalizeVector([{ geometry: { type: 'Polygon', coordinates: [[...ring.slice(0, -1), [23, 38]]] } }], 4326, proj4), /δακτύλιος/);
});

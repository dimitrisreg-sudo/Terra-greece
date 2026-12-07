import { test } from 'node:test';
import assert from 'node:assert/strict';
import proj4 from '../vendor/gis/proj4.js';
import { zipSync } from '../vendor/gis/fflate.mjs';
import { prjCrs, normalizeVector } from '../js/features/gis/geometry.js';
import { importVectors } from '../js/features/gis/import.js';

globalThis.self = globalThis; // The vendored build targets browser globals.
const prj = 'PROJCS["GGRS_1987_Greek_Grid",GEOGCS["GCS_GGRS_1987",DATUM["D_GGRS_1987",SPHEROID["GRS_1980",6378137,298.257222101]],PRIMEM["Greenwich",0],UNIT["Degree",0.0174532925199433]],PROJECTION["Transverse_Mercator"],PARAMETER["False_Easting",500000],PARAMETER["False_Northing",0],PARAMETER["Central_Meridian",24],PARAMETER["Scale_Factor",0.9996],PARAMETER["Latitude_Of_Origin",0],UNIT["Meter",1]]';
const file = (name, value) => new File([value], name);
const near = ([lon, lat], wanted) => {
  assert.ok(Math.abs(lon - wanted[0]) < .000001);
  assert.ok(Math.abs(lat - wanted[1]) < .000001);
};

function shapeFixture() {
  const shape = new Uint8Array(128), index = new Uint8Array(108);
  for (const bytes of [shape, index]) {
    const header = new DataView(bytes.buffer);
    header.setInt32(0, 9994);
    header.setInt32(24, bytes.length / 2);
    header.setInt32(28, 1000, true);
    header.setInt32(32, 1, true);
    for (const [at, n] of [[36, 500000], [44, 4200000], [52, 500000], [60, 4200000]]) header.setFloat64(at, n, true);
  }
  const main = new DataView(shape.buffer);
  main.setInt32(100, 1);
  main.setInt32(104, 10);
  main.setInt32(108, 1, true);
  main.setFloat64(112, 500000, true);
  main.setFloat64(120, 4200000, true);
  const offsets = new DataView(index.buffer);
  offsets.setInt32(100, 50);
  offsets.setInt32(104, 10);
  const dbf = new Uint8Array(71);
  dbf[0] = 3;
  const attributes = new DataView(dbf.buffer);
  attributes.setUint32(4, 1, true);
  attributes.setUint16(8, 65, true);
  attributes.setUint16(10, 5, true);
  dbf.set(new TextEncoder().encode('NAME'), 32);
  dbf[43] = 67;
  dbf[48] = 4;
  dbf[64] = 13;
  dbf.set(new TextEncoder().encode(' Test'), 65);
  dbf[70] = 26;
  return { 'gis.shp': shape, 'gis.shx': index, 'gis.dbf': dbf, 'gis.prj': new TextEncoder().encode(prj) };
}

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

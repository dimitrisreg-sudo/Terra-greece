import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distanceKm, radiusPolygon } from '../js/services/gbif-geography.js';

const point = { lat: 40.085, lng: 22.358 };

test('all seven Greek test regions get a closed counterclockwise 5 km geodesic ring', () => {
  const sites = [point, {lat: 41.122, lng: 26.221}, {lat: 39.88, lng: 20.94}, {lat: 39.45, lng: 22.34},
    {lat: 35.3, lng: 25.15}, {lat: 37.975, lng: 23.735}, {lat: 38.9, lng: 24.8}];
  for (const site of sites) {
    const vertices = radiusPolygon(site, 5).slice(9, -2).split(',').map(pair => pair.split(' ').map(Number));
    assert.equal(vertices.length, 73);
    assert.deepEqual(vertices[0], vertices.at(-1));
    let signedArea = 0;
    for (let i = 0; i < 72; i++) {
      const [lng, lat] = vertices[i];
      const [nextLng, nextLat] = vertices[i + 1];
      assert.ok(Math.abs(distanceKm(site, lat, lng) - 5) < .00002);
      signedArea += lng * nextLat - nextLng * lat;
    }
    assert.ok(signedArea > 0);
  }
});

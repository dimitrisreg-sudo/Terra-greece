import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePublishedTrails } from '../js/features/trails/published-trails.js';

const data = JSON.parse(readFileSync(new URL('../data/trails/anko-west-macedonia-2014.geojson', import.meta.url), 'utf8'));
test('all licensed ANKO source segments retain valid WGS84 line geometry and route identifiers', () => {
  assert.equal(validatePublishedTrails(data), data);
  assert.equal(data.features.length, 40);
  assert.equal(data.features.filter(f => f.properties.route === 'E4').length, 16);
  assert.equal(data.features.filter(f => f.properties.route === 'E6').length, 24);
  const km = route => Math.round(data.features.filter(f => f.properties.route === route).reduce((s, f) => s + f.properties.length_m, 0) / 100);
  assert.equal(km('E4'), 2011);
  assert.equal(km('E6'), 2167);
});
test('rejects duplicate IDs, malformed coordinates and unsupported routes', () => {
  const f = data.features[0];
  for (const features of [[f, f], [{ ...f, properties: { ...f.properties, route: 'unknown' } }], [{ ...f, geometry: { type: 'LineString', coordinates: [[40, 22], [41, 22]] } }], []])
    assert.throws(() => validatePublishedTrails({ type: 'FeatureCollection', features }));
});

test('layer loads once on demand, toggles without refetch and supports zoom', async () => {
  const { createPublishedTrails } = await import('../js/features/trails/published-trails.js');
  const layers = new Set();
  let requests = 0, fits = 0, entry;
  const map = {
    createPane: () => ({ style: {} }),
    hasLayer: layer => layers.has(layer),
    fitBounds: () => fits++,
  };
  const leaflet = {
    geoJSON: (payload, options) => ({ payload, options }),
    featureGroup: children => ({
      children, options: {}, addTo(map) { layers.add(this); return this; },
      remove() { layers.delete(this); }, getBounds: () => ({ isValid: () => true }),
    }),
  };
  const registry = { register: value => { entry = value; }, refresh() {} };
  const controller = createPublishedTrails({ leaflet, map, registry, fetcher: async url => {
    requests++; assert.match(url.pathname, /anko-west-macedonia-2014\.geojson$/);
    return { ok: true, json: async () => data };
  } });
  assert.equal(requests, 0);
  assert.equal(entry.read().checked, false);
  await controller.setVisible(true);
  assert.deepEqual(controller.state(), { visible: true, status: 'ready', count: 40 });
  assert.equal(layers.size, 1);
  controller.zoomTo();
  assert.equal(fits, 1);
  await controller.setVisible(false);
  assert.equal(layers.size, 0);
  await controller.setVisible(true);
  assert.equal(requests, 1);
  assert.equal(layers.size, 1);
});

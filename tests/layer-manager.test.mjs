import test from 'node:test';
import assert from 'node:assert/strict';
import { createLayerRegistry } from '../js/map/layer-registry.js';
import { createLayerController } from '../js/map/layer-controller.js';
import { paneOrder } from '../js/map/panes.js';
import { BASEMAPS } from '../js/map/layer-catalog.js';

test('registry rejects conflicting identities and invalid groups and unsubscribes views', () => {
  const registry = createLayerRegistry();
  let selected = false;
  const entry = { id: 'one', group: 'personal', read: () => ({ checked: selected }), set: enabled => { selected = enabled; registry.refresh(); } };
  const views = [];
  const stop = registry.subscribe(() => views.push(registry.entries().map(item => item.read().checked)));
  const unregister = registry.register(entry);
  assert.throws(() => registry.register(entry));
  assert.throws(() => registry.register({ id: 'other', group: 'unknown' }));
  entry.set(true);
  unregister();
  unregister();
  stop();
  registry.register(entry);
  unregister();
  assert.deepEqual(registry.entries(), [entry]);
  assert.deepEqual(views, [[], [false], [true], []]);
});

test('pane ordering keeps remote tiles below independent local layers and controls', () => {
  assert.deepEqual(Object.values(paneOrder), [200, 250, 410, 415, 416, 425, 430, 445, 470]);
  assert.ok(paneOrder['gps-location'] < 600);
});

test('the base map is exclusive, tile instances are reused, and overlapping privacy reasons defer additions', t => {
  // Occurrence rendering creates an empty group and two panes, without obtaining occurrence data.
  const mapLayers = new Set();
  const panes = new Map();
  const map = {
    createPane(name) { const pane = { style: {}, setAttribute() {} }; panes.set(name, pane); return pane; },
    getPane(name) { return panes.get(name); },
    hasLayer: value => mapLayers.has(value),
    on() {},
    getContainer: () => ({ parentElement: { append() {} } }),
  };
  const div = () => ({ style: {}, append() {}, setAttribute() {}, classList: { add() {} } });
  globalThis.document = { createElement: div };
  t.after(() => { delete globalThis.document; });
  const tileOptions = [];
  const leaflet = {
    layerGroup() { return { on() {}, addTo() { return this; }, remove() {} }; },
    DomUtil: { create: div },
    DomEvent: { disableClickPropagation() {}, disableScrollPropagation() {} },
    tileLayer(url, options) {
      const tile = { url, options, on() {}, addTo() { mapLayers.add(this); return this; }, remove() { mapLayers.delete(this); } };
      tileOptions.push(tile);
      return tile;
    },
  };
  const registry = createLayerRegistry();
  const layers = createLayerController(leaflet, map, registry);
  const selected = () => registry.entries().filter(item => item.group === 'basemaps' && item.read().checked).map(item => item.value);
  const rendered = () => [...mapLayers].map(layer => layer.options.pane).sort();
  assert.deepEqual(selected(), ['sat']);
  assert.deepEqual(rendered(), ['atlas-basemap']);
  layers.setBasemap('topo');
  assert.deepEqual(selected(), ['topo']);
  assert.equal(tileOptions.at(-1).options.maxNativeZoom, BASEMAPS.topo.maxZoom);
  assert.equal(tileOptions.at(-1).options.maxZoom, 19);
  layers.setBasemap('sat');
  assert.equal(tileOptions.length, 3);
  assert.deepEqual(rendered(), ['atlas-basemap']);
  layers.suspendRemoteTiles(true, 'gps');
  layers.suspendRemoteTiles(true, 'favorites');
  layers.setBasemap('geology');
  layers.setOverlay('geology', true);
  layers.suspendRemoteTiles(false, 'gps');
  assert.deepEqual(rendered(), []);
  assert.deepEqual(selected(), ['geology']);
  assert.equal(registry.entries().find(entry => entry.id === 'geocheck').read().status, 'paused');
  layers.suspendRemoteTiles(false, 'favorites');
  assert.deepEqual(rendered(), ['atlas-basemap', 'atlas-geology']);
  layers.setOverlay('geology', false);
  assert.deepEqual(rendered(), ['atlas-basemap']);
});

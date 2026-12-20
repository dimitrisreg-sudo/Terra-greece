import { createOccurrenceLayer } from './occurrence-layer.js';
import { BASEMAPS, GEOLOGY_OVERLAY } from './layer-catalog.js';
import { atlasPane } from './panes.js';
import { createVegetationLayer } from './vegetation-layer.js';

export function createLayerController(leaflet, map, registry) {
  const observations = createOccurrenceLayer(leaflet, map);
  atlasPane(map, 'atlas-basemap');
  atlasPane(map, 'atlas-geology');
  const bases = new Map();
  const suspensionReasons = new Set();
  let basemapKey;
  let geologyVisible = false;
  const refresh = () => registry?.refresh();
  const privateView = () => suspensionReasons.size > 0;

  function tiles(options, pane) {
    const { url, maxZoom, attribution, opacity } = options;
    // Keep the map's supported zoom range. Leaflet scales the last native tile above it.
    const layerOptions = { pane, maxNativeZoom: maxZoom, maxZoom: 19, attribution, opacity: opacity ?? 1 };
    const layer = options.kind === 'historical-vegetation'
      ? createVegetationLayer(leaflet, layerOptions)
      : leaflet.tileLayer(url, layerOptions);
    const entry = { layer, status: 'idle' };
    let failed = false;
    function status(value) {
      if (entry.status !== value) { entry.status = value; refresh(); }
    }
    layer.on('loading', () => { failed = false; status('loading'); });
    layer.on('tileerror', () => { if (map.hasLayer(layer)) { failed = true; status('error'); } });
    layer.on('load', () => status(failed ? 'error' : 'ready'));
    layer.on('remove', () => { failed = false; status('idle'); });
    return entry;
  }
  const geology = tiles(GEOLOGY_OVERLAY, 'atlas-geology');

  function setBasemap(key) {
    if (!Object.hasOwn(BASEMAPS, key) || key === basemapKey) return;
    if (basemapKey) bases.get(basemapKey).layer.remove();
    basemapKey = key;
    if (!bases.has(key)) bases.set(key, tiles(BASEMAPS[key], 'atlas-basemap'));
    if (!privateView()) bases.get(key).layer.addTo(map);
    refresh();
  }

  function setOverlay(key, visible) {
    if (key === 'geology') {
      geologyVisible = visible;
      if (!privateView()) {
        if (visible) geology.layer.addTo(map);
        else geology.layer.remove();
      }
      refresh();
    }
    // Published occurrence policy remains the sole owner of spatial availability.
    if (key === 'observations' && !visible) observations.layer.remove();
  }
  setBasemap('sat');
  for (const [key, config] of Object.entries(BASEMAPS)) registry?.register({
    id: 'base-' + key, group: 'basemaps', kind: 'radio', value: key, label: config.name,
    read: () => ({ checked: key === basemapKey,
      status: key === basemapKey ? (privateView() ? 'paused' : bases.get(key).status) : '' }),
    set: () => setBasemap(key),
  });
  registry?.register({
    id: 'geocheck', group: 'environment', kind: 'toggle', label: 'Γεωλογία πάνω στο υπόβαθρο',
    read: () => ({ checked: geologyVisible, status: geologyVisible ? (privateView() ? 'paused' : geology.status) : '' }),
    set: visible => setOverlay('geology', visible),
  });

  return {
    get basemapKey() { return basemapKey; },
    get privateView() { return privateView(); },
    setBasemap,
    hasOverlay: key => key === 'geology' ? geologyVisible : map.hasLayer(observations.layer),
    suspendRemoteTiles(value, reason = 'gps') {
      const wasPrivate = privateView();
      if (value) suspensionReasons.add(reason);
      else suspensionReasons.delete(reason);
      if (wasPrivate === privateView()) return;
      if (privateView()) {
        bases.get(basemapKey).layer.remove();
        geology.layer.remove();
      } else {
        bases.get(basemapKey).layer.addTo(map);
        if (geologyVisible) geology.layer.addTo(map);
      }
      refresh();
    },
    setOverlay,
    get occurrenceMode() { return observations.mode; },
    setOccurrenceMode: observations.setMode,
    clearObservations: observations.clear,
    showObservations: observations.show,
  };
}


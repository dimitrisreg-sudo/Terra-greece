import { createOccurrenceLayer } from './occurrence-layer.js';
import { BASEMAPS, GEOLOGY_OVERLAY } from './layer-catalog.js';

export function createLayerController(leaflet, map) {
  const { url: geologyUrl, ...geologyOptions } = GEOLOGY_OVERLAY;
  const observations = createOccurrenceLayer(leaflet, map);
  const overlays = {
    geology: leaflet.tileLayer(geologyUrl, geologyOptions),
    observations: observations.layer,
  };
  let basemap;
  let basemapKey;

  function setBasemap(key) {
    if (basemap) map.removeLayer(basemap);
    const { url, maxZoom, attribution } = BASEMAPS[key];
    basemap = leaflet.tileLayer(url, { maxZoom, attribution }).addTo(map);
    basemap.bringToBack();
    basemapKey = key;
  }

  function setOverlay(key, visible) {
    const layer = overlays[key];
    if (visible) layer.addTo(map);
    else map.removeLayer(layer);
  }

  setBasemap('sat');
  return {
    get basemapKey() { return basemapKey; },
    setBasemap,
    hasOverlay: key => map.hasLayer(overlays[key]),
    setOverlay,
    get occurrenceMode() { return observations.mode; },
    setOccurrenceMode: observations.setMode,
    clearObservations: observations.clear,
    showObservations: observations.show,
  };
}

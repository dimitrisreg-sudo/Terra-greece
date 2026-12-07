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
  let remoteSuspended = false;
  const suspensionReasons = new Set();
  let geologyVisible = false;

  function setBasemap(key) {
    if (basemap) map.removeLayer(basemap);
    const { url, maxZoom, attribution } = BASEMAPS[key];
    basemap = leaflet.tileLayer(url, { maxZoom, attribution });
    if (!remoteSuspended) basemap.addTo(map).bringToBack();
    basemapKey = key;
  }

  function setOverlay(key, visible) {
    const layer = overlays[key];
    if (key === 'geology') {
      geologyVisible = visible;
      if (remoteSuspended) return;
    }
    if (visible) layer.addTo(map);
    else map.removeLayer(layer);
  }

  setBasemap('sat');
  return {
    get basemapKey() { return basemapKey; },
    setBasemap,
    hasOverlay: key => key === 'geology' ? geologyVisible : map.hasLayer(overlays[key]),
    suspendRemoteTiles(value, reason = "gps") {
      if (value) suspensionReasons.add(reason);
      else suspensionReasons.delete(reason);
      value = suspensionReasons.size > 0;
      if (remoteSuspended === value) return;
      remoteSuspended = value;
      if (value) {
        basemap.remove();
        overlays.geology.remove();
      } else {
        basemap.addTo(map).bringToBack();
        if (geologyVisible) overlays.geology.addTo(map);
      }
    },
    setOverlay,
    get occurrenceMode() { return observations.mode; },
    setOccurrenceMode: observations.setMode,
    clearObservations: observations.clear,
    showObservations: observations.show,
  };
}

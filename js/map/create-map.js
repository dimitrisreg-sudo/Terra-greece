const OLYMPUS = [40.09, 22.36];
const HOME_ZOOM = 10;
const resizingMaps = new WeakSet();

export function isLayoutResize(map) {
  return resizingMaps.has(map);
}

function resetMapView(map) {
  map.setView(OLYMPUS, HOME_ZOOM);
}

export function createMap(leaflet) {
  const map = leaflet.map('map', { zoomControl: false, maxZoom: 19 });
  resetMapView(map);
  leaflet.control.zoom({ position: 'bottomleft' }).addTo(map);
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(() => {
      // Leaflet rounds the old/new pixel centres on resize. Restore the exact
      // geographical centre when the panel changes the map dimensions.
      const centre = map.getCenter();
      const zoom = map.getZoom();
      resizingMaps.add(map);
      try {
        map.invalidateSize({ debounceMoveend: true });
        if (!map.getCenter().equals(centre, 0)) {
          map.setView(centre, zoom, { animate: false, reset: true });
        }
      } finally {
        resizingMaps.delete(map);
      }
    });
    observer.observe(map.getContainer());
    map.once('unload', () => observer.disconnect());
  }
  return map;
}

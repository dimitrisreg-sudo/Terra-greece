import { mercatorLimit } from '../measurements/geodesy.js';

export function createPlaceLayer(leaflet, map, controller, layers) {
  const pane = map.createPane('personal-places');
  pane.style.zIndex = '430';
  pane.style.pointerEvents = 'none';
  const group = leaflet.layerGroup().addTo(map);
  let returnView;
  let drawn;
  controller.subscribe(({ places, visible, selected, picking }) => {
    map.getContainer().classList.toggle('favorite-picking', picking);
    if (drawn?.places === places && drawn.visible === visible && drawn.selected === selected) return;
    drawn = { places, visible, selected };
    group.clearLayers();
    if (!visible) return;
    for (const { id, lat, lon } of places) {
      if (Math.abs(lat) > mercatorLimit) continue;
      const active = selected === id;
      leaflet.circleMarker([lat, lon], { pane: 'personal-places', radius: active ? 9 : 6,
        color: '#fff', weight: 2, fillColor: active ? '#704015' : '#344c3d', fillOpacity: 1,
        interactive: false }).addTo(group);
    }
  });
  return {
    get privateView() { return Boolean(returnView); },
    zoom(place) {
      if (Math.abs(place.lat) > mercatorLimit) throw new Error('Το σημείο βρίσκεται εκτός απεικόνισης Web Mercator.');
      if (!returnView) {
        returnView = { center: map.getCenter(), zoom: map.getZoom() };
        layers.suspendRemoteTiles(true, 'favorites');
      }
      map.setView([place.lat, place.lon], Math.max(15, map.getZoom()), { animate: false });
    },
    restore() {
      if (!returnView) return;
      map.stop();
      map.setView(returnView.center, returnView.zoom, { animate: false });
      returnView = undefined;
      layers.suspendRemoteTiles(false, 'favorites');
    },
  };
}

import { atlasPane } from '../../map/panes.js';
export function createGpsLayer(leaflet, map, layers, refresh) {
  atlasPane(map, 'gps-location');
  let marker;
  let circle;
  let returnView;
  let automatic = false;
  let status = 'stopped';
  function position(fix) {
    if (!fix) {
      marker?.remove();
      circle?.remove();
      marker = circle = undefined;
      return;
    }
    const point = [fix.lat, fix.lon];
    if (!circle && fix.accuracy <= 100000) circle = leaflet.circle(point, {
      pane: 'gps-location', radius: fix.accuracy, color: '#005a78', fillOpacity: .12, dashArray: '4 4', interactive: false,
    }).addTo(map);
    else if (circle && fix.accuracy > 100000) {
      circle.remove();
      circle = undefined;
    }
    circle?.setLatLng(point).setRadius(fix.accuracy);
    if (!marker) marker = leaflet.circleMarker(point, {
      pane: 'gps-location', radius: 8, color: '#fff', weight: 3, fillColor: '#006f91', fillOpacity: 1, interactive: false,
    }).addTo(map);
    marker.setLatLng(point);
    marker.bringToFront();
  }

  return {
    position,
    get status() { return status; },
    setStatus(value) {
      if (status === value) return;
      status = value;
      refresh?.();
    },
    get hasPosition() { return Boolean(marker); },
    get privateView() { return Boolean(returnView); },
    isAutomatic() { return automatic; },
    center(fix) {
      if (!returnView) {
        returnView = { point: map.getCenter(), zoom: map.getZoom() };
        layers.suspendRemoteTiles(true);
      }
      automatic = true;
      try { map.setView([fix.lat, fix.lon], map.getZoom(), { animate: false }); }
      finally { automatic = false; }
    },
    restore() {
      if (!returnView) return;
      const { point, zoom } = returnView;
      map.setView(point, zoom, { animate: false });
      returnView = undefined;
      layers.suspendRemoteTiles(false);
    },
  };
}

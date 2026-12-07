import { atlasPane } from '../../map/panes.js';
function mapLine(points) {
  let previous;
  return points.map(point => {
    const lon = previous === undefined ? point.lon : point.lon + 360 * Math.round((previous - point.lon) / 360);
    previous = lon;
    return [point.lat, lon];
  });
}

export function createRouteLayer(leaflet, map, editor, notify, isMeasuring, onVisibility) {
  atlasPane(map, 'planned-route');
  const renderer = leaflet.canvas({ pane: 'planned-route' });
  const layer = leaflet.layerGroup().addTo(map);
  const options = { pane: 'planned-route', renderer, interactive: false };
  let visible = true;
  let painted;
  let selected;
  let editing = false;
  let restoreDoubleClickZoom = false;
  let zoomRestoreTimer;

  function render({ model, group, segment, point, mode }) {
    const active = mode !== 'off';
    if (active !== editing) {
      editing = active;
      map.getContainer().classList.toggle('route-editing', active);
      if (active) {
        if (zoomRestoreTimer !== undefined) {
          clearTimeout(zoomRestoreTimer);
          zoomRestoreTimer = undefined;
        } else {
          restoreDoubleClickZoom = map.doubleClickZoom.enabled();
        }
        map.doubleClickZoom.disable();
      } else if (restoreDoubleClickZoom) {
        // A completed move can be followed by Leaflet's synthetic double-tap event.
        zoomRestoreTimer = setTimeout(() => {
          zoomRestoreTimer = undefined;
          map.doubleClickZoom.enable();
        }, 350);
      }
    }
    const chosen = model.groups[group].segments[segment][point];
    if (painted === model && selected === chosen) return;
    painted = model;
    selected = chosen;
    layer.clearLayers();
    if (!visible) return;
    for (const route of model.groups) {
      const segments = route.segments.map(mapLine);
      const lines = segments.filter(part => part.length > 1);
      if (lines.length) {
        leaflet.polyline(lines, { ...options, color: '#fff', weight: 7 }).addTo(layer);
        leaflet.polyline(lines, { ...options, color: '#67416a', weight: 4, dashArray: '7 5' }).addTo(layer);
      }
      for (const part of segments.filter(part => part.length === 1)) {
        leaflet.circleMarker(part[0], { ...options, radius: 5, color: '#67416a', fillOpacity: 1 }).addTo(layer);
      }
    }
    if (chosen) leaflet.circleMarker(mapLine(model.groups[group].segments[segment])[point], { ...options, radius: 7, color: '#fff',
      fillColor: '#67416a', weight: 2, fillOpacity: 1 }).addTo(layer);
  }

  editor.subscribe(render);
  map.on('click', event => {
    const mode = editor.state().mode;
    if (mode === 'off' || isMeasuring?.()) return;
    const { lat, lng } = event.latlng.wrap();
    try {
      editor[mode]({ lat, lon: lng });
      if (mode === 'move') editor.setMode('off');
      notify(mode === 'move' ? 'Το σημείο μετακινήθηκε.' : 'Το σημείο προστέθηκε.', mode);
    } catch (error) {
      notify(error.message);
    }
  });

  return {
    get visible() { return visible; },
    setVisible(value) {
      if (value === visible) return;
      visible = value;
      if (!visible) editor.setMode('off');
      painted = undefined;
      render(editor.state());
      onVisibility?.();
    },
  };
}

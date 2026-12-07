import { displayPath, mercatorLimit } from './geodesy.js';

export function createMeasurementLayer(leaflet, map, controller) {
  const pane = map.createPane('measurements');
  pane.style.zIndex = '445';
  pane.style.pointerEvents = 'none';
  const layer = leaflet.layerGroup().addTo(map);
  const options = { pane: 'measurements', interactive: false };
  function render({ active, mode, points, selected, result }) {
    const container = map.getContainer();
    container.classList.toggle('measurement-active', active);
    layer.clearLayers();
    if (!active || !points.length) return;
    const longitude = map.getCenter().lng;
    const closed = mode === 'area' && Boolean(result);
    const path = displayPath(points, closed, longitude);
    if (path.length > 1) {
      if (closed) leaflet.polygon(path, { ...options, stroke: false, fillColor: '#344C3D', fillOpacity: .23 }).addTo(layer);
      leaflet.polyline(path, { ...options, color: '#fff', weight: 7 }).addTo(layer);
      leaflet.polyline(path, { ...options, color: '#344C3D', weight: 4, dashArray: closed ? undefined : '7 5' }).addTo(layer);
    }
    let previous = longitude;
    points.forEach(({ lat, lon }, index) => {
      const wrapped = lon + 360 * Math.round((previous - lon) / 360);
      previous = wrapped;
      if (Math.abs(lat) > mercatorLimit) return;
      leaflet.circleMarker([lat, wrapped], { ...options, radius: index === selected ? 8 : 5,
        color: '#fff', fillColor: '#344C3D', weight: 2, fillOpacity: 1 }).addTo(layer);
    });
  }
  controller.subscribe(render);
  map.getContainer().addEventListener('dblclick', event => {
    if (controller.state().active && !event.target.closest('.leaflet-control')) event.stopPropagation();
  }, { capture: true });
  map.on('moveend', () => { if (controller.state().active) render(controller.state()); });
  map.on('click', event => {
    if (!controller.state().active) return;
    const { lat, lng } = event.latlng.wrap();
    controller.addOrMove({ lat, lon: lng }, 'map');
  });
}

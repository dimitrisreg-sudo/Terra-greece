import { atlasPane } from '../../map/panes.js';
const styles = {
  segment: { color: '#24483d', weight: 3, dashArray: '5 4', opacity: .9 },
  route: { color: '#77502a', weight: 4, opacity: .95 },
  selection: { color: '#f3bd55', weight: 6, opacity: 1 },
};

export function createTrailLayer(leaflet, map, onSelect) {
  atlasPane(map, 'hiking-trails', true);
  const renderer = leaflet.canvas({ pane: 'hiking-trails', tolerance: 9 });
  const network = leaflet.layerGroup();
  const selection = leaflet.layerGroup();
  const layer = leaflet.layerGroup([network, selection]);

  const line = (record, options) => leaflet.polyline(record.lines, {
    pane: 'hiking-trails', renderer, bubblingMouseEvents: false, ...options,
  });

  const attribution = '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> (μονοπάτια)';
  return {
    setVisible(value) {
      if (value === map.hasLayer(layer)) return;
      if (value) {
        layer.addTo(map);
        map.attributionControl?.addAttribution(attribution);
      } else {
        layer.remove();
        renderer.remove();
        map.attributionControl?.removeAttribution(attribution);
      }
    },
    setRecords(records) {
      network.clearLayers();
      for (const record of records) {
        const style = record.route ? styles.route : styles.segment;
        line(record, { color: '#f5f4ef', weight: style.weight + 3, opacity: .8, interactive: false }).addTo(network);
        line(record, style).on('click', () => onSelect(record.key)).addTo(network);
      }
    },
    select(record) {
      selection.clearLayers();
      if (!record) return;
      line(record, { color: '#303630', weight: 9, interactive: false }).addTo(selection);
      line(record, { ...styles.selection, interactive: false }).addTo(selection);
    },
  };
}

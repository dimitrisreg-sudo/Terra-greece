import { CELL_ZOOM, createOccurrenceClusterIndex } from './occurrence-clusters.js';

const format = new Intl.NumberFormat('el-GR');
const number = value => format.format(value);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function createOccurrenceLayer(leaflet, map) {
  const layer = leaflet.layerGroup().addTo(map);
  const legend = element('details', '', 'occurrence-legend');
  const heading = element('summary');
  const speciesName = element('strong');
  const filters = element('span', '', 'occurrence-legend-scope');
  heading.append(speciesName, filters);
  const counts = element('p');
  const cellInfo = element('div', '', 'occurrence-cell-info');
  cellInfo.setAttribute('role', 'status');
  const sample = element('p');
  const explanation = element('p', 'Πράσινο: ομάδα κελιών. Ώχρα: κελί 0,1°. Ο αριθμός δείχνει διατηρημένες εγγραφές GBIF. Οι θέσεις είναι ενδεικτικές και οι αριθμοί δεν μετρούν άτομα ή σημερινή παρουσία.');
  const fit = element('button', 'Προσαρμογή χάρτη στα κελιά');
  fit.type = 'button';
  const legendBody = element('div', '', 'occurrence-legend-body');
  legendBody.append(cellInfo, counts, sample, explanation, fit);
  legend.append(heading, legendBody);
  legend.hidden = true;
  leaflet.DomEvent.disableClickPropagation(legend);
  leaflet.DomEvent.disableScrollPropagation(legend);
  map.getContainer().parentElement.append(legend);

  const markers = new Map();
  let data;
  let groupsAt;
  let activeZoom;

  function fitBounds(bounds, maxZoom) {
    const padding = Math.min(28, Math.floor(Math.min(map.getSize().x, map.getSize().y) / 8));
    map.fitBounds(bounds, { padding: [padding, padding], maxZoom, animate: false });
  }

  fit.onclick = () => {
    if (!data?.cells.length) return;
    const bounds = leaflet.latLngBounds([]);
    for (const { bounds: cell } of groupsAt(CELL_ZOOM)) bounds.extend(cell);
    fitBounds(bounds, CELL_ZOOM + 1);
  };

  function createMarker(group) {
    const cluster = group.cells > 1;
    const label = `${number(group.count)} εγγραφές GBIF ${cluster ? `σε ${number(group.cells)} κελιά. Μεγέθυνση ομάδας.` : 'σε κελί 0,1°. Προβολή πληροφοριών.'}`;
    const size = cluster ? Math.min(56, 34 + 5 * Math.log10(group.count)) : 32;
    const badge = element('span', number(group.count));
    badge.setAttribute('aria-hidden', 'true');
    const marker = leaflet.marker(group.position, {
      icon: leaflet.divIcon({
        html: badge,
        className: 'occurrence-marker ' + (cluster ? 'occurrence-cluster' : 'occurrence-cell'),
        iconSize: [size, size],
      }),
      title: label,
      autoPanOnFocus: false,
      riseOnHover: true,
    });
    marker.on('add', () => marker.getElement()?.setAttribute('aria-label', label));
    if (cluster) {
      marker.on('click', () => fitBounds(group.bounds, CELL_ZOOM));
    } else {
      marker.on('click', () => {
        legend.open = true;
        cellInfo.replaceChildren(element('p', `${number(group.count)} διατηρημένες εγγραφές GBIF στο κελί 0,1°.`),
          element('p', `${number(group.unknownAccuracy)} χωρίς δηλωμένη χωρική ακρίβεια. Ο δείκτης δείχνει το κέντρο του κελιού.`));
        legendBody.scrollTop = 0;
      });
    }
    return marker;
  }

  function clearMarkers() {
    layer.clearLayers();
    markers.clear();
  }

  function render() {
    legend.hidden = !data || !map.hasLayer(layer);
    if (legend.hidden) return;
    const zoom = Math.min(CELL_ZOOM, Math.floor(map.getZoom()));
    if (zoom !== activeZoom) {
      clearMarkers();
      activeZoom = zoom;
    }
    const viewport = map.getBounds();
    const visible = groupsAt(zoom).filter(group => viewport.contains(group.position));
    const keys = new Set(visible.map(group => group.key));
    for (const [key, marker] of markers) {
      if (keys.has(key)) continue;
      layer.removeLayer(marker);
      markers.delete(key);
    }
    for (const group of visible) {
      if (!markers.has(group.key)) markers.set(group.key, createMarker(group).addTo(layer));
    }
  }

  map.on('zoomend moveend', render);
  layer.on('add', render);
  layer.on('remove', () => { legend.hidden = true; });

  function clear() {
    data = undefined;
    groupsAt = undefined;
    activeZoom = undefined;
    clearMarkers();
    legend.hidden = true;
    legend.open = false;
    cellInfo.replaceChildren();
  }

  return {
    layer, clear,
    show(result) {
      clear();
      data = result;
      groupsAt = createOccurrenceClusterIndex(result.cells);
      speciesName.textContent = result.name + ' · Καταγραφές GBIF';
      filters.textContent = result.filters;
      counts.textContent = `GBIF: ${number(result.total)} · Ανακτήθηκαν: ${number(result.retrieved)} · Διατηρήθηκαν: ${number(result.retained)} · Κελιά: ${number(result.cells.length)}`;
      sample.textContent = result.interrupted
        ? 'Μερικό δείγμα · Η ανάκτηση διακόπηκε.'
        : result.limited ? 'Μερικό δείγμα · Ανώτατο όριο ανάκτησης 1.200 εγγραφών.' : '';
      sample.hidden = !sample.textContent;
      fit.disabled = !result.cells.length;
      if (!map.hasLayer(layer)) layer.addTo(map);
      else render();
    },
  };
}

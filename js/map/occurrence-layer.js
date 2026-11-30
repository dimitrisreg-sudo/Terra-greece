import { publicationDecision } from '../features/species/publication-policy.js';
import { CELL_ZOOM, createOccurrenceClusterIndex } from './occurrence-clusters.js';

import { createOccurrenceHeatLayer, HEAT_COLORS, occurrenceHeatmap } from './occurrence-heatmap.js';

const format = new Intl.NumberFormat('el-GR');
const number = value => format.format(value);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function createOccurrenceLayer(leaflet, map, decide = publicationDecision) {
  const layer = leaflet.layerGroup();
  const markerLayer = leaflet.layerGroup().addTo(layer);
  const heatLayer = createOccurrenceHeatLayer(leaflet, map);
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
  const densityLegend = element('div', '', 'occurrence-density-legend');
  const densityScale = element('div', '', 'occurrence-density-scale');
  densityScale.setAttribute('role', 'img');
  const minLabel = element('span');
  const maxLabel = element('span');
  const ramp = element('span', '', 'occurrence-density-ramp');
  ramp.setAttribute('aria-hidden', 'true');
  for (const color of HEAT_COLORS) {
    const swatch = element('span');
    swatch.style.backgroundColor = color;
    ramp.append(swatch);
  }
  densityScale.append(minLabel, ramp, maxLabel);
  densityLegend.append(densityScale, element('p', 'Σχετική ένταση στο τρέχον δείγμα, σε λογαριθμικές κλάσεις. Το χρώμα δείχνει πυκνότητα καταγεγραμμένων παρατηρήσεων ανά κελί 0,1°. Δεν εκτιμά αφθονία, καταλληλότητα ενδιαιτήματος ή σημερινή παρουσία.'));
  const empty = element('p', 'Δεν υπάρχουν έγκυρα κελιά καταγραφών για τα επιλεγμένα φίλτρα.');
  const fit = element('button', 'Προσαρμογή χάρτη στα κελιά');
  fit.type = 'button';
  const legendBody = element('div', '', 'occurrence-legend-body');
  legendBody.append(cellInfo, counts, sample, empty, explanation, densityLegend, fit);
  legend.append(heading, legendBody);
  legend.hidden = true;
  leaflet.DomEvent.disableClickPropagation(legend);
  leaflet.DomEvent.disableScrollPropagation(legend);
  map.getContainer().parentElement.append(legend);

  const markers = new Map();
  let data;
  let groupsAt;
  let activeZoom;
  let mode = 'clusters';
  let heatPaths;
  let heatData;

  function canDisplay(result) {
    const decision = decide(result.speciesKey, result.release);
    return decision.mode === 'aggregated' && Array.isArray(result.cells)
      && result.cells.every(cell => Number.isSafeInteger(cell.count) && cell.count >= decision.minCellCount);
  }

  function removeHeatmap() {
    if (heatPaths && layer.hasLayer(heatPaths)) layer.removeLayer(heatPaths);
    heatLayer.detach();
    heatPaths = undefined;
  }

  function renderMode() {
    if (data && decide(data.speciesKey, data.release).mode !== 'aggregated') {
      clear();
      return;
    }
    const density = mode === 'heatmap';
    const hasCells = Boolean(data?.cells.length);
    empty.hidden = hasCells;
    explanation.hidden = density || !hasCells;
    densityLegend.hidden = !density || !hasCells;
    cellInfo.hidden = density;
    if (data) speciesName.textContent = data.name + (density ? ' · Πυκνότητα GBIF' : ' · Καταγραφές GBIF');
    if (density) {
      if (layer.hasLayer(markerLayer)) layer.removeLayer(markerLayer);
      if (hasCells && map.hasLayer(layer) && !heatPaths) {
        const result = heatData ??= occurrenceHeatmap(data.cells);
        heatPaths = heatLayer.build(result.cells);
        const equal = result.min === result.max;
        ramp.classList.toggle('uniform', equal);
        minLabel.textContent = equal ? 'Ίση ένταση · ' + number(result.min) : number(result.min);
        maxLabel.textContent = equal ? '' : number(result.max);
        densityScale.setAttribute('aria-label', equal
          ? `Ίση ένταση, ${number(result.min)} εγγραφές ανά κελί`
          : `Από ${number(result.min)} έως ${number(result.max)} εγγραφές ανά κελί`);
      }
      if (hasCells && heatPaths && !layer.hasLayer(heatPaths)) layer.addLayer(heatPaths);
    } else {
      removeHeatmap();
      if (!layer.hasLayer(markerLayer)) layer.addLayer(markerLayer);
    }
    render();
  }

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
    markerLayer.clearLayers();
    markers.clear();
  }

  function render() {
    if (data && decide(data.speciesKey, data.release).mode !== 'aggregated') {
      clear();
      return;
    }
    legend.hidden = !data || !map.hasLayer(layer);
    if (legend.hidden || mode === 'heatmap') return;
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
      markerLayer.removeLayer(marker);
      markers.delete(key);
    }
    for (const group of visible) {
      if (!markers.has(group.key)) markers.set(group.key, createMarker(group).addTo(markerLayer));
    }
  }

  map.on('zoomend moveend', render);
  layer.on('add', renderMode);
  layer.on('remove', () => {
    legend.hidden = true;
    removeHeatmap();
  });
  layer.addTo(map);

  function clear() {
    data = undefined;
    groupsAt = undefined;
    activeZoom = undefined;
    clearMarkers();
    removeHeatmap();
    heatData = undefined;
    legend.hidden = true;
    legend.open = false;
    cellInfo.replaceChildren();
  }

  return {
    layer, clear,
    get mode() { return mode; },
    setMode(next) {
      if (next === mode || !['clusters', 'heatmap'].includes(next)) return;
      mode = next;
      renderMode();
    },
    show(result) {
      clear();
      if (!canDisplay(result)) return;
      data = result;
      groupsAt = createOccurrenceClusterIndex(result.cells);
      filters.textContent = result.filters;
      counts.textContent = `GBIF: ${number(result.total)} · Ανακτήθηκαν: ${number(result.retrieved)} · Διατηρήθηκαν: ${number(result.retained)} · Κελιά: ${number(result.cells.length)}`;
      sample.textContent = result.interrupted
        ? 'Μερικό δείγμα · Η ανάκτηση διακόπηκε.'
        : result.limited ? 'Μερικό δείγμα · Ανώτατο όριο ανάκτησης 1.200 εγγραφών.' : '';
      sample.hidden = !sample.textContent;
      fit.disabled = !result.cells.length;
      if (!map.hasLayer(layer)) layer.addTo(map);
      renderMode();
    },
  };
}

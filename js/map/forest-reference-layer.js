import { forestReferences } from '../features/species/forest-references.js';

export function createForestReferenceLayer(leaflet, map) {
  const group = leaflet.layerGroup().addTo(map);
  let previousView;
  function clear() {
    group.clearLayers();
    if (!previousView) return;
    const { center, zoom } = previousView;
    previousView = undefined;
    map.invalidateSize({ pan: false });
    map.setView(center, zoom, { animate: false });
  }
  function show(item) {
    clear();
    const records = forestReferences(item);
    for (const reference of records) {
      const exact = reference.basis === 'species';
      const marker = leaflet.circleMarker(reference.position, {
        radius: 8, color: exact ? '#174a37' : '#b45309',
        fillColor: exact ? '#228550' : '#fff3d4', fillOpacity: exact ? .96 : .9,
        opacity: 1, weight: exact ? 2 : 3, bubblingMouseEvents: false,
        className: 'forest-reference-marker ' + (exact ? 'forest-reference-exact' : 'forest-reference-genus')
      });
      const popup = document.createElement('div');
      const heading = document.createElement('strong');
      heading.textContent = reference.area;
      const report = document.createElement('p');
      report.textContent = (exact ? 'Αναφερόμενο είδος: ' : 'Αναφέρεται μόνο το γένος: ') + reference.reported.join(', ');
      const note = document.createElement('small');
      note.textContent = exact
        ? 'Ενδεικτική θέση της περιοχής, όχι σημείο παρατήρησης.'
        : 'Ενδεικτική θέση της περιοχής. Δεν τεκμηριώνεται ποιο είδος του γένους υπάρχει.';
      popup.append(heading, report, note);
      marker.bindPopup(popup);
      marker.bindTooltip(reference.area);
      marker.addTo(group);
    }
    if (records.length) {
      previousView = { center: map.getCenter(), zoom: map.getZoom() };
      const bounds = leaflet.latLngBounds(records.map(record => record.position));
      map.invalidateSize({ pan: false });
      const bottom = Math.min(220, Math.round(map.getSize().y * .42));
      map.fitBounds(bounds, { paddingTopLeft: [28, 28], paddingBottomRight: [28, bottom], maxZoom: 9, animate: false });
    }
    return records;
  }
  return { show, clear };
}

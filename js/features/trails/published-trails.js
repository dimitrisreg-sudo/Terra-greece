import { atlasPane } from '../../map/panes.js';

export const ANKO = Object.freeze({
  source: 'ΑΝΚΟ Δυτικής Μακεδονίας Α.Ε.',
  title: 'Ορειβατικά μονοπάτια Ε4 και Ε6 · Δυτική Μακεδονία',
  year: 2014,
  url: 'https://www.geodm.gr/dataset/84g-600/resource/d19433fa-c724-49ad-8b89-ec7690ffd281',
  license: 'CC BY-SA 3.0 Ελλάδα',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/gr/',
});
const dataUrl = new URL('../../../data/trails/anko-west-macedonia-2014.geojson', import.meta.url);
const colors = { E4: '#1ca9dd', E6: '#bd75ec' };

export function validatePublishedTrails(data) {
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features) || !data.features.length)
    throw new Error('Invalid published trail dataset');
  const ids = new Set();
  for (const feature of data.features) {
    const { id, properties, geometry } = feature;
    if (feature.type !== 'Feature' || typeof id !== 'string' || ids.has(id) ||
      !Object.hasOwn(colors, properties?.route) || !Number.isFinite(properties.length_m) || properties.length_m <= 0 ||
      geometry?.type !== 'LineString' || !Array.isArray(geometry.coordinates) || geometry.coordinates.length < 2 ||
      !geometry.coordinates.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) &&
        p[0] >= 19 && p[0] <= 30 && p[1] >= 34 && p[1] <= 42))
      throw new Error('Invalid published trail feature');
    ids.add(id);
  }
  return data;
}

const node = (tag, text) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
};
const link = (label, href) => {
  const anchor = node('a', label);
  anchor.href = href;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  return anchor;
};

function popupContent(feature) {
  const body = node('div');
  body.append(node('strong', 'Ευρωπαϊκό μονοπάτι ' + feature.properties.route),
    node('p', 'Μήκος τμήματος: ' + new Intl.NumberFormat('el-GR', { maximumFractionDigits: 2 }).format(feature.properties.length_m / 1000) + ' km'),
    node('p', 'Δυτική Μακεδονία · Καταγραφή 2014 · Κλίμακα 1:50.000'),
    link(ANKO.source, ANKO.url), node('p', 'Δεν αποτελεί επιβεβαίωση σημερινής βατότητας ή συντήρησης.'));
  return body;
}

export function createPublishedTrails({ leaflet, map, registry, ownsMapClick = () => false, fetcher = (...args) => fetch(...args) }) {
  atlasPane(map, 'published-trails', true);
  let layer, pending;
  let visible = false;
  let status = 'idle';
  let count = 0;
  let popup;
  const listeners = new Set();
  const state = () => ({ visible, status, count });
  const publish = () => {
    registry.refresh();
    for (const listener of listeners) listener(state());
  };
  const display = () => {
    if (visible && layer && !map.hasLayer(layer)) layer.addTo(map);
    else if (!visible && layer && map.hasLayer(layer)) {
      layer.remove();
      if (popup) map.closePopup(popup);
      popup = undefined;
    }
  };
  const setVisible = async value => {
    visible = Boolean(value);
    display();
    if (!visible || layer || pending) { publish(); return pending; }
    status = 'loading';
    publish();
    pending = (async () => {
      try {
        const response = await fetcher(dataUrl);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = validatePublishedTrails(await response.json());
        const style = feature => ({ pane: 'published-trails', color: colors[feature.properties.route],
          weight: 5, opacity: .93, bubblingMouseEvents: false });
        const outline = leaflet.geoJSON(data, { style: feature => ({ ...style(feature), color: '#f5f4ef', weight: 8, opacity: .8, interactive: false }) });
        const lines = leaflet.geoJSON(data, { style, onEachFeature: (feature, path) => path.on('click', event => {
          if (ownsMapClick()) return;
          popup = leaflet.popup().setLatLng(event.latlng).setContent(popupContent(feature)).openOn(map);
        }) });
        layer = leaflet.featureGroup([outline, lines]);
        layer.options.attribution = '<a href="' + ANKO.url + '">ΑΝΚΟ · Ε4/Ε6 (2014)</a> · <a href="' + ANKO.licenseUrl + '">' + ANKO.license + '</a>';
        count = data.features.length;
        status = 'ready';
        display();
      } catch {
        status = 'error';
        visible = false;
      } finally {
        pending = undefined;
        publish();
      }
    })();
    return pending;
  };
  registry.register({
    id: 'manager-published-trails', group: 'routes', kind: 'toggle', label: 'ΑΝΚΟ · Ε4 και Ε6 (2014)',
    read: () => ({ checked: visible, status: visible ? status === 'ready' ? count + ' τμήματα · Δυτική Μακεδονία' : status :
      status === 'error' ? 'Αποτυχία φόρτωσης — επανενεργοποίησε' : '' }),
    set: setVisible,
  });
  return {
    state,
    setVisible,
    subscribe(listener) { listeners.add(listener); listener(state()); return () => listeners.delete(listener); },
    zoomTo() {
      if (visible && layer && layer.getBounds().isValid()) map.fitBounds(layer.getBounds(), { padding: [24, 24] });
    },
  };
}

export function renderPublishedTrails(content, controller) {
  const fieldset = node('fieldset');
  fieldset.className = 'trail-published';
  fieldset.append(node('legend', 'Διαδρομές από άλλες πηγές'));
  const label = node('label');
  label.className = 'option';
  const toggle = node('input');
  toggle.type = 'checkbox';
  toggle.id = 'ankoTrailVisibility';
  label.append(toggle, ' Ε4 και Ε6 · Δυτική Μακεδονία');
  const status = node('p');
  status.className = 'muted';
  status.setAttribute('role', 'status');
  const zoom = node('button', 'Μετάβαση στις διαδρομές');
  zoom.type = 'button';
  zoom.className = 'action';
  zoom.id = 'zoomPublishedTrails';
  const legend = node('p', 'Γαλάζιο: Ε4 · Μωβ: Ε6');
  legend.className = 'muted';
  const source = node('p');
  source.className = 'muted';
  source.append(link('Πηγή: ΑΝΚΟ (2014)', ANKO.url), ' · ', link(ANKO.license, ANKO.licenseUrl),
    ' · Κλίμακα 1:50.000. Δεν επιβεβαιώνει τη σημερινή κατάσταση.');
  fieldset.append(label, status, zoom, legend, source);
  content.append(fieldset);
  toggle.onchange = () => controller.setVisible(toggle.checked);
  zoom.onclick = () => controller.zoomTo();
  return controller.subscribe(({ visible, status: state, count }) => {
    toggle.checked = visible;
    zoom.disabled = !visible || state !== 'ready';
    status.textContent = state === 'error' ? 'Η φόρτωση απέτυχε. Ενεργοποίησε ξανά το επίπεδο.' :
      visible && state === 'loading' ? 'Φόρτωση διαδρομών…' :
      visible && state === 'ready' ? count + ' χαρτογραφημένα τμήματα.' : 'Ενεργοποίησε για εμφάνιση χωρίς αναζήτηση Overpass.';
  });
}

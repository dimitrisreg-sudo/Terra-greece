import { atlasPane } from '../../map/panes.js';
import { importVectors } from './import.js';
import { routeCopy } from './route-copy.js';

const palette = ['#67416a', '#006f91', '#9c4a24', '#237251'];
const fields = [
  ['title', 'Τίτλος'], ['authority', 'Φορέας ή πηγή'], ['originalCrs', 'Αρχικό CRS (τεκμηρίωση)'],
  ['date', 'Ημερομηνία αποτύπωσης'], ['license', 'Άδεια'], ['redistribution', 'Όροι αναδιανομής'], ['notes', 'Σημειώσεις και περιορισμοί'],
];
const node = (tag, text) => {
  const result = document.createElement(tag);
  if (text !== undefined) result.textContent = text;
  return result;
};
function button(text, action) {
  const control = node('button', text);
  control.type = 'button';
  control.className = 'action';
  control.onclick = action;
  return control;
}
function field(name, input) {
  const label = node('label', name);
  label.className = 'field';
  label.append(input);
  return label;
}
const countVertices = values => typeof values[0] === 'number' ? 1 : values.reduce((sum, child) => sum + countVertices(child), 0);

export function createGisPanel(leaflet, map, copyRoute, isMeasuring, registry, privateView = () => false) {
  const datasets = [];
  let inspectOnMap;
  atlasPane(map, 'local-gis', true);
  const renderer = leaflet.canvas({ pane: 'local-gis', padding: .2 });
  let sequence = 0;
  function setVisible(entry, visible) {
    if (visible) entry.layer.addTo(map);
    else entry.layer.remove();
    syncOrder();
    registry?.refresh();
  }
  function syncOrder() {
    for (const entry of datasets) if (map.hasLayer(entry.layer)) entry.layer.bringToFront();
  }
  function draw(entry) {
    const style = () => ({ color: entry.color, weight: 3, opacity: entry.opacity, fillOpacity: entry.opacity * .25, bubblingMouseEvents: false });
    return leaflet.geoJSON(entry.data, {
      pane: 'local-gis', renderer, style,
      pointToLayer: (_feature, latlng) => leaflet.circleMarker(latlng, {
        ...style(), pane: 'local-gis', renderer, radius: 6, weight: 2, fillOpacity: entry.opacity,
      }),
      onEachFeature(feature, layer) {
        layer.on('click', () => { if (!isMeasuring?.()) inspectOnMap?.(entry, entry.data.features.indexOf(feature)); });
      },
    });
  }

  return function render(container) {
    const panel = node('section');
    panel.className = 'gis-panel';
    panel.innerHTML = `
      <h3>Τοπικά επίπεδα GIS</h3>
      <p>Εισαγωγή KML, KMZ, GeoJSON, GPX, ZIP ή SHP, SHX, DBF και PRJ (προαιρετικό CPG).</p>
      <p class="muted">Τα αρχεία μένουν στον browser μέχρι την ανανέωση. Η μετάβαση μπορεί να φορτώσει πλακίδια της αντίστοιχης περιοχής.</p>
      <label class="field">Αρχεία GIS<input id="gisFiles" type="file" multiple accept=".kml,.kmz,.geojson,.json,.gpx,.zip,.shp,.shx,.dbf,.prj,.cpg"></label>
      <label class="field">Κωδικοποίηση DBF<select id="gisEncoding"><option value="auto">Αυτόματη αναγνώριση</option><option value="windows-1253">Windows-1253</option><option value="utf-8">UTF-8</option></select></label>
      <div id="gisImportActions" class="gis-actions"></div><div id="gisPreview"></div>
      <p id="gisStatus" role="status"></p><div id="gisLayers"></div>
    `;
    container.append(panel);
    const find = id => panel.querySelector('#' + id);
    const input = find('gisFiles');
    const status = find('gisStatus');
    const list = find('gisLayers');
    const preview = find('gisPreview');
    const inspectors = new Map();
    const controls = new Map();
    function syncControls() {
      datasets.forEach((entry, index) => {
        const control = controls.get(entry);
        if (!control) return;
        control.show.checked = map.hasLayer(entry.layer);
        control.up.disabled = index === 0;
        control.down.disabled = index === datasets.length - 1;
        control.zoom.disabled = privateView();
      });
    }
    function reorder(entry, shift) {
      const index = datasets.indexOf(entry);
      const target = index + shift;
      if (target < 0 || target >= datasets.length) return;
      const focused = document.activeElement;
      [datasets[index], datasets[target]] = [datasets[target], datasets[index]];
      for (const dataset of datasets) list.append(controls.get(dataset).row);
      syncOrder();
      syncControls();
      if (!focused.disabled) focused.focus();
      else controls.get(entry)[shift < 0 ? 'down' : 'up'].focus();
      status.textContent = 'Η σειρά των τοπικών επιπέδων ενημερώθηκε.';
    }
    let files;
    let active;
    const retry = button('Εισαγωγή με επιλεγμένη κωδικοποίηση', () => load());
    const cancel = button('Ακύρωση εισαγωγής', () => {
      active?.abort();
      active = undefined;
      files = undefined;
      input.value = '';
      retry.hidden = cancel.hidden = true;
      preview.replaceChildren();
      status.textContent = 'Η εισαγωγή ακυρώθηκε.';
    });
    retry.hidden = cancel.hidden = true;
    find('gisImportActions').append(retry, cancel);

    function renderEntry(entry) {
      const row = node('section');
      const visibility = node('label');
      visibility.className = 'option';
      const show = node('input');
      show.type = 'checkbox';
      show.checked = map.hasLayer(entry.layer);
      const caption = node('span', entry.name + ' · EPSG:' + entry.crs);
      visibility.append(show, caption);
      show.onchange = () => setVisible(entry, show.checked);
      const bounds = entry.layer.getBounds();
      const extent = [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()].map(n => n.toFixed(5)).join(' / ');
      const facts = node('p', `${entry.data.features.length} στοιχεία · Έκταση WGS84 (Δ/Ν/Α/Β): ${extent}`);
      const metadata = node('details');
      metadata.append(node('summary', 'Μεταδεδομένα και εμφάνιση'));
      for (const [key, name] of fields) {
        const input = node(key === 'notes' ? 'textarea' : 'input');
        input.maxLength = key === 'notes' ? 1000 : 160;
        input.value = key === 'title' ? entry.name : entry.meta[key] ?? '';
        input.placeholder = 'Άγνωστο';
        input.onchange = () => {
          if (key === 'title') {
            entry.name = input.value.trim() || entry.name;
            input.value = entry.name;
            caption.textContent = entry.name + ' · EPSG:' + entry.crs;
            registry?.refresh();
            zoom.setAttribute('aria-label', 'Μετάβαση: ' + entry.name);
            remove.setAttribute('aria-label', 'Αφαίρεση: ' + entry.name);
          } else entry.meta[key] = input.value.trim();
        };
        metadata.append(field(name, input));
      }
      const color = node('input');
      color.type = 'color'; color.value = entry.color;
      const opacity = node('input');
      opacity.type = 'range'; opacity.min = 0; opacity.max = 100; opacity.value = entry.opacity * 100;
      const style = () => {
        entry.color = color.value;
        entry.opacity = Number(opacity.value) / 100;
        entry.layer.setStyle({ color: entry.color, opacity: entry.opacity, fillOpacity: entry.opacity * .25 });
      };
      color.oninput = opacity.oninput = style;
      metadata.append(field('Χρώμα επιπέδου', color), field('Αδιαφάνεια γραμμής (%)', opacity));

      const inspector = node('details');
      inspector.append(node('summary', 'Επιθεώρηση στοιχείου'));
      const index = node('input');
      index.type = 'number'; index.min = 1; index.max = entry.data.features.length; index.step = 1;
      const values = node('div');
      function inspect(position) {
        if (!Number.isInteger(position) || position < 0 || position >= entry.data.features.length) return;
        entry.selected = position;
        index.value = position + 1;
        const feature = entry.data.features[position];
        const description = node('dl');
        for (const [key, value] of [['Τύπος γεωμετρίας', feature.geometry.type], ...Object.entries(feature.properties)]) {
          description.append(node('dt', key), node('dd', typeof value === 'string' ? value : JSON.stringify(value)));
        }
        values.replaceChildren(description);
        if (['LineString', 'MultiLineString'].includes(feature.geometry.type)) values.append(button('Αντιγραφή στον Σχεδιασμό', async () => {
          try { await copyRoute(routeCopy(feature, entry.name)); }
          catch (error) { status.textContent = error.message; }
        }));
      }
      index.onchange = () => inspect(Number(index.value) - 1);
      inspector.append(field('Αριθμός στοιχείου', index), values);
      inspect(entry.selected ?? 0);
      inspectors.set(entry, position => { inspector.open = true; inspect(position); });
      const zoom = button('Μετάβαση', () => {
        if (privateView()) {
          status.textContent = 'Η μετάβαση GIS είναι ανενεργή στην ιδιωτική προβολή.';
          return;
        }
        map.fitBounds(bounds, { maxZoom: 16 });
      });
      zoom.setAttribute('aria-label', 'Μετάβαση: ' + entry.name);
      const remove = button('Αφαίρεση', () => {
        entry.layer.remove();
        datasets.splice(datasets.indexOf(entry), 1);
        inspectors.delete(entry);
        controls.delete(entry);
        entry.unregister?.();
        row.remove();
        syncControls();
        input.focus();
      });
      remove.setAttribute('aria-label', 'Αφαίρεση: ' + entry.name);
      const actions = node('div');
      actions.className = 'gis-actions';
      actions.append(zoom, remove);
      const up = button('Πιο πίσω', () => reorder(entry, -1));
      const down = button('Πιο μπροστά', () => reorder(entry, 1));
      actions.append(up, down);
      row.append(visibility, facts, metadata, inspector, actions);
      controls.set(entry, { row, up, down, show, zoom });
      return row;
    }

    async function load() {
      if (!files?.length) return;
      active?.abort();
      const session = new AbortController();
      active = session;
      cancel.hidden = false;
      retry.hidden = true;
      preview.replaceChildren();
      status.textContent = 'Ανάγνωση τοπικών αρχείων…';
      try {
        const results = await importVectors(files, globalThis.proj4, { encoding: find('gisEncoding').value, signal: session.signal });
        if (active !== session) return;
        const added = results.map(dataset => ({ ...dataset, color: palette[(datasets.length + results.indexOf(dataset)) % palette.length],
          opacity: 1, meta: { originalCrs: 'EPSG:' + dataset.crs },
          vertices: dataset.data.features.reduce((sum, feature) => sum + countVertices(feature.geometry.coordinates), 0) }));
        const all = [...datasets, ...added];
        if (all.length > 12 || all.reduce((sum, entry) => sum + entry.vertices, 0) > 200000
          || all.reduce((sum, entry) => sum + entry.data.features.length, 0) > 10000) throw new Error('Υπέρβαση ορίου επιπέδων ή γεωμετρίας στη συνεδρία.');
        for (const entry of added) entry.layer = draw(entry);
        let rows;
        try {
          for (const entry of added) entry.layer.addTo(map);
          rows = added.map(renderEntry);
        } catch (error) {
          for (const entry of added) { entry.layer.remove(); inspectors.delete(entry); controls.delete(entry); }
          throw error;
        }
        datasets.push(...added);
        list.append(...rows);
        for (const entry of added) entry.unregister = registry?.register({
          id: 'local-gis-' + ++sequence, group: 'personal', kind: 'gis', label: () => entry.name,
          read: () => ({ checked: map.hasLayer(entry.layer) }),
          set: visible => setVisible(entry, visible),
        });
        syncControls();
        files = undefined;
        status.textContent = `Εισήχθησαν ${results.length} επίπεδα.`;
      } catch (error) {
        if (active !== session) return;
        status.textContent = error.message;
        for (const [encoding, sample] of error.previews ?? []) preview.append(node('p', encoding + ': ' + sample));
        retry.hidden = false;
      } finally {
        if (active === session) {
          active = undefined;
          cancel.hidden = !files;
        }
      }
    }
    input.onchange = () => {
      files = [...input.files];
      input.value = '';
      if (files.length) load();
    };
    list.append(...datasets.map(renderEntry));
    const unsubscribe = registry?.subscribe(syncControls);
    syncControls();
    inspectOnMap = (entry, position) => inspectors.get(entry)?.(position);
    return () => { unsubscribe?.(); active?.abort(); active = undefined; files = undefined; inspectOnMap = undefined; };
  };
}

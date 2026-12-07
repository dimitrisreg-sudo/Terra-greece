import { parseCoordinate } from './controller.js';
import { displayPath, maxVertices, mercatorLimit } from './geodesy.js';

const number = new Intl.NumberFormat('el-GR', { maximumSignificantDigits: 7 });
const coordinates = ({ lat, lon }) => lat.toFixed(7) + ', ' + lon.toFixed(7);

export function renderMeasurementPanel(content, controller, exit, gpsActive) {
  const panel = document.createElement('section');
  panel.className = 'measurement-panel';
  panel.innerHTML = `
    <label for="measureMode">Ενεργό εργαλείο</label>
    <select id="measureMode">
      <option value="distance">Απόσταση</option>
      <option value="area">Εμβαδόν</option>
      <option value="coordinates">Συντεταγμένες</option>
    </select>
    <p id="measureHelp"></p>
    <p id="measureGps" class="muted" hidden>Η συνεδρία GPS διατηρείται. Το αυτόματο κεντράρισμα είναι ανενεργό και μπορείς να το ενεργοποιήσεις ξανά στο GPS.</p>
    <form class="measurement-form" novalidate>
      <label>Γεωγραφικό πλάτος<input id="measureLat" type="text" inputmode="decimal" autocomplete="off"></label>
      <label>Γεωγραφικό μήκος<input id="measureLon" type="text" inputmode="decimal" autocomplete="off"></label>
      <button class="action" id="measureSubmit" type="submit">Προσθήκη</button>
      <button class="action" id="measureReplace" type="button">Αντικατάσταση επιλεγμένης κορυφής</button>
    </form>
    <p id="measureReference" class="muted">Δεκαδικές μοίρες WGS84 (EPSG:4326).</p>
    <div id="measureVertexRow">
      <label for="measureVertex">Επιλεγμένη κορυφή</label>
      <select id="measureVertex"></select>
      <button class="action" id="measureMove" type="button" aria-pressed="false">Μετακίνηση στον χάρτη</button>
    </div>
    <div class="measurement-actions">
      <button class="action" id="measureRemove" type="button">Αφαίρεση</button>
      <button class="action" id="measureUndo" type="button">Αναίρεση</button>
      <button class="action" id="measureClear" type="button">Εκκαθάριση</button>
      <button class="action" id="measureExit" type="button">Έξοδος</button>
    </div>
    <p id="measureResult" role="status"></p>
    <p id="measureMessage" role="status"></p>
    <label id="measureCopyRow" hidden>Συντεταγμένες για αντιγραφή<input id="measureCopy" type="text" readonly></label>
    <p id="measureLimits" class="muted"></p>
  `;
  content.append(panel);
  const find = id => panel.querySelector('#' + id);
  const lat = find('measureLat');
  const lon = find('measureLon');
  lat.setAttribute('aria-describedby', 'measureReference');
  lon.setAttribute('aria-describedby', 'measureReference');
  const selectedVertex = find('measureVertex');
  const modeSelect = find('measureMode');
  find('measureCopy').onclick = event => event.currentTarget.select();
  modeSelect.onchange = () => controller.setMode(modeSelect.value);
  const point = () => ({ lat: parseCoordinate(lat.value), lon: parseCoordinate(lon.value) });
  panel.querySelector('form').onsubmit = event => {
    event.preventDefault();
    controller.addOrMove(point(), 'manual', false);
  };
  find('measureReplace').onclick = () => controller.addOrMove(point(), 'manual', true);
  selectedVertex.onchange = () => controller.select(Number(selectedVertex.value));
  find('measureMove').onclick = () => controller.toggleMove();
  find('measureRemove').onclick = () => controller.remove();
  find('measureUndo').onclick = () => controller.undo();
  find('measureClear').onclick = () => controller.clear();
  find('measureExit').onclick = exit;
  if (gpsActive) {
    find('measureGps').hidden = false;
    find('measureExit').textContent = 'Έξοδος στο GPS';
  }
  let previousPoints;
  let previousSelection;
  let previousMode;
  function show(id, value) {
    const element = find(id);
    if (element.textContent !== value) element.textContent = value;
  }
  controller.setActive(true);
  const unsubscribe = controller.subscribe(({ mode, points, selected, moving, result, message, canUndo }) => {
    const inspecting = mode === 'coordinates';
    const area = mode === 'area';
    const current = points[selected];
    modeSelect.value = mode;
    find('measureVertexRow').hidden = inspecting;
    find('measureReplace').hidden = inspecting;
    find('measureReplace').disabled = !current;
    find('measureMove').disabled = !current;
    find('measureMove').setAttribute('aria-pressed', String(moving));
    find('measureRemove').disabled = !current;
    find('measureUndo').disabled = !canUndo;
    find('measureClear').disabled = !points.length;
    find('measureCopyRow').hidden = !(inspecting && current);
    find('measureCopy').value = inspecting && current ? coordinates(current) : '';
    if (points !== previousPoints) {
      selectedVertex.replaceChildren(...points.map((p, index) => new Option((index + 1) + ' · ' + coordinates(p), index)));
    }
    selectedVertex.disabled = !points.length;
    selectedVertex.value = String(selected);
    if (points !== previousPoints || selected !== previousSelection || mode !== previousMode) {
      lat.value = current?.lat ?? '';
      lon.value = current?.lon ?? '';
    }
    previousPoints = points;
    previousSelection = selected;
    previousMode = mode;
    show('measureSubmit', inspecting ? 'Επιθεώρηση' : 'Προσθήκη');
    show('measureHelp', inspecting ? 'Πάτησε στον χάρτη ή εισήγαγε συντεταγμένες.'
      : moving ? 'Πάτησε στον χάρτη για να μετακινήσεις την επιλεγμένη κορυφή.'
      : 'Πρόσθεσε κορυφές στον χάρτη ή με τις συντεταγμένες τους.');
    show('measureResult', inspecting ? (current ? (current.source === 'map' ? 'Επιλογή χάρτη' : 'Χειροκίνητη εισαγωγή')
      + ' · ' + coordinates(current) : 'Δεν έχει επιλεγεί σημείο.')
      : points.length + ' κορυφές · ' + (area ? (result
        ? 'Περίμετρος ' + number.format(result.perimeter) + ' m · Εμβαδόν ' + number.format(result.area) + ' m²'
        : 'Περίμετρος και εμβαδόν μη διαθέσιμα')
        : 'Απόσταση ' + (result === undefined ? 'μη διαθέσιμη' : number.format(result) + ' m')));
    const hiddenGeometry = points.some(p => Math.abs(p.lat) > mercatorLimit)
      || (points.length > 1 && !displayPath(points, area && Boolean(result), points[0].lon).length && !message);
    show('measureMessage', message || (hiddenGeometry ? 'Μέρος της γεωμετρίας βρίσκεται εκτός της απεικόνισης Web Mercator.' : ''));
    show('measureLimits', inspecting ? 'Οι συντεταγμένες προέρχονται από τον χάρτη ή από χειροκίνητη εισαγωγή.'
      : 'Έως ' + maxVertices + ' κορυφές. Οριζόντια εκτίμηση σε σφαίρα, ακατάλληλη για κτηματολογική ή νομική χρήση.'
        + (area ? ' Ένα απλό περίγραμμα χωρίς οπές.' : ' Οι ακμές δεν ακολουθούν μονοπάτια.'));
  });
  return () => {
    unsubscribe();
    controller.setActive(false);
  };
}

import { parseCoordinate } from '../measurements/controller.js';
import { downloadBackup, encodeBackup, readBackup } from './backup.js';
import { categories, filterPlaces } from './model.js';

export function renderPlacePanel(content, controller, layer, map, initialPoint) {
  const panel = document.createElement('section');
  panel.className = 'personal-places-panel';
  panel.innerHTML = `
    <p class="muted">Τα σημεία αποθηκεύονται σε αυτόν τον browser. Ο browser ή ο χρήστης μπορεί να διαγράψει τα δεδομένα. Οι κατηγορίες είναι προσωπικές ετικέτες χωρίς επαλήθευση πρόσβασης ή ασφάλειας.</p>
    <p id="placeStorage" role="status"></p>
    <div class="measurement-actions">
      <button id="placeNew" type="button" class="action">Νέο σημείο</button>
      <button id="placeReturn" type="button" class="action" hidden>Επιστροφή στον δημόσιο χάρτη</button>
    </div>
    <p id="placePrivate" class="muted" hidden>Ιδιωτική προβολή. Τα απομακρυσμένα υπόβαθρα έχουν ανασταλεί μέχρι να επιστρέψεις.</p>
    <form id="placeForm" novalidate hidden>
      <label>Όνομα <input id="placeName" maxlength="100" required></label>
      <label>Κατηγορία <select id="placeCategory"></select></label>
      <label>Σημειώσεις <textarea id="placeNotes" maxlength="1000" rows="3"></textarea></label>
      <label>Πλάτος WGS84 <input id="placeLat" inputmode="decimal" autocomplete="off"></label>
      <label>Μήκος WGS84 <input id="placeLon" inputmode="decimal" autocomplete="off"></label>
      <button id="placePick" class="action" type="button" aria-pressed="false">Επιλογή στον χάρτη</button>
      <button class="action" type="submit">Αποθήκευση σημείου</button>
      <button id="placeCancel" class="action" type="button">Ακύρωση</button>
    </form>
    <label class="option"><input id="placeVisibility" type="checkbox"> Εμφάνιση προσωπικών σημείων</label>
    <label>Αναζήτηση ονόματος <input id="placeSearch" type="search" maxlength="100"></label>
    <label>Φίλτρο κατηγορίας <select id="placeFilter"><option value="">Όλες οι κατηγορίες</option></select></label>
    <p id="placeCount" role="status"></p>
    <ul id="placeList"></ul>
    <p id="placeDetails"></p>
    <div id="placeActions" class="measurement-actions" hidden>
      <button id="placeZoom" class="action" type="button">Μετάβαση στο σημείο</button>
      <button id="placeEdit" class="action" type="button">Επεξεργασία</button>
      <button id="placeDelete" class="action" type="button">Διαγραφή</button>
    </div>
    <details>
      <summary>Αντίγραφα ασφαλείας</summary>
      <p class="muted">Το αρχείο JSON περιέχει τις ιδιωτικές συντεταγμένες και σημειώσεις σου. Φύλαξέ το σε ασφαλές μέρος.</p>
      <button id="placeExport" class="action" type="button">Λήψη αντιγράφου JSON</button>
      <label>Αρχείο αντιγράφου <input id="placeImport" type="file" accept=".json,application/json"></label>
      <label>Τρόπος εισαγωγής <select id="placeImportMode"><option value="merge">Συγχώνευση</option><option value="replace">Αντικατάσταση</option></select></label>
      <button id="placeRestore" class="action" type="button">Εισαγωγή αντιγράφου</button>
      <button id="placeRaw" class="action" type="button" hidden>Λήψη ακατέργαστων δεδομένων</button>
    </details>
  `;
  // Keep the live message before the scrollable list so form errors stay near the form.
  const status = document.createElement('p');
  status.id = 'placeStatus';
  status.setAttribute('role', 'status');
  content.append(panel);
  const el = id => panel.querySelector('#' + id);
  const form = el('placeForm');
  form.after(status);
  const pick = el('placePick');
  const list = el('placeList');
  const search = el('placeSearch');
  const filter = el('placeFilter');
  const chooseCategory = el('placeCategory');
  for (const [value, label] of Object.entries(categories)) {
    filter.add(new Option(label, value));
    chooseCategory.add(new Option(label, value));
  }
  let editId;
  let disposed = false;
  let importGeneration = 0;
  let selectedPlace;
  let displayed;
  let selectedId;
  let displayedQuery;
  let displayedFilter;
  const say = message => { status.textContent = message; };
  const setCoordinates = point => {
    el('placeLat').value = point?.lat ?? '';
    el('placeLon').value = point?.lon ?? '';
  };
  function edit(place, point) {
    editId = place?.id;
    controller.setPicking(false);
    form.hidden = false;
    el('placeName').value = place?.name ?? '';
    el('placeNotes').value = place?.notes ?? '';
    chooseCategory.value = place?.category ?? 'interest';
    setCoordinates(place ?? point);
    say('');
    el('placeName').focus();
  }
  function finish() {
    controller.setPicking(false);
    form.hidden = true;
    el('placeNew').focus();
  }
  function onMap(event) {
    if (!controller.state().picking) return;
    const { lat, lng } = event.latlng.wrap();
    setCoordinates({ lat, lon: lng });
    controller.setPicking(false);
    say('Οι συντεταγμένες συμπληρώθηκαν. Αποθήκευσε για να δημιουργήσεις ή να ενημερώσεις το σημείο.');
    pick.focus({ preventScroll: true });
  }
  const done = () => controller.state().kind === 'unavailable'
    ? 'Η αλλαγή ισχύει μόνο σε αυτήν την καρτέλα. Μπορείς να εξαγάγεις αντίγραφο.' : 'Οι αλλαγές αποθηκεύτηκαν τοπικά.';
  function showPrivate() {
    el('placePrivate').hidden = el('placeReturn').hidden = !layer.privateView;
  }
  function render({ places, kind, selected, visible, picking }) {
    const message = {
      ready: 'Τοπική αποθήκευση διαθέσιμη.',
      unavailable: 'Η αποθήκευση δεν είναι διαθέσιμη. Οι αλλαγές μένουν προσωρινά στη μνήμη.',
      corrupt: 'Τα αποθηκευμένα δεδομένα δεν διαβάζονται ή έχουν άλλη έκδοση. Διατηρήθηκαν. Κατέβασε το αρχικό περιεχόμενο πριν από τυχόν αντικατάσταση.',
    }[kind];
    if (el('placeStorage').textContent !== message) el('placeStorage').textContent = message;
    el('placeRaw').hidden = kind !== 'corrupt';
    el('placeExport').disabled = kind === 'corrupt';
    el('placeVisibility').checked = visible;
    pick.setAttribute('aria-pressed', String(picking));
    pick.textContent = picking ? 'Ακύρωση επιλογής στον χάρτη' : 'Επιλογή στον χάρτη';
    showPrivate();
    if (displayed === places && selectedId === selected && search.value === displayedQuery && filter.value === displayedFilter) return;
    const entries = filterPlaces(places, search.value, filter.value);
    const focusId = list.contains(document.activeElement) ? document.activeElement.dataset.place : undefined;
    list.replaceChildren(...entries.map(place => {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'entry';
      button.dataset.place = place.id;
      button.textContent = place.name + ' · ' + categories[place.category];
      button.setAttribute('aria-pressed', String(place.id === selected));
      button.onclick = () => controller.select(place.id);
      row.append(button);
      return row;
    }));
    if (focusId) Array.from(list.querySelectorAll('button')).find(button => button.dataset.place === focusId)?.focus();
    selectedPlace = places.find(place => place.id === selected);
    el('placeActions').hidden = !selectedPlace;
    el('placeDetails').textContent = selectedPlace
      ? [selectedPlace.name, selectedPlace.lat + ', ' + selectedPlace.lon, selectedPlace.notes].filter(Boolean).join(' · ') : '';
    el('placeCount').textContent = 'Σύνολο: ' + places.length + ' · Εμφανίζονται: ' + entries.length;
    [displayed, selectedId, displayedQuery, displayedFilter] = [places, selected, search.value, filter.value];
  }
  map.on('click', onMap);
  const unsubscribe = controller.subscribe(render);
  search.oninput = filter.onchange = () => render(controller.state());
  el('placeVisibility').onchange = event => controller.setVisible(event.target.checked);
  el('placeNew').onclick = () => edit();
  el('placeEdit').onclick = () => edit(selectedPlace);
  el('placeCancel').onclick = finish;
  pick.onclick = () => {
    controller.setPicking(!controller.state().picking);
    say(controller.state().picking ? 'Πάτησε στον χάρτη για να συμπληρώσεις τις συντεταγμένες.' : 'Η επιλογή ακυρώθηκε.');
  };
  form.onsubmit = event => {
    event.preventDefault();
    try {
      controller.save({ id: editId, name: el('placeName').value, notes: el('placeNotes').value,
        category: chooseCategory.value, lat: parseCoordinate(el('placeLat').value), lon: parseCoordinate(el('placeLon').value) });
      finish();
      say(done());
    } catch (error) { say(error.message); }
  };
  el('placeDelete').onclick = () => {
    if (!selectedPlace || !window.confirm('Να διαγραφεί το σημείο «' + selectedPlace.name + '»;')) return;
    try {
      if (!form.hidden && editId === selectedPlace.id) finish();
      controller.remove(selectedPlace.id);
      el('placeNew').focus();
      say(done());
    } catch (error) { say(error.message); }
  };
  el('placeZoom').onclick = () => {
    try {
      controller.setPicking(false);
      layer.zoom(selectedPlace);
      showPrivate();
    } catch (error) { say(error.message); }
  };
  el('placeReturn').onclick = () => { layer.restore(); showPrivate(); el('placeNew').focus(); };
  el('placeExport').onclick = () => downloadBackup(encodeBackup(controller.state().places));
  el('placeRaw').onclick = () => downloadBackup(controller.recoveryText());
  el('placeRestore').onclick = async () => {
    const generation = ++importGeneration;
    const mode = el('placeImportMode').value;
    try {
      const places = await readBackup(el('placeImport').files[0]);
      if (disposed || generation !== importGeneration) return;
      const result = controller.restore(places, mode, () => window.confirm('Να αντικατασταθεί ολόκληρη η αποθηκευμένη συλλογή;'));
      if (result) {
        if (!form.hidden) finish();
        say('Εισήχθησαν: ' + result.count + ' · Παραλείφθηκαν: ' + result.skipped + '. ' + done());
      } else say('Η αντικατάσταση ακυρώθηκε.');
    } catch (error) { if (!disposed && generation === importGeneration) say(error.message); }
  };
  el('placeImport').onchange = () => { importGeneration++; };
  if (initialPoint) edit(undefined, initialPoint);
  function dispose() {
    disposed = true;
    unsubscribe();
    map.off('click', onMap);
    controller.setPicking(false);
    layer.restore();
  }
  dispose.pausePicking = () => controller.setPicking(false);
  return dispose;
}

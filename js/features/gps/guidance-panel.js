import { browserGeolocation } from './browser-geolocation.js';
import { routeEdges, routeProximity } from './proximity.js';
import { createGpsSession } from './session.js';

const messages = {
  stopped: 'Η παρακολούθηση είναι ανενεργή.',
  waiting: 'Αναμονή για άδεια ή πρώτη θέση…',
  active: 'Ενεργός γεωεντοπισμός στο προσκήνιο.',
  denied: 'Δεν δόθηκε άδεια τοποθεσίας. Έλεγξε τις ρυθμίσεις του browser.',
  unavailable: 'Ο εντοπισμός δεν είναι διαθέσιμος.',
  unsupported: 'Ο γεωεντοπισμός χρειάζεται υποστηριζόμενο browser και ασφαλή σύνδεση.',
  timeout: 'Έληξε ο χρόνος λήψης θέσης. Αναμονή για νεότερη θέση.',
  invalid: 'Η συσκευή επέστρεψε άκυρη θέση ή ακρίβεια.',
  stale: 'Η τελευταία θέση είναι παλιά. Αναμονή για νεότερη θέση.',
  hidden: 'Η παρακολούθηση σταμάτησε όταν η σελίδα έφυγε από το προσκήνιο.',
};
const guidance = {
  near: 'Κοντά στη χαραγμένη γραμμή.',
  off: 'Πιθανή απόκλιση από τη χαραγμένη γραμμή.',
  uncertain: 'Αβέβαιη θέση σε σχέση με τη γραμμή.',
};
const distanceFormat = new Intl.NumberFormat('el-GR', { maximumFractionDigits: 0 });
const coordinateFormat = new Intl.NumberFormat('el-GR', { maximumFractionDigits: 5 });

export function renderGuidancePanel(content, map, layer, editor) {
  const panel = document.createElement('section');
  panel.className = 'gps-guidance';
  panel.setAttribute('aria-label', 'Θέση και καθοδήγηση');
  panel.innerHTML = `
    <p class="notice">Η ακρίβεια GPS ποικίλλει. Οι διαδρομές μπορεί να είναι ελλιπείς ή απρόσιτες. Η ένδειξη είναι βοηθητική. Για πλοήγηση χρησιμοποίησε χάρτες εκτός σύνδεσης, σήμανση, κατάλληλο εξοπλισμό και καθιερωμένες πρακτικές.</p>
    <div class="route-controls">
      <button class="action" id="startGps" type="button">Έναρξη GPS</button>
      <button class="action" id="stopGps" type="button">Διακοπή GPS</button>
    </div>
    <label class="field">Σχέδιο για καθοδήγηση<select id="gpsRoute"></select></label>
    <label class="option"><input id="gpsFollow" type="checkbox"> Κεντράρισμα στη θέση μου</label>
    <p class="muted" id="gpsPrivacy" hidden>Στην προβολή θέσης αναστέλλονται απομακρυσμένα υπόβαθρα και χωρικά ερωτήματα. Με τη διακοπή, επανέρχεται η προηγούμενη προβολή.</p>
    <p id="gpsSessionStatus" role="status"></p>
    <dl>
      <dt>Αναφερόμενες συντεταγμένες</dt><dd id="gpsCoordinates">Μη διαθέσιμες</dd>
      <dt>Οριζόντια ακρίβεια</dt><dd id="gpsAccuracy">Μη διαθέσιμη</dd>
      <dt>Προσεγγιστική απόσταση από τη γραμμή</dt><dd id="gpsDistance">Μη διαθέσιμη</dd>
    </dl>
    <p id="gpsGuidance" role="status"></p>
  `;
  content.append(panel);
  const find = id => panel.querySelector('#' + id);
  const start = find('startGps');
  const stop = find('stopGps');
  const follow = find('gpsFollow');
  const route = find('gpsRoute');
  let groups;
  let geometry;
  let edges = [];
  let current = { status: 'stopped', tracking: false };

  function updateGuidance() {
    const result = routeProximity(current.fix, edges);
    find('gpsDistance').textContent = result ? 'περ. ' + distanceFormat.format(result.distance) + ' m' : 'Μη διαθέσιμη';
    const value = result ? guidance[result.state]
      : edges.length ? 'Χρειάζεται πρόσφατη θέση για εκτίμηση.' : 'Δεν υπάρχει επιλέξιμη γραμμή στο τρέχον σχέδιο.';
    if (find('gpsGuidance').textContent !== value) find('gpsGuidance').textContent = value;
  }

  function publish(state) {
    current = state;
    layer.setStatus(state.status);
    const returnFocus = !state.tracking && document.activeElement === stop;
    start.disabled = state.tracking;
    stop.disabled = !state.tracking;
    follow.disabled = !state.tracking;
    if (!state.tracking) {
      follow.checked = false;
      layer.restore();
    }
    const { fix } = state;
    layer.position(fix);
    if (follow.checked && fix) layer.center(fix);
    find('gpsPrivacy').hidden = !layer.privateView;
    if (find('gpsSessionStatus').textContent !== messages[state.status]) find('gpsSessionStatus').textContent = messages[state.status];
    find('gpsCoordinates').textContent = fix ? [fix.lat, fix.lon].map(value => coordinateFormat.format(value)).join(' / ') : 'Μη διαθέσιμες';
    find('gpsAccuracy').textContent = fix ? (fix.accuracy < 1 ? 'Μικρότερη από 1 m' : '±' + distanceFormat.format(fix.accuracy) + ' m') : 'Μη διαθέσιμη';
    updateGuidance();
    if (returnFocus) start.focus();
  }

  const session = createGpsSession({ geolocation: browserGeolocation(window),
    visible: () => document.visibilityState === 'visible', publish });
  const unsubscribe = editor.subscribe(({ model, group }) => {
    if (groups !== model.groups) {
      groups = model.groups;
      route.replaceChildren(...groups.map((item, index) => new Option(
        item.name || (model.source === 'manual' ? 'Χειροκίνητη χάραξη' : 'Ίχνος ή διαδρομή GPX ' + (index + 1)), index)));
    }
    route.value = group;
    const active = groups[group].segments;
    if (geometry !== active) {
      geometry = active;
      edges = routeEdges(geometry);
      updateGuidance();
    }
  });
  route.onchange = () => editor.select(Number(route.value), 0, 0);
  start.onclick = () => {
    session.start();
    if (current.tracking) stop.focus();
  };
  stop.onclick = () => {
    session.stop();
    start.focus();
  };
  follow.onchange = () => { if (follow.checked && current.fix) layer.center(current.fix); find('gpsPrivacy').hidden = !layer.privateView; };

  const manual = () => { if (!layer.isAutomatic()) follow.checked = false; };
  map.on('movestart zoomstart dragstart', manual);
  const visibility = () => session.visibilityChanged();
  const hide = () => session.stop('hidden');
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', hide);
  publish(current);
  function dispose() {
    unsubscribe();
    map.off('movestart zoomstart dragstart', manual);
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('pagehide', hide);
    session.stop();
  }
  dispose.isTracking = () => current.tracking;
  dispose.pauseFollow = () => { follow.checked = false; };
  return dispose;
}

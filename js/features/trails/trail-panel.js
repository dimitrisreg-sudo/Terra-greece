import { minimumTrailZoom } from './trail-data.js';
import { renderTrailElevation } from './elevation-panel.js';

const unavailable = 'Μη διαθέσιμο στο OpenStreetMap';

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function reference(label, url) {
  const link = element('a', label);
  link.href = url;
  return link;
}

const trailLabel = item => item.name || (item.route ? 'Ανώνυμη πεζοπορική διαδρομή' : 'Ανώνυμο τμήμα μονοπατιού');

function details(panel, item) {
  panel.replaceChildren();
  if (!item) return;
  const list = element('dl');
  for (const [label, value] of [
    ['Όνομα', item.name], ['Στοιχείο OpenStreetMap', item.key],
    ['Χαρτογραφημένος τύπος', item.mappedType], ['Κωδικός διαδρομής', item.ref],
    ['Επιφάνεια', item.surface], ['Χαρτογραφημένη ταξινόμηση (sac_scale)', item.classification],
    ['Σήμανση', item.markings],
  ]) list.append(element('dt', label), element('dd', value ?? unavailable));
  panel.append(element('h3', trailLabel(item)), list,
    reference('Πρωτότυπη εγγραφή στο OpenStreetMap', 'https://www.openstreetmap.org/' + item.key));
}

export function renderTrailPanel(content, controller, loadElevation) {
  const panel = element('div');
  panel.className = 'trail-panel';
  panel.innerHTML = `
    <label class="option"><input id="trailVisibility" type="checkbox"> Εμφάνιση μονοπατιών στον χάρτη</label>
    <button class="action" id="exploreTrails" type="button">Αναζήτηση στην περιοχή του χάρτη</button>
    <p id="trailStatus" class="muted" role="status"></p>
    <p class="muted">Πράσινη διακεκομμένη γραμμή: τμήμα μονοπατιού. Καφέ γραμμή: πεζοπορική διαδρομή. Χρυσαφί: επιλογή.</p>
    <p class="notice">Τα στοιχεία μπορεί να είναι ελλιπή ή παρωχημένα. Μονοπάτια μπορεί να είναι κλειστά ή απρόσιτα. Η καταχώριση δεν πιστοποιεί συντήρηση, πρόσβαση ή ασφάλεια.</p>
    <section id="trailDetails" aria-label="Πληροφορίες επιλεγμένου μονοπατιού"></section>
    <div id="trailResults" aria-label="Αποτελέσματα μονοπατιών"></div>
  `;
  const toggle = panel.querySelector('#trailVisibility');
  const explore = panel.querySelector('#exploreTrails');
  const status = panel.querySelector('#trailStatus');
  const results = panel.querySelector('#trailResults');
  const info = panel.querySelector('#trailDetails');
  const source = element('p');
  source.append(reference('© Συνεισφέροντες OpenStreetMap · ODbL', 'https://www.openstreetmap.org/copyright'));
  source.append(' · Ανάκτηση μέσω Overpass API. Η γεωμετρία που επιστρέφεται μπορεί να καλύπτει μόνο μέρος μιας διαδρομής.');
  panel.append(source);
  content.append(panel);
  toggle.onchange = () => controller.setEnabled(toggle.checked);
  explore.onclick = () => controller.explore();
  let rendered;
  let selected;
  let cancelElevation;
  const unsubscribe = controller.subscribe(state => {
    toggle.checked = state.enabled;
    explore.disabled = !state.enabled || !state.area || state.status === 'loading';
    const resultLabel = state.records.length
      ? `${state.records.length} χαρτογραφημένα στοιχεία.` : 'Δεν επιστράφηκαν χαρτογραφημένα στοιχεία.';
    const advice = state.enabled
      ? (state.area ? 'Αναζήτησε στην περιοχή που βλέπεις.' : state.zoom < minimumTrailZoom
        ? 'Μεγέθυνε τον χάρτη για αναζήτηση σε μικρότερη περιοχή (ζουμ 13 ή περισσότερο).'
        : 'Η έκταση προβολής είναι εκτός των ορίων αναζήτησης. Μεγέθυνε ή μετακίνησε τον χάρτη.')
      : 'Ενεργοποίησε το επίπεδο για εξερεύνηση.';
    const messages = {
      idle: advice, loading: 'Φόρτωση από Overpass…', ready: `${resultLabel} ${state.previousArea ? advice : ''}`,
      limited: `Το Overpass περιορίζει τα αιτήματα. Νέα προσπάθεια σε περίπου ${state.retryAfter} δευτ.`,
      error: 'Το Overpass δεν ήταν διαθέσιμο ή η απάντηση ήταν ελλιπής. Δοκίμασε ξανά αργότερα.',
    };
    status.textContent = [state.enabled ? messages[state.status] : advice,
      state.enabled && state.previousArea ? 'Εμφανίζονται στοιχεία της προηγούμενης περιοχής.' : '',
      state.enabled && state.limited ? 'Η προβολή είναι μερική λόγω ορίου δεδομένων.' : ''].filter(Boolean).join(' ');
    if (rendered !== state.records) {
      rendered = state.records;
      results.replaceChildren(...state.records.map(item => {
        const button = element('button', `${trailLabel(item)} · ${item.route ? 'Διαδρομή' : 'Τμήμα'} · ${item.key}`);
        button.type = 'button';
        button.className = 'entry';
        button.dataset.trailKey = item.key;
        button.onclick = () => controller.select(item.key);
        return button;
      }));
    }
    for (const button of results.children) {
      button.setAttribute('aria-pressed', String(button.dataset.trailKey === state.selected?.key));
    }
    const visibleSelection = state.enabled ? state.selected : undefined;
    if (selected !== visibleSelection) {
      cancelElevation?.();
      selected = visibleSelection;
      details(info, selected);
      cancelElevation = selected && renderTrailElevation(info, selected, loadElevation);
    }
    results.hidden = info.hidden = !state.enabled;
  });
  return () => {
    cancelElevation?.();
    unsubscribe();
    controller.cancel();
  };
}

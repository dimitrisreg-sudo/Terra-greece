import { discoverSpecies, loadSpeciesOccurrences, OCCURRENCE_LIMIT } from '../../services/gbif.js';
import { occurrenceGrid } from './occurrence-grid.js';

import { kingdomCategory } from './category-catalog.js';
import { createCategorySelector } from './category-selector.js';

const format = value => Number(value).toLocaleString('el-GR');
const alphabetical = new Intl.Collator('el', { sensitivity: 'base', numeric: true });
const displayName = species => species.name || `GBIF ${species.key}`;
const RATE_LIMIT = 'Το GBIF έθεσε προσωρινό όριο αιτημάτων. Δοκίμασε ξανά αργότερα.';

export function createSpeciesPanel(layers, location) {
  let backoffUntil = 0;
  return function renderPanel(content, options) {
    content.innerHTML = `
      <div id="speciesCategories"></div>
      <label class="field">Γεωγραφική περιοχή
      <select id="radius">
        <option value="0">Ολόκληρη η Ελλάδα</option>
        <option value="5">Ακτίνα 5 χλμ.</option>
        <option value="10" selected>Ακτίνα 10 χλμ.</option>
        <option value="20">Ακτίνα 20 χλμ.</option>
      </select></label>
      <label class="field">Εποχή
      <select id="month">
        <option value="">Όλες οι εποχές</option>
        <option value="3,4,5">Άνοιξη</option>
        <option value="6,7,8">Καλοκαίρι</option>
        <option value="9,10,11">Φθινόπωρο</option>
        <option value="12,1,2">Χειμώνας</option>
      </select></label>
      <button class="action" id="loadSpecies">Αναζήτηση ειδών</button>
      <label class="field">Φίλτρο στα εμφανιζόμενα είδη<input type="search" id="speciesSearch" disabled></label>
      <div id="speciesStatus" class="muted" role="status"></div>
      <div id="speciesMapStatus" class="muted" role="status"></div>
      <div id="speciesList"></div>
      <p class="muted">Οι καταμετρήσεις GBIF αφορούν γεωαναφερμένες εγγραφές που αντιστοιχούν στα φίλτρα. Δεν δείχνουν αφθονία ή βέβαιη σημερινή παρουσία. Στον χάρτη εμφανίζονται μόνο κέντρα κελιών 0,1° και παραλείπονται εγγραφές με δηλωμένη απόκρυψη ή γενίκευση.</p>
    `;
    const list = content.querySelector('#speciesList');
    const status = content.querySelector('#speciesStatus');
    const mapStatus = content.querySelector('#speciesMapStatus');
    const filter = content.querySelector('#speciesSearch');
    const radius = content.querySelector('#radius');
    const month = content.querySelector('#month');
    let category = kingdomCategory(options?.taxonKey);
    if (options) radius.value = String(options.radius);
    createCategorySelector(content.querySelector('#speciesCategories'), category, next => {
      category = next;
      resetSearch();
    });
    let species = [];
    let activeFilters;
    let currentRequest;

    function stopRequest() {
      currentRequest?.abort();
      currentRequest = undefined;
    }

    function clearResults(message) {
      stopRequest();
      activeFilters = undefined;
      species = [];
      list.replaceChildren();
      filter.value = '';
      filter.disabled = true;
      status.textContent = message;
      mapStatus.textContent = '';
      layers.clearObservations();
    }

    function renderResults() {
      const query = filter.value.trim().toLocaleLowerCase('el');
      const items = species.filter(item => displayName(item).toLocaleLowerCase('el').includes(query));
      list.replaceChildren();
      if (!items.length) {
        const message = document.createElement('p');
        message.className = 'muted';
        message.textContent = 'Δεν εμφανίστηκαν είδη από τους υποψηφίους που ελέγχθηκαν.';
        list.append(message);
        return;
      }

      for (const item of items) {
        const button = document.createElement('button');
        const name = document.createElement('strong');
        const count = document.createElement('small');
        button.type = 'button';
        button.className = 'entry';
        name.textContent = displayName(item);
        count.textContent = `${format(item.count)} εγγραφές GBIF με τα φίλτρα`;
        button.append(name, count);
        button.onclick = () => showSpecies(item);
        list.append(button);
      }
    }

    async function loadSpecies() {
      if (Date.now() < backoffUntil) {
        status.textContent = RATE_LIMIT;
        return;
      }
      const distance = Number(radius.value);
      const point = distance === 0 ? undefined : location.searchPoint();
      clearResults('Αναζήτηση ειδών στο GBIF…');
      const request = new AbortController();
      currentRequest = request;
      const filters = { point, radius: distance, month: month.value, ...category.query };
      try {
        const data = await discoverSpecies(filters, request.signal, (checked, total) => {
          if (request === currentRequest) status.textContent = `Έλεγχος υποψηφίων του GBIF: ${checked} / ${total} είδη…`;
        }, filters.taxonKey ? location.discoveryCounts(filters) : undefined);
        if (request !== currentRequest) return;
        activeFilters = filters;
        species = data.species.sort((a, b) => b.count - a.count
          || alphabetical.compare(displayName(a), displayName(b))
          || alphabetical.compare(a.key, b.key));
        const summary = `Εμφανίζονται ${species.length} είδη από τη συγκεντρωτική κατάταξη του GBIF, με καταμετρήσεις εγγραφών ανά είδος. `
          + 'Ο κατάλογος έχει περιορισμένο εύρος και δεν αποτελεί συνολική απογραφή ειδών.';
        const missing = species.some(item => !item.name) ? ' Όπου δεν ήταν διαθέσιμο το όνομα, εμφανίζεται ο κωδικός GBIF.' : '';
        const failed = data.failed ? ` Για ${data.failed} είδη δεν ήταν δυνατή η επαλήθευση και εξαιρέθηκαν.` : '';
        if (data.retryAfter) backoffUntil = Date.now() + data.retryAfter * 1000;
        status.textContent = summary + failed + missing + (data.retryAfter ? ' ' + RATE_LIMIT : '');
        filter.disabled = species.length === 0;
        renderResults();
      } catch (error) {
        if (request !== currentRequest) return;
        if (error.retryAfter) backoffUntil = Date.now() + error.retryAfter * 1000;
        status.textContent = error.retryAfter ? RATE_LIMIT : 'Η αναζήτηση στο GBIF απέτυχε. Δοκίμασε ξανά αργότερα.';
      } finally {
        if (request === currentRequest) currentRequest = undefined;
      }
    }

    async function showSpecies(item) {
      if (!activeFilters) return;
      stopRequest();
      const request = new AbortController();
      currentRequest = request;
      const name = displayName(item);
      layers.clearObservations();
      mapStatus.textContent = `${name}: φόρτωση γεωαναφερμένων εγγραφών…`;
      try {
        const data = await loadSpeciesOccurrences(activeFilters, item.key, request.signal, (loaded, total) => {
          if (request !== currentRequest) return;
          mapStatus.textContent = `${name}: έλεγχος ${format(loaded)} από έως ${format(Math.min(total, OCCURRENCE_LIMIT))} εγγραφές για τον χάρτη…`;
        });
        if (request !== currentRequest) return;
        const cells = occurrenceGrid(data.records);
        const points = cells.map(({ position, count }) => {
          const popup = document.createElement('div');
          const label = document.createElement('strong');
          label.textContent = name;
          popup.append(label, document.createElement('br'), `${format(count)} εγγραφές στο κελί 0,1° (ενδεικτική θέση)`);
          return { position, popup };
        });
        layers.showObservations(points);
        const shown = cells.reduce((sum, cell) => sum + cell.count, 0);
        const checked = data.limited
          ? `Δείγμα χάρτη: ελέγχθηκαν ${format(data.records.length)} από ${format(data.total)} εγγραφές GBIF.`
          : `Ελέγχθηκαν ${format(data.records.length)} εγγραφές GBIF.`;
        const interrupted = data.interrupted ? ' Η φόρτωση διακόπηκε από σφάλμα GBIF. Επίλεξε ξανά το είδος για επανάληψη.' : '';
        mapStatus.textContent = `${name}: ${checked} ${format(shown)} εγγραφές σε ${cells.length} κελιά. Εξαιρέθηκαν μη κατάλληλες θέσεις.${interrupted}`;
      } catch {
        if (request === currentRequest) mapStatus.textContent = `${name}: η φόρτωση σημείων απέτυχε. Επίλεξε ξανά το είδος.`;
      } finally {
        if (request === currentRequest) currentRequest = undefined;
      }
    }

    function resetSearch() {
      if (currentRequest || status.textContent) clearResults('Άλλαξαν τα κριτήρια. Εκτέλεσε νέα αναζήτηση.');
    }

    const unsubscribe = location.onPointChange(() => {
      if (radius.value !== '0') resetSearch();
    });
    for (const select of [radius, month]) select.onchange = resetSearch;
    content.querySelector('#loadSpecies').onclick = loadSpecies;
    filter.oninput = renderResults;

    return () => {
      unsubscribe();
      stopRequest();
    };
  };
}

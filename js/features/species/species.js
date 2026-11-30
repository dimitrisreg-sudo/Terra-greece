import { discoverSpecies, OCCURRENCE_LIMIT, verifySpecies } from '../../services/gbif.js';
import { greekName, normalizeName } from '../../services/gbif-taxonomy.js';
import { createOccurrenceData } from './occurrence-data.js';
import { kingdomCategory } from './category-catalog.js';
import { createCategorySelector } from './category-selector.js';
import { bindTaxonomySearch, GBIF_RATE_LIMIT } from './taxonomy-search.js';

const format = value => Number(value).toLocaleString('el-GR');
const alphabetical = new Intl.Collator('el', { sensitivity: 'base', numeric: true });
const scientificName = item => item.name || `GBIF ${item.key}`;
const commonName = item => item.commonName || greekName(item.key);
const displayName = item => commonName(item) || scientificName(item);

export function createSpeciesPanel(layers, location) {
  const getOccurrences = createOccurrenceData();
  let displayedFilters;

  function clearMap() {
    displayedFilters = undefined;
    layers.clearObservations();
  }

  location.onPointChange(() => {
    if (displayedFilters?.radius > 0) clearMap();
  });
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
      <section class="species-taxonomy" aria-labelledby="taxonomyTitle">
        <h3 id="taxonomyTitle">Απευθείας αναζήτηση στο GBIF</h3>
        <label class="field">Επιστημονικό ή ελληνικό όνομα
          <input type="search" id="taxonomyQuery" role="combobox" aria-controls="taxonomyOptions"
            aria-autocomplete="list" aria-expanded="false" autocomplete="off" placeholder="Τουλάχιστον 3 χαρακτήρες">
        </label>
        <ul id="taxonomyOptions" role="listbox" aria-label="Προτάσεις ονομάτων GBIF" hidden></ul>
        <div id="taxonomyStatus" class="muted" role="status"></div>
        <div id="taxonomyResult" class="muted" role="status"></div>
      </section>
      <button class="action" id="loadSpecies">Φόρτωση καταλόγου ειδών</button>
      <label class="field">Φίλτρο στον φορτωμένο κατάλογο<input type="search" id="speciesSearch" disabled></label>
      <label class="field">Ταξινόμηση καταλόγου
        <select id="speciesSort"><option value="count">Πλήθος εγγραφών</option><option value="name">Αλφαβητικά</option></select>
      </label>
      <div id="speciesStatus" class="muted" role="status"></div>
      <label class="field">Απεικόνιση καταγραφών
        <select id="occurrenceMode">
          <option value="clusters">Ομάδες / κελιά</option>
          <option value="heatmap">Χάρτης πυκνότητας (Heatmap)</option>
        </select>
      </label>
      <div id="speciesMapStatus" class="muted" role="status"></div>
      <div id="speciesList"></div>
      <button class="action" id="loadMoreSpecies" hidden>Φόρτωση περισσότερων ειδών</button>
      <p class="muted">Οι καταμετρήσεις αφορούν γεωαναφερμένες εγγραφές παρουσίας στο GBIF. Δεν δείχνουν αφθονία ή βέβαιη σημερινή παρουσία. Ο χάρτης εμφανίζει μόνο κέντρα κελιών 0,1° και παραλείπει εγγραφές με δηλωμένη απόκρυψη ή γενίκευση.</p>
    `;
    const select = id => content.querySelector('#' + id);
    const list = select('speciesList');
    const status = select('speciesStatus');
    const mapStatus = select('speciesMapStatus');
    const taxonomyResult = select('taxonomyResult');
    const filter = select('speciesSearch');
    const sort = select('speciesSort');
    const radius = select('radius');
    const month = select('month');
    const mode = select('occurrenceMode');
    mode.value = layers.occurrenceMode;
    mode.onchange = () => layers.setOccurrenceMode(mode.value);
    const load = select('loadSpecies');
    const more = select('loadMoreSpecies');
    let category = kingdomCategory(options?.taxonKey);
    if (options) radius.value = String(options.radius);
    createCategorySelector(select('speciesCategories'), category, next => {
      category = next;
      resetSearch();
    });
    const resetTaxonomy = bindTaxonomySearch(content, chooseTaxon);
    const species = new Map();
    let cursor;
    let inspected = 0;
    let failed = 0;
    let activeFilters;
    let catalogRequest;
    let selectionRequest;
    let selectedKey;

    function filtersForSelection() {
      const distance = Number(radius.value);
      return { point: distance === 0 ? undefined : location.searchPoint(),
        radius: distance, month: month.value, ...category.query };
    }

    function cancelSelection() {
      selectionRequest?.abort();
      selectionRequest = undefined;
    }

    function resetSearch() {
      catalogRequest?.abort();
      catalogRequest = undefined;
      cancelSelection();
      resetTaxonomy();
      species.clear();
      cursor = undefined;
      inspected = 0;
      failed = 0;
      activeFilters = undefined;
      selectedKey = undefined;
      list.replaceChildren();
      filter.value = '';
      filter.disabled = true;
      more.hidden = true;
      load.disabled = false;
      more.disabled = false;
      status.textContent = 'Άλλαξαν τα κριτήρια. Εκτέλεσε νέα αναζήτηση.';
      taxonomyResult.replaceChildren();
      mapStatus.textContent = '';
      clearMap();
    }

    function renderRow(item, filters) {
      const button = document.createElement('button');
      const name = document.createElement('strong');
      const count = document.createElement('small');
      button.type = 'button';
      button.className = 'entry';
      button.dataset.speciesKey = item.key;
      button.setAttribute('aria-pressed', String(item.key === selectedKey));
      name.textContent = displayName(item);
      if (commonName(item)) {
        const scientific = document.createElement('i');
        scientific.textContent = scientificName(item);
        name.append(document.createTextNode(' · '), scientific);
      }
      count.textContent = `${format(item.count)} εγγραφές GBIF · Προβολή κελιών στον χάρτη`;
      button.append(name, count);
      button.onclick = () => showSpecies(item, filters);
      return button;
    }

    function renderResults() {
      const term = normalizeName(filter.value);
      const items = [...species.values()].filter(item => [displayName(item), scientificName(item)]
        .some(name => normalizeName(name).includes(term)));
      const byName = (a, b) => alphabetical.compare(displayName(a), displayName(b))
        || alphabetical.compare(scientificName(a), scientificName(b)) || alphabetical.compare(a.key, b.key);
      items.sort((a, b) => (sort.value === 'count' ? b.count - a.count : 0) || byName(a, b));
      list.replaceChildren(...items.map(item => renderRow(item, activeFilters)));
      if (term && !items.length) list.textContent = 'Κανένα φορτωμένο είδος δεν ταιριάζει στο φίλτρο.';
    }

    async function loadCatalog(incremental) {
      if (catalogRequest) return;
      const filters = incremental ? activeFilters : filtersForSelection();
      if (!filters) return;
      const request = new AbortController();
      catalogRequest = request;
      load.disabled = more.disabled = true;
      status.textContent = 'Έλεγχος υποψηφίων στο GBIF…';
      try {
        const cached = !incremental && filters.taxonKey ? location.discoveryCounts(filters) : undefined;
        const data = await discoverSpecies(filters, request.signal, (checked, budget) => {
          if (request === catalogRequest) status.textContent = `Έλεγχοι υποψηφίων σε αυτή τη φόρτωση: ${checked} / έως ${budget}…`;
        }, cached, incremental ? cursor : undefined);
        if (request !== catalogRequest) return;
        if (!incremental) {
          species.clear();
          inspected = 0;
          failed = 0;
        }
        cursor = data.cursor;
        activeFilters = filters;
        for (const item of data.species) species.set(item.key, item);
        inspected += data.inspected;
        failed += data.failed;
        const remainder = cursor ? 'Μπορούν να ελεγχθούν και άλλοι υποψήφιοι.'
          : data.capped ? 'Έφτασες στο όριο υποψηφίων της εφαρμογής.'
            : 'Ο διαθέσιμος κατάλογος υποψηφίων εξαντλήθηκε.';
        const empty = species.size ? '' : ' Δεν βρέθηκαν είδη στους υποψηφίους που επαληθεύτηκαν.';
        status.textContent = `Έλεγχοι υποψηφίων: ${format(inspected)}. Εμφανιζόμενα είδη: ${format(species.size)}. ${remainder}`
          + ' Ο κατάλογος έχει περιορισμένο εύρος.' + empty
          + (failed ? ` Ανεπιτυχείς ή εκκρεμείς έλεγχοι: ${format(failed)}.` : '')
          + (data.retryAfter ? ' ' + GBIF_RATE_LIMIT : data.interrupted ? ' Η τελευταία φόρτωση διακόπηκε.' : '');
        filter.disabled = !species.size;
        more.hidden = !cursor;
        renderResults();
      } catch (error) {
        if (request === catalogRequest) status.textContent = (error.retryAfter
          ? GBIF_RATE_LIMIT : 'Η φόρτωση του καταλόγου απέτυχε. Δοκίμασε ξανά.')
          + (species.size ? ` Διατηρούνται ${format(species.size)} είδη από προηγούμενες φορτώσεις.` : '');
      } finally {
        if (request === catalogRequest) {
          catalogRequest = undefined;
          load.disabled = more.disabled = false;
        }
      }
    }

    async function chooseTaxon(candidate) {
      const filters = filtersForSelection();
      cancelSelection();
      selectedKey = undefined;
      renderResults();
      clearMap();
      mapStatus.textContent = '';
      const request = new AbortController();
      selectionRequest = request;
      taxonomyResult.textContent = 'Έλεγχος αποδεκτού είδους και καταγραφών…';
      try {
        const item = await verifySpecies(filters, candidate.key, request.signal);
        if (request !== selectionRequest) return;
        if (item.outsideCategory) {
          taxonomyResult.textContent = `${scientificName(item)} · Εκτός της επιλεγμένης κατηγορίας «${category.label}».`;
        } else if (!item.count) {
          taxonomyResult.textContent = `${scientificName(item)} · 0 εγγραφές GBIF με τα φίλτρα.`;
        } else {
          selectedKey = item.key;
          taxonomyResult.replaceChildren(renderRow(item, filters));
          renderResults();
        }
      } catch (error) {
        if (request === selectionRequest) taxonomyResult.textContent = error.retryAfter
          ? GBIF_RATE_LIMIT : 'Η επαλήθευση του είδους απέτυχε. Δοκίμασε ξανά.';
      } finally {
        if (request === selectionRequest) selectionRequest = undefined;
      }
    }

    async function showSpecies(item, filters) {
      cancelSelection();
      const request = new AbortController();
      selectionRequest = request;
      selectedKey = item.key;
      for (const button of content.querySelectorAll('[data-species-key]')) {
        button.setAttribute('aria-pressed', String(button.dataset.speciesKey === selectedKey));
      }
      const name = displayName(item);
      const scientific = commonName(item) ? ` · ${scientificName(item)}` : '';
      const describe = `${radius.selectedOptions[0].textContent} · ${month.selectedOptions[0].textContent}`;
      clearMap();
      mapStatus.textContent = `${name}: φόρτωση γεωαναφερμένων εγγραφών…`;
      try {
        const data = await getOccurrences(filters, item.key, request.signal, (loaded, total) => {
          if (request === selectionRequest) mapStatus.textContent = `${name}: έλεγχος ${format(loaded)} από έως ${format(Math.min(total, OCCURRENCE_LIMIT))} εγγραφές για τον χάρτη…`;
        });
        if (request !== selectionRequest) return;
        displayedFilters = filters;
        layers.showObservations({ ...data, name: name + scientific, filters: describe });
        const incomplete = data.limited ? ' Μερικό δείγμα (όριο 1.200 εγγραφές).' : '';
        const interrupted = data.retryAfter ? ' ' + GBIF_RATE_LIMIT
          : data.interrupted ? ' Η ανάκτηση διακόπηκε. Επίλεξε ξανά το είδος για επανάληψη.' : '';
        mapStatus.textContent = `${name} · ${describe}. Σύνολο GBIF: ${format(data.total)}. `
          + `Ανακτήθηκαν: ${format(data.retrieved)}. Διατηρήθηκαν: ${format(data.retained)} εγγραφές σε ${format(data.cells.length)} κελιά.`
          + (data.cells.length ? '' : ' Δεν υπάρχουν έγκυρα κελιά καταγραφών.')
          + incomplete + interrupted;
      } catch (error) {
        if (request === selectionRequest) mapStatus.textContent = error.retryAfter ? GBIF_RATE_LIMIT
          : `${name}: η φόρτωση κελιών απέτυχε. Επίλεξε ξανά το είδος.`;
      } finally {
        if (request === selectionRequest) selectionRequest = undefined;
      }
    }

    const unsubscribe = location.onPointChange(() => {
      if (radius.value !== '0') resetSearch();
    });
    for (const input of [radius, month]) input.onchange = resetSearch;
    load.onclick = () => loadCatalog(false);
    more.onclick = () => loadCatalog(true);
    filter.oninput = sort.onchange = renderResults;

    return () => {
      unsubscribe();
      catalogRequest?.abort();
      catalogRequest = undefined;
      cancelSelection();
      resetTaxonomy();
    };
  };
}

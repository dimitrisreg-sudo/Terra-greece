import { bindSpeciesProfile } from './profile/navigation.js';
import { discoverSpecies, verifySpecies } from '../../services/gbif.js';
import { greekName, normalizeName } from '../../services/gbif-taxonomy.js';
import { publicationDecision, RESTRICTED_SENSITIVITY, UNKNOWN_SENSITIVITY } from './publication-policy.js';
import { kingdomCategory } from './category-catalog.js';
import { createCategorySelector } from './category-selector.js';
import { bindTaxonomySearch, GBIF_RATE_LIMIT } from './taxonomy-search.js';

const format = value => Number(value).toLocaleString('el-GR');
const alphabetical = new Intl.Collator('el', { sensitivity: 'base', numeric: true });
const scientificName = item => item.name || `GBIF ${item.key}`;
const commonName = item => item.commonName || greekName(item.key);
const displayName = item => commonName(item) || scientificName(item);

export function createSpeciesPanel(layers) {
  return function renderPanel(content, options, scrollContainer = content) {
    const explorer = document.createElement('div');
    content.replaceChildren(explorer);
    explorer.innerHTML = `
      <div id="speciesCategories"></div>
      <p class="notice">Ο κατάλογος αφορά ονόματα ειδών στο GBIF, χωρίς γεωγραφικό ή εποχικό φίλτρο. Οι θέσεις και οι καταμετρήσεις απαιτούν ελεγμένη δημοσίευση.</p>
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
      <div id="speciesStatus" class="muted" role="status"></div>
      <div id="speciesMapStatus" class="muted" role="status"></div>
      <div id="speciesList"></div>
      <button class="action" id="loadMoreSpecies" hidden>Φόρτωση περισσότερων ειδών</button>
      <p class="muted">Το GBIF μπορεί να διαθέτει δημόσιες καταγραφές. Η Εξερεύνηση εμφανίζει ταξινομικά ονόματα. Οι συγκεντρωτικοί χάρτες χρειάζονται χωρικό έλεγχο πριν από τη δημοσίευση.</p>
    `;
    const profile = bindSpeciesProfile(content, explorer, scrollContainer);
    const select = id => content.querySelector('#' + id);
    const list = select('speciesList');
    const status = select('speciesStatus');
    const mapStatus = select('speciesMapStatus');
    const taxonomyResult = select('taxonomyResult');
    const filter = select('speciesSearch');
    const load = select('loadSpecies');
    const more = select('loadMoreSpecies');
    let category = kingdomCategory(options?.taxonKey);
    createCategorySelector(select('speciesCategories'), category, next => {
      category = next;
      resetSearch();
    });
    const resetTaxonomy = bindTaxonomySearch(content, chooseTaxon);
    const species = new Map();
    let cursor;
    let inspected = 0;
    let failed = 0;
    let catalogRequest;
    let selectionRequest;
    let selectedKey;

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
      layers.clearObservations();
    }

    function renderRow(item) {
      const button = document.createElement('button');
      const name = document.createElement('strong');
      const action = document.createElement('small');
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
      action.textContent = 'Επιλογή είδους';
      button.append(name, action);
      button.onclick = () => selectSpecies(item);
      const details = document.createElement('button');
      details.type = 'button';
      details.className = 'species-profile-action';
      details.textContent = 'Πληροφορίες είδους';
      details.setAttribute('aria-label', `Πληροφορίες είδους · ${displayName(item)}`);
      details.dataset.profileKey = item.key;
      details.onclick = () => {
        selectSpecies(item);
        profile.open(item.key, details, item.synonym);
      };
      const row = document.createElement('div');
      row.className = 'species-catalog-row';
      row.append(button, details);
      return row;
    }

    function renderResults() {
      const term = normalizeName(filter.value);
      const items = [...species.values()].filter(item => [displayName(item), scientificName(item)]
        .some(name => normalizeName(name).includes(term)));
      const byName = (a, b) => alphabetical.compare(displayName(a), displayName(b))
        || alphabetical.compare(scientificName(a), scientificName(b)) || alphabetical.compare(a.key, b.key);
      items.sort(byName);
      list.replaceChildren(...items.map(item => renderRow(item)));
      if (term && !items.length) list.textContent = 'Κανένα φορτωμένο είδος δεν ταιριάζει στο φίλτρο.';
    }

    async function loadCatalog(incremental) {
      if (catalogRequest) return;
      const request = new AbortController();
      catalogRequest = request;
      load.disabled = more.disabled = true;
      status.textContent = 'Έλεγχος υποψηφίων στο GBIF…';
      try {
        const data = await discoverSpecies(category.query, request.signal, incremental ? cursor : undefined);
        if (request !== catalogRequest) return;
        if (!incremental) {
          species.clear();
          inspected = 0;
          failed = 0;
        }
        cursor = data.cursor;
        for (const item of data.species) species.set(item.key, item);
        inspected = data.inspected;
        failed = data.failed;
        const remainder = data.retryAfter ? GBIF_RATE_LIMIT
          : cursor ? 'Μπορούν να ελεγχθούν και άλλοι υποψήφιοι.'
          : data.capped ? 'Έφτασες στο όριο των 120 υποψηφίων.'
          : 'Η φόρτωση του διαθέσιμου δείγματος ονομάτων ολοκληρώθηκε.';
        const empty = species.size ? '' : ' Δεν βρέθηκαν είδη στους υποψηφίους που επαληθεύτηκαν.';
        status.textContent = `Έλεγχοι υποψηφίων: ${format(inspected)}. Εμφανιζόμενα είδη: ${format(species.size)}. ${remainder}`
          + ' Ο κατάλογος έχει περιορισμένο εύρος.' + empty
          + (failed ? ` Ανεπιτυχείς έλεγχοι ταξινομίας: ${format(failed)}.` : '');
        filter.disabled = !species.size;
        more.hidden = !cursor;
        more.textContent = data.retryAfter ? 'Συνέχιση ελέγχου' : 'Φόρτωση περισσότερων ειδών';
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
      cancelSelection();
      selectedKey = undefined;
      renderResults();
      layers.clearObservations();
      mapStatus.textContent = '';
      const request = new AbortController();
      selectionRequest = request;
      taxonomyResult.textContent = 'Έλεγχος αποδεκτού ονόματος…';
      try {
        const item = await verifySpecies(category.query, candidate.key, request.signal);
        if (request !== selectionRequest) return;
        if (item.outsideCategory) {
          taxonomyResult.textContent = `${scientificName(item)} · Εκτός της επιλεγμένης κατηγορίας «${category.label}».`;
        } else {
          const synonym = candidate.synonym && candidate.synonymKey
            ? { value: candidate.synonym, key: candidate.synonymKey, acceptedKey: item.key } : undefined;
          taxonomyResult.replaceChildren(renderRow({ ...item, synonym }));
          selectSpecies(item);
        }
      } catch (error) {
        if (request === selectionRequest) taxonomyResult.textContent = error.retryAfter
          ? GBIF_RATE_LIMIT : 'Η επαλήθευση του είδους απέτυχε. Δοκίμασε ξανά.';
      } finally {
        if (request === selectionRequest) selectionRequest = undefined;
      }
    }

    function selectSpecies(item) {
      cancelSelection();
      layers.clearObservations();
      selectedKey = item.key;
      for (const button of content.querySelectorAll('[data-species-key]')) {
        button.setAttribute('aria-pressed', String(button.dataset.speciesKey === selectedKey));
      }
      const policy = publicationDecision(item.key);
      const message = policy.reason === 'restricted' ? RESTRICTED_SENSITIVITY : UNKNOWN_SENSITIVITY;
      mapStatus.textContent = `${displayName(item)} · ${message}`;
    }

    load.onclick = () => loadCatalog(false);
    more.onclick = () => loadCatalog(true);
    filter.oninput = renderResults;

    return () => {
      catalogRequest?.abort();
      catalogRequest = undefined;
      cancelSelection();
      profile.dispose();
      resetTaxonomy();
    };
  };
}

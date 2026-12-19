import { bindPersonalPhotos, personalPhotoMarkup } from './personal-photo-panel.js';
import { loadApprovedPhotographs } from './approved-photographs.js';
import { createSpeciesCard } from './card.js';
import { catalogueGroups, loadGreekSpecies, searchGreekSpecies } from './greece-catalogue.js';
import { catalogueGroup, kingdomCategory } from './category-catalog.js';
import { createCategorySelector } from './category-selector.js';
import { bindTaxonomySearch } from './taxonomy-search.js';

const pageSize = 24;

export function createSpeciesPanel(layers) {
  return function renderPanel(content, options) {
    const explorer = document.createElement('div');
    content.replaceChildren(explorer);
    explorer.innerHTML = `
      <div id="speciesCategories"></div>
      <p class="notice">Τεκμηριωμένα είδη Ελλάδας. Ο κατάλογος είναι μερικός για ζώα, φυτά και μύκητες.</p>
      <section class="species-taxonomy" aria-labelledby="taxonomyTitle">
        <h3 id="taxonomyTitle">Αναζήτηση στον κατάλογο Ελλάδας</h3>
        <label class="field">Επιστημονικό ή ελληνικό όνομα
          <input type="search" id="taxonomyQuery" role="combobox" aria-controls="taxonomyOptions"
            aria-autocomplete="list" aria-expanded="false" autocomplete="off" placeholder="Τουλάχιστον 3 χαρακτήρες">
        </label>
        <label class="option"><input id="speciesAllGroups" type="checkbox"> Αναζήτηση σε όλες τις ομάδες</label>
        <ul id="taxonomyOptions" role="listbox" aria-label="Προτάσεις τεκμηριωμένων ειδών Ελλάδας" hidden></ul>
        <div id="taxonomyStatus" class="muted" role="status"></div>
        <div id="taxonomyResult" class="muted" aria-live="polite"></div>
      </section>
      ${personalPhotoMarkup}
      <button class="action" id="loadSpecies">Φόρτωση καταλόγου ειδών</button>
      <label class="field">Φίλτρο στον φορτωμένο κατάλογο<input type="search" id="speciesSearch" disabled></label>
      <div id="speciesStatus" class="muted" role="status"></div>
      <div id="speciesList"></div>
      <button class="action" id="loadMoreSpecies" hidden>Περισσότερα είδη</button>
    `;
    const select = id => explorer.querySelector('#' + id);
    const list = select('speciesList');
    const filter = select('speciesSearch');
    const result = select('taxonomyResult');
    const status = select('speciesStatus');
    const more = select('loadMoreSpecies');
    const load = select('loadSpecies');
    const allGroups = select('speciesAllGroups');
    let category = kingdomCategory(options?.taxonKey);
    let revision = 0;
    let index = [];
    let results = [];
    let rendered = 0;
    let selectedItem;
    const makeCard = item => createSpeciesCard(item, options?.onMap);
    bindPersonalPhotos(explorer, () => {
      if (!explorer.isConnected) return;
      if (selectedItem && result.firstElementChild) result.replaceChildren(makeCard(selectedItem));
      if (!filter.disabled) renderResults();
    });

    function appendPage() {
      list.append(...results.slice(rendered, rendered + pageSize).map(makeCard));
      rendered = Math.min(results.length, rendered + pageSize);
      more.hidden = rendered >= results.length;
      status.textContent = results.length ? `Εμφανίζονται ${rendered} από ${results.length} είδη.`
        : 'Δεν υπάρχουν τεκμηριωμένα είδη στον διαθέσιμο κατάλογο για αυτήν την επιλογή.';
      if (more.hidden && document.activeElement === more) filter.focus();
    }

    function renderResults() {
      results = searchGreekSpecies(index, category.query, filter.value);
      rendered = 0;
      list.replaceChildren();
      appendPage();
    }

    const reset = bindTaxonomySearch(explorer, item => {
      selectedItem = item;
      result.replaceChildren(makeCard(item));
      if (matchMedia('(max-width: 799.98px)').matches) {
        // Leave the search keyboard and bring the selected card into view.
        result.tabIndex = -1;
        result.focus({ preventScroll: true });
        result.scrollIntoView({ block: 'start' });
      }
      void loadApprovedPhotographs().then(() => {
        if (result.firstElementChild?.dataset.speciesKey === item.key) result.replaceChildren(makeCard(item));
      });
    }, async term => {
      const all = allGroups.checked;
      const activeCategory = category;
      const groups = all ? catalogueGroups : [catalogueGroup(activeCategory)];
      const shards = await Promise.all(groups.map(loadGreekSpecies));
      return searchGreekSpecies(shards.flat(), all ? undefined : activeCategory.query, term).slice(0, 10);
    });
    select('taxonomyQuery').addEventListener('input', () => result.replaceChildren());
    allGroups.onchange = () => { reset(); result.replaceChildren(); };
    createCategorySelector(select('speciesCategories'), category, next => {
      revision++;
      category = next;
      reset();
      result.replaceChildren();
      list.replaceChildren();
      filter.value = '';
      filter.disabled = true;
      more.hidden = true;
      load.disabled = false;
      status.textContent = '';
    });
    load.onclick = async () => {
      const token = ++revision;
      load.disabled = true;
      status.textContent = 'Φόρτωση καταλόγου…';
      try {
        const [rows] = await Promise.all([loadGreekSpecies(catalogueGroup(category)), loadApprovedPhotographs()]);
        if (token !== revision) return;
        index = rows;
        filter.disabled = false;
        renderResults();
      } catch {
        if (token === revision) status.textContent = 'Ο κατάλογος δεν φορτώθηκε. Δοκίμασε ξανά.';
      } finally {
        if (token === revision) load.disabled = false;
      }
    };
    filter.oninput = renderResults;
    more.onclick = appendPage;
    layers.clearObservations();
    return () => { revision++; reset(); };
  };
}

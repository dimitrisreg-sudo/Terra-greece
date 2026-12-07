import { createSpeciesCard } from './card.js';
import { searchGreekSpecies } from './greece-catalogue.js';
import { kingdomCategory } from './category-catalog.js';
import { createCategorySelector } from './category-selector.js';
import { bindTaxonomySearch } from './taxonomy-search.js';

const alphabetical = new Intl.Collator('el', { sensitivity: 'base' });
const label = item => item.commonName || item.name;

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
        <ul id="taxonomyOptions" role="listbox" aria-label="Προτάσεις τεκμηριωμένων ειδών Ελλάδας" hidden></ul>
        <div id="taxonomyStatus" class="muted" role="status"></div>
        <div id="taxonomyResult" class="muted" aria-live="polite"></div>
      </section>
      <button class="action" id="loadSpecies">Φόρτωση καταλόγου ειδών</button>
      <label class="field">Φίλτρο στον φορτωμένο κατάλογο<input type="search" id="speciesSearch" disabled></label>
      <div id="speciesStatus" class="muted" role="status"></div>
      <div id="speciesList"></div>
    `;
    const select = id => explorer.querySelector('#' + id);
    const list = select('speciesList');
    const filter = select('speciesSearch');
    const result = select('taxonomyResult');
    const status = select('speciesStatus');
    let category = kingdomCategory(options?.taxonKey);
    const lookup = term => searchGreekSpecies(category.query, term);
    function renderResults() {
      const items = lookup(filter.value).sort((a, b) => alphabetical.compare(label(a), label(b))
        || alphabetical.compare(a.name, b.name));
      list.replaceChildren(...items.map(createSpeciesCard));
      status.textContent = items.length ? `${items.length} είδη στον μερικό κατάλογο.`
        : 'Δεν υπάρχουν τεκμηριωμένα είδη στον διαθέσιμο κατάλογο για αυτήν την επιλογή.';
    }

    const reset = bindTaxonomySearch(explorer, item => {
      result.replaceChildren(createSpeciesCard(item));
    }, term => lookup(term).slice(0, 10));
    select('taxonomyQuery').addEventListener('input', () => result.replaceChildren());
    createCategorySelector(select('speciesCategories'), category, next => {
      category = next;
      reset();
      result.replaceChildren();
      list.replaceChildren();
      filter.value = '';
      filter.disabled = true;
      status.textContent = '';
    });
    select('loadSpecies').onclick = () => {
      filter.disabled = false;
      renderResults();
    };
    filter.oninput = renderResults;
    layers.clearObservations();
    return reset;
  };
}

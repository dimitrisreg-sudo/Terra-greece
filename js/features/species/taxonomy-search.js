import { searchTaxonomy } from '../../services/gbif-taxonomy.js';

export const GBIF_RATE_LIMIT = 'Το GBIF έθεσε προσωρινό όριο αιτημάτων. Δοκίμασε ξανά αργότερα.';

export function bindTaxonomySearch(container, onSelect) {
  const input = container.querySelector('#taxonomyQuery');
  const list = container.querySelector('#taxonomyOptions');
  const status = container.querySelector('#taxonomyStatus');
  let results = [];
  let active = -1;
  let timer;
  let request;

  function cancel() {
    clearTimeout(timer);
    request?.abort();
    request = undefined;
  }

  function setActive(index) {
    active = index;
    if (index < 0) input.removeAttribute('aria-activedescendant');
    else input.setAttribute('aria-activedescendant', list.children[index].id);
    for (const [i, option] of Array.from(list.children).entries()) {
      option.setAttribute('aria-selected', String(i === index));
    }
    if (index >= 0) list.children[index].scrollIntoView({ block: 'nearest' });
  }

  function toggle(open) {
    const visible = open && results.length > 0;
    list.hidden = !visible;
    input.setAttribute('aria-expanded', String(visible));
    if (!visible) setActive(-1);
  }

  function choose(index) {
    const item = results[index];
    if (!item) return;
    input.value = item.commonName ?? item.name;
    cancel();
    results = [];
    toggle(false);
    status.textContent = '';
    onSelect(item);
  }

  function render(items) {
    results = items;
    list.replaceChildren();
    for (const [index, item] of items.entries()) {
      const option = document.createElement('li');
      option.id = 'taxonomy-option-' + index;
      option.setAttribute('role', 'option');
      option.textContent = [item.commonName, item.name, item.synonym ? `συνώνυμο ${item.synonym}` : null]
        .filter(Boolean).join(' · ');
      option.onpointerdown = event => event.preventDefault();
      option.onclick = () => choose(index);
      list.append(option);
    }
    setActive(-1);
    toggle(document.activeElement === input);
  }

  function schedule() {
    cancel();
    render([]);
    status.textContent = '';
    const value = input.value.trim();
    if (value.length < 3) return;
    timer = setTimeout(async () => {
      const controller = new AbortController();
      request = controller;
      status.textContent = 'Αναζήτηση ονομάτων στο GBIF…';
      try {
        const items = await searchTaxonomy(value, controller.signal);
        if (controller !== request) return;
        render(items);
        status.textContent = items.length ? `${items.length} προτάσεις ονομάτων.` : 'Δεν βρέθηκαν προτάσεις ονομάτων.';
      } catch (error) {
        if (controller === request) status.textContent = error.retryAfter
          ? GBIF_RATE_LIMIT : 'Η αναζήτηση ονομάτων απέτυχε. Δοκίμασε ξανά.';
      } finally {
        if (controller === request) request = undefined;
      }
    }, 350);
  }

  input.oninput = event => { if (!event.isComposing) schedule(); };
  input.oncompositionend = schedule;
  input.onblur = () => toggle(false);
  input.onfocus = () => toggle(true);
  input.onkeydown = event => {
    if (event.key === 'Escape' && (!list.hidden || request)) {
      event.preventDefault();
      event.stopPropagation();
      cancel();
      toggle(false);
      status.textContent = '';
    } else if (results.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      toggle(true);
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const next = active < 0 ? (direction > 0 ? 0 : results.length - 1)
        : (active + direction + results.length) % results.length;
      setActive(next);
    } else if (event.key === 'Enter' && !list.hidden && active >= 0) {
      event.preventDefault();
      choose(active);
    }
  };

  return function reset() {
    cancel();
    input.value = '';
    render([]);
    status.textContent = '';
  };
}

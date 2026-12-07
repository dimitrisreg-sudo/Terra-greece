import { missingGreekName } from './greece-catalogue.js';

export const GBIF_RATE_LIMIT = 'Το GBIF έθεσε προσωρινό όριο αιτημάτων. Δοκίμασε ξανά αργότερα.';

export function bindTaxonomySearch(container, onSelect, lookup) {
  const input = container.querySelector('#taxonomyQuery');
  const list = container.querySelector('#taxonomyOptions');
  const status = container.querySelector('#taxonomyStatus');
  let results = [];
  let active = -1;
  let sequence = 0;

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
    sequence++;
    input.value = item.commonName ?? item.name;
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
      const scientific = document.createElement('i');
      scientific.lang = 'la';
      scientific.textContent = item.name;
      option.append(item.commonName || missingGreekName, ' · ', scientific);
      option.onpointerdown = event => event.preventDefault();
      option.onclick = () => choose(index);
      list.append(option);
    }
    setActive(-1);
    toggle(document.activeElement === input);
  }

  async function schedule() {
    const token = ++sequence;
    const value = input.value.trim();
    render([]);
    status.textContent = '';
    if (value.length < 3) return;
    status.textContent = 'Φόρτωση καταλόγου…';
    try {
      const items = await lookup(value);
      if (token !== sequence) return;
      render(items);
      status.textContent = items.length ? `${items.length} προτάσεις.` : 'Δεν βρέθηκε είδος στον τεκμηριωμένο κατάλογο Ελλάδας.';
    } catch {
      if (token === sequence) status.textContent = 'Ο κατάλογος δεν φορτώθηκε. Δοκίμασε ξανά.';
    }
  }

  input.oninput = event => { if (!event.isComposing) schedule(); };
  input.oncompositionend = schedule;
  input.onblur = () => toggle(false);
  input.onfocus = () => toggle(true);
  input.onkeydown = event => {
    if (event.key === 'Escape' && (!list.hidden || status.textContent === 'Φόρτωση καταλόγου…')) {
      sequence++;
      event.preventDefault();
      event.stopPropagation();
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
    sequence++;
    input.value = '';
    render([]);
    status.textContent = '';
  };
}

import { SPECIES_CATEGORIES } from './category-catalog.js';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function createCategorySelector(container, initial, onSelect) {
  const fieldset = element('fieldset', '', 'species-categories');
  const selection = element('p', '', 'muted');
  selection.setAttribute('aria-live', 'polite');
  fieldset.append(element('legend', 'Κατηγορία ειδών'), selection);

  function option(category) {
    if (!category.query) {
      const row = element('div', category.label, 'category-unavailable');
      row.append(element('small', 'Εκκρεμεί επιστημονική τεκμηρίωση. ' + category.note));
      return row;
    }
    const label = element('label', '', 'category-choice');
    const radio = element('input');
    radio.type = 'radio';
    radio.name = 'speciesCategory';
    radio.value = category.id;
    radio.checked = category === initial;
    radio.onchange = () => {
      if (!radio.checked) return;
      update(category);
      onSelect(category);
    };
    const caption = element('span', category.selectLabel ?? category.label);
    if (category.coverage === 'partial') caption.append(element('small', 'Μερική κάλυψη'));
    label.append(radio, caption);
    return label;
  }

  function branch(category) {
    if (!category.children) return option(category);
    const details = element('details', '', 'category-branch');
    const children = element('div', '', 'category-children');
    details.append(element('summary', category.label), children);
    children.append(option(category), ...category.children.map(branch));
    details.open = category === initial || Boolean(children.querySelector('input:checked'));
    return details;
  }

  function update(category) {
    selection.textContent = 'Επιλογή: ' + category.label + (category.note ? '. ' + category.note : '');
  }

  fieldset.append(...SPECIES_CATEGORIES.map(branch));
  container.append(fieldset);
  update(initial);
}

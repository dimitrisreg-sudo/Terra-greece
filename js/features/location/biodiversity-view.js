import { SUMMARY_RESTRICTION } from '../species/publication-policy.js';

export function createBiodiversityView({ floraOnly, explore }) {
  const node = document.createElement('div');
  node.className = 'biodiversity-summary';
  const notice = document.createElement('p');
  notice.textContent = SUMMARY_RESTRICTION;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'action';
  button.textContent = 'Άνοιγμα Εξερεύνησης ειδών';
  button.onclick = () => explore(floraOnly ? '6' : '1', button);
  node.append(notice, button);
  return node;
}

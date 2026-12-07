import { normalizeName } from '../../services/gbif-taxonomy.js';
import { greekSpeciesRows } from './greece-data.js';

export const missingGreekName = 'Δεν υπάρχει επαληθευμένη ελληνική ονομασία.';
export const greekSpecies = greekSpeciesRows.map(([key, name, commonName, source, lineage, synonyms = []]) => ({
  key, name, commonName, source, lineage, synonyms,
}));

export function inGreekCategory(item, category) {
  return (category.taxonKeys ?? [category.taxonKey]).some(key => item.lineage.includes(Number(key)))
    && !category.excludedTaxonKeys?.some(key => item.lineage.includes(Number(key)));
}

export function searchGreekSpecies(category, query = '') {
  const term = normalizeName(query);
  return greekSpecies.filter(item => inGreekCategory(item, category)
    && [item.name, item.commonName, ...item.synonyms].some(name => name && normalizeName(name).includes(term)));
}

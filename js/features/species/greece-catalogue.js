import { excludedInsectTaxonKeys } from './category-catalog.js';
import { invertebrateProfiles } from './invertebrate-profiles.js';
import { broadleafProfiles } from './broadleaf-profiles.js';
import { reviewedFloraRows } from './reviewed-flora.js';
import { coniferProfiles } from './conifer-profiles.js';
import { fishProfiles } from './fish-profiles.js';
import { reviewedFauna } from './reviewed-fauna.js';
import { normalizeName } from '../../services/gbif-taxonomy.js';

export const missingGreekName = 'Δεν υπάρχει επαληθευμένη ελληνική ονομασία.';
export const catalogueVersion = 'v2026-12-07';
export const catalogueGroups = ['fauna', 'flora', 'fungi'];
const loads = new Map();
const alphabetical = new Intl.Collator('el', { sensitivity: 'base' });
const label = item => item.commonName || item.name;
const curated = new Set(['eoe', 'wcvp', 'kew', 'griis']);

export function indexGreekSpecies(rows) {
  // Retain the immutable snapshot for future use, but exclude insects from every catalogue search.
  return reviewedFloraRows(rows)
    .filter(row => !row[4]?.some(key => excludedInsectTaxonKeys.includes(Number(key))))
    .map(([key, name, commonName, sources, lineage, synonyms, forms, note, macrofungus]) => {
    const candidate = Object.hasOwn(fishProfiles, name) ? fishProfiles[name]
      : Object.hasOwn(coniferProfiles, name) ? coniferProfiles[name]
      : Object.hasOwn(broadleafProfiles, name) ? broadleafProfiles[name] : null;
    const profile = candidate?.speciesKey === String(key) ? candidate : null;
    const greekName = commonName || profile?.commonName || null;
    return {
      key, name, commonName: greekName, sources, lineage, synonyms, forms, note, macrofungus,
      terms: [name, greekName, ...synonyms, ...(profile?.aliases ?? [])].filter(Boolean).map(normalizeName),
      curated: sources.some(source => curated.has(source)),
    };
  }).sort((a, b) => (a.macrofungus && b.macrofungus ? b.macrofungus.recordCount - a.macrofungus.recordCount : Number(b.curated) - Number(a.curated))
    || alphabetical.compare(label(a), label(b)) || alphabetical.compare(a.name, b.name));
}

export function loadGreekSpecies(group) {
  if (!catalogueGroups.includes(group)) throw new TypeError('Unknown Greek catalogue group');
  if (!loads.has(group)) {
    // Keep the original country snapshot intact, but serve only the reviewed 150 macrofungi.
    const file = group === 'fungi' ? 'macrofungi' : group;
    const url = new URL(`../../../data/species/${catalogueVersion}/${file}.json`, import.meta.url);
    loads.set(group, fetch(url)
      .then(response => {
        if (!response.ok) throw new Error('Species catalogue HTTP ' + response.status);
        return response.json();
      })
      .then(rows => indexGreekSpecies(group === 'fauna' ? reviewedFauna(rows) : rows))
      .catch(error => { loads.delete(group); throw error; }));
  }
  return loads.get(group);
}

export function inGreekCategory(item, category) {
  return (!category.form || item.forms.includes(category.form))
    && (category.taxonKeys ?? [category.taxonKey]).some(key => item.lineage.includes(Number(key)))
    && !category.excludedTaxonKeys?.some(key => item.lineage.includes(Number(key)));
}

export function searchGreekSpecies(index, category, query = '') {
  const term = normalizeName(query);
  const matches = index.filter(item => (!category || inGreekCategory(item, category))
    && (!term || item.terms.some(name => name.includes(term))));
  // Prioritize detailed profiles in the existing other-invertebrates category only.
  if (category?.excludedTaxonKeys?.includes(216) && category.excludedTaxonKeys.includes(44)) {
    matches.sort((a,b) => Number(Object.hasOwn(invertebrateProfiles,b.name)) - Number(Object.hasOwn(invertebrateProfiles,a.name)));
  }
  return matches;
}



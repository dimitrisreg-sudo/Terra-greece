import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greekSpecies, inGreekCategory, searchGreekSpecies } from '../js/features/species/greece-catalogue.js';

test('country catalogue registers only sourced, unique accepted taxa in the three kingdoms', () => {
  assert.equal(new Set(greekSpecies.map(row => row.key)).size, greekSpecies.length);
  assert.deepEqual([1, 6, 5].map(taxonKey => searchGreekSpecies({ taxonKey }).length), [13, 6, 5]);
  assert.deepEqual([1, 6, 5].map(taxonKey => searchGreekSpecies({ taxonKey }).filter(row => row.commonName).length), [13, 4, 1]);
  assert.ok(greekSpecies.every(row => ['eoe', 'wcvp', 'griis', 'kew'].includes(row.source)));
  assert.equal(searchGreekSpecies({ taxonKey: 1 }, 'Ursus maritimus').length, 0);
  assert.equal(searchGreekSpecies({ taxonKey: 6 }, 'Passer domesticus').length, 0);
});

test('both names, verified synonyms and mixed taxa respect keyword normalization and category exclusions', () => {
  const birds = { taxonKey: 212 };
  assert.equal(searchGreekSpecies(birds, '  ΣΠΙΤΟΣΠΟΥΡΓΙΤΗΣ ')[0].name, 'Passer domesticus');
  assert.equal(searchGreekSpecies(birds, 'Σπιτοσπουργίτησ')[0].name, 'Passer domesticus');
  assert.equal(searchGreekSpecies(birds, 'Fringilla domestica')[0].key, '5231190');
  assert.equal(searchGreekSpecies(birds, 'Parus caeruleus')[0].name, 'Cyanistes caeruleus');
  assert.equal(searchGreekSpecies({ taxonKeys: [194, 212], excludedTaxonKeys: [212] }, 'Abies').length, 1);
  assert.equal(inGreekCategory(searchGreekSpecies(birds, 'Pica pica')[0], { taxonKey: 212, excludedTaxonKeys: [729] }), false);
});

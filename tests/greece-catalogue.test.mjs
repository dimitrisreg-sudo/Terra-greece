import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { broadleafProfiles } from '../js/features/species/broadleaf-profiles.js';
import { coniferProfiles } from '../js/features/species/conifer-profiles.js';
import { catalogueGroups, catalogueVersion, indexGreekSpecies, inGreekCategory, searchGreekSpecies } from '../js/features/species/greece-catalogue.js';

const root = new URL(`../data/species/${catalogueVersion}/`, import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', root)));
const index = catalogueGroups.flatMap(group => indexGreekSpecies(JSON.parse(readFileSync(new URL(group + '.json', root)))));

test('versioned country shards are unique, sourced and exactly described by their manifest', () => {
  assert.equal(manifest.country, 'GR');
  assert.equal(new Set(index.map(row => row.key)).size, index.length);
  for (const [position, kingdom] of [1, 6, 5].entries()) {
    const group = catalogueGroups[position];
    const info = manifest.files[group];
    const bytes = readFileSync(new URL(group + '.json', root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), info.sha256);
    assert.equal(bytes.length, info.bytes);
    const items = searchGreekSpecies(index, { taxonKey: kingdom });
    // The manifest describes immutable source bytes, not runtime enrichment.
    const raw = JSON.parse(bytes);
    const hiddenInsects = group==='fauna' ? raw.filter(row=>row[4].includes(216)).length : 0;
    assert.equal(items.length, info.species - (group==='flora' ? 4 : hiddenInsects));
    assert.equal(raw.filter(row => row[2]).length, info.greekNames);
    const originalNames = new Map(raw.filter(row => row[2]).map(row => [String(row[0]),row[2]]));
    for (const item of items) {
      if (originalNames.has(String(item.key))) assert.equal(item.commonName, originalNames.get(String(item.key)));
    }
    const expectedNames=group==='flora' ? items.filter(item=>originalNames.has(String(item.key))||coniferProfiles[item.name]?.commonName||broadleafProfiles[item.name]?.commonName).length : info.greekNames+(group==='fauna'?152:0);
    assert.equal(items.filter(row => row.commonName).length, expectedNames);
    assert.ok(items.length > 0 && items.every(row => row.sources.length));
  }
  assert.equal(searchGreekSpecies(index, { taxonKey: 1 }, 'Ursus maritimus').length, 0);
  assert.equal(searchGreekSpecies(index, { taxonKey: 6 }, 'Passer domesticus').length, 0);
});

test('both names, synonyms and recorded life forms respect scope and normalization', () => {
  const birds = { taxonKey: 212 };
  assert.equal(searchGreekSpecies(index, birds, '  ΣΠΙΤΟΣΠΟΥΡΓΙΤΗΣ ')[0].name, 'Passer domesticus');
  assert.equal(searchGreekSpecies(index, birds, 'Σπιτοσπουργίτησ')[0].name, 'Passer domesticus');
  assert.equal(searchGreekSpecies(index, birds, 'Fringilla domestica')[0].key, '5231190');
  assert.equal(searchGreekSpecies(index, birds, 'Parus caeruleus')[0].name, 'Cyanistes caeruleus');
  assert.equal(searchGreekSpecies(index, undefined, 'ΒΑΣΙΛΟΜΑΝΙΤΑΡΟ')[0].name, 'Boletus edulis');
  assert.equal(searchGreekSpecies(index, { taxonKeys: [194, 212], excludedTaxonKeys: [212] }, 'Abies cephalonica')[0].name, 'Abies cephalonica');
  assert.equal(inGreekCategory(searchGreekSpecies(index, birds, 'Pica pica')[0], { taxonKey: 212, excludedTaxonKeys: [729] }), false);
  assert.ok(searchGreekSpecies(index, { taxonKey: 6, form: 'herbs' }).length > 100);
  assert.equal(searchGreekSpecies(index, { taxonKey: 6, form: 'herbs' }, 'Quercus robur').length, 0);
});



test('all bryophyte divisions are excluded even from cross-group searches and life-form filters', () => {
  const examples = [35, 9, 13].map((phylum, i) => [String(90000000 + i), 'Synthetic moss ' + i,
    null, ['backbone'], [6, phylum], [], ['herbs']]);
  const other = ['90000003', 'Synthetic vascular plant', null, ['backbone'], [6, 7707728], [], ['herbs']];
  const filtered = indexGreekSpecies([...examples, other]);
  assert.deepEqual(filtered.map(item => item.key), [other[0]]);
  assert.equal(searchGreekSpecies(filtered, undefined, 'Synthetic moss').length, 0);
  assert.equal(searchGreekSpecies(filtered, { taxonKey: 6 }).length, 1);
  assert.equal(searchGreekSpecies(filtered, { taxonKey: 6, form: 'herbs' }).length, 1);
  assert.ok(index.every(item => !item.lineage.some(key => [35, 9, 13].includes(key))));
});

test('insects are absent even in all-group searches, but other arthropods remain', () => {
  const insect = ['90000010','Synthetic insect',null,['backbone'],[1,54,216],[],[]];
  const spider = ['90000011','Synthetic spider',null,['backbone'],[1,54,367],[],[]];
  const items = indexGreekSpecies([insect,spider]);
  assert.deepEqual(items.map(item=>item.key), [spider[0]]);
  assert.equal(searchGreekSpecies(items,undefined,'Synthetic insect').length,0);
  assert.equal(searchGreekSpecies(index,undefined,'Abrostola agnorista').length,0);
  assert.ok(index.every(item=>!item.lineage.includes(216)));
});

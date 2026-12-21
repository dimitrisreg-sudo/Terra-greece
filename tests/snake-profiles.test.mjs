import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { snakeProfiles, excludedSnakeNames } from '../js/features/species/snake-profiles.js';
import { reviewedFauna } from '../js/features/species/reviewed-fauna.js';
import { fieldDescription } from '../js/features/species/field-descriptions.js';
import { indexGreekSpecies, searchGreekSpecies } from '../js/features/species/greece-catalogue.js';
import { sourceMatchedRecord } from '../js/features/species/source-matched-photographs.js';
import { SPECIES_CATEGORIES } from '../js/features/species/category-catalog.js';
const read = file => JSON.parse(readFileSync(new URL('../data/species/v2026-12-07/'+file,import.meta.url)));
const rows = indexGreekSpecies(reviewedFauna(read('fauna.json')));
const flatten = categories => categories.flatMap(c=>[c,...flatten(c.children ?? [])]);
const query = flatten(SPECIES_CATEGORIES).find(c=>c.id==='snakes').query;
const snakes = searchGreekSpecies(rows,query);
test('all 23 Greek checklist snakes have distinct accepted keys, Greek names and structured profiles',()=>{
  assert.equal(snakes.length,23);
  assert.equal(new Set(snakes.map(i=>i.key)).size,23);
  assert.deepEqual(new Set(snakes.map(i=>i.name)),new Set(Object.keys(snakeProfiles)));
  for (const item of snakes) {
    const p = fieldDescription(item.name);
    assert.equal(item.key,p.speciesKey);
    assert.equal(item.commonName,p.commonName);
    assert.equal(p.sections.length,6);
    assert.ok(p.sections.every(s=>s.text.length>8));
    assert.equal(new URL(p.source).protocol,'https:');
  }
  assert.ok(excludedSnakeNames.every(n=>!rows.some(i=>i.name===n)));
  assert.equal(searchGreekSpecies(rows,query,'Σαπίτης')[0].name,'Malpolon insignitus');
  assert.equal(searchGreekSpecies(rows,query,'Νανόχεντρα')[0].name,'Vipera graeca');
});
test('snake photographs match the exact taxon key and scientific name with an open licence',()=>{
  const photos=read('snake-photos.json');
  assert.equal(Object.keys(photos).length,23);
  for(const item of snakes) assert.ok(sourceMatchedRecord(photos[item.key],item),item.name);
});

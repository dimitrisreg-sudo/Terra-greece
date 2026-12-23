import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { invertebrateProfiles } from '../js/features/species/invertebrate-profiles.js';
import { reviewedFauna } from '../js/features/species/reviewed-fauna.js';
import { fieldDescription } from '../js/features/species/field-descriptions.js';
import { indexGreekSpecies, searchGreekSpecies } from '../js/features/species/greece-catalogue.js';
import { sourceMatchedRecord } from '../js/features/species/source-matched-photographs.js';
import { SPECIES_CATEGORIES } from '../js/features/species/category-catalog.js';
const read = file => JSON.parse(readFileSync(new URL('../data/species/v2026-12-07/'+file,import.meta.url)));
const base = read('fauna.json');
const rows = indexGreekSpecies(reviewedFauna(base));
const query = SPECIES_CATEGORIES[0].children.find(c=>c.id==='other-invertebrates').query;
const inv = searchGreekSpecies(rows,query);
test('79 fully profiled other invertebrates precede the preserved wider catalogue',()=>{
  assert.equal(Object.keys(invertebrateProfiles).length,79);
  assert.equal(new Set(rows.map(i=>i.key)).size,rows.length);
  assert.deepEqual(new Set(inv.slice(0,79).map(i=>i.name)),new Set(Object.keys(invertebrateProfiles)));
  for (const [key,name] of base.filter(r=>r[4].includes(1)&&!r[4].includes(216)&&!r[4].includes(44))) assert.ok(inv.some(i=>i.key===key&&i.name===name),name);
  for (const item of inv.slice(0,79)) {
    const p = fieldDescription(item.name);
    assert.equal(item.key,p.speciesKey);
    assert.equal(item.commonName,p.commonName);
    assert.ok(p.recordCount>0);
    assert.ok(p.sections.some(s=>s.label==='Παρουσία στην Ελλάδα'));
    assert.equal(new URL(p.rangeSource).hostname,'www.inaturalist.org');
    assert.ok(!item.lineage.includes(216)&&!item.lineage.includes(44));
  }
  assert.equal(searchGreekSpecies(rows,query,'Μπλε καβούρι')[0].name,'Callinectes sapidus');
  assert.equal(searchGreekSpecies(rows,query,'Thericium vulgatum')[0].name,'Cerithium vulgatum');
});
test('all 79 invertebrate photographs have exact taxonomy and reusable licences',()=>{
  const photos=read('invertebrate-photos.json');
  assert.equal(Object.keys(photos).length,79);
  assert.equal(new Set(Object.values(photos).map(x=>x.thumbnailUrl)).size,79);
  for(const item of inv.slice(0,79)) assert.ok(sourceMatchedRecord(photos[item.key],item),item.name);
});

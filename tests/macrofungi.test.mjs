import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {catalogueVersion, indexGreekSpecies, loadGreekSpecies, searchGreekSpecies} from '../js/features/species/greece-catalogue.js';
import {sourceMatchedRecord} from '../js/features/species/source-matched-photographs.js';
import {fungalGroups} from '../js/features/species/fungal-groups.js';
import {SPECIES_CATEGORIES} from '../js/features/species/category-catalog.js';

const folder = new URL(`../data/species/${catalogueVersion}/`,import.meta.url);
const bytes=readFileSync(new URL('macrofungi.json',folder)),rows=JSON.parse(bytes);
const photoBytes=readFileSync(new URL('fungi-photos.json',folder)),photos=JSON.parse(photoBytes);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',folder)));
const index=indexGreekSpecies(rows);
test('macrofungi selection is exactly 150 distinct Greek records, with one practical group each',()=>{
  assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.selections.macrofungi.sha256);
  assert.equal(rows.length,150);
  assert.equal(index.length,150);
  assert.equal(new Set(index.map(r=>r.key)).size,150);
  assert.equal(new Set(index.map(r=>r.name)).size,150);
  assert.ok(index.every(r=>r.lineage[0]===5 && [34,95].includes(r.lineage[1]) &&
    r.forms.length===1 && Object.hasOwn(fungalGroups,r.forms[0]) &&
    r.macrofungus.recordCount>0 && Number.isSafeInteger(r.macrofungus.taxonId) &&
    r.sources.includes('inat-gr-rg-2026-12-21')));
  const groups=SPECIES_CATEGORIES.find(c=>c.id==='fungi').children;
  assert.equal(groups.length,10);
  assert.equal(groups.map(c=>searchGreekSpecies(index,c.query).length).reduce((a,b)=>a+b,0),150);
  assert.ok(groups.every(c=>searchGreekSpecies(index,c.query).length>0));
  assert.equal(searchGreekSpecies(index,undefined,'Xanthoria parietina').length,0);
  assert.equal(searchGreekSpecies(index,undefined,'ΒΑΣΙΛΟΜΑΝΙΤΑΡΟ')[0].name,'Boletus edulis');
  assert.ok(searchGreekSpecies(index,undefined,'Amanita phalloides')[0].macrofungus.riskSource);
  assert.ok(searchGreekSpecies(index,undefined,'Lepiota brunneoincarnata').length);
  assert.ok(searchGreekSpecies(index,undefined,'Collybia nuda').length);
  assert.ok(index.every((r,i)=>!i||index[i-1].macrofungus.recordCount>=r.macrofungus.recordCount));
});
test('fungi runtime reads only the selected shard, not the historical full snapshot',async t=>{
  t.mock.method(globalThis,'fetch',async url=>{
    assert.match(String(url),/\/macrofungi\.json$/);
    return Response.json(rows);
  });
  assert.equal((await loadGreekSpecies('fungi')).length,150);
});
test('149 photo records match selected species and explicitly accepted open licences',()=>{
  assert.equal(createHash('sha256').update(photoBytes).digest('hex'),manifest.selections.macrofungi.photoSha256);
  assert.equal(Object.keys(photos).length,149);
  for(const [key,photo] of Object.entries(photos)){
    const item=index.find(r=>r.key===key);
    assert.ok(item);
    assert.ok(sourceMatchedRecord(photo,item),item.name);
  }
  const observation=Object.values(photos).find(p=>p.matchingEvidence.matchMethod==='research-grade observation exact species');
  assert.ok(observation);
  const item=index.find(r=>r.key===observation.speciesKey);
  assert.equal(sourceMatchedRecord({...observation,matchingEvidence:{...observation.matchingEvidence,qualityGrade:'needs_id'}},item),null);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { fieldDescriptions } from '../js/features/species/field-descriptions.js';
import { sourceMatchedRecord } from '../js/features/species/source-matched-photographs.js';
import { reviewedFauna } from '../js/features/species/reviewed-fauna.js';
import { indexGreekSpecies } from '../js/features/species/greece-catalogue.js';
const photos=JSON.parse(readFileSync(new URL('../data/species/v2026-12-07/source-matched-photos.json',import.meta.url)));
const base=JSON.parse(readFileSync(new URL('../data/species/v2026-12-07/fauna.json',import.meta.url)));
const catalogue=new Map(indexGreekSpecies(reviewedFauna(base)).map(x=>[String(x.key),x]));
test('source-matched photo entries have exact catalogue identity, reusable licenses and attribution',()=>{
  assert.equal(Object.keys(photos).length,Object.keys(fieldDescriptions).length);
  const files=new Set();
  for (const [key,record] of Object.entries(photos)) {
    const item=catalogue.get(key);
    assert.ok(item, key);
    assert.ok(Object.hasOwn(fieldDescriptions,item.name), item.name);
    assert.ok(sourceMatchedRecord(record,item), item.name);
    assert.ok(record.matchingEvidence.commonsFile.startsWith('File:'));
    assert.equal(files.has(record.imageUrl),false,'Same photo: '+item.name);
    files.add(record.imageUrl);
  }
  assert.ok(sourceMatchedRecord(photos['2441502'],catalogue.get('2441502')));
});
test('source-matched photos fail closed for name, key, provenance, unsafe links and non-reusable licenses',()=>{
  const item=catalogue.get('2441502'),record=photos['2441502'];
  assert.equal(sourceMatchedRecord({...record,scientificName:'Testudo graeca'},item),null);
  assert.equal(sourceMatchedRecord({...record,speciesKey:'123'},item),null);
  assert.equal(sourceMatchedRecord({...record,thumbnailUrl:'https://example.org/a.jpg'},item),null);
  assert.equal(sourceMatchedRecord({...record,license:'CC BY-NC 4.0'},item),null);
  assert.equal(sourceMatchedRecord({...record,reviewStatus:'pending'},item),null);
});

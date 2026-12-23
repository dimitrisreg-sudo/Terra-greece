import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { reviewedFauna } from '../js/features/species/reviewed-fauna.js';
import { indexGreekSpecies, inGreekCategory } from '../js/features/species/greece-catalogue.js';
import { photoMatches, photoName } from '../js/features/species/personal-photos.js';

const base = JSON.parse(readFileSync(new URL('../data/species/v2026-12-07/fauna.json',import.meta.url)));
const rows = indexGreekSpecies(reviewedFauna(base));
const find = name => rows.find(row=>row.name===name);
test('reviewed fauna preserves baseline identities outside intentional snake and insect catalogue exclusions',()=>{
  assert.equal(rows.length,base.filter(row=>!row[4].includes(216)).length+97);
  assert.equal(new Set(rows.map(r=>r.key)).size,rows.length);
  for(const [key,name,, ,lineage] of base) {
    if (lineage.includes(216) || ['Coronella girondica','Hemorrhois ravergieri','Macrovipera lebetinus','Malpolon monspessulanus'].includes(name)) assert.equal(find(name),undefined);
    else assert.equal(find(name).key,key);
  }
  assert.equal(find('Ursus arctos').commonName,'Καφέ αρκούδα');
  assert.ok(inGreekCategory(find('Ursus arctos'),{taxonKey:359}));
  assert.ok(inGreekCategory(find('Aegithalos caudatus'),{taxonKey:212}));
  assert.ok(inGreekCategory(find('Bombina bombina'),{taxonKey:131}));
  assert.ok(find('Ovis aries').note.includes('Εισαγμένες'));
  assert.ok(find('Lynx lynx').note.includes('αβέβαιη'));
});
test('filename matching handles whitespace, spelling, and reviewed subspecific names without guessing genus',()=>{
  const match=photoMatches(rows);
  assert.equal(match('Sciurus vulgaris2 .jpg'),find('Sciurus vulgaris').key);
  assert.equal(match('Felis sylvestris.jpg'),find('Felis silvestris').key);
  assert.equal(match('Capra hircus cretica.JPG'),find('Capra hircus').key);
  assert.equal(match('Corvus corone corone.png'),find('Corvus corone').key);
  assert.equal(match('Lepus.jpg'),null);
  assert.equal(match('Unknown.png'),null);
});

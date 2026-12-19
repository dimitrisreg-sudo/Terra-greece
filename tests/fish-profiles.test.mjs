import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { fishProfiles } from '../js/features/species/fish-profiles.js';
import { fieldDescription } from '../js/features/species/field-descriptions.js';
import { reviewedFauna } from '../js/features/species/reviewed-fauna.js';
import { indexGreekSpecies, inGreekCategory, searchGreekSpecies } from '../js/features/species/greece-catalogue.js';
import { sourceMatchedRecord } from '../js/features/species/source-matched-photographs.js';
const read = file => JSON.parse(readFileSync(new URL('../data/species/v2026-12-07/'+file,import.meta.url)));
const catalogue=indexGreekSpecies(reviewedFauna(read('fauna.json')));
const fishCategory={taxonKeys:[121,120,119,11881065,1313,1103,495,1153,587,538,588,1067,549,708,496,547,772,773,498,590]};
const fish=catalogue.filter(item=>inGreekCategory(item,fishCategory));
const photos=read('fish-photos.json');
test('all 173 existing fish have distinct, cited original Greek cards without adding taxa',()=>{
  assert.equal(fish.length,173);
  assert.equal(Object.keys(fishProfiles).length,173);
  const descriptions=new Set();
  for (const item of fish) {
    const p=fishProfiles[item.name];
    assert.ok(p,item.name);
    assert.equal(p.speciesKey,String(item.key));
    assert.equal(fieldDescription(item.name),p);
    assert.match(p.text,/[Α-Ωα-ω]/);
    assert.ok(p.text.length>=100 && p.text.length<=400,item.name);
    assert.equal(new URL(p.source).protocol,'https:');
    assert.ok(!descriptions.has(p.text));descriptions.add(p.text);
    if(p.commonName) {
      assert.equal(item.commonName,p.commonName);
      assert.equal(new URL(p.nameSource).protocol,'https:');
      assert.ok(searchGreekSpecies(catalogue,fishCategory,p.commonName).some(i=>i.key===item.key));
    }
  }
  assert.equal(searchGreekSpecies(catalogue,fishCategory,'ΛΑΥΡΑΚΙ')[0].name,'Dicentrarchus labrax');
  assert.equal(fieldDescription('Unknown fish'),null);
});
test('licensed fish photos have exact keys/names, authors, accepted sources and no duplicate image',()=>{
  const keys=new Map(fish.map(item=>[String(item.key),item]));
  const urls=new Set();
  for (const [key,record] of Object.entries(photos)) {
    assert.ok(keys.has(key),key);
    assert.ok(sourceMatchedRecord(record,keys.get(key)),record.scientificName);
    assert.ok(!urls.has(record.thumbnailUrl));urls.add(record.thumbnailUrl);
    assert.equal(sourceMatchedRecord({...record,scientificName:'Unknown fish'},keys.get(key)),null);
    assert.equal(sourceMatchedRecord({...record,license:'CC BY-NC 4.0'},keys.get(key)),null);
    if(record.matchingEvidence.provider==='iNaturalist') {
      assert.equal(sourceMatchedRecord({...record,thumbnailUrl:'https://inaturalist-open-data.s3.amazonaws.com/photos/0/medium.jpg'},keys.get(key)),null);
    }
  }
  assert.equal(Object.keys(photos).length,138);
  assert.ok(photos[fish.find(i=>i.name==='Dicentrarchus labrax').key]);
  assert.ok(photos[fish.find(i=>i.name==='Mullus barbatus').key]);
});

test('shared name Γλινός retains all three distinct fish with specific Greek display names',()=>{
  const matches=searchGreekSpecies(catalogue,fishCategory,'Γλινός');
  assert.deepEqual(matches.map(i=>i.name).sort(),['Coryphoblennius galerita','Parablennius sanguinolentus','Salaria pavo']);
  const labels=Object.fromEntries(matches.map(i=>[i.name,i.commonName]));
  assert.deepEqual(labels,{'Coryphoblennius galerita':'Γλινός','Parablennius sanguinolentus':'Στικτοσαλιάρα','Salaria pavo':'Λειροσαλιάρα'});
  for(const [name,label] of Object.entries(labels)) assert.ok(searchGreekSpecies(catalogue,fishCategory,label).some(i=>i.name===name));
});

test('all 153 sourced primary Greek fish labels are unique after accent and case normalization',()=>{
  const norm = n => n.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('el').replace(/ς/g,'σ').trim();
  const labels=fish.filter(item=>item.commonName).map(item=>norm(item.commonName));
  assert.equal(labels.length,153);
  assert.equal(new Set(labels).size,labels.length);
  const expected={
  "Hippocampus guttulatus": "Στικτός ιππόκαμπος",
  "Hippocampus hippocampus": "Βραχύρυγχος ιππόκαμπος",
  "Leucos basak": "Πλατίκα Πρέσπας",
  "Squalius cephalus": "Τυλινάρι",
  "Pelasgus stymphalicus": "Ντάσκα",
  "Syngnathus acus": "Σακοράφα",
  "Alosa fallax": "Σαρδελομάνα",
  "Aidablennius sphynx": "Σφιγγοσαλιάρα",
  "Barbus cyclolepis": "Θρακική μπριάνα",
  "Barbus euboicus": "Ευβοϊκή μπριάνα",
  "Barbus peloponnesius": "Πελοποννησιακή μπριάνα",
  "Gobius fallax": "Γωβιός του Σαράτο",
  "Carassius gibelio": "Αγριοχρυσόψαρο Ευρώπης",
  "Tropidophoxinellus spartiaticus": "Χρυσή μενίδα"
};
  for(const [name,label] of Object.entries(expected)) {
    assert.equal(fish.find(item=>item.name===name).commonName,label);
    assert.ok(searchGreekSpecies(catalogue,fishCategory,label).some(item=>item.name===name));
  }
  for (const [query,names] of Object.entries({"Ιππόκαμπος":["Hippocampus guttulatus","Hippocampus hippocampus"],"Δροσίνα":["Leucos basak","Squalius cephalus"],"Μαρίδα":["Pelasgus stymphalicus","Spicara smaris"],"Κατουρλίδα":["Syngnathus acus","Syngnathus typhle"]})) {
    const results=searchGreekSpecies(catalogue,fishCategory,query);
    for (const name of names) assert.ok(results.some(item=>item.name===name),query+' '+name);
  }
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { broadleafProfiles } from '../js/features/species/broadleaf-profiles.js';
import { fieldDescription } from '../js/features/species/field-descriptions.js';
import { sourceMatchedRecord } from '../js/features/species/source-matched-photographs.js';
import { indexGreekSpecies, searchGreekSpecies } from '../js/features/species/greece-catalogue.js';

const data=name=>JSON.parse(readFileSync(new URL('../data/species/v2026-12-07/'+name+'.json',import.meta.url)));
const original=data('flora');
const index=indexGreekSpecies(original);
const category={taxonKey:6,form:'broadleaf-trees'};
const trees=searchGreekSpecies(index,category);
const photos=data('broadleaf-photos');
test('native broadleaf category is reviewed without altering other plant forms or source data',()=>{
  assert.equal(original.filter(row=>row[6]?.includes('broadleaf-trees')).length,190);
  assert.equal(trees.length,146);
  assert.equal(Object.keys(broadleafProfiles).length,trees.length);
  for(const name of ['Acacia melanoxylon','Prunus armeniaca','Ailanthus altissima','Corylus maxima','Juglans regia']){
    assert.equal(searchGreekSpecies(index,category,name).length,0,name);
  }
  assert.equal(searchGreekSpecies(index,null,'Acacia melanoxylon').length,1);
  assert.equal(searchGreekSpecies(index,category,'Quercus frainetto')[0].name,'Quercus conferta');
  assert.equal(searchGreekSpecies(index,category,'ΠΟΥΡΝΑΡΙ')[0].name,'Quercus coccifera');
  assert.equal(searchGreekSpecies(index,category,'Pyrus amygdaliformis')[0].name,'Pyrus spinosa');
  assert.match(broadleafProfiles['Crataegus pycnoloba'].sections[3].text,/Χελμός/);
  assert.match(broadleafProfiles['Quercus rechingeri'].sections[3].text,/Σαμοθράκη/);
  assert.match(broadleafProfiles['Elaeagnus angustifolia'].sections[3].text,/Εισαγόμενο/);
});
test('broadleaf profiles contain keyed botanical descriptions; licensed exact-taxon photos are optional',()=>{
  assert.equal(Object.keys(photos).length,134);
  const pictures=new Set();
  for(const item of trees){
    const p=broadleafProfiles[item.name];
    assert.equal(p.speciesKey,item.key);
    assert.equal(fieldDescription(item.name),p);
    assert.deepEqual(p.sections.map(s=>s.label),['Μορφολογία','Φύλλωμα','Καρπός / σπέρματα','Εξάπλωση']);
    assert.ok(p.sections.every(s=>s.text.length>20),item.name);
    for(const url of [p.source,p.rangeSource,p.regionalSource].filter(Boolean))assert.equal(new URL(url).protocol,'https:');
    const photo=photos[item.key];
    if(!photo)continue;
    assert.ok(sourceMatchedRecord(photo,item),item.name);
    assert.ok(!pictures.has(photo.imageUrl),item.name);
    pictures.add(photo.imageUrl);
  }
  for(const photo of Object.values(photos))assert.ok(trees.some(tree=>tree.key===photo.speciesKey&&tree.name===photo.scientificName));
  assert.ok(!photos[trees.find(tree=>tree.name==='Tamarix minoa').key]);
});

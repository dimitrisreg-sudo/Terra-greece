import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { coniferProfiles } from '../js/features/species/conifer-profiles.js';
import { fieldDescription } from '../js/features/species/field-descriptions.js';
import { sourceMatchedRecord } from '../js/features/species/source-matched-photographs.js';
import { indexGreekSpecies, searchGreekSpecies } from '../js/features/species/greece-catalogue.js';

const data=name=>JSON.parse(readFileSync(new URL('../data/species/v2026-12-07/'+name+'.json',import.meta.url)));
const conifers=indexGreekSpecies(data('flora')).filter(item=>item.lineage.includes(194));
const photos=data('conifer-photos');
test('all 21 remaining conifers have exact-key Greek profiles, four characteristics, and distinct licensed photographs',()=>{
  assert.equal(conifers.length,21);
  assert.equal(Object.keys(coniferProfiles).length,conifers.length);
  for(const name of ['Cedrus atlantica','Cedrus deodara','Pinus ponderosa','Pseudotsuga menziesii']){assert.equal(searchGreekSpecies(indexGreekSpecies(data('flora')),null,name).length,0);assert.ok(!coniferProfiles[name]);}
  assert.equal(Object.keys(photos).length,conifers.length);
  const images=new Set();
  for(const item of conifers){
    const profile=coniferProfiles[item.name];
    assert.ok(profile,item.name);
    assert.equal(profile.speciesKey,String(item.key));
    assert.ok(item.commonName,item.name);
    assert.equal(fieldDescription(item.name),profile);
    assert.deepEqual(profile.sections.map(s=>s.label),['Μορφολογία','Φύλλωμα','Κώνοι / σπέρματα','Εξάπλωση']);
    assert.ok(profile.sections.every(s=>s.text.length>30),item.name);
    for(const url of [profile.source,profile.rangeSource,profile.nameSource].filter(Boolean))assert.equal(new URL(url).protocol,'https:');
    assert.ok(sourceMatchedRecord(photos[item.key],item),item.name);
    assert.ok(!images.has(photos[item.key].imageUrl),item.name);
    images.add(photos[item.key].imageUrl);
  }
  assert.equal(searchGreekSpecies(conifers,null,'ΡΟΜΠΟΛΟ')[0].name,'Pinus heldreichii');
  assert.match(coniferProfiles['Juniperus oxycedrus'].sections[3].text,/J\. deltoides/);
  assert.match(coniferProfiles['Juniperus phoenicea'].sections[3].text,/J\. turbinata/);
  assert.match(coniferProfiles['Pinus pinaster'].sections[3].text,/εισαγόμενο/);
  assert.match(coniferProfiles['Taxus baccata'].sections[2].text,/τοξικό/);
});


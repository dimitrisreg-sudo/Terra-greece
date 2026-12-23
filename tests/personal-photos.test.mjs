import assert from 'node:assert/strict';
import { test } from 'node:test';
import { photoName, photoMatches, photoType } from '../js/features/species/personal-photos.js';

test('photo filename suffixes are removed without guessing the taxon', () => {
  assert.equal(photoName('Pica pica 2.JPG'), 'pica pica');
  assert.equal(photoName('Pica pica3.webp'), 'pica pica');
  assert.equal(photoName('  Pica   pica.png'), 'pica pica');
  assert.equal(photoName('Pica pica subspecies.jpg'), 'pica pica subspecies');
});
test('exact catalogue names and unambiguous synonyms only', () => {
  const match = photoMatches([
    {key: 1,name:'Pica pica',synonyms:['Corvus pica','Ambiguous name']},
    {key: 2,name:'Pica example',synonyms:['Ambiguous name']}
  ]);
  assert.equal(match('pica pica 2.jpg'),'1');
  assert.equal(match('Corvus pica.png'),'1');
  assert.equal(match('Pica pic.jpg'),null);
  assert.equal(match('Ambiguous name.jpg'),null);
});
test('recognize supported raster signatures, reject other content', () => {
  assert.equal(photoType(Uint8Array.from([255,216,255])),'image/jpeg');
  assert.equal(photoType(Uint8Array.from([137,80,78,71,13,10,26,10])),'image/png');
  assert.equal(photoType(new TextEncoder().encode('RIFF1234WEBP')),'image/webp');
  assert.equal(photoType(new TextEncoder().encode('<svg>')) ,null);
});

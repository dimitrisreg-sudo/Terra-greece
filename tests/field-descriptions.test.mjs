import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { fieldDescriptions, fieldDescription } from '../js/features/species/field-descriptions.js';
import { reviewedFauna } from '../js/features/species/reviewed-fauna.js';
import { indexGreekSpecies } from '../js/features/species/greece-catalogue.js';

test('215 identification summaries resolve to named Greek catalogue taxa and cited HTTPS references', () => {
  const base = JSON.parse(readFileSync(new URL('../data/species/v2026-12-07/fauna.json', import.meta.url)));
  const catalogue = new Map(indexGreekSpecies(reviewedFauna(base)).map(item => [item.name, item]));
  assert.equal(Object.keys(fieldDescriptions).length, 215);
  for (const [name, profile] of Object.entries(fieldDescriptions)) {
    assert.ok(catalogue.get(name)?.commonName, name);
    assert.ok(profile.text.length >= 100 && profile.text.length <= 400, name);
    assert.match(profile.text, /[Α-Ωα-ω]/);
    assert.equal(new URL(profile.source).protocol, 'https:');
    assert.equal(fieldDescription(name), profile);
  }
});
test('field identification is exact, with no manufactured description for unrelated taxa', () => {
  assert.match(fieldDescription('Pica pica').text, /ουρά/);
  assert.match(fieldDescription('Ursus arctos').text, /τρίχωμα/);
  assert.equal(fieldDescription('Boletus edulis'), null);
  assert.equal(fieldDescription('toString'), null);
  assert.equal(fieldDescription('Pica'), null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { forestAreas, forestReferences, forestReferenceSources } from '../js/features/species/forest-references.js';

test('forest entries are broad, backed by an identified public document, and unique', () => {
  assert.equal(new Set(forestAreas.map(a=>a.id)).size, forestAreas.length);
  assert.equal(forestReferenceSources.length, forestAreas.length);
  for (const area of forestAreas) {
    assert.ok(area.position[0] >= 34 && area.position[0] <= 42);
    assert.ok(area.position[1] >= 19 && area.position[1] <= 30);
    assert.ok(area.position.every(value => Math.abs(value*20 - Math.round(value*20)) < 1e-8));
    assert.match(area.source.url, /^https:\/\//);
    assert.ok(area.source.section && area.source.kind && area.source.label);
    assert.equal(new Set(area.taxa).size, area.taxa.length);
  }
});
test('species matching distinguishes genus-only reports from named species and hybrid fir', () => {
  const greek = forestReferences({ name: 'Abies cephalonica' });
  assert.ok(greek.some(a=>a.id==='parnitha' && a.basis==='species'));
  assert.ok(greek.some(a=>a.id==='skamneli' && a.basis==='genus'));
  assert.ok(!greek.some(a=>a.id==='pertouli'));
  const hybrid = forestReferences({ name: 'Abies × borisii-regis' });
  assert.ok(hybrid.some(a=>a.id==='pertouli' && a.basis==='species'));
  assert.ok(!hybrid.some(a=>a.id==='parnitha'));
  const all = forestReferences({ name: 'Abies', forestGenus: true });
  assert.ok(all.length > hybrid.length && all.length > greek.length);
  assert.ok(all.some(a=>a.id==='karpenisi' && a.reported.length===2));
  assert.deepEqual(forestReferences({ name: 'Testudo marginata' }), []);
  assert.deepEqual(forestReferences({ name: 'Unknown species' }), []);
});

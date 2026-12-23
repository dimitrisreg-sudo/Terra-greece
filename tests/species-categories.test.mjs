import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GBIF_TAXA, SPECIES_CATEGORIES, kingdomCategory } from '../js/features/species/category-catalog.js';
import { discoverSpecies } from '../js/services/gbif.js';

function flatten(categories) {
  return categories.flatMap(category => [category, ...flatten(category.children ?? [])]);
}

const categories = Object.fromEntries(flatten(SPECIES_CATEGORIES).map(category => [category.id, category]));
function mock(t, handler) {
  t.mock.method(globalThis, 'fetch', (url, options) => handler(new URL(url), options.signal));
}

test('Greek category catalog has three compatible roots, distinct ids and verified keys', () => {
  const all = flatten(SPECIES_CATEGORIES);
  const keys = new Set(Object.values(GBIF_TAXA));
  assert.deepEqual(SPECIES_CATEGORIES.map(root => root.label), ['Πανίδα', 'Χλωρίδα', 'Μύκητες']);
  assert.equal(all.length, 37);
  assert.equal(categories.insects, undefined);
  assert.deepEqual(categories.fauna.query.excludedTaxonKeys, [GBIF_TAXA.Insecta]);
  assert.ok(categories['other-invertebrates'].query.excludedTaxonKeys.includes(GBIF_TAXA.Insecta));
  assert.equal(categories.bryophytes, undefined);
  const excluded = [GBIF_TAXA.Bryophyta, GBIF_TAXA.Marchantiophyta, GBIF_TAXA.Anthocerotophyta];
  for (const id of ['flora', 'broadleaf-trees', 'shrubs', 'herbs']) {
    assert.deepEqual(categories[id].query.excludedTaxonKeys, excluded);
  }
  assert.equal(new Set(all.map(category => category.id)).size, all.length);
  for (const category of all) {
    if (category.coverage === 'awaiting') {
      assert.equal(category.query, undefined);
      assert.ok(category.note);
      continue;
    }
    assert.ok((category.query.taxonKeys ?? [Number(category.query.taxonKey)]).every(key => keys.has(key)));
    assert.ok((category.query.excludedTaxonKeys ?? []).every(key => keys.has(key)));
    if (category.coverage === 'partial') assert.ok(category.note);
  }
  assert.equal(kingdomCategory(6).id, 'flora');
  assert.equal(kingdomCategory('5').id, 'fungi');
  assert.equal(kingdomCategory().id, 'fauna');
  assert.equal(categories.boletes.coverage, 'supported');
  assert.equal(categories.boletes.query.form,'boletes');
  assert.equal(SPECIES_CATEGORIES.find(c=>c.id==='fungi').children.length, 10);
  assert.equal(categories['broadleaf-trees'].coverage, 'partial');
  assert.ok(categories['diurnal-raptors'].query.taxonKeys.includes(GBIF_TAXA.Accipitriformes));
  assert.ok(categories.waterbirds.query.taxonKeys.includes(GBIF_TAXA.Pandionidae));
  assert.ok(categories['other-birds'].query.excludedTaxonKeys.includes(GBIF_TAXA.Pandionidae));
});

test('category unions advance across taxonomy scopes without sending occurrence filters', async t => {
  const calls = [];
  mock(t, url => {
    calls.push(url.searchParams.get('higherTaxonKey'));
    assert.equal(url.pathname, '/v1/species/search');
    assert.equal(url.searchParams.has('country'), false);
    assert.equal(url.searchParams.has('month'), false);
    return Response.json({ results: [{ key: 810001, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Synthetic species' }],
      endOfRecords: true });
  });
  const query = categories['diurnal-raptors'].query;
  const first = await discoverSpecies(query, new AbortController().signal);
  const second = await discoverSpecies(query, new AbortController().signal, first.cursor);
  assert.deepEqual(calls, query.taxonKeys.map(String));
  assert.equal(first.species.length, 1);
  assert.equal(second.species.length, 0);
  assert.equal(second.cursor, null);
});

test('exclusions and cancellation apply to taxonomy lineage lookups', async t => {
  const controller = new AbortController();
  const query = categories['other-birds'].query;
  const row = key => ({ key, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Synthetic species' });
  mock(t, (url, signal) => {
    if (url.pathname.endsWith('/search')) return Response.json({ results: [row(810010), row(810011)] });
    if (url.pathname.includes('810010')) return Response.json([{ key: 212 }, { key: 729 }]);
    return Response.json([{ key: 212 }, { key: 1029 }]);
  });
  const result = await discoverSpecies(query, controller.signal);
  assert.deepEqual(result.species.map(x => x.key), ['810011']);
  controller.abort();
  await assert.rejects(discoverSpecies(query, controller.signal), { name: 'AbortError' });
});

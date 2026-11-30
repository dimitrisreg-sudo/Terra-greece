import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GBIF_TAXA, SPECIES_CATEGORIES, kingdomCategory } from '../js/features/species/category-catalog.js';
import { discoverSpecies } from '../js/services/gbif.js';

function flatten(categories) {
  return categories.flatMap(category => [category, ...flatten(category.children ?? [])]);
}

const categories = Object.fromEntries(flatten(SPECIES_CATEGORIES).map(category => [category.id, category]));
const facet = (...keys) => Response.json({ facets: [{ field: 'SPECIES_KEY', counts: keys.map(name => ({ name })) }] });
const summary = () => Response.json({ count: 7, results: [{ species: 'Synthetic species' }] });
function mock(t, handler) {
  t.mock.method(globalThis, 'fetch', (url, options) => handler(new URL(url), options.signal));
}

test('Greek category catalog has three compatible roots, distinct ids and verified keys', () => {
  const all = flatten(SPECIES_CATEGORIES);
  const keys = new Set(Object.values(GBIF_TAXA));
  assert.deepEqual(SPECIES_CATEGORIES.map(root => root.label), ['Πανίδα', 'Χλωρίδα', 'Μύκητες']);
  assert.equal(all.length, 34);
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
  assert.equal(categories.boletes.coverage, 'awaiting');
  assert.equal(categories['broadleaf-trees'].coverage, 'awaiting');
  assert.ok(categories['diurnal-raptors'].query.taxonKeys.includes(GBIF_TAXA.Accipitriformes));
  assert.ok(categories.waterbirds.query.taxonKeys.includes(GBIF_TAXA.Pandionidae));
  assert.ok(categories['other-birds'].query.excludedTaxonKeys.includes(GBIF_TAXA.Pandionidae));
});

test('unions append repeated taxon keys without altering local or nationwide filters', async t => {
  const calls = [];
  mock(t, url => {
    calls.push(url.searchParams);
    return url.searchParams.has('facet') ? facet('810001') : summary();
  });
  const query = categories['diurnal-raptors'].query;
  const result = await discoverSpecies({ radius: 0, month: '12,1,2', ...query }, new AbortController().signal, () => {});
  assert.equal(result.species[0].count, 7);
  assert.deepEqual(calls[0].getAll('taxonKey'), query.taxonKeys.map(String));
  assert.ok(calls.every(p => p.get('country') === 'GR' && !p.has('geometry')));
  assert.deepEqual(calls[0].getAll('month'), ['12', '1', '2']);

  await discoverSpecies({ point: { lat: 40, lng: 22 }, radius: 20, month: '', ...query },
    new AbortController().signal, () => {});
  assert.match(calls[2].get('geometry'), /^POLYGON/);
  assert.equal(calls[2].get('occurrenceStatus'), 'PRESENT');
  assert.equal(calls[2].has('country'), false);
  assert.equal(calls[2].has('month'), false);
});

test('exclusions check ancestor lineage and skip missing lineage instead of admitting an unknown candidate', async t => {
  const queries = [];
  const progress = [];
  mock(t, url => {
    queries.push(url);
    if (url.searchParams.has('facet')) return facet('810010', '810011', '810012', '810013');
    if (url.pathname.endsWith('/parents')) {
      if (url.pathname.includes('810010')) return Response.json([{ key: GBIF_TAXA.Aves }, { key: GBIF_TAXA.Passeriformes }]);
      if (url.pathname.includes('810011')) return Response.json([{ key: GBIF_TAXA.Aves }, { key: 1029 }]);
      return Response.json(url.pathname.includes('810012') ? [] : [{ key: GBIF_TAXA.Mammalia }]);
    }
    return summary();
  });
  const result = await discoverSpecies({ radius: 0, month: '', ...categories['other-birds'].query },
    new AbortController().signal, (...args) => progress.push(args));
  assert.deepEqual(result.species.map(x => x.key), ['810011']);
  assert.equal(result.failed, 2);
  assert.deepEqual(queries.filter(url => url.searchParams.has('speciesKey')).map(url => url.searchParams.get('speciesKey')), ['810011']);
  assert.deepEqual(progress, [[3, 24], [4, 24]]);
});

test('overlapping categories can both return the same species for the same filters', async t => {
  mock(t, url => url.searchParams.has('facet') ? facet('810020') : summary());
  for (const id of ['diurnal-raptors', 'waterbirds']) {
    const result = await discoverSpecies({ radius: 0, month: '', ...categories[id].query },
      new AbortController().signal, () => {});
    assert.equal(result.species[0].key, '810020');
  }
});

test('aborting a lineage lookup prevents later occurrence verification', async t => {
  const controller = new AbortController();
  let notify;
  const pending = new Promise(resolve => { notify = resolve; });
  const queries = [];
  mock(t, (url, signal) => {
    queries.push(url.pathname);
    if (url.searchParams.has('facet')) return facet('810030');
    notify();
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  });
  const result = discoverSpecies({ radius: 0, month: '', ...categories.ferns.query }, controller.signal, () => {});
  await pending;
  controller.abort();
  await assert.rejects(result, { name: 'AbortError' });
  assert.deepEqual(queries, ['/v1/occurrence/search', '/v1/species/810030/parents']);
});

test('a rate-limited category keeps verified results and stops before the next batch', async t => {
  const calls = [];
  mock(t, url => {
    const key = url.searchParams.get('speciesKey');
    if (!key) return facet('810040', '810041', '810042', '810043');
    calls.push(key);
    return key === '810041' ? new Response(null, { status: 429, headers: { 'Retry-After': '41' } }) : summary();
  });
  const result = await discoverSpecies({ radius: 0, month: '', ...categories.birds.query },
    new AbortController().signal, () => {});
  assert.deepEqual(calls, ['810040', '810041', '810042']);
  assert.equal(result.retryAfter, 41);
  assert.equal(result.failed, 2);
  assert.equal(result.species.length, 2);
});

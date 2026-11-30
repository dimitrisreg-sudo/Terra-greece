import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discoverSpecies, loadSpeciesOccurrences, verifySpecies } from '../js/services/gbif.js';
import { searchTaxonomy } from '../js/services/gbif-taxonomy.js';

const signal = () => new AbortController().signal;
const filters = { radius: 0, month: '3,4,5', taxonKey: '1' };
const json = Response.json;
const facet = keys => json({ facets: [{ field: 'SPECIES_KEY',
  counts: keys.map(name => ({ name: String(name), count: 999 })) }] });
const summary = (key, count = 8) => json({ count, results: [{ species: 'Species ' + key }] });

function mock(t, handler) {
  t.mock.method(globalThis, 'fetch', (url, options) => handler(new URL(url), options.signal));
}

test('widening the facet prefix deduplicates shuffled candidates and verifies record counts', async t => {
  const ids = Array.from({ length: 15 }, (_, i) => 1000 + i);
  const sizes = [];
  const checked = [];
  mock(t, url => {
    assert.equal(url.searchParams.get('country'), 'GR');
    assert.equal(url.searchParams.get('occurrenceStatus'), 'PRESENT');
    const count = Number(url.searchParams.get('facetLimit'));
    if (count) {
      sizes.push(count);
      return facet(count === 13 ? ids.slice(0, 13) : [...ids.slice(12), ...ids.slice(0, 12)]);
    }
    const key = url.searchParams.get('speciesKey');
    checked.push(key);
    return summary(key);
  });
  const first = await discoverSpecies(filters, signal(), () => {});
  const second = await discoverSpecies(filters, signal(), () => {}, undefined, first.cursor);
  assert.deepEqual(sizes, [13, 25]);
  assert.equal(new Set(checked).size, 15);
  assert.equal(checked.length, 15);
  assert.equal(first.species.length, 12);
  assert.equal(second.species.length, 3);
  assert.equal(second.cursor, null);
  assert.ok(first.species.every(species => species.count === 8));
});

test('residual categories look beyond the first window when its taxa are excluded', async t => {
  const ids = Array.from({ length: 18 }, (_, i) => 2000 + i);
  mock(t, url => {
    if (url.pathname.endsWith('/parents')) {
      const key = Number(url.pathname.split('/').at(-2));
      return json(key < 2015 ? [{ key: 1 }, { key: 729 }] : [{ key: 1 }, { key: 212 }]);
    }
    if (url.searchParams.has('facet')) return facet(ids.slice(0, Number(url.searchParams.get('facetLimit'))));
    return summary(url.searchParams.get('speciesKey'));
  });
  const result = await discoverSpecies({ ...filters, excludedTaxonKeys: [729] }, signal(), () => {});
  assert.deepEqual(result.species.map(x => x.key), ['2015', '2016', '2017']);
  assert.equal(result.inspected, 18);
});

test('direct search resolves scientific synonyms and Greek names and validates the active category and filters', async t => {
  const calls = [];
  mock(t, url => {
    calls.push(url);
    if (url.pathname.endsWith('species/search')) {
      assert.equal(url.searchParams.get('rank'), 'SPECIES');
      return json({ results: [
        { key: 7001, rank: 'SPECIES', canonicalName: 'Canis vulpes', taxonomicStatus: 'SYNONYM',
          acceptedKey: 5219243, accepted: 'Vulpes vulpes' },
        { key: 5219243, rank: 'SPECIES', canonicalName: 'Vulpes vulpes', taxonomicStatus: 'ACCEPTED',
          vernacularNames: [{ language: 'ell', vernacularName: 'Κόκκινη αλεπού' }] },
        { key: 7002, rank: 'GENUS', canonicalName: 'Canis vulpes', taxonomicStatus: 'ACCEPTED' },
      ] });
    }
    if (url.pathname.endsWith('/parents')) return json([{ key: 1 }, { key: 359 }]);
    if (url.pathname.endsWith('/5219243')) return json({ key: 5219243, rank: 'SPECIES',
      canonicalName: 'Vulpes vulpes', taxonomicStatus: 'ACCEPTED' });
    assert.deepEqual(url.searchParams.getAll('month'), ['3', '4', '5']);
    assert.equal(url.searchParams.get('speciesKey'), '5219243');
    assert.equal(url.searchParams.get('occurrenceStatus'), 'PRESENT');
    return summary('5219243', 3);
  });
  assert.equal((await searchTaxonomy('Canis vulpes', signal()))[0].synonym, 'Canis vulpes');
  assert.equal((await searchTaxonomy('κοκκινη αλεπου', signal()))[0].key, 5219243);
  const match = await verifySpecies(filters, 5219243, signal());
  assert.deepEqual(match, { key: '5219243', name: 'Vulpes vulpes', count: 3, commonName: 'Κόκκινη αλεπού' });
  const before = calls.length;
  assert.equal((await verifySpecies({ ...filters, taxonKeys: [212] }, 5219243, signal())).outsideCategory, true);
  assert.equal(calls.length, before);
});

test('the catalog stops at the application cap even if GBIF supplies more candidates', async t => {
  const ids = Array.from({ length: 130 }, (_, i) => 13000 + i);
  mock(t, url => url.searchParams.has('facet')
    ? facet(ids.slice(0, Number(url.searchParams.get('facetLimit'))))
    : summary(url.searchParams.get('speciesKey')));
  let cursor;
  let result;
  let size = 0;
  for (let page = 0; page < 10; page++) {
    result = await discoverSpecies(filters, signal(), () => {}, undefined, cursor);
    cursor = result.cursor;
    size += result.species.length;
  }
  assert.equal(size, 120);
  assert.equal(cursor, null);
  assert.equal(result.capped, true);
});

test('taxonomy rate limiting is respected by discovery and occurrence loading before any further fetch', async t => {
  let requests = 0;
  mock(t, () => {
    requests++;
    return new Response(null, { status: 429, headers: { 'Retry-After': '45' } });
  });
  await assert.rejects(searchTaxonomy('unknown name', signal()), { status: 429, retryAfter: 45 });
  await assert.rejects(discoverSpecies(filters, signal(), () => {}), { status: 429 });
  await assert.rejects(loadSpeciesOccurrences(filters, '900', signal(), () => {}), { status: 429 });
  assert.equal(requests, 1);
});

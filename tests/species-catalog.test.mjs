import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discoverSpecies, verifySpecies } from '../js/services/gbif.js';
import { searchTaxonomy } from '../js/services/gbif-taxonomy.js';
import { getGbifJson } from '../js/services/gbif-client.js';

const signal = () => new AbortController().signal;
const row = key => ({ key, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Species ' + key });

test('bounded taxonomy pagination deduplicates accepted names and exposes no counts', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    const query = new URL(url).searchParams;
    const offset = Number(query.get('offset'));
    const limit = Number(query.get('limit'));
    return Response.json({ results: Array.from({ length: limit }, (_, i) => row(1000 + offset + i)) });
  });
  const ids = new Set();
  let cursor;
  for (let i = 0; i < 10; i++) {
    const result = await discoverSpecies({ taxonKey: '1' }, signal(), cursor);
    cursor = result.cursor;
    for (const species of result.species) {
      assert.deepEqual(Object.keys(species), ['key', 'name']);
      ids.add(species.key);
    }
  }
  assert.equal(ids.size, 120);
  assert.equal(cursor, null);
});

test('synonyms and Greek names resolve through taxonomy with no occurrence fetch', async t => {
  const paths = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const path = new URL(url).pathname;
    paths.push(path);
    if (path.endsWith('/search')) return Response.json({ results: [
      { ...row(7001), canonicalName: 'Canis vulpes', taxonomicStatus: 'SYNONYM', acceptedKey: 5219243, accepted: 'Vulpes vulpes' },
      { ...row(5219243), canonicalName: 'Vulpes vulpes', vernacularNames: [{ language: 'ell', vernacularName: 'Κόκκινη αλεπού' }] },
    ] });
    if (path.endsWith('/parents')) return Response.json([{ key: 1 }, { key: 359 }]);
    return Response.json({ ...row(5219243), canonicalName: 'Vulpes vulpes' });
  });
  assert.equal((await searchTaxonomy('Canis vulpes', signal()))[0].synonym, 'Canis vulpes');
  assert.equal((await searchTaxonomy('κόκκινη αλεπού', signal()))[0].key, 5219243);
  const match = await verifySpecies({ taxonKey: '1' }, 5219243, signal());
  assert.equal(match.outsideCategory, false);
  assert.equal(match.name, 'Vulpes vulpes');
  assert.equal(Object.hasOwn(match, 'count'), false);
  assert.ok(paths.every(path => path.startsWith('/v1/species/')));
});

test('cancelled taxonomy lookup cannot admit stale results', async t => {
  let complete;
  t.mock.method(globalThis, 'fetch', () => new Promise(resolve => { complete = resolve; }));
  const controller = new AbortController();
  const request = discoverSpecies({ taxonKey: '1' }, controller.signal);
  controller.abort();
  complete(Response.json({ results: [row(999)] }));
  await assert.rejects(request, { name: 'AbortError' });
});

test('shared 429 suspends taxonomy without admitting spatial endpoints', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return new Response(null, { status: 429, headers: { 'Retry-After': '45' } });
  });
  await assert.rejects(searchTaxonomy('unavailable name', signal()), { status: 429, retryAfter: 45 });
  await assert.rejects(discoverSpecies({ taxonKey: 1 }, signal()), { status: 429 });
  await assert.rejects(getGbifJson('/occurrence/search?limit=0&country=GR', signal()), /taxonomy endpoints only/);
  assert.equal(calls, 1);
});

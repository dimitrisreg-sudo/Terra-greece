import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discoverSpecies } from '../js/services/gbif.js';

const row = key => ({ key, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Fixture ' + key });
const signal = () => new AbortController().signal;
const category = { taxonKeys: [212, 359], excludedTaxonKeys: [729] };

test('short pages continue their branch and an empty terminal page advances to the next', async t => {
  const calls = [];
  const pages = [
    { endOfRecords: false, count: 4, results: [row(11), row(12)] },
    { endOfRecords: true, results: [row(12), row(13)] },
    { endOfRecords: true, results: [] },
  ];
  t.mock.method(globalThis, 'fetch', async url => {
    const params = new URL(url).searchParams;
    calls.push([params.get('higherTaxonKey'), params.get('offset')]);
    return Response.json(pages.shift());
  });
  const query = { taxonKeys: [212, 359] };
  const a = await discoverSpecies(query, signal());
  const b = await discoverSpecies(query, signal(), a.cursor);
  const c = await discoverSpecies(query, signal(), b.cursor);
  assert.deepEqual(calls, [['212', '0'], ['212', '2'], ['359', '0']]);
  assert.deepEqual(b.species.map(item => item.key), ['13']);
  assert.deepEqual([c.inspected, c.cursor], [4, null]);
});

test('empty nonterminal response fails without pretending the branch finished', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ endOfRecords: false, count: 2, results: [] }));
  await assert.rejects(discoverSpecies(category, signal()), /did not advance/);
});

test('failures count unresolved identifiers, recover on later pages and skip exclusions', async t => {
  const pages = [[row(21), row(21), row(22)], [row(21), row(22), null]];
  let attempts = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    const path = new URL(url).pathname;
    if (path.endsWith('/search')) {
      return Response.json({ endOfRecords: true, results: pages.shift() });
    }
    if (path.includes('/22/')) return Response.json([{ key: 212 }, { key: 729 }]);
    if (++attempts === 1) return new Response(null, { status: 503 });
    return Response.json([{ key: 212 }]);
  });
  const a = await discoverSpecies(category, signal());
  const b = await discoverSpecies(category, signal(), a.cursor);
  assert.deepEqual([a.failed, b.failed], [1, 0]);
  assert.deepEqual(b.species.map(item => item.key), ['21']);
  assert.equal(attempts, 2);
});

test('429 preserves verified names and resumes only pending candidates after Retry-After', async t => {
  let now = 1000;
  t.mock.method(Date, 'now', () => now);
  const calls = [];
  let failed = false;
  t.mock.method(globalThis, 'fetch', async url => {
    const path = new URL(url).pathname;
    calls.push(path);
    if (path.endsWith('/search')) return Response.json({ endOfRecords: true, results: [row(31), row(32), row(33), row(34)] });
    if (path.includes('/32/') && !failed) {
      failed = true;
      return new Response(null, { status: 429, headers: { 'Retry-After': '5' } });
    }
    return Response.json([{ key: 212 }]);
  });
  const query = { taxonKeys: [212], excludedTaxonKeys: [729] };
  const first = await discoverSpecies(query, signal());
  assert.deepEqual(first.species.map(item => item.key), ['31', '33']);
  assert.equal(first.retryAfter, 5);
  const before = calls.length;
  const blocked = await discoverSpecies(query, signal(), first.cursor);
  assert.equal(calls.length, before);
  assert.equal(blocked.retryAfter, 5);
  now += 5000;
  const retry = await discoverSpecies(query, signal(), blocked.cursor);
  assert.deepEqual(retry.species.map(item => item.key), ['32', '34']);
  assert.equal(retry.inspected, 4);
  assert.equal(retry.failed, 0);
  assert.equal(retry.cursor, null);
});

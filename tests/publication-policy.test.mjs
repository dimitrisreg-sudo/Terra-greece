import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPublicationPolicy, publicationDecision } from '../js/features/species/publication-policy.js';
import { getGbifJson } from '../js/services/gbif-client.js';

const release = { source: 'reviewed-aggregates', id: 'fixture', scope: 'fixed grid and period' };
const reviewed = { speciesKey: '990001', sensitivity: 'reviewed', releaseId: release.id,
  scope: release.scope, cellDegrees: 0.1, minCellCount: 3, validUntil: 1000, evidence: 'synthetic review' };

test('known restrictions and ambiguous evidence fail closed even with a proposed release', () => {
  const judge = createPublicationPolicy([
    { ...reviewed, speciesKey: '990002', sensitivity: 'restricted' },
    { ...reviewed, speciesKey: '990003', sensitivity: 'ambiguous' },
  ]);
  assert.deepEqual(judge(990002, release, 900), { mode: 'suppressed', reason: 'restricted' });
  assert.equal(judge(990003, release, 900).mode, 'suppressed');
  assert.equal(publicationDecision(990001, release, 900).mode, 'suppressed');
});

test('authorized aggregate scope is exact and expiring, and can require a coarse release', () => {
  const judge = createPublicationPolicy([reviewed, { ...reviewed, speciesKey: '990004', cellDegrees: 1 }]);
  assert.equal(judge(990001, release, 900).mode, 'aggregated');
  assert.equal(judge(990004, release, 900).mode, 'coarse');
  assert.equal(judge(990001, release, 1000).mode, 'suppressed');
  for (const scope of ['overlapping radius', 'nationwide', 'different season']) {
    assert.equal(judge(990001, { ...release, scope }, 900).mode, 'suppressed');
  }
  assert.equal(judge(990001, { ...release, source: 'gbif-occurrence-json' }, 900).mode, 'suppressed');
});

test('browser client never fetches raw records, facets, or location parameters', async t => {
  const mock = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected fetch'); });
  const signal = new AbortController().signal;
  for (const path of ['/occurrence/search?limit=0&country=GR', '/occurrence/search?geometry=fake',
    '/occurrence/1', '/species/search?geometry=fake', '/species/990001?country=GR', '/map/occurrence/density']) {
    await assert.rejects(getGbifJson(path, signal), /taxonomy endpoints only/);
  }
  assert.equal(mock.mock.callCount(), 0);
});

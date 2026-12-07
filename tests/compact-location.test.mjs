import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompactLocationData } from '../js/features/location/compact-location-data.js';

const settle = () => new Promise(resolve => setImmediate(resolve));

test('compact selection requests only one elevation and one lithology and reuses results', async () => {
  const values = {};
  const calls = [];
  const point = { lat: 40, lng: 22 };
  const loader = createCompactLocationData((field, value) => { values[field] = value; }, {
    elevation: async points => { calls.push(points); return [0]; },
    geology: async position => { calls.push(position); return { lithology: ' limestone ', age: 'ignored' }; },
  });
  loader.select(point);
  await settle();
  assert.deepEqual(values, { elevation: { status: 'ready', value: 0 }, lithology: { status: 'ready', value: 'limestone' } });
  loader.cancel();
  loader.select(point);
  assert.deepEqual(calls, [[point], point]);
});

test('obsolete point results are ignored; invalid values and failures remain distinct', async () => {
  const values = {};
  const pending = [];
  const loader = createCompactLocationData((field, value) => { values[field] = value; }, {
    elevation: (_, signal) => new Promise(resolve => pending.push({ resolve, signal })),
    geology: async () => { throw new Error('test provider failure'); },
  });
  loader.select({ lat: 40, lng: 22 });
  loader.select({ lat: 41, lng: 23 });
  assert.equal(pending[0].signal.aborted, true);
  pending[1].resolve([null]);
  pending[0].resolve([500]);
  await settle();
  assert.deepEqual(values, { elevation: { status: 'missing' }, lithology: { status: 'error' } });
});

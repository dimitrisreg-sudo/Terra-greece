import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readPosition, fixLifetime } from '../js/features/gps/position.js';
import { routeEdges, routeProximity } from '../js/features/gps/proximity.js';
import { createGpsSession } from '../js/features/gps/session.js';

const position = (lat, lon, accuracy, timestamp = 20000) => ({ coords: { latitude: lat, longitude: lon, accuracy }, timestamp });
const point = (lat, lon) => ({ lat, lon });

test('fixes require plausible WGS84 positions, positive finite accuracy, and recent timestamps', () => {
  assert.deepEqual(readPosition(position(0, 0, 1), 20000), { status: 'active', fix: { lat: 0, lon: 0, accuracy: 1, timestamp: 20000 } });
  for (const candidate of [position(91, 22, 10), position(40, -181, 10), position(40, 22, 0), position(40, 22, -1),
    position(40, 22, Infinity), position(NaN, 22, 10), position(40, 22, 10, 22000)]) {
    assert.equal(readPosition(candidate, 20000).status, 'invalid');
  }
  assert.equal(readPosition(position(40, 22, 10, 20000 - fixLifetime), 20000).status, 'stale');
});

test('nearest minor great-circle arc and endpoints are accurate, including at the antimeridian', () => {
  const edges = routeEdges([[point(0, 179.99), point(0, -179.99)]]);
  const near = routeProximity({ ...point(.001, 180), accuracy: 4 }, edges);
  assert.ok(Math.abs(near.distance - 111.195) < .001);
  assert.equal(near.state, 'off');
  const end = routeProximity({ ...point(0, 179.989), accuracy: 4 }, edges);
  assert.ok(Math.abs(end.distance - 111.195) < .001);
});

test('gaps, invalid vertices, and route switching do not produce artificial proximity', () => {
  const here = { ...point(0, 0), accuracy: 5 };
  const segmented = [[point(0, -.2), point(0, -.1)], [point(0, .1), point(0, .2)]];
  assert.ok(routeProximity(here, routeEdges(segmented)).distance > 11000);
  assert.ok(routeProximity(here, routeEdges([[...segmented[0], null, ...segmented[1]]])).distance > 11000);
  assert.equal(routeProximity(here, routeEdges([[point(0, -.1), point(0, .1)]])).state, 'near');
  assert.equal(routeProximity(here, routeEdges([])), undefined);
});

test('accuracy interval governs near, off, and uncertain states', () => {
  const edges = routeEdges([[point(0, -.1), point(0, .1)]]);
  const guess = (lat, accuracy) => routeProximity({ ...point(lat, 0), accuracy }, edges).state;
  assert.equal(guess(.0001, 5), 'near');
  assert.equal(guess(.0002, 15), 'uncertain');
  assert.equal(guess(.001, 5), 'off');
  assert.equal(guess(.01, 100), 'uncertain');
});

function fixture() {
  let now = 20000;
  let visible = true;
  let refresh;
  const calls = [];
  const cleared = [];
  const states = [];
  const preferences = [];
  const geolocation = {
    watch(success, failure) { calls.push({ success, failure }); return calls.length - 1; },
    clear(id) { cleared.push(id); },
  };
  const session = createGpsSession({ geolocation, visible: () => visible, publish: state => states.push(state),
    now: () => now, remember: value => preferences.push(value), schedule: callback => { refresh = callback; return 0; }, unschedule: () => { refresh = undefined; } });
  return { session, calls, cleared, preferences, final: () => states.at(-1), hide() { visible = false; session.visibilityChanged(); },
    show() { visible = true; session.visibilityChanged(); }, expire() { now += fixLifetime; refresh(); } };
}

test('explicit start is idempotent and stop ignores queued callbacks and clears the fix', () => {
  const h = fixture();
  assert.equal(h.calls.length, 0);
  h.session.start();
  h.session.start();
  assert.equal(h.calls.length, 1);
  h.calls[0].success(position(0, 0, 10));
  assert.equal(h.final().status, 'active');
  h.session.stop();
  h.calls[0].success(position(0, .1, 10));
  assert.deepEqual(h.final(), { status: 'stopped', tracking: false });
  assert.deepEqual(h.cleared, [0]);
});

test('denial closes the watch, timeout removes the fix, and expiry cannot keep stale fixes active', () => {
  const h = fixture();
  h.session.start();
  h.calls[0].success(position(0, 0, 10));
  h.calls[0].success(position(0, .1, 10, 19000));
  assert.equal(h.final().fix.lon, 0);
  h.calls[0].failure({ code: 3 });
  assert.deepEqual(h.final(), { status: 'timeout', tracking: true });
  h.calls[0].success(position(0, .1, 10, 19000));
  assert.equal(h.final().status, 'timeout');
  h.calls[0].success(position(0, 0, 10, 20001));
  h.expire();
  assert.deepEqual(h.final(), { status: 'stale', tracking: true });
  h.calls[0].failure({ code: 1 });
  assert.deepEqual(h.final(), { status: 'denied', tracking: false });
  assert.deepEqual(h.cleared, [0]);
});

test('visibility suspends the watch and returns automatically while GPS remains enabled', () => {
  const h = fixture();
  h.session.start();
  h.hide();
  assert.deepEqual(h.final(), { status: 'hidden', tracking: false });
  assert.equal(h.session.enabled, true);
  assert.deepEqual(h.preferences, [true]);
  h.show();
  h.show();
  assert.equal(h.calls.length, 2);
  h.calls[0].success(position(0, 0, 10));
  assert.equal(h.final().status, 'waiting');
  h.calls[1].success(position(0, 0, 10));
  assert.equal(h.final().status, 'active');
});

test('pagehide preserves preference, pageshow resumes, and explicit stop cancels future restoration', () => {
  const h = fixture();
  h.session.start();
  h.session.pageHidden();
  assert.deepEqual(h.cleared, [0]);
  assert.equal(h.session.enabled, true);
  h.show();
  assert.equal(h.calls.length, 1);
  h.session.pageShown();
  assert.equal(h.calls.length, 2);
  h.session.stop();
  assert.equal(h.session.enabled, false);
  assert.deepEqual(h.preferences, [true, false]);
  h.hide();
  h.show();
  h.session.pageHidden();
  h.session.pageShown();
  assert.equal(h.calls.length, 2);
});

test('denied permission clears the saved activation instead of automatically retrying', () => {
  const h = fixture();
  h.session.start();
  h.calls[0].failure({ code: 1 });
  assert.equal(h.session.enabled, false);
  assert.deepEqual(h.preferences, [true, false]);
  h.hide();
  h.show();
  assert.equal(h.calls.length, 1);
});

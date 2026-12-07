import test from 'node:test';
import assert from 'node:assert/strict';
import { displayPath, maxVertices, measureDistance, measurePolygon } from '../js/features/measurements/geodesy.js';
import { createMeasurementController, parseCoordinate } from '../js/features/measurements/controller.js';

const points = (...pairs) => pairs.map(([lat, lon]) => ({ lat, lon }));
const approximate = (actual, expected, tolerance) => assert.ok(Math.abs(actual - expected) < tolerance, String(actual));

test('spherical distances match one equatorial degree, a quarter-meridian and a cumulative path', () => {
  approximate(measureDistance(points([0, 0], [0, 1])), 111195.080234, .00001);
  approximate(measureDistance(points([0, 12], [90, 12])), 10007557.221, .001);
  approximate(measureDistance(points([0, 0], [0, 1], [1, 1])), 222390.160467, .00001);
  assert.equal(measureDistance(points([0, 0])), undefined);
});

test('spherical octant has one eighth of the sphere area and three quarter-circle edges', () => {
  const shape = points([0, 0], [0, 90], [90, 0]);
  const { area, perimeter } = measurePolygon(shape);
  approximate(area, 6371008.8 ** 2 * Math.PI / 2, .05);
  approximate(perimeter, 30022671.663, .002);
  approximate(measurePolygon([...shape].reverse()).area, area, .05);
  assert.deepEqual(displayPath(shape, true, 0), []);
});

test('polygon validation rejects degenerate, crossing, overlapping, nested and ambiguous rings', () => {
  for (const shape of [
    points([0, 0], [0, 1], [0, 2]),
    points([0, 0], [1, 1], [0, 1], [1, 0]),
    points([0, 0], [0, 3], [0, 1], [1, 1]),
    points([0, 0], [0, 1], [1, 1], [0, 0]),
    [points([0, 0], [0, 1], [1, 0]), points([0, 0], [0, .1], [.1, 0])],
    points([0, 0], [0, 120], [0, -120]),
    points([0, 0], [0, 2], [1, 1], [2, 2], [2, 0], [1, 1]),
  ]) assert.throws(() => measurePolygon(shape));
  const concave = points([0, 0], [0, 2], [1, 1], [2, 2], [2, 0]);
  assert.ok(measurePolygon(concave).area > 0);
  assert.equal(measurePolygon(points([0, 0], [1, 1])), undefined);
});

test('antimeridian uses short arcs and continuous display on either wrapped map world', () => {
  const shape = points([-1, 179], [-1, -179], [1, -179], [1, 179]);
  const greenwich = points([-1, -1], [-1, 1], [1, 1], [1, -1]);
  approximate(measureDistance(shape.slice(0, 2)), measureDistance(greenwich.slice(0, 2)), .0001);
  approximate(measurePolygon(shape).area, measurePolygon(greenwich).area, .01);
  for (const around of [-180, 180]) {
    const path = displayPath(shape, true, around);
    assert.deepEqual(path[0], path.at(-1));
    assert.ok(path.every(([, lon]) => Math.abs(lon - around) <= 1));
  }
  assert.throws(() => measureDistance(points([0, -180], [0, 180])), /συμπίπτουν/);
  assert.throws(() => measureDistance(points([90, 1], [90, 179])), /συμπίπτουν/);
  assert.throws(() => measureDistance(points([0, 0], [0, 180])), /Αντιποδικά/);
});

test('coordinate parsing, invalid inputs, and input caps are strict', () => {
  assert.equal(parseCoordinate(' −1 '), NaN);
  assert.equal(parseCoordinate(' 39,42 '), 39.42);
  assert.equal(parseCoordinate('0'), 0);
  for (const input of ['', 'NaN', '0xFF', '24.6,7', 'Infinity']) assert.ok(Number.isNaN(parseCoordinate(input)));
  for (const point of [{ lat: 91, lon: 0 }, { lat: 0, lon: -181 }, { lat: '0', lon: 3 }, { lat: NaN, lon: 2 }]) {
    assert.throws(() => measureDistance([point]));
  }
  assert.throws(() => measurePolygon(Array(maxVertices + 1).fill({ lat: 0, lon: 1 })));
});

test('controller moves, removes, clears, undoes and isolates each mode and inactive clicks', () => {
  const c = createMeasurementController();
  c.addOrMove({ lat: 0, lon: 0 }, 'map');
  assert.equal(c.state().points.length, 0);
  c.setActive(true);
  for (const point of points([0, 0], [0, 1])) c.addOrMove(point, 'map');
  c.toggleMove();
  c.addOrMove({ lat: 0, lon: 2 }, 'map');
  assert.equal(c.state().points[1].lon, 2);
  assert.equal(c.state().moving, false);
  c.remove();
  assert.equal(c.state().points.length, 1);
  c.undo();
  assert.equal(c.state().points[1].lon, 2);
  c.undo();
  assert.equal(c.state().points[1].lon, 1);
  c.clear();
  assert.equal(c.state().points.length, 0);
  c.undo();
  assert.equal(c.state().points.length, 2);
  c.setMode('coordinates');
  assert.equal(c.state().points.length, 0);
  c.addOrMove({ lat: 39, lon: 24 }, 'manual');
  c.addOrMove({ lat: 99, lon: 24 }, 'manual');
  assert.deepEqual(c.state().points, [{ lat: 39, lon: 24, source: 'manual' }]);
  assert.ok(c.state().message);
  c.setMode('distance');
  assert.equal(c.state().points.length, 2);
  c.setActive(false);
  assert.equal(c.state().active, false);
  assert.equal(c.state().points.length, 2);
});

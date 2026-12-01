import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRouteEditor } from '../js/features/routes/route-editor.js';
import { checkGpxFile, parseGpx, serializeGpx } from '../js/features/routes/gpx.js';
import { cleanName, maxGpxBytes, routeLength, validateRouteModel } from '../js/features/routes/route-model.js';
import { analyzeTrailGeometry } from '../js/features/trails/trail-geometry.js';

const a = { lat: 40.09, lon: 22.36 };
const b = { lat: 40.093, lon: 22.362 };
const c = { lat: 40.3, lon: 22.42 };
const gpx = segments => ({ source: 'gpx', groups: [{ type: 'track', name: 'Δοκιμή', segments }] });

test('manual editing supports add, move, remove, undo and confirmed clear through the controller', () => {
  const editor = createRouteEditor();
  editor.rename('Διαδρομή');
  editor.setMode('add');
  editor.add(a);
  editor.add(b);
  assert.equal(editor.state().point, 1);
  editor.setMode('move');
  editor.move(c);
  assert.equal(editor.state().mode, 'off');
  assert.deepEqual(editor.state().model.groups[0].segments[0], [a, c]);
  editor.remove();
  assert.equal(editor.state().metrics.count, 1);
  editor.undo();
  assert.deepEqual(editor.state().model.groups[0].segments[0], [a, c]);
  editor.clear();
  assert.equal(editor.state().metrics.count, 0);
  editor.undo();
  assert.equal(editor.state().model.groups[0].name, 'Διαδρομή');
  assert.equal(editor.state().metrics.count, 2);
});

test('rejects invalid coordinates and point, segment, length and file-size limits', () => {
  const editor = createRouteEditor();
  assert.throws(() => editor.add({ lat: 95, lon: 22 }), /WGS84/);
  assert.throws(() => editor.add({ lat: 40, lon: NaN }), /WGS84/);
  assert.equal(editor.state().metrics.count, 0);
  assert.throws(() => validateRouteModel(gpx([Array(10001).fill(a)])), /10.000/);
  assert.throws(() => validateRouteModel(gpx(Array.from({ length: 101 }, () => [a]))), /100 τμημάτων/);
  assert.throws(() => validateRouteModel(gpx([[a, { lat: -20, lon: 22 }]])), /1.000 km/);
  assert.throws(() => checkGpxFile({ size: maxGpxBytes + 1 }), /2 MiB/);
  assert.throws(() => checkGpxFile({ size: 0 }), /2 MiB/);
  assert.throws(() => parseGpx('α'.repeat(maxGpxBytes / 2 + 1)), /2 MiB/);
});

test('manual out-and-back traversals count twice, and GPX segments never bridge gaps', () => {
  const direct = routeLength([[a, b]]);
  assert.ok(direct > 300);
  assert.ok(Math.abs(routeLength([[a, b, a]]) - 2 * direct) < .001);
  assert.equal(routeLength([[a, b], [c]]), direct);
  const geom = analyzeTrailGeometry({ lines: [[[a.lat, a.lon], [b.lat, b.lon], [a.lat, a.lon]]] }, { deduplicate: false });
  assert.equal(geom.duplicates, 0);
  assert.ok(Math.abs(geom.length - 2 * direct) < .001);
});

test('import supersedes obsolete reads, and cancellation or subsequent edit blocks stale commits', async () => {
  const editor = createRouteEditor();
  let resolveFirst;
  const first = editor.import(() => new Promise(resolve => { resolveFirst = resolve; }));
  assert.equal(await editor.import(async () => gpx([[b, c]])), true);
  resolveFirst(gpx([[a]]));
  assert.equal(await first, false);
  assert.deepEqual(editor.state().model.groups[0].segments, [[b, c]]);
  let resolveSecond;
  const second = editor.import(() => new Promise(resolve => { resolveSecond = resolve; }));
  editor.cancelImport();
  resolveSecond(gpx([[a]]));
  assert.equal(await second, false);
  let resolveThird;
  const third = editor.import(() => new Promise(resolve => { resolveThird = resolve; }));
  editor.rename('Νέο όνομα');
  resolveThird(gpx([[a]]));
  assert.equal(await third, false);
  assert.equal(editor.state().model.groups[0].name, 'Νέο όνομα');
  editor.undo();
  assert.equal(editor.state().model.groups[0].name, 'Δοκιμή');
});

test('moving an imported point drops only its now-invalid recorded metadata', async () => {
  const editor = createRouteEditor();
  const measured = { ...a, ele: 100, time: '2025-01-03T11:00:00Z' };
  await editor.import(async () => gpx([[measured, b], [c]]));
  editor.move({ ...a });
  assert.equal(editor.state().model.groups[0].segments[0][0].ele, 100);
  editor.move({ lat: 40.093, lon: 22.36 });
  assert.equal(editor.state().model.groups[0].segments[0][0].ele, undefined);
  assert.equal(editor.state().model.groups[0].segments[0][0].time, undefined);
  editor.undo();
  assert.deepEqual(editor.state().model.groups[0].segments[0][0], measured);
});

test('blocks unsafe XML before invoking a parser', () => {
  const notCalled = class { constructor() { assert.fail('must not instantiate XML parser'); } };
  for (const xml of [
    '<!DOCTYPE gpx SYSTEM "https://example.invalid/evil"><gpx/>',
    '<!DOCTYPE gpx [<!ENTITY x SYSTEM "file:///etc/passwd">]><gpx>&x;</gpx>',
    '<?xml-stylesheet href="https://example.invalid/style.xsl"?><gpx/>',
  ]) assert.throws(() => parseGpx(xml, notCalled), /Μη επιτρεπτή/);
});

test('GPX export escapes text, retains route/track structure and never invents measurements', () => {
  const editor = createRouteEditor();
  editor.rename('Δοκιμή <&"\'>');
  editor.add({ lat: 1e-8, lon: 180 });
  const manual = serializeGpx(editor.state().model);
  assert.match(manual, /version="1.1" creator="Terra Greece"/);
  assert.match(manual, /<rte><name>Δοκιμή &lt;&amp;&quot;&apos;&gt;<\/name>/);
  assert.match(manual, /<rtept lat="0.00000001" lon="-180">/);
  assert.doesNotMatch(manual, /<ele>|<time>/);
  const track = serializeGpx(gpx([[{ ...a, ele: 12.5, time: '2025-01-03T11:00:00Z' }, b], [c]]));
  assert.equal(track.match(/<trkseg>/g).length, 2);
  assert.match(track, /<ele>12.5<\/ele><time>2025-01-03T11:00:00Z<\/time>/);
  assert.equal(cleanName('α\u0000β\uD800'), 'αβ');
});

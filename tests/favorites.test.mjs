import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlaceController } from '../js/features/favorites/controller.js';
import { createPlaceStorage } from '../js/features/favorites/storage.js';
import { decodeBackup, encodeBackup, maxBackupBytes, readBackup } from '../js/features/favorites/backup.js';
import { filterPlaces, limit, mergePlaces, validatePlace } from '../js/features/favorites/model.js';

const sample = { id: 'a', name: 'Πηγή Όλυμπος', category: 'water', notes: '<img src="https://invalid.example/">', lat: 40.09, lon: 22.36 };
function memory(initial = null) {
  const box = { raw: initial, fail: false };
  box.getItem = () => box.raw;
  box.setItem = (_, value) => {
    if (box.fail) throw new DOMException('Unavailable', 'QuotaExceededError');
    box.raw = value;
  };
  return box;
}

test('place model rejects invalid fields and coordinates and filters by name and category', () => {
  for (const patch of [{ name: ' ' }, { name: 'x'.repeat(101) }, { notes: 'x'.repeat(1001) }, { category: 'toString' },
    { lat: 91 }, { lon: -181 }, { lat: '40' }, { lon: Infinity }, { id: '../../a' }]) {
    assert.throws(() => validatePlace({ ...sample, ...patch }));
  }
  assert.equal(validatePlace({ ...sample, name: ' Ακτή ' }).name, 'Ακτή');
  assert.deepEqual(filterPlaces([sample], 'πηγη ολυμποσ', 'water'), [sample]);
  assert.deepEqual(filterPlaces([sample], 'πηγή', 'view'), []);
});

test('CRUD persists, reloads, handles quota, and refuses a changed storage snapshot', () => {
  const box = memory();
  const storage = createPlaceStorage(() => box);
  const c = createPlaceController(storage, () => 'a');
  c.save({ ...sample, id: undefined });
  assert.equal(c.state().selected, 'a');
  c.save({ ...sample, lon: 23 });
  assert.equal(createPlaceController(storage).state().places[0].lon, 23);
  const saved = box.raw;
  box.fail = true;
  assert.throws(() => c.remove('a'), /χώρος/);
  assert.equal(box.raw, saved);
  assert.equal(c.state().places.length, 1);
  box.fail = false;
  c.remove('a');
  assert.deepEqual(createPlaceController(storage).state().places, []);
  box.raw = saved;
  assert.throws(() => c.save({ ...sample, id: undefined }), /άλλη καρτέλα/);
  assert.equal(box.raw, saved);
});

test('unavailable storage is session-only and supports backup', () => {
  const storage = createPlaceStorage(() => { throw new Error('Denied'); });
  const c = createPlaceController(storage, () => 'a');
  assert.equal(c.state().kind, 'unavailable');
  c.save({ ...sample, id: undefined });
  assert.deepEqual(decodeBackup(encodeBackup(c.state().places)), [sample]);
  assert.deepEqual(createPlaceController(storage).state().places, []);
});

test('corrupt and unknown-version data remain intact until confirmed recovery', () => {
  for (const raw of ['{broken', encodeBackup([]).replace('"version":1', '"version":0')]) {
    const box = memory(raw);
    const c = createPlaceController(createPlaceStorage(() => box), () => 'a');
    assert.equal(c.state().kind, 'corrupt');
    assert.equal(c.recoveryText(), raw);
    assert.throws(() => c.save({ ...sample, id: undefined }), /αντικατάσταση/);
    assert.equal(c.restore([sample], 'replace', () => false), null);
    assert.equal(box.raw, raw);
    assert.deepEqual(c.restore([sample], 'replace', () => true), { count: 1, skipped: 0 });
    assert.equal(c.state().kind, 'ready');
  }
});

test('backup parsing is bounded and round-trips plain user text', async () => {
  const text = encodeBackup([sample]);
  assert.deepEqual(await readBackup(new Blob([text])), [sample]);
  assert.throws(() => decodeBackup('{"places":[]}'), /έκδοση/);
  assert.throws(() => encodeBackup([sample, sample]), /διπλά/);
  assert.throws(() => encodeBackup(Array.from({ length: limit + 1 }, (_, i) => ({ ...sample, id: String(i) }))), /250/);
  await assert.rejects(readBackup(new Blob([' '.repeat(maxBackupBytes + 1)])), /2 MiB/);
  await assert.rejects(readBackup(new Blob([Uint8Array.of(255)])));
});

test('merge skips conflicting ids and matching normalized name plus coordinates; replace requires confirmation', () => {
  const incoming = [{ ...sample, lon: 24 }, { ...sample, id: 'b', name: 'ΠΗΓΗ ΟΛΥΜΠΟΣ' },
    { ...sample, id: 'c', name: 'Άλλο' }];
  const { places, skipped } = mergePlaces([sample], incoming);
  assert.deepEqual(places, [sample, incoming[2]]);
  assert.equal(skipped, 2);
  const box = memory();
  const c = createPlaceController(createPlaceStorage(() => box));
  c.restore([sample], 'merge');
  assert.equal(c.restore([incoming[2]], 'replace', () => false), null);
  assert.deepEqual(c.state().places, [sample]);
  c.restore([incoming[2]], 'replace', () => true);
  assert.deepEqual(c.state().places, [incoming[2]]);
});

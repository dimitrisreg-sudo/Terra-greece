import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createProfileService } from '../js/features/species/profile/service.js';
import { getGbifJson } from '../js/services/gbif-client.js';

const signal = () => new AbortController().signal;
const field = (profile, key) => profile.sections.flatMap(section => section.fields).find(entry => entry.key === key);
const fixture = { name: 'Συνθετική πηγή δοκιμής', url: 'https://example.invalid/fixture' };
const claim = value => ({ value, source: fixture, scope: 'Συνθετική περιοχή', version: 'fixture-v1',
  verified: 'unverified', limitations: 'Δοκιμαστική τιμή' });

test('taxonomic profiles are bound to accepted identity and expose verified attribution', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(new URL(url).pathname, '/v1/species/5231190');
    return Response.json({ key: 5231190, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED',
      canonicalName: 'Passer domesticus', kingdom: 'Animalia', family: 'Passeridae' });
  });
  const result = await createProfileService()('5231190', signal());
  assert.equal(result.identity.commonName, 'Σπιτοσπουργίτι');
  assert.equal(result.identity.name, 'Passer domesticus');
  assert.equal(result.group, 'Ζώα');
  assert.equal(field(result, 'family').claims[0].source.url, 'https://www.gbif.org/species/5231190');
  assert.equal(field(result, 'body').status, 'unavailable');
  assert.equal(field(result, 'conservation').status, 'unavailable');
  assert.equal(result.photo, undefined);
  await assert.rejects(getGbifJson('/occurrence/search?taxonKey=5231190', signal()), /taxonomy endpoints only/);
});

test('plant and fungus fields preserve independent claims and missing Greek names', async () => {
  const taxonomy = async key => ({ key: String(key), name: 'Synthetic fixture',
    taxonomy: { kingdom: key === 900001 ? 'Plantae' : 'Fungi' } });
  const provider = createProfileService({
    taxonomy, references: async () => ({ leaves: [claim('Συνθετική τιμή Α')] }),
    literature: async () => ({ leaves: [claim('Συνθετική τιμή Β')] }),
    photographs: async () => ({ url: 'https://example.invalid/image.jpg' }),
  });
  const plant = await provider(900001, signal());
  assert.equal(plant.identity.commonName, undefined);
  assert.deepEqual(field(plant, 'leaves').claims.map(entry => entry.value), ['Συνθετική τιμή Α', 'Συνθετική τιμή Β']);
  assert.equal(field(plant, 'flowering').status, 'unavailable');
  assert.equal(plant.sources.filter(source => source.url === fixture.url).length, 1);
  assert.equal(plant.photo, undefined);
  const fungus = await provider(900002, signal());
  assert.equal(field(fungus, 'fruitingBody').status, 'unavailable');
  assert.equal(field(fungus, 'substrate').status, 'unavailable');
  assert.equal(field(fungus, 'leaves'), undefined);
});

test('late results are rejected after cancellation and mismatched identities cannot be displayed', async () => {
  let finish;
  const controller = new AbortController();
  const service = createProfileService({ taxonomy: () => new Promise(resolve => { finish = resolve; }) });
  const result = service(100, controller.signal);
  controller.abort();
  finish({ key: '100', name: 'Synthetic fixture', taxonomy: {} });
  await assert.rejects(result, { name: 'AbortError' });
  const mismatch = createProfileService({ taxonomy: async () => ({ key: '20', taxonomy: {} }) });
  await assert.rejects(mismatch(10, signal()), /Unexpected accepted species/);
});

test('a synthetic photograph is carried only with explicit attribution and licence metadata', async () => {
  const synthetic = { verified: 'verified', url: 'https://example.invalid/fixture.jpg',
    alt: 'Συνθετικό παράδειγμα δοκιμής', creator: 'Συνθετικός δημιουργός',
    license: 'Ετικέτα δοκιμής', licenseUrl: 'https://example.invalid/fixture-license', source: fixture };
  const service = createProfileService({
    taxonomy: async key => ({ key: String(key), name: 'Synthetic fixture', taxonomy: {} }),
    photographs: async () => synthetic,
  });
  const profile = await service(990000, signal());
  assert.equal(profile.photo.creator, synthetic.creator);
  assert.equal(profile.photo.licenseUrl, synthetic.licenseUrl);
  assert.ok(profile.sources.includes(fixture));
});

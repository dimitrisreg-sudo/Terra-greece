import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createProfileService } from '../js/features/species/profile/service.js';
import { getGbifJson } from '../js/services/gbif-client.js';

const signal = () => new AbortController().signal;
const field = (profile, key) => profile.sections.flatMap(section => section.fields).find(entry => entry.key === key);
const fixture = { name: 'Συνθετική πηγή δοκιμής', url: 'https://example.invalid/fixture' };
const claim = value => ({ value, source: fixture, scope: 'Συνθετική περιοχή', version: 'fixture-v1',
  verified: 'verified', limitations: 'Συνθετική τιμή για επαλήθευση της ροής' });

test('taxonomic profiles are bound to accepted identity and expose verified attribution', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(new URL(url).pathname, '/v1/species/5231190');
    return Response.json({ key: 5231190, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED',
      canonicalName: 'Passer domesticus', kingdom: 'Animalia', family: 'Passeridae' });
  });
  const result = await createProfileService()('5231190', signal());
  assert.equal(result.identity.commonName, 'Σπιτοσπουργίτης');
  assert.equal(result.identity.name, 'Passer domesticus');
  assert.equal(result.group, 'Ζώα');
  assert.equal(field(result, 'family').claims[0].source.url, 'https://www.gbif.org/species/5231190');
  assert.equal(field(result, 'body').status, 'available');
  assert.equal(field(result, 'conservation').status, 'unavailable');
  assert.equal(result.photo.creator, 'Tony Alter');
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
  const synthetic = { speciesKey: '990000', scientificName: 'Synthetic fixture', verified: 'verified', url: 'https://example.invalid/fixture.jpg',
    alt: 'Συνθετικό παράδειγμα δοκιμής', creator: 'Συνθετικός δημιουργός',
    license: 'CC BY 3.0', licenseUrl: 'https://creativecommons.org/licenses/by/3.0/', source: fixture };
  const service = createProfileService({
    taxonomy: async key => ({ key: String(key), name: 'Synthetic fixture', taxonomy: {} }),
    photographs: async () => synthetic,
  });
  const profile = await service(990000, signal());
  assert.equal(profile.photo.creator, synthetic.creator);
  assert.equal(profile.photo.licenseUrl, synthetic.licenseUrl);
  assert.ok(profile.sources.includes(fixture));
});

test('Commons selects only the reviewed exact species with the verified licence and preferred-name provenance', async () => {
  const names = new Map([[5231190, 'Passer domesticus'], [2878688, 'Quercus robur'], [5954958, 'Boletus edulis'],
    [900001, 'Synthetic fixture']]);
  const service = createProfileService({ taxonomy: async key => ({ key: String(key), name: names.get(key), taxonomy: {} }) });
  for (const [key, creator, licence] of [
    [5231190, 'Tony Alter', 'CC BY 2.0'], [2878688, 'MPF', 'CC BY-SA 3.0'], [5954958, 'Dezidor', 'CC BY 3.0'],
  ]) {
    const result = await service(key, signal());
    assert.equal(result.photo.creator, creator);
    assert.equal(result.photo.license, licence);
    assert.match(result.photo.url, /^https:\/\/thumb\.wikimedia\.org\//);
  }
  assert.equal((await service(2878688, signal())).identity.commonName, undefined);
  assert.equal((await service(900001, signal())).photo, undefined);
  const bird = await service(5231190, signal());
  assert.equal(bird.names[0].value, 'Σπιτοσπουργίτης');
  assert.match(bird.names[0].source.url, /ornithologiki/);
  assert.equal(bird.names[1].preferred, false);
});

test('bad attribution or identity and a provider error leave a valid taxonomy profile', async () => {
  const taxonomy = async key => ({ key: String(key), name: 'Synthetic fixture', taxonomy: {} });
  const photo = { speciesKey: '10', scientificName: 'Synthetic fixture', verified: 'verified',
    url: 'https://example.invalid/image.jpg', alt: 'Synthetic', creator: 'Fixture',
    license: 'CC BY 3.0', licenseUrl: 'https://creativecommons.org/licenses/by/3.0/', source: fixture };
  for (const defect of [{ creator: '' }, { licenseUrl: '' }, { speciesKey: '11' }, { scientificName: 'Other species' }]) {
    const result = await createProfileService({ taxonomy, photographs: async () => ({ ...photo, ...defect }) })(10, signal());
    assert.equal(result.photo, undefined);
  }
  const profile = await createProfileService({ taxonomy, photographs: async () => { throw Error('Unavailable'); } })(10, signal());
  assert.equal(profile.photoStatus, 'error');
  assert.equal(field(profile, 'acceptedKey').claims[0].value, '10');
});

test('a search synonym gets its own provenance only for the resolved accepted identity', async () => {
  const service = createProfileService({ taxonomy: async key => ({ key: String(key), name: 'Synthetic fixture', taxonomy: {} }) });
  const cited = await service(10, signal(), { acceptedKey: '10', key: 20, value: 'Synthetic synonym' });
  assert.equal(field(cited, 'synonym').claims[0].source.url, 'https://www.gbif.org/species/20');
  const unrelated = await service(10, signal(), { acceptedKey: '11', key: 20, value: 'Synthetic synonym' });
  assert.equal(field(unrelated, 'synonym').status, 'unavailable');
});

test('pilot scientific content keeps group fields, evidence, and photographs', async () => {
  const cases = [
    [5231190, 'Passer domesticus', 'Animalia', 'dimensions', /Βόρεια Αμερική/, 8],
    [2878688, 'Quercus robur', 'Plantae', 'growthForm', /Ευρώπη/, 5],
    [5954958, 'Boletus edulis', 'Fungi', 'fruitingSeason', /Βρετανία και Ιρλανδία/, 7],
  ];
  for (const [key, name, kingdom, sample, scope, count] of cases) {
    const taxonomy = async () => ({ key: String(key), name, taxonomy: { kingdom } });
    const profile = await createProfileService({ taxonomy })(key, signal());
    const claims = profile.sections.filter(section => ['morphology', 'biology'].includes(section.id))
      .flatMap(section => section.fields.flatMap(entry => entry.claims));
    assert.equal(claims.length, count);
    assert.match(field(profile, sample).claims[0].scope, scope);
    assert.equal(profile.photo.scientificName, name);
    for (const entry of claims) {
      assert.equal(entry.verified, 'verified');
      assert.ok(entry.source.author && entry.version && entry.limitations);
      assert.match(entry.source.url, /^https:\/\//);
      assert.ok(profile.sources.some(source => source.url === entry.source.url));
    }
    assert.equal(field(profile, 'conservation').status, 'unavailable');
  }
});

test('wrong scientific identity and incomplete adapter claims remain unavailable', async () => {
  const taxonomy = async () => ({ key: '5231190', name: 'Synthetic fixture', taxonomy: { kingdom: 'Animalia' } });
  const result = await createProfileService({ taxonomy })(5231190, signal());
  assert.equal(field(result, 'body').status, 'unavailable');
  const malformed = await createProfileService({ taxonomy,
    references: () => ({ body: [
      { ...claim('Συνθετική τιμή'), scope: undefined },
      { ...claim('Αβέβαιη τιμή'), verified: 'unverified' },
      { ...claim('Εσφαλμένος τύπος'), value: { trim: true } },
      { ...claim('Εσφαλμένη πηγή'), source: { ...fixture, url: ['https://example.invalid'] } },
      { ...claim('Εσφαλμένη έκδοση'), version: {} },
    ], diet: {} }),
  })(5231190, signal());
  assert.equal(field(malformed, 'body').status, 'unavailable');
  assert.equal(field(malformed, 'diet').status, 'unavailable');
  assert.equal(field(malformed, 'acceptedKey').claims[0].value, '5231190');
});

test('reference adapter failures preserve taxonomy and late reference responses are cancelled', async () => {
  const taxonomy = async () => ({ key: '10', name: 'Synthetic fixture', taxonomy: {} });
  const profile = await createProfileService({ taxonomy, references: () => { throw Error('Unavailable'); } })(10, signal());
  assert.equal(profile.identity.name, 'Synthetic fixture');
  const controller = new AbortController();
  let resolveReferences;
  let entered;
  const started = new Promise(resolve => { entered = resolve; });
  const service = createProfileService({ taxonomy, references: () => new Promise(resolve => {
    resolveReferences = resolve;
    entered();
  }) });
  const pending = service(10, controller.signal);
  await started;
  controller.abort();
  resolveReferences({});
  await assert.rejects(pending, { name: 'AbortError' });
});

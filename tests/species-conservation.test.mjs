import assert from 'node:assert/strict';
import { test } from 'node:test';
import { curatedConservation, verifiedConservation } from '../js/features/species/profile/conservation.js';
import { createProfileService } from '../js/features/species/profile/service.js';

const today = '2026-12-01';
const signal = () => new AbortController().signal;
const bird = { key: '5231190', name: 'Passer domesticus', taxonomy: { kingdom: 'Animalia' } };

test('pilot records retain measured scope, legal jurisdiction, and type rather than inferring protection from LC', () => {
  const cases = [
    [bird, ['global', 'europe', 'europe', 'greece'], ['Ευρωπαϊκή Ένωση', 'Ελλάδα']],
    [{ key: '2878688', name: 'Quercus robur' }, ['global', 'europe'], ['Ευρωπαϊκή Ένωση']],
    [{ key: '5954958', name: 'Boletus edulis' }, ['global'], []],
  ];
  for (const [identity, scopes, jurisdictions] of cases) {
    const { assessments, legal } = verifiedConservation(curatedConservation(identity, signal()), identity, today);
    assert.deepEqual(assessments.map(record => record.scope), scopes);
    assert.ok(assessments.every(record => record.category === 'LC' && record.reviewedOn === today));
    assert.deepEqual(legal.map(record => record.jurisdiction), jurisdictions);
    if (identity.name === 'Quercus robur') {
      assert.equal(legal[0].kind, 'habitat');
      assert.match(legal[0].annex, /91F0/);
    }
  }
});

test('missing evidence differs from an explicit Data Deficient result and separate years remain separate', () => {
  const example = curatedConservation(bird, signal()).assessments[0];
  const assessments = [example, { ...example, category: 'DD', year: 2020, scope: 'greece' },
    { ...example, category: 'VU', year: 2025, scope: 'greece' }];
  const actual = verifiedConservation({ assessments }, bird, today);
  assert.deepEqual(actual.assessments.map(record => [record.scope, record.year, record.category]),
    [['global', 2016, 'LC'], ['greece', 2020, 'DD'], ['greece', 2025, 'VU']]);
  assert.deepEqual(verifiedConservation(undefined, bird, today), { assessments: [], legal: [] });
});

test('records fail closed for bad identity, unsupported annex claims, expiry, supersession, and future applicability', () => {
  const example = curatedConservation(bird, signal());
  const legal = example.legal[0];
  const invalidLegal = [
    { ...legal, acceptedKey: '2' }, { ...legal, scientificName: 'Passer montanus' },
    { ...legal, kind: 'listing' }, { ...legal, jurisdiction: '' },
    { ...legal, status: 'superseded' }, { ...legal, expiresOn: '2025-01-01' },
    { ...legal, effectiveOn: '2027-01-01' }, { ...legal, verification: 'unverified' },
    { ...legal, source: { ...legal.source, url: 'http://example.org' } },
  ];
  const validListing = { ...legal, kind: 'listing', annex: 'Παράρτημα δοκιμής' };
  const assessments = example.assessments.map(record => ({ ...record, acceptedKey: '2' }));
  assert.deepEqual(verifiedConservation({ legal: [...invalidLegal, validListing], assessments }, bird, today),
    { legal: [validListing], assessments: [] });
  assert.equal(curatedConservation({ ...bird, name: 'Passer montanus' }, signal()), undefined);
});

test('protection source failure preserves the profile and a cancelled provider cannot publish late records', async () => {
  const taxonomy = async () => bird;
  const profile = await createProfileService({ taxonomy, conservation: async () => { throw Error('Offline'); } })(bird.key, signal());
  assert.equal(profile.photo.creator, 'Tony Alter');
  assert.deepEqual(profile.protection, { assessments: [], legal: [] });
  assert.ok(profile.sections.flatMap(section => section.fields).find(field => field.key === 'body').claims.length);
  const controller = new AbortController();
  const load = createProfileService({ taxonomy, conservation: async () => {
    controller.abort();
    return curatedConservation(bird, signal());
  } });
  await assert.rejects(load(bird.key, controller.signal), { name: 'AbortError' });
});

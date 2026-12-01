import { getGbifJson } from './gbif-client.js';

export const GBIF_BACKBONE = 'd7dddbf4-2cf0-4f39-9b2a-bb099caae36c';
// Exact ell-language names verified in GBIF Backbone search results on 2026-11-30.
const verifiedNames = new Map([
  [5219243, ['Vulpes vulpes', 'Κόκκινη αλεπού']],
  [5231190, ['Passer domesticus', 'Σπιτοσπουργίτι']],
  [2497266, ['Athene noctua', 'Μικρή κουκουβάγια']],
  [2480726, ['Pandion haliaetus', 'Ψαραετός']],
  [9616058, ['Falco tinnunculus', 'Βραχοκιρκίνεζο']],
  [2492462, ['Erithacus rubecula', 'Κοκκινολαίμης']],
  [9515886, ['Hirundo rustica', 'Σταβλοχελίδονο']],
  [2480537, ['Buteo buteo', 'Γερακίνα']],
  [5229490, ['Pica pica', 'Καρακάξα']],
  [2441454, ['Testudo hermanni', 'Μεσογειακή Χελώνα']],
  [8215487, ['Salmo trutta', 'Καστανή πέστροφα']],
  [5219173, ['Canis lupus', 'Γκρίζος Λύκος']],
  [2433433, ['Ursus arctos', 'Καφέ αρκούδα']],
  [5954958, ['Boletus edulis', 'Βασιλομανίταρο']],
]);

const names = new Map();
const profiles = new Map();
const suggestions = new Map();
const validKey = key => Number.isSafeInteger(key) && key > 0;
export const normalizeName = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('el')
  .replace(/ς/g, 'σ').trim().replace(/\s+/g, ' ');

function save(cache, key, value) {
  if (cache.size >= 128) cache.delete(cache.keys().next().value);
  cache.set(key, value);
  return value;
}

const greekBirdCatalog = {
  name: 'Ελληνική Ορνιθολογική Εταιρεία · Κατάλογος πουλιών',
  url: 'https://ornithologiki.gr/el/ta-poulia-ths-elladas/katalogos-ton-poulion-tis-elladas',
};

export function greekNames(key) {
  const id = Number(key);
  const gbif = { name: 'GBIF Backbone · Ελληνική κοινή ονομασία', url: `https://www.gbif.org/species/${id}` };
  const entries = id === 5231190 ? [{ value: 'Σπιτοσπουργίτης', source: greekBirdCatalog, preferred: true }] : [];
  const namesFromGbif = [verifiedNames.get(id)?.[1], ...(names.get(id) ?? [])].filter(Boolean);
  const seen = new Set(entries.map(entry => normalizeName(entry.value)));
  for (const value of namesFromGbif) {
    const normalized = normalizeName(value);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    entries.push({ value, source: gbif, preferred: entries.length === 0 });
  }
  return entries;
}

export function greekName(key) {
  return greekNames(key)[0]?.value;
}

function matchName(query, name) {
  const label = normalizeName(name);
  return label.includes(query) ? (label === query ? 2 : 1) : 0;
}

export async function searchTaxonomy(input, signal) {
  const query = normalizeName(input);
  if (query.length < 3) return [];
  if (suggestions.has(query)) return suggestions.get(query);
  const params = new URLSearchParams({ q: input.trim(), rank: 'SPECIES', datasetKey: GBIF_BACKBONE, limit: '20' });
  const page = await getGbifJson('/species/search?' + params, signal);
  if (!Array.isArray(page.results)) throw new Error('Invalid GBIF species search response');
  const candidates = new Map();
  function add(candidate, score) {
    if (score && score > (candidates.get(candidate.key)?.score ?? 0)) candidates.set(candidate.key, { ...candidate, score });
  }
  for (const [key, [name, commonName]] of verifiedNames) {
    add({ key, name, commonName: greekName(key) },
      Math.max(matchName(query, name), matchName(query, commonName),
        ...greekNames(key).map(entry => matchName(query, entry.value))));
  }
  for (const row of page.results) {
    if (row.rank !== 'SPECIES' || typeof row.canonicalName !== 'string') continue;
    const accepted = row.taxonomicStatus === 'ACCEPTED';
    const key = accepted ? row.key : row.synonym || row.taxonomicStatus?.endsWith('SYNONYM') ? row.acceptedKey : null;
    if (!validKey(key)) continue;
    const greek = (row.vernacularNames ?? []).filter(item => ['ell', 'el', 'gre'].includes(item.language)
      && typeof item.vernacularName === 'string' && /\p{Script=Greek}/u.test(item.vernacularName))
      .map(item => item.vernacularName.trim())
      .sort((a, b) => matchName(query, b) - matchName(query, a));
    if (accepted && greek.length) save(names, key, [...new Set(greek)].slice(0, 8));
    const scientific = row.canonicalName;
    const acceptedName = accepted ? scientific : row.accepted;
    const score = Math.max(matchName(query, scientific), ...greek.map(name => matchName(query, name)));
    add({ key, name: acceptedName || scientific, commonName: greekName(key),
      synonym: accepted ? undefined : scientific, synonymKey: !accepted && validKey(row.key) ? row.key : undefined }, score);
  }
  return save(suggestions, query, [...candidates.values()].sort((a, b) => b.score - a.score).slice(0, 8));
}

export async function acceptedTaxonomy(key, signal) {
  signal?.throwIfAborted();
  if (!validKey(key)) throw new Error('Invalid GBIF taxon key');
  if (profiles.has(key)) return profiles.get(key);
  const row = await getGbifJson(`/species/${key}`, signal);
  if (row.key !== key || row.rank !== 'SPECIES' || row.taxonomicStatus !== 'ACCEPTED'
    || typeof row.canonicalName !== 'string' || !row.canonicalName.trim()) {
    throw new Error('GBIF accepted species could not be verified');
  }
  signal?.throwIfAborted();
  const ranks = ['kingdom', 'phylum', 'class', 'order', 'family', 'genus'];
  const taxonomy = Object.fromEntries(ranks.filter(rank => typeof row[rank] === 'string' && row[rank].trim())
    .map(rank => [rank, row[rank]]));
  return save(profiles, key, { key: String(key), name: row.canonicalName,
    taxonomy, authorship: typeof row.authorship === 'string' ? row.authorship : undefined });
}


export async function acceptedSpecies(key, signal) {
  const profile = await acceptedTaxonomy(key, signal);
  return { key: profile.key, name: profile.name, commonName: greekName(key) };
}

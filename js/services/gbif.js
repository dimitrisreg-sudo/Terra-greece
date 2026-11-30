import { getGbifJson } from './gbif-client.js';
import { acceptedSpecies, GBIF_BACKBONE } from './gbif-taxonomy.js';

const PAGE_SIZE = 12;
const LIMIT = 120;
const lineageCache = new Map();
const keyIsValid = key => Number.isSafeInteger(key) && key > 0;

async function getSpeciesLineage(key, signal) {
  if (lineageCache.has(key)) return lineageCache.get(key);
  const parents = await getGbifJson(`/species/${key}/parents`, signal);
  if (!Array.isArray(parents) || !parents.length || parents.some(parent => !keyIsValid(parent?.key))) {
    throw new Error('GBIF species lineage unavailable');
  }
  signal.throwIfAborted();
  const lineage = new Set([Number(key), ...parents.map(parent => parent.key)]);
  if (lineageCache.size >= 128) lineageCache.delete(lineageCache.keys().next().value);
  lineageCache.set(key, lineage);
  return lineage;
}

async function matchesCategory(category, key, signal) {
  const lineage = await getSpeciesLineage(key, signal);
  return (category.taxonKeys ?? [category.taxonKey]).some(taxon => lineage.has(Number(taxon)))
    && !category.excludedTaxonKeys?.some(taxon => lineage.has(taxon));
}

export async function verifySpecies(category, key, signal) {
  const profile = await acceptedSpecies(key, signal);
  return { ...profile, outsideCategory: !await matchesCategory(category, profile.key, signal) };
}

function candidate(row) {
  if (row?.rank !== 'SPECIES' || row.taxonomicStatus !== 'ACCEPTED' || !keyIsValid(row.key)
    || typeof row.canonicalName !== 'string' || !row.canonicalName.trim()) return null;
  return { key: String(row.key), name: row.canonicalName };
}

async function fetchCatalogPage(taxon, offset, limit, signal) {
  const params = new URLSearchParams({
    datasetKey: GBIF_BACKBONE, higherTaxonKey: taxon, rank: 'SPECIES', status: 'ACCEPTED', limit, offset,
  });
  const page = await getGbifJson('/species/search?' + params, signal);
  signal.throwIfAborted();
  if (!Array.isArray(page.results) || page.results.length > limit) throw new Error('Invalid taxonomy catalog');
  const length = page.results.length;
  const end = typeof page.endOfRecords === 'boolean' ? page.endOfRecords
    : Number.isSafeInteger(page.count) ? offset + length >= page.count : length < limit;
  if (!length && !end) throw new Error('Taxonomy catalog did not advance');
  return { candidates: page.results.map(candidate).filter(Boolean), length, end };
}

export async function discoverSpecies(category, signal, cursor) {
  signal.throwIfAborted();
  const taxa = category.taxonKeys ?? [Number(category.taxonKey)];
  let index = cursor?.index ?? 0;
  let offset = cursor?.offset ?? 0;
  let inspected = cursor?.inspected ?? 0;
  const settled = new Set(cursor?.settled);
  const failures = new Set(cursor?.failures);
  let pending = cursor?.pending;
  if (!pending) {
    const limit = Math.min(PAGE_SIZE, LIMIT - inspected);
    const page = await fetchCatalogPage(taxa[index], offset, limit, signal);
    inspected += page.length;
    index += Number(page.end);
    offset = page.end ? 0 : offset + page.length;
    pending = [...new Map(page.candidates.map(item => [item.key, item])).values()]
      .filter(item => !settled.has(item.key));
  }
  const species = [];
  let retryAfter;
  let remaining = [];
  for (let i = 0; i < pending.length; i += 3) {
    signal.throwIfAborted();
    const items = pending.slice(i, i + 3);
    const results = await Promise.allSettled(items.map(async item =>
      !category.excludedTaxonKeys?.length || await matchesCategory(category, item.key, signal)));
    signal.throwIfAborted();
    for (const [position, result] of results.entries()) {
      const item = items[position];
      if (result.status === 'fulfilled') {
        settled.add(item.key);
        failures.delete(item.key);
        if (result.value) species.push(item);
      } else if (result.reason?.status === 429) {
        retryAfter = Math.max(retryAfter ?? 0, result.reason.retryAfter);
        remaining.push(item);
      } else failures.add(item.key);
    }
    if (retryAfter) {
      remaining = remaining.concat(pending.slice(i + items.length));
      break;
    }
  }
  const more = remaining.length || (index < taxa.length && inspected < LIMIT);
  return { species, inspected, failed: failures.size, retryAfter, capped: inspected >= LIMIT, cursor: more
    ? { index, offset, inspected, settled: [...settled], failures: [...failures],
      ...(remaining.length ? { pending: remaining } : {}) }
    : null };
}

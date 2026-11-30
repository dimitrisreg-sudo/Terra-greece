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

export async function discoverSpecies(category, signal, cursor) {
  const taxa = category.taxonKeys ?? [Number(category.taxonKey)];
  const index = cursor?.index ?? 0;
  const offset = cursor?.offset ?? 0;
  const inspected = cursor?.inspected ?? 0;
  const seen = new Set(cursor?.seen ?? []);
  const params = new URLSearchParams({
    datasetKey: GBIF_BACKBONE, higherTaxonKey: taxa[index], rank: 'SPECIES', status: 'ACCEPTED',
    limit: PAGE_SIZE, offset,
  });
  const page = await getGbifJson('/species/search?' + params, signal);
  if (!Array.isArray(page.results)) throw new Error('Invalid taxonomy catalog');
  const candidates = page.results.slice(0, Math.min(PAGE_SIZE, LIMIT - inspected));
  const species = [];
  let failed = 0;
  for (let i = 0; i < candidates.length; i += 3) {
    signal.throwIfAborted();
    const batch = await Promise.allSettled(candidates.slice(i, i + 3).map(async row => {
      if (row.rank !== 'SPECIES' || row.taxonomicStatus !== 'ACCEPTED' || !keyIsValid(row.key)
        || typeof row.canonicalName !== 'string' || !row.canonicalName.trim()) return null;
      const key = String(row.key);
      if (seen.has(key)) return null;
      if (category.excludedTaxonKeys?.length && !await matchesCategory(category, key, signal)) return null;
      return { key, name: row.canonicalName };
    }));
    signal.throwIfAborted();
    for (const result of batch) {
      if (result.status === 'rejected') {
        if (result.reason?.status === 429) throw result.reason;
        failed++;
      } else if (result.value && !seen.has(result.value.key)) {
        seen.add(result.value.key);
        species.push(result.value);
      }
    }
  }
  const nextInspected = inspected + candidates.length;
  const finishedTaxon = page.endOfRecords === true || page.results.length < PAGE_SIZE;
  const nextIndex = finishedTaxon ? index + 1 : index;
  const more = nextIndex < taxa.length && nextInspected < LIMIT;
  return { species, inspected: nextInspected, failed, cursor: more
    ? { index: nextIndex, offset: finishedTaxon ? 0 : offset + candidates.length, inspected: nextInspected, seen: [...seen] }
    : null };
}

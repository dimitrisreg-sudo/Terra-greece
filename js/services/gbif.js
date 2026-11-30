import { distanceKm, radiusPolygon, usableCoordinates } from './gbif-geography.js';
import { getGbifJson as getJson } from './gbif-client.js';
import { acceptedSpecies } from './gbif-taxonomy.js';

const SPECIES_LIMIT = 12;
const CANDIDATE_CAP = 120;
const SUMMARY_CONCURRENCY = 3;
const PAGE_SIZE = 300;
const lineageCache = new Map();
const summaries = new Map();
export const OCCURRENCE_LIMIT = 1200;

function cacheValue(cache, key, value) {
  if (cache.size >= 128) cache.delete(cache.keys().next().value);
  cache.set(key, value);
  return value;
}

function occurrenceFilters({ point, radius, month }) {
  const params = new URLSearchParams({
    hasCoordinate: 'true',
    hasGeospatialIssue: 'false',
    occurrenceStatus: 'PRESENT',
  });
  if (radius === 0) {
    params.set('country', 'GR');
  } else {
    params.set('geometry', radiusPolygon(point, radius));
  }
  for (const value of month.split(',').filter(Boolean)) params.append('month', value);
  return params;
}

async function getSpeciesSummary(filters, key, signal) {
  const params = occurrenceFilters(filters);
  params.set('speciesKey', key);
  params.set('limit', '1');
  const cacheKey = params.toString();
  const cached = summaries.get(cacheKey);
  if (cached && Date.now() - cached.time < 15 * 60 * 1000) return cached.result;
  const page = await getJson('/occurrence/search?' + params, signal);
  if (!Number.isSafeInteger(page.count) || page.count < 0 || !Array.isArray(page.results)) {
    throw new Error('Invalid GBIF occurrence count');
  }
  const name = page.results[0]?.species
    || (page.count > 0 ? (await acceptedSpecies(Number(key), signal)).name : undefined);
  const result = { key, count: page.count, name };
  cacheValue(summaries, cacheKey, { time: Date.now(), result });
  return result;
}

function discoveryParams(filters, limit, facetLimit = SPECIES_LIMIT + 1) {
  const params = occurrenceFilters(filters);
  for (const key of filters.taxonKeys ?? [filters.taxonKey]) params.append('taxonKey', key);
  params.set('limit', String(limit));
  params.set('facet', 'speciesKey');
  params.set('facetLimit', String(facetLimit));
  return params;
}

function speciesFacets(page) {
  const buckets = page.facets?.find(facet => facet.field === 'SPECIES_KEY')?.counts;
  return Array.isArray(buckets) ? buckets : undefined;
}

export const RECORDED_PAGE_LIMIT = 2;

export async function sampleRecordedSpecies(filters, signal) {
  const { point, radius } = filters;
  const params = discoveryParams(filters, PAGE_SIZE);
  const species = new Set();
  const checked = new Set();
  const datasets = new Map();
  let counts;
  let total;
  let inspected = 0;
  let retained = 0;
  let unknownAccuracy = 0;
  let firstYear;
  let lastYear;
  let missingYear = 0;
  let complete = false;
  let interrupted = false;
  for (let pageIndex = 0; pageIndex < RECORDED_PAGE_LIMIT; pageIndex++) {
    const offset = pageIndex * PAGE_SIZE;
    params.set('offset', String(offset));
    let page;
    try {
      page = await getJson('/occurrence/search?' + params, signal);
      if (!Number.isSafeInteger(page.count) || page.count < 0 || !Array.isArray(page.results)) {
        throw new Error('Invalid GBIF page');
      }
    } catch (error) {
      if (pageIndex === 0 || (signal.aborted && signal.reason?.name !== 'TimeoutError')) throw error;
      interrupted = true;
      break;
    }
    signal.throwIfAborted();
    if (pageIndex === 0) {
      total = page.count;
      counts = speciesFacets(page);
      params.delete('facet');
      params.delete('facetLimit');
    }
    inspected += page.results.length;
    for (const record of page.results) {
      if (record.key != null && checked.has(record.key)) continue;
      if (record.key != null) checked.add(record.key);
      if (!usableCoordinates(record)
        || (record.occurrenceStatus && !['PRESENT', 'DETECTED'].includes(record.occurrenceStatus))) continue;
      const distance = distanceKm(point, record.decimalLatitude, record.decimalLongitude);
      const uncertainty = record.coordinateUncertaintyInMeters;
      const knownAccuracy = Number.isFinite(uncertainty) && uncertainty > 0;
      if (distance + (knownAccuracy ? uncertainty / 1000 : 0) > radius) continue;
      retained++;
      if (!knownAccuracy) unknownAccuracy++;
      const year = record.year;
      if (Number.isInteger(year) && year > 0) {
        firstYear = Math.min(firstYear ?? year, year);
        lastYear = Math.max(lastYear ?? year, year);
      } else missingYear++;
      if (record.datasetKey && /^[0-9a-f-]{36}$/i.test(record.datasetKey)) {
        const licenses = datasets.get(record.datasetKey) ?? new Set();
        if (record.license) licenses.add(record.license);
        datasets.set(record.datasetKey, licenses);
      }
      // GBIF speciesKey is the accepted species, including for identified infraspecific taxa.
      const speciesKey = record.speciesKey ?? (record.taxonRank === 'SPECIES' ? record.acceptedTaxonKey : undefined);
      if (Number.isSafeInteger(speciesKey) && speciesKey > 0
        && !record.issues?.some(issue => ['TAXON_MATCH_HIGHERRANK', 'TAXON_MATCH_FUZZY',
          'TAXON_MATCH_AGGREGATE', 'TAXON_MATCH_NONE'].includes(issue))) species.add(speciesKey);
    }
    complete = offset + page.results.length >= total;
    if (complete || page.endOfRecords === true || page.results.length < PAGE_SIZE) break;
  }
  return {
    distinct: species.size, total, inspected, retained, unknownAccuracy, firstYear, lastYear, missingYear,
    limited: !complete, interrupted, counts,
    datasets: Array.from(datasets, ([key, licenses]) => ({ key, licenses: [...licenses] })),
  };
}

async function getSpeciesLineage(key, signal) {
  if (lineageCache.has(key)) return lineageCache.get(key);
  const parents = await getJson(`/species/${key}/parents`, signal);
  if (!Array.isArray(parents) || !parents.length || parents.some(parent => !Number.isSafeInteger(parent?.key))) {
    throw new Error('GBIF species lineage unavailable');
  }
  const lineage = new Set([Number(key), ...parents.map(parent => parent.key)]);
  return cacheValue(lineageCache, key, lineage);
}

async function matchesCategory(filters, key, signal) {
  const lineage = await getSpeciesLineage(key, signal);
  const included = filters.taxonKeys ?? [filters.taxonKey];
  return included.some(taxon => lineage.has(Number(taxon)))
    && !filters.excludedTaxonKeys?.some(taxon => lineage.has(taxon));
}

async function checkCandidate(filters, key, signal) {
  if (!/^\d+$/.test(key)) throw new Error('Invalid GBIF species key');
  if (filters.excludedTaxonKeys?.length) {
    const lineage = await getSpeciesLineage(key, signal);
    if (!(filters.taxonKeys ?? [filters.taxonKey]).some(taxon => lineage.has(Number(taxon)))) {
      throw new Error('GBIF species lineage does not match the category');
    }
    if (filters.excludedTaxonKeys.some(taxon => lineage.has(taxon))) return null;
  }
  return getSpeciesSummary(filters, key, signal);
}

export async function verifySpecies(filters, key, signal) {
  const profile = await acceptedSpecies(key, signal);
  if (!await matchesCategory(filters, profile.key, signal)) return { ...profile, outsideCategory: true };
  const occurrence = await getSpeciesSummary(filters, profile.key, signal);
  return { ...occurrence, ...profile };
}

export async function discoverSpecies(filters, signal, onProgress, cachedCounts, cursor) {
  const seen = new Set(cursor?.seen);
  const species = [];
  let depth = cursor?.depth ?? SPECIES_LIMIT;
  let failed = 0;
  let inspected = 0;
  let hasMore = false;
  let capped = false;
  let rateLimit;
  const windows = filters.excludedTaxonKeys?.length ? 2 : 1;

  for (let window = 0; window < windows; window++) {
    const params = discoveryParams(filters, 0, depth + 1);
    let counts;
    try {
      if (!cursor && window === 0 && cachedCounts) counts = cachedCounts;
      else {
        const page = await getJson('/occurrence/search?' + params, signal);
        if (!Array.isArray(page.facets) && page.count !== 0) throw new Error('GBIF species facets unavailable');
        counts = speciesFacets(page) ?? [];
      }
    } catch (error) {
      if (signal.aborted || inspected === 0) throw error;
      return { species, inspected, failed, limited: true, interrupted: true,
        retryAfter: error.retryAfter, cursor: { depth, seen: [...seen] } };
    }
    const buckets = counts.slice(0, depth).filter(({ name }) => !seen.has(String(name)));
    const budget = Math.min(windows * SPECIES_LIMIT, inspected + CANDIDATE_CAP - seen.size);
    for (let start = 0; start < buckets.length && inspected < budget; start += SUMMARY_CONCURRENCY) {
      signal.throwIfAborted();
      const keys = [...new Set(buckets.slice(start, start + Math.min(SUMMARY_CONCURRENCY, budget - inspected))
        .map(({ name }) => String(name)))].filter(key => !seen.has(key));
      const batch = await Promise.allSettled(keys.map(key => checkCandidate(filters, key, signal)));
      signal.throwIfAborted();
      inspected += keys.length;
      batch.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          seen.add(keys[index]);
          if (result.value?.count > 0) species.push(result.value);
        } else {
          failed++;
          if (result.reason?.status === 429) rateLimit = result.reason;
          else seen.add(keys[index]);
        }
      });
      onProgress(inspected, budget);
      if (rateLimit) {
        failed += buckets.length - start - keys.length;
        break;
      }
    }
    const unfinished = buckets.some(({ name }) => !seen.has(String(name)));
    const nextWindow = counts.length > depth && depth < CANDIDATE_CAP && seen.size < CANDIDATE_CAP;
    capped = (counts.length > depth && depth >= CANDIDATE_CAP)
      || (seen.size >= CANDIDATE_CAP && (unfinished || counts.length > depth));
    hasMore = Boolean(rateLimit || (unfinished && seen.size < CANDIDATE_CAP) || nextWindow);
    if (nextWindow && !unfinished && !rateLimit) depth += SPECIES_LIMIT;
    if (!nextWindow || unfinished || rateLimit || species.length >= SPECIES_LIMIT || inspected >= budget) break;
  }

  if (rateLimit && !seen.size) throw rateLimit;
  return { species, inspected, failed, limited: hasMore || capped, capped, retryAfter: rateLimit?.retryAfter,
    cursor: hasMore ? { depth, seen: [...seen] } : null };
}

export async function loadSpeciesOccurrences(filters, speciesKey, signal, onProgress) {
  const params = occurrenceFilters(filters);
  params.set('speciesKey', speciesKey);
  params.set('limit', String(PAGE_SIZE));
  const records = [];
  const seen = new Set();
  let total = 0;
  let fetched = 0;
  let complete = false;
  let interrupted = false;
  let retryAfter;
  for (let offset = 0; offset < OCCURRENCE_LIMIT; offset += PAGE_SIZE) {
    params.set('offset', String(offset));
    let page;
    try {
      page = await getJson('/occurrence/search?' + params, signal);
      if (!Number.isSafeInteger(page.count) || page.count < 0 || !Array.isArray(page.results)) {
        throw new Error('Invalid GBIF occurrence page');
      }
    } catch (error) {
      if (signal.aborted || offset === 0) throw error;
      interrupted = true;
      retryAfter = error.retryAfter;
      break;
    }
    if (signal.aborted) throw signal.reason;
    total = page.count;
    fetched += page.results.length;
    for (const record of page.results) {
      if (record.key != null) {
        if (seen.has(record.key)) continue;
        seen.add(record.key);
      }
      records.push(record);
    }
    onProgress(fetched, total);
    complete = offset + page.results.length >= total;
    if (complete || page.endOfRecords === true || page.results.length < PAGE_SIZE) break;
  }
  return { records, total, limited: !complete, interrupted, retryAfter };
}

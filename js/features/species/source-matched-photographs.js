import { catalogueVersion } from './greece-catalogue.js';

let photos = {};
let load;
let fishPhotos = {};
let fishLoad;
let coniferPhotos = {};
let coniferLoad;
let broadleafPhotos = {};
let broadleafLoad;
let fungiPhotos = {};
let fungiLoad;
let snakePhotos = {};
let snakeLoad;
let invertebratePhotos = {};
let invertebrateLoad;

function secureURL(value, hosts) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && hosts.includes(url.hostname) && !url.username && !url.password;
  } catch { return false; }
}

export function sourceMatchedRecord(record, item) {
  if (!record || record.reviewStatus !== 'source-matched' || record.speciesKey !== String(item.key)
      || record.scientificName !== item.name || !record.creator
      || record.matchingEvidence?.scientificName !== item.name) return null;
  const evidence = record.matchingEvidence;
  const commons = evidence.provider === 'Wikimedia Commons'
    && /^Q[1-9][0-9]*$/.test(evidence.wikidata || '')
    && secureURL(record.thumbnailUrl, ['upload.wikimedia.org','thumb.wikimedia.org'])
    && secureURL(record.sourceUrl, ['commons.wikimedia.org']);
  const inat = evidence.provider === 'iNaturalist'
    && Number.isSafeInteger(evidence.taxonId) && evidence.taxonId > 0
    && Number.isSafeInteger(evidence.photoId) && evidence.photoId > 0
    && (evidence.matchMethod === 'exact active species taxon photo'
      || (evidence.matchMethod === 'research-grade observation exact species'
        && evidence.qualityGrade === 'research'
        && Number.isSafeInteger(evidence.observationId) && evidence.observationId > 0
        && secureURL(evidence.observationUrl, ['www.inaturalist.org'])
        && new URL(evidence.observationUrl).pathname === '/observations/' + evidence.observationId))
    && secureURL(record.thumbnailUrl, ['inaturalist-open-data.s3.amazonaws.com'])
    && secureURL(record.sourceUrl, ['www.inaturalist.org'])
    && new URL(record.thumbnailUrl).pathname.startsWith('/photos/' + evidence.photoId + '/')
    && new URL(record.sourceUrl).pathname === '/photos/' + evidence.photoId;
  if (!commons && !inat) return null;
  const license = record.license;
  const match = /^CC (BY|BY-SA) (2\.0|2\.5|3\.0|4\.0)$/.exec(license);
  const expected = match ? 'https://creativecommons.org/licenses/' + match[1].toLowerCase() + '/' + match[2] + '/'
    : license === 'CC0 1.0' ? 'https://creativecommons.org/publicdomain/zero/1.0/'
    : license === 'Public Domain Mark 1.0' ? 'https://creativecommons.org/publicdomain/mark/1.0/' : null;
  if (!expected || record.licenseUrl !== expected) return null;
  return { url: record.thumbnailUrl, alt: 'Φωτογραφία ' + item.name,
    creator: record.creator, license, licenseUrl: record.licenseUrl,
    source: {url: record.sourceUrl, name: evidence.provider}, sourceMatched: true,
    sourceScientificName: record.matchingEvidence.sourceScientificName || item.name };
}

export function loadSourceMatchedPhotographs() {
  const url = new URL(`../../../data/species/${catalogueVersion}/source-matched-photos.json`, import.meta.url);
  load ??= fetch(url).then(response => {
    if (!response.ok) throw new Error('Photo catalogue HTTP ' + response.status);
    return response.json();
  }).then(data => { photos = data; }).catch(() => { load = undefined; });
  const fishURL = new URL(`../../../data/species/${catalogueVersion}/fish-photos.json`, import.meta.url);
  fishLoad ??= fetch(fishURL).then(response => {
    if (!response.ok) throw new Error('Fish photo catalogue HTTP ' + response.status);
    return response.json();
  }).then(data => { fishPhotos = data; }).catch(() => { fishLoad = undefined; });
  const coniferURL = new URL(`../../../data/species/${catalogueVersion}/conifer-photos.json`, import.meta.url);
  coniferLoad ??= fetch(coniferURL).then(response => {
    if (!response.ok) throw new Error('Conifer photo catalogue HTTP ' + response.status);
    return response.json();
  }).then(data => { coniferPhotos = data; }).catch(() => { coniferLoad = undefined; });
  const broadleafURL = new URL(`../../../data/species/${catalogueVersion}/broadleaf-photos.json`, import.meta.url);
  broadleafLoad ??= fetch(broadleafURL).then(response => {
    if (!response.ok) throw new Error('Broadleaf photo catalogue HTTP ' + response.status);
    return response.json();
  }).then(data => { broadleafPhotos = data; }).catch(() => { broadleafLoad = undefined; });
  const fungiURL = new URL(`../../../data/species/${catalogueVersion}/fungi-photos.json`, import.meta.url);
  fungiLoad ??= fetch(fungiURL).then(response => {
    if (!response.ok) throw new Error('Fungi photo catalogue HTTP ' + response.status);
    return response.json();
  }).then(data => { fungiPhotos = data; }).catch(() => { fungiLoad = undefined; });
  const snakeURL = new URL(`../../../data/species/${catalogueVersion}/snake-photos.json`, import.meta.url);
  snakeLoad ??= fetch(snakeURL).then(response => {
    if (!response.ok) throw new Error('Snake photo catalogue HTTP ' + response.status);
    return response.json();
  }).then(data => { snakePhotos = data; }).catch(() => { snakeLoad = undefined; });
  const invertebrateURL = new URL(`../../../data/species/${catalogueVersion}/invertebrate-photos.json`, import.meta.url);
  invertebrateLoad ??= fetch(invertebrateURL).then(response => {
    if (!response.ok) throw new Error('Invertebrate photo catalogue HTTP ' + response.status);
    return response.json();
  }).then(data => { invertebratePhotos = data; }).catch(() => { invertebrateLoad = undefined; });
  return Promise.all([load, fishLoad, coniferLoad, broadleafLoad, fungiLoad, snakeLoad, invertebrateLoad]);
}

export function sourceMatchedPhotograph(item) {
  return sourceMatchedRecord(invertebratePhotos[item.key], item) ?? sourceMatchedRecord(snakePhotos[item.key], item) ?? sourceMatchedRecord(photos[item.key], item) ?? sourceMatchedRecord(fishPhotos[item.key], item)
    ?? sourceMatchedRecord(coniferPhotos[item.key], item) ?? sourceMatchedRecord(broadleafPhotos[item.key], item) ?? sourceMatchedRecord(fungiPhotos[item.key], item);
}



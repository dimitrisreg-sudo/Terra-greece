import { catalogueVersion } from './greece-catalogue.js';

let photos = {};
let load;

function secureURL(value, hosts) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && hosts.includes(url.hostname) && !url.username && !url.password;
  } catch { return false; }
}

export function sourceMatchedRecord(record, item) {
  if (!record || record.reviewStatus !== 'source-matched' || record.speciesKey !== String(item.key)
      || record.scientificName !== item.name || !record.creator
      || record.matchingEvidence?.provider !== 'Wikimedia Commons'
      || record.matchingEvidence?.scientificName !== item.name
      || !/^Q[1-9][0-9]*$/.test(record.matchingEvidence?.wikidata || '')
      || !secureURL(record.thumbnailUrl, ['upload.wikimedia.org','thumb.wikimedia.org'])
      || !secureURL(record.sourceUrl, ['commons.wikimedia.org'])) return null;
  const license = record.license;
  const match = /^CC (BY|BY-SA) (2\.0|2\.5|3\.0|4\.0)$/.exec(license);
  const expected = match ? 'https://creativecommons.org/licenses/' + match[1].toLowerCase() + '/' + match[2] + '/'
    : license === 'CC0 1.0' ? 'https://creativecommons.org/publicdomain/zero/1.0/'
    : license === 'Public Domain Mark 1.0' ? 'https://creativecommons.org/publicdomain/mark/1.0/' : null;
  if (!expected || record.licenseUrl !== expected) return null;
  return { url: record.thumbnailUrl, alt: 'Φωτογραφία ' + item.name,
    creator: record.creator, license, licenseUrl: record.licenseUrl,
    source: {url: record.sourceUrl, name: 'Wikimedia Commons'}, sourceMatched: true,
    sourceScientificName: record.matchingEvidence.sourceScientificName || item.name };
}

export function loadSourceMatchedPhotographs() {
  const url = new URL(`../../../data/species/${catalogueVersion}/source-matched-photos.json`, import.meta.url);
  load ??= fetch(url).then(response => {
    if (!response.ok) throw new Error('Photo catalogue HTTP ' + response.status);
    return response.json();
  }).then(data => { photos = data; }).catch(() => { load = undefined; });
  return load;
}

export function sourceMatchedPhotograph(item) {
  return sourceMatchedRecord(photos[item.key], item);
}

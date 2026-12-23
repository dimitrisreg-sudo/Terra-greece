import { catalogueVersion } from './greece-catalogue.js';
import { loadSourceMatchedPhotographs, sourceMatchedPhotograph } from './source-matched-photographs.js';
import { commonsPhotograph } from './profile/commons-photographs.js';

let approved = {};
let load;

export function loadApprovedPhotographs() {
  const url = new URL(`../../../data/species/${catalogueVersion}/photos.json`, import.meta.url);
  load ??= fetch(url).then(response => {
    if (!response.ok) throw new Error('Photo catalogue HTTP ' + response.status);
    return response.json();
  }).then(data => { approved = data; }).catch(() => { load = undefined; });
  return Promise.all([load, loadSourceMatchedPhotographs()]);
}

export function approvedPhotograph(item) {
  const photo = approved[item.key];
  if (photo?.reviewStatus !== 'approved' || photo.scientificName !== item.name) return commonsPhotograph(item) ?? sourceMatchedPhotograph(item);
  return {
    url: photo.thumbnailUrl, alt: `Φωτογραφία ${item.name}`, creator: photo.creator,
    license: photo.license, licenseUrl: photo.licenseUrl,
    source: { url: photo.sourceUrl, name: photo.matchingEvidence.provider },
  };
}

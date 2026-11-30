import { acceptedTaxonomy, GBIF_BACKBONE, greekName } from '../../../services/gbif-taxonomy.js';
import { createProfile } from './schema.js';

const backbone = 'https://www.gbif.org/dataset/' + GBIF_BACKBONE;
const namesSource = { name: 'GBIF Backbone · Ελληνικές κοινές ονομασίες', url: backbone };

function approvedPhoto(photo) {
  return photo?.verified === 'verified' && /^https:\/\//i.test(photo.url)
    && photo.alt && photo.creator && photo.license && /^https:\/\//i.test(photo.licenseUrl)
    && photo.source?.name && /^https:\/\//i.test(photo.source.url) ? photo : undefined;
}

export function createProfileService({ taxonomy = acceptedTaxonomy, photographs, references, conservation, literature } = {}) {
  return async function loadProfile(key, signal) {
    const identity = await taxonomy(Number(key), signal);
    signal.throwIfAborted();
    if (identity.key !== String(key)) throw new Error('Unexpected accepted species');
    const subject = { ...identity, commonName: greekName(key) };
    const [image, ...results] = await Promise.all([
      photographs?.(subject, signal), references?.(subject, signal), conservation?.(subject, signal),
      literature?.(subject, signal),
    ]);
    signal.throwIfAborted();
    const contributions = {};
    for (const result of results) {
      for (const [field, claims] of Object.entries(result ?? {})) {
        (contributions[field] ??= []).push(...claims);
      }
    }
    return createProfile({
      identity: subject,
      taxonomySource: { name: 'GBIF Backbone · Ταξινομικό προφίλ', url: 'https://www.gbif.org/species/' + identity.key },
      namesSource, contributions, photo: approvedPhoto(image),
    });
  };
}

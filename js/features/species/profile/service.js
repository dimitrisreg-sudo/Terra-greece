import { acceptedTaxonomy, greekNames } from '../../../services/gbif-taxonomy.js';
import { createProfile } from './schema.js';
import { commonsPhotograph } from './commons-photographs.js';

import { scientificReferences } from './scientific-references.js';

const permittedLicences = new Map([
  ['CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'],
  ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/'],
  ['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'],
]);

function approvedPhoto(photo, subject) {
  return photo?.verified === 'verified' && photo.speciesKey === subject.key && photo.scientificName === subject.name
    && /^https:\/\//i.test(photo.url) && photo.alt && photo.creator
    && permittedLicences.get(photo.license) === photo.licenseUrl && photo.licenseUrl
    && photo.source?.name && /^https:\/\//i.test(photo.source.url) ? photo : undefined;
}

export function createProfileService({ taxonomy = acceptedTaxonomy, photographs = commonsPhotograph, references = scientificReferences, conservation, literature } = {}) {
  return async function loadProfile(key, signal, synonym) {
    const identity = await taxonomy(Number(key), signal);
    signal.throwIfAborted();
    if (identity.key !== String(key)) throw new Error('Unexpected accepted species');
    const names = greekNames(key);
    const subject = { ...identity, commonName: names[0]?.value };
    const [image, ...results] = await Promise.allSettled(
      [photographs, references, conservation, literature].map(async provider => provider?.(subject, signal)));
    signal.throwIfAborted();
    const contributions = Object.create(null);
    for (const result of results) {
      for (const [field, claims] of Object.entries(result.status === 'fulfilled' ? result.value ?? {} : {})) {
        if (!Array.isArray(claims)) continue;
        for (const claim of claims) {
          if (claim?.verified !== 'verified' || !claim.value?.trim?.() || !claim.source?.name?.trim?.()
            || !/^https:\/\//.test(claim.source.url) || !claim.scope?.trim?.()
            || !(claim.version || claim.publicationDate) || !claim.limitations?.trim?.()) continue;
          (contributions[field] ??= []).push(claim);
        }
      }
    }
    if (synonym?.acceptedKey === identity.key && Number.isSafeInteger(synonym.key) && synonym.key > 0
      && synonym.key !== Number(identity.key) && typeof synonym.value === 'string' && synonym.value.trim()) {
      contributions.synonym = [{ value: synonym.value,
        source: { name: 'GBIF Backbone · Συνώνυμο αναζήτησης', url: 'https://www.gbif.org/species/' + synonym.key },
        verified: 'verified', limitations: 'Το GBIF Backbone συσχετίζει αυτό το συνώνυμο με το αποδεκτό είδος.' }];
    }
    return createProfile({
      identity: subject,
      taxonomySource: { name: 'GBIF Backbone · Ταξινομικό προφίλ', url: 'https://www.gbif.org/species/' + identity.key },
      names, contributions, photo: approvedPhoto(image.value, subject),
      photoStatus: image.status === 'rejected' ? 'error' : 'unavailable',
    });
  };
}

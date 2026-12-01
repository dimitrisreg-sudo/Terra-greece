import { acceptedTaxonomy, greekNames } from '../../../services/gbif-taxonomy.js';
import { createProfile } from './schema.js';
import { commonsPhotograph } from './commons-photographs.js';

import { curatedConservation, verifiedConservation } from './conservation.js';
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

function nonBlankText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validClaim(claim) {
  return claim?.verified === 'verified' && nonBlankText(claim.value) && nonBlankText(claim.source?.name)
    && typeof claim.source.url === 'string' && /^https:\/\/[^/\s]+/i.test(claim.source.url)
    && nonBlankText(claim.scope) && (nonBlankText(claim.version) || nonBlankText(claim.publicationDate))
    && nonBlankText(claim.limitations);
}

export function createProfileService({ taxonomy = acceptedTaxonomy, photographs = commonsPhotograph, references = scientificReferences, conservation = curatedConservation, literature } = {}) {
  return async function loadProfile(key, signal, synonym) {
    const identity = await taxonomy(Number(key), signal);
    signal.throwIfAborted();
    if (identity.key !== String(key)) throw new Error('Unexpected accepted species');
    const names = greekNames(key);
    const subject = { ...identity, commonName: names[0]?.value };
    const [image, protection, ...results] = await Promise.allSettled(
      [photographs, conservation, references, literature].map(async provider => provider?.(subject, signal)));
    signal.throwIfAborted();
    const contributions = Object.create(null);
    for (const result of results) {
      for (const [field, claims] of Object.entries(result.status === 'fulfilled' ? result.value ?? {} : {})) {
        if (!Array.isArray(claims)) continue;
        for (const claim of claims) {
          if (!validClaim(claim)) continue;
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
      names, contributions, protection: verifiedConservation(protection.value, subject), photo: approvedPhoto(image.value, subject),
      photoStatus: image.status === 'rejected' ? 'error' : 'unavailable',
    });
  };
}

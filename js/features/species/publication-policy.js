export const UNKNOWN_SENSITIVITY = 'Η προβολή θέσεων και καταμετρήσεων έχει περιοριστεί. Η ευαισθησία των θέσεων δεν έχει αξιολογηθεί για δημοσίευση.';
export const RESTRICTED_SENSITIVITY = 'Η χωρική προβολή και οι καταμετρήσεις έχουν περιοριστεί για την προστασία του είδους. Ο περιορισμός δεν δηλώνει απουσία.';
export const SUMMARY_RESTRICTION = 'Η τοπική σύνοψη καταγραφών έχει περιοριστεί μέχρι να διατεθούν ελεγμένα συγκεντρωτικά δεδομένα. Δεν εμφανίζεται εκτίμηση παρουσίας ή απουσίας.';

export function createPublicationPolicy(reviews = []) {
  const registry = new Map(reviews.map(review => [String(review.speciesKey), Object.freeze({ ...review })]));
  return function decide(speciesKey, release, now = Date.now()) {
    const review = registry.get(String(speciesKey));
    if (review?.sensitivity === 'restricted') return { mode: 'suppressed', reason: 'restricted' };
    // Only a fixed, reviewed aggregate release can authorize publication. Public occurrence
    // responses and arbitrary local, nationwide or temporal slices are not release sources.
    if (review?.sensitivity !== 'reviewed' || !release
      || release.source !== 'reviewed-aggregates' || !review.evidence
      || release.id !== review.releaseId || release.scope !== review.scope
      || !Number.isFinite(review.validUntil) || review.validUntil <= now
      || !Number.isSafeInteger(review.minCellCount) || review.minCellCount < 2
      || !Number.isFinite(review.cellDegrees) || review.cellDegrees < 0.1) {
      return { mode: 'suppressed', reason: 'unreviewed' };
    }
    return { mode: review.cellDegrees === 0.1 ? 'aggregated' : 'coarse', cellDegrees: review.cellDegrees, minCellCount: review.minCellCount };
  };
}

// No reviewed release or authoritative species restrictions have been imported.
export const publicationDecision = createPublicationPolicy();

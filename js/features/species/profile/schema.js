export const unavailable = 'Δεν υπάρχουν ακόμη διαθέσιμα τεκμηριωμένα δεδομένα.';
export const distributionRestriction = 'Η λεπτομερής χωρική απεικόνιση και οι χωρικές καταμετρήσεις δεν είναι διαθέσιμες. Ο περιορισμός δεν αποτελεί ένδειξη απουσίας του είδους.';

const labels = {
  Animalia: ['Ζώα', ['body', 'Χαρακτηριστικά σώματος'], ['diet', 'Διατροφή']],
  Plantae: ['Φυτά', ['leaves', 'Φύλλα και βλαστός'], ['flowering', 'Ανθοφορία ή αναπαραγωγή']],
  Fungi: ['Μύκητες', ['fruitingBody', 'Καρπόσωμα ή άλλες αναπαραγωγικές δομές'], ['substrate', 'Υπόστρωμα']],
};
const ranks = [['kingdom', 'Βασίλειο'], ['phylum', 'Φύλο'], ['class', 'Κλάση'],
  ['order', 'Τάξη'], ['family', 'Οικογένεια'], ['genus', 'Γένος']];

export function createProfile({ identity, taxonomySource, namesSource, contributions, photo }) {
  const group = Object.hasOwn(labels, identity.taxonomy.kingdom) ? labels[identity.taxonomy.kingdom] : undefined;
  const sections = [
    ['overview', 'Επισκόπηση', [['description', 'Επιστημονική περιγραφή']]],
    ['taxonomy', 'Ταξινομία', [...ranks, ['authorship', 'Πατρότητα επιστημονικού ονόματος']]],
    ['morphology', 'Μορφολογία', [group?.[1] ?? ['morphology', 'Μορφολογικά χαρακτηριστικά']]],
    ['biology', 'Βιολογία και οικολογία', [group?.[2] ?? ['biology', 'Βιολογικά χαρακτηριστικά'], ['habitat', 'Ενδιαίτημα']]],
    ['distribution', 'Κατανομή και προστασία', [['conservation', 'Καθεστώς διατήρησης']]],
    ['sources', 'Πηγές', []],
  ];
  const fields = sections.map(([id, title, definitions]) => ({
    id, title, fields: definitions.map(([key, label]) => {
      const value = id === 'taxonomy' ? identity.taxonomy[key] ?? (key === 'authorship' ? identity.authorship : undefined) : undefined;
      const claims = [...(contributions[key] ?? [])];
      if (value) claims.unshift({ value, source: taxonomySource, scope: 'Ταξινομική αναφορά χωρίς γεωγραφικό περιορισμό',
        verified: 'verified', limitations: 'Ταξινομική χρήση του GBIF Backbone.' });
      return { key, label, claims, status: claims.length ? 'available' : 'unavailable' };
    }),
  }));
  return {
    identity, group: group?.[0], photo, sections: fields,
    sources: [
      taxonomySource, ...(identity.commonName ? [namesSource] : []),
      ...fields.flatMap(section => section.fields.flatMap(field => field.claims.map(claim => claim.source))),
      ...(photo ? [photo.source] : []),
    ].filter((source, index, sources) => source && sources.findIndex(item => item?.url === source.url && item?.name === source.name) === index),
  };
}

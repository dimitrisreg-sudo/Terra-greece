export const unavailable = 'Δεν υπάρχουν ακόμη διαθέσιμα τεκμηριωμένα δεδομένα.';
export const distributionRestriction = 'Η λεπτομερής χωρική απεικόνιση και οι χωρικές καταμετρήσεις δεν είναι διαθέσιμες. Ο περιορισμός δεν αποτελεί ένδειξη απουσίας του είδους.';

const labels = {
  Animalia: ['Ζώα', [['body', 'Χαρακτηριστικά σώματος'], ['dimensions', 'Διαστάσεις και μάζα'],
    ['sexDifferences', 'Διαφορές φύλων']], [['diet', 'Διατροφή'], ['habitat', 'Ενδιαίτημα'],
    ['activity', 'Δραστηριότητα'], ['reproduction', 'Αναπαραγωγή'], ['ecologicalRole', 'Οικολογικός ρόλος']]],
  Plantae: ['Φυτά', [['growthForm', 'Μορφή ανάπτυξης'], ['leaves', 'Φύλλα και βλαστός'],
    ['flowers', 'Άνθη και αναπαραγωγικές δομές'], ['fruits', 'Καρποί και σπέρματα']],
    [['flowering', 'Ανθοφορία ή αναπαραγωγή'], ['habitat', 'Ενδιαίτημα'],
      ['requirements', 'Οικολογικές απαιτήσεις'], ['relationships', 'Οικολογικές σχέσεις']]],
  Fungi: ['Μύκητες', [['fruitingBody', 'Καρπόσωμα ή άλλες αναπαραγωγικές δομές'],
    ['hymenophore', 'Υμενοφόρο'], ['spores', 'Σπόρια']],
    [['substrate', 'Υπόστρωμα'], ['nutrition', 'Τρόπος θρέψης'], ['mycorrhiza', 'Οικολογικές σχέσεις'],
      ['fruitingSeason', 'Περίοδος καρποφορίας']]],
};
const ranks = [['kingdom', 'Βασίλειο'], ['phylum', 'Φύλο'], ['class', 'Κλάση'],
  ['order', 'Τάξη'], ['family', 'Οικογένεια'], ['genus', 'Γένος']];

export function createProfile({ identity, taxonomySource, names, contributions, protection = { assessments: [], legal: [] }, photo, photoStatus }) {
  const group = Object.hasOwn(labels, identity.taxonomy.kingdom) ? labels[identity.taxonomy.kingdom] : undefined;
  const sections = [
    ['overview', 'Επισκόπηση', [['description', 'Επιστημονική περιγραφή']]],
    ['taxonomy', 'Ταξινομία', [['acceptedName', 'Αποδεκτό επιστημονικό όνομα'], ['acceptedKey', 'Αποδεκτός κωδικός GBIF'],
      ...ranks, ['authorship', 'Πατρότητα επιστημονικού ονόματος'], ['synonym', 'Συνώνυμο της αναζήτησης']]],
    ['morphology', 'Μορφολογία', group?.[1] ?? [['morphology', 'Μορφολογικά χαρακτηριστικά']]],
    ['biology', 'Βιολογία και οικολογία', group?.[2] ?? [['biology', 'Βιολογικά χαρακτηριστικά'], ['habitat', 'Ενδιαίτημα']]],
    ['distribution', 'Κατανομή και προστασία', []],
    ['sources', 'Πηγές', []],
  ];
  const fields = sections.map(([id, title, definitions]) => ({
    id, title, fields: definitions.map(([key, label]) => {
      const value = id === 'taxonomy' ? identity.taxonomy[key] ?? ({ authorship: identity.authorship, acceptedName: identity.name, acceptedKey: identity.key }[key]) : undefined;
      const claims = [...(contributions[key] ?? [])];
      if (value) claims.unshift({ value, source: taxonomySource, scope: 'Ταξινομική αναφορά χωρίς γεωγραφικό περιορισμό',
        verified: 'verified', limitations: 'Ταξινομική χρήση του GBIF Backbone. Άλλες ταξινομικές αρχές ή εκδόσεις μπορεί να διαφέρουν.' });
      return { key, label, claims, status: claims.length ? 'available' : 'unavailable' };
    }),
  }));
  return {
    identity, group: group?.[0], names, photo, photoStatus, protection, sections: fields,
    sources: [
      taxonomySource, ...names.map(name => name.source),
      ...[...protection.assessments, ...protection.legal].map(record => record.source),
      ...fields.flatMap(section => section.fields.flatMap(field => field.claims.map(claim => claim.source))),
      ...(photo ? [photo.source] : []),
    ].filter((source, index, sources) => source && sources.findIndex(item => item?.url === source.url && item?.name === source.name) === index),
  };
}

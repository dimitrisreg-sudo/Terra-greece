const reviewedOn = '2026-12-01';
const iucn = { name: 'The IUCN Red List of Threatened Species', author: 'IUCN' };
const birdLife = {
  name: 'House Sparrow — Species Factsheet', author: 'BirdLife International',
  url: 'https://datazone.birdlife.org/species/factsheet/house-sparrow-passer-domesticus',
};
const birdsDirective = {
  name: 'Οδηγία 2009/147/ΕΚ περί της διατηρήσεως των αγρίων πτηνών',
  author: 'Ευρωπαϊκό Κοινοβούλιο και Συμβούλιο',
  url: 'https://eur-lex.europa.eu/legal-content/EL/TXT/?uri=CELEX:02009L0147-20190626',
};
const greekDecision = {
  name: 'ΚΥΑ Η.Π. 37338/1807/Ε.103/2010 · ΦΕΚ Β΄ 1495',
  author: 'Ελληνική Δημοκρατία',
  url: 'https://ypen.gov.gr/wp-content/uploads/2021/06/37338_1807_%CE%95103_2010-1495-%CE%92%CE%84.pdf',
};
const habitatsDirective = {
  name: 'Οδηγία 92/43/ΕΟΚ για τους φυσικούς οικοτόπους και την άγρια πανίδα και χλωρίδα',
  author: 'Συμβούλιο των Ευρωπαϊκών Κοινοτήτων',
  url: 'https://eur-lex.europa.eu/legal-content/ES/TXT/PDF/?uri=CELEX%3A01992L0043-20250714#page=23',
};

function assessment(scientificName, category, scope, applicability, year, version, source, limitations, id) {
  return { scientificName, category, scope, applicability, year, version, source, limitations, id,
    reviewedOn, verification: 'verified' };
}

const records = new Map([
  ['5231190', {
    name: 'Passer domesticus',
    assessments: [
      assessment('Passer domesticus', 'LC', 'global', 'Παγκόσμια', 2016, 'Τροποποιημένη έκδοση 2018 της έκδοσης 2017',
        { ...iucn, author: 'BirdLife International / IUCN', url: 'https://doi.org/10.2305/IUCN.UK.2017-1.RLTS.T103818789A129643357.en' },
        'Η αξιολόγηση έγινε το 2016. Δεν παρέχει εθνική κατάταξη για την Ελλάδα.', 'e.T103818789A129643357'),
      assessment('Passer domesticus', 'LC', 'europe', 'Ευρώπη, κατά την οριοθέτηση του BirdLife', 2021,
        'European Red List of Birds 2021', birdLife, 'Περιφερειακή εκτίμηση κινδύνου εξαφάνισης.', 'e.T103818789A199147773'),
      assessment('Passer domesticus', 'LC', 'europe', 'ΕΕ-27 και Ηνωμένο Βασίλειο', 2021,
        'European Red List of Birds 2021', birdLife, 'Χωριστή περιοχή αξιολόγησης από το σύνολο της Ευρώπης.'),
      assessment('Passer domesticus', 'LC', 'greece', 'Ελλάδα', 2023, 'Ελληνικός Κόκκινος Κατάλογος · αξιολόγηση 17.04.2023',
        { name: 'Ελληνικός Κόκκινος Κατάλογος · Passer domesticus', author: 'Δημήτρης Βαβύλης / ΟΦΥΠΕΚΑ',
          url: 'https://redlist.necca.gov.gr/en/assessment/?id=224416682' },
        'Εθνική εκτίμηση. Η πιθανότητα εξαφάνισης δεν υπολογίστηκε για το κριτήριο Ε.', '224416682'),
    ],
    legal: [
      {
        kind: 'general', jurisdiction: 'Ευρωπαϊκή Ένωση', provision: 'Άρθρα 1 και 5',
        effectiveOn: '2010-02-15', version: 'Ενοποιημένο κείμενο 26.06.2019',
        applicability: 'Πτηνά που ζουν εκ φύσεως σε άγρια κατάσταση στο ευρωπαϊκό έδαφος των κρατών μελών όπου εφαρμόζεται η Συνθήκη.',
        limitations: 'Γενικό καθεστώς προστασίας. Εφαρμόζονται οι επιφυλάξεις των άρθρων 7 και 9.',
        source: birdsDirective,
      },
      {
        kind: 'general', jurisdiction: 'Ελλάδα', provision: 'Άρθρα 1 παρ. 2 και 6 παρ. 1',
        effectiveOn: '2010-09-06', version: 'ΦΕΚ Β΄ 1495/2010, με τροποποίηση ΦΕΚ Β΄ 415/2012',
        applicability: 'Άγρια/φυσική ορνιθοπανίδα της ελληνικής επικράτειας.',
        limitations: 'Γενικά μέτρα προστασίας με τις επιφυλάξεις των άρθρων 7 και 9. Η τροποποίηση τεκμηριώνεται στον κατάλογο νομοθεσίας του ΥΠΕΝ.',
        source: greekDecision,
      },
    ],
  }],
  ['2878688', {
    name: 'Quercus robur',
    assessments: [
      assessment('Quercus robur', 'LC', 'global', 'Παγκόσμια', 2017, 'IUCN Red List 2017',
        { ...iucn, author: 'M. Barstow και S. Khela / IUCN', url: 'https://powo.science.kew.org/taxon/304293-2/general-information' },
        'Η παραπομπή Kew τεκμηριώνει την κατηγορία και οδηγεί στην αρχική καταχώριση IUCN. Η έκδοση 2017 διασταυρώθηκε με SANBI.', 'e.T63532A3126467'),
      assessment('Quercus robur', 'LC', 'europe', 'Ευρώπη, κατά την οριοθέτηση της έκθεσης', 2019, 'European Red List of Trees 2019',
        { name: 'European Red List of Trees', author: 'Rivers κ.ά. / IUCN', url: 'https://iucn.org/resources/publication/european-red-list-trees' },
        'Παράρτημα 1. Η εγγραφή αφορά την ευρωπαϊκή στήλη, χωρίς συμπέρασμα για την Ελλάδα.'),
    ],
    legal: [{
      kind: 'habitat', jurisdiction: 'Ευρωπαϊκή Ένωση', provision: 'Άρθρα 3–4',
      annex: 'Παράρτημα I · τύπος οικοτόπου 91F0', effectiveOn: '1992-06-10',
      version: 'Ενοποιημένο κείμενο 14.07.2025',
      applicability: 'Μικτά παραποτάμια δάση του τύπου 91F0. Το Quercus robur κατονομάζεται στην περιγραφή του τύπου.',
      limitations: 'Η καταχώριση αφορά τον τύπο οικοτόπου. Η παρουσία ενός δέντρου δεν τεκμηριώνει τον τύπο, τον χαρακτηρισμό μιας θέσης ή ειδική προστασία του είδους.',
      source: habitatsDirective,
    }],
  }],
  ['5954958', {
    name: 'Boletus edulis',
    assessments: [assessment('Boletus edulis', 'LC', 'global', 'Παγκόσμια', 2019, 'IUCN 2019-3 · διορθωμένη έκδοση 2022',
      { ...iucn, author: 'A. Dahlberg / IUCN', url: 'https://doi.org/10.2305/IUCN.UK.2019-3.RLTS.T122090234A222968388.en' },
      'Η πηγή επισημαίνει αβεβαιότητα για την ταξινομική αντιστοίχιση των αμερικανικών πληθυσμών.', 'e.T122090234A222968388')],
    legal: [],
  }],
]);

export function curatedConservation(identity, signal) {
  signal.throwIfAborted();
  const entry = records.get(identity.key);
  if (entry?.name !== identity.name) return undefined;
  return { assessments: entry.assessments.map(record => ({ ...record, acceptedKey: identity.key })),
    legal: entry.legal.map(record => ({
      ...record, acceptedKey: identity.key, scientificName: entry.name, status: 'in-force', verification: 'verified', reviewedOn,
    })) };
}

const categories = new Set(['EX', 'EW', 'RE', 'CR', 'EN', 'VU', 'NT', 'LC', 'DD', 'NE', 'NA']);
const scopes = new Set(['global', 'europe', 'greece', 'other']);
const legalKinds = new Set(['general', 'listing', 'habitat']);
const text = value => typeof value === 'string' && value.trim().length > 0;
const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

function sourceUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export function verifiedConservation(value, identity, today = new Date().toISOString().slice(0, 10)) {
  const valid = record => record?.verification === 'verified' && record.acceptedKey === identity.key && record.scientificName === identity.name
    && text(record.source?.name) && text(record.source?.author) && sourceUrl(record.source?.url)
    && text(record.version) && date(record.reviewedOn) && record.reviewedOn <= today
    && text(record.applicability) && text(record.limitations);
  return {
    assessments: Array.isArray(value?.assessments) ? value.assessments.filter(record => valid(record)
      && categories.has(record.category) && scopes.has(record.scope)
      && Number.isInteger(record.year) && record.year > 0 && record.year <= Number(today.slice(0, 4))) : [],
    legal: Array.isArray(value?.legal) ? value.legal.filter(record => valid(record)
      && legalKinds.has(record.kind) && text(record.jurisdiction) && text(record.provision)
      && (record.kind === 'general' || text(record.annex)) && record.status === 'in-force'
      && date(record.effectiveOn) && record.effectiveOn <= record.reviewedOn
      && (record.expiresOn === undefined || (date(record.expiresOn) && record.expiresOn >= today))) : [],
  };
}

// Names and keys are accepted GBIF Backbone taxa. The categories below are a separate classification.
export const GBIF_TAXA = Object.freeze({
  Animalia: 1, Plantae: 6, Fungi: 5,
  Aves: 212, Accipitriformes: 7191147, Falconiformes: 7191407, Strigiformes: 1450,
  Anseriformes: 1108, Gaviiformes: 7192754, Podicipediformes: 7191588, Pelecaniformes: 7190953,
  Suliformes: 7192775, Ciconiiformes: 839, Phoenicopteriformes: 7191426, Procellariiformes: 7192755,
  Scolopacidae: 5282, Charadriidae: 2480210, Recurvirostridae: 4287244, Haematopodidae: 4287243,
  Laridae: 9316, Pandionidae: 4408414, Passeriformes: 729,
  Mammalia: 359, Carnivora: 732, Artiodactyla: 731, Perissodactyla: 795, Rodentia: 1459, Chiroptera: 734,
  Squamata: 11592253, Testudines: 11418114, Crocodylia: 11493978, Sphenodontia: 11569602,
  Colubridae: 6172, Natricidae: 5789707, Viperidae: 5024, Psammophiidae: 5789716,
  Typhlopidae: 5021, Boidae: 2464897, Erycidae: 4819808, Elapidae: 9455,
  Lacertidae: 5201, Gekkonidae: 5666, Phyllodactylidae: 5789853, Sphaerodactylidae: 5789478,
  Agamidae: 9199, Scincidae: 9115, Anguidae: 9198, Chamaeleonidae: 9453, Varanidae: 5023,
  Amphibia: 131, Insecta: 216, Chordata: 44,
  Elasmobranchii: 121, Holocephali: 120, Myxini: 119, Petromyzonti: 11881065,
  Salmoniformes: 1313, Acipenseriformes: 1103, Anguilliformes: 495, Cypriniformes: 1153,
  Perciformes: 587, Clupeiformes: 538, Pleuronectiformes: 588, Mugiliformes: 1067,
  Gadiformes: 549, Siluriformes: 708, Atheriniformes: 496, Cyprinodontiformes: 547,
  Tetraodontiformes: 772, Syngnathiformes: 773, Beloniformes: 498, Scorpaeniformes: 590,
  Pinopsida: 194, Polypodiopsida: 7228684, Equisetales: 954,
  Bryophyta: 35, Marchantiophyta: 9, Anthocerotophyta: 13, Ascomycota: 95,
});

// Exclude all three non-vascular land-plant divisions from the flora catalogue.
export const excludedBryophyteTaxonKeys = Object.freeze([GBIF_TAXA.Bryophyta, GBIF_TAXA.Marchantiophyta, GBIF_TAXA.Anthocerotophyta]);

const diurnalRaptors = ['Accipitriformes', 'Falconiformes'];
const waterBirds = ['Anseriformes', 'Gaviiformes', 'Podicipediformes', 'Pelecaniformes', 'Suliformes',
  'Ciconiiformes', 'Phoenicopteriformes', 'Procellariiformes', 'Scolopacidae', 'Charadriidae',
  'Recurvirostridae', 'Haematopodidae', 'Laridae', 'Pandionidae'];
const ungulates = ['Artiodactyla', 'Perissodactyla'];
const snakes = ['Colubridae', 'Natricidae', 'Viperidae', 'Psammophiidae', 'Typhlopidae', 'Boidae', 'Erycidae', 'Elapidae'];
const lizards = ['Lacertidae', 'Gekkonidae', 'Phyllodactylidae', 'Sphaerodactylidae', 'Agamidae',
  'Scincidae', 'Anguidae', 'Chamaeleonidae', 'Varanidae'];
const fish = ['Elasmobranchii', 'Holocephali', 'Myxini', 'Petromyzonti', 'Salmoniformes', 'Acipenseriformes',
  'Anguilliformes', 'Cypriniformes', 'Perciformes', 'Clupeiformes', 'Pleuronectiformes', 'Mugiliformes',
  'Gadiformes', 'Siluriformes', 'Atheriniformes', 'Cyprinodontiformes', 'Tetraodontiformes', 'Syngnathiformes',
  'Beloniformes', 'Scorpaeniformes'];

function mapped(id, label, include, { exclude = [], note, children, selectLabel } = {}) {
  return {
    id, label, selectLabel, children, note, coverage: note ? 'partial' : 'supported',
    query: {
      taxonKeys: include.map(name => GBIF_TAXA[name]),
      excludedTaxonKeys: exclude.map(name => GBIF_TAXA[name]),
    },
  };
}

function kingdom(id, label, selectLabel, taxon, children, excludedTaxonKeys = []) {
  return {
    id, label, selectLabel, children, coverage: 'supported',
    query: { taxonKey: String(GBIF_TAXA[taxon]), ...(excludedTaxonKeys.length ? { excludedTaxonKeys } : {}) },
  };
}

function awaiting(id, label, note) {
  return { id, label, note, coverage: 'awaiting' };
}

function growthForm(id, label) {
  return {
    id, label, coverage: 'partial',
    note: 'Μόνο είδη με καταγεγραμμένη μορφή ανάπτυξης στο WCVP.',
    query: { taxonKey: '6', form: id, excludedTaxonKeys: excludedBryophyteTaxonKeys },
  };
}

export const SPECIES_CATEGORIES = [
  kingdom('fauna', 'Πανίδα', 'Όλη η πανίδα', 'Animalia', [
    mapped('birds', 'Πτηνά', ['Aves'], { selectLabel: 'Όλα τα πτηνά', children: [
      mapped('diurnal-raptors', 'Ημερόβια αρπακτικά', diurnalRaptors, {
        note: 'Καλύπτονται οι τάξεις Accipitriformes και Falconiformes. Η ημερήσια δραστηριότητα δεν ελέγχεται ανά είδος.',
      }),
      mapped('nocturnal-raptors', 'Νυκτόβια αρπακτικά', ['Strigiformes'], {
        note: 'Καλύπτονται οι γλαυκόμορφοι. Η νυκτερινή δραστηριότητα δεν ελέγχεται ανά είδος.',
      }),
      mapped('waterbirds', 'Υδρόβια και παρυδάτια', waterBirds, {
        note: 'Επιλεγμένες τάξεις και οικογένειες. Ο ψαραετός ανήκει επίσης στα ημερόβια αρπακτικά.',
      }),
      mapped('passerines', 'Στρουθιόμορφα', ['Passeriformes']),
      mapped('other-birds', 'Λοιπά πτηνά', ['Aves'], {
        exclude: [...diurnalRaptors, 'Strigiformes', ...waterBirds, 'Passeriformes'],
        note: 'Εξαιρούνται οι ταξινομικές ομάδες των άλλων επιλογών. Η οικολογική κάλυψη των εξαιρέσεων είναι μερική.',
      }),
    ] }),
    mapped('mammals', 'Θηλαστικά', ['Mammalia'], { selectLabel: 'Όλα τα θηλαστικά', children: [
      mapped('carnivorans', 'Σαρκοφάγα', ['Carnivora']),
      mapped('ungulates', 'Οπληφόρα', ungulates, {
        note: 'Καλύπτονται οι τάξεις Artiodactyla και Perissodactyla του GBIF. Τα κητώδη κατατάσσονται χωριστά.',
      }),
      mapped('rodents', 'Τρωκτικά', ['Rodentia']),
      mapped('bats', 'Χειρόπτερα', ['Chiroptera']),
      mapped('other-mammals', 'Λοιπά θηλαστικά', ['Mammalia'], {
        exclude: ['Carnivora', ...ungulates, 'Rodentia', 'Chiroptera'],
      }),
    ] }),
    mapped('reptiles', 'Ερπετά', ['Squamata', 'Testudines', 'Crocodylia', 'Sphenodontia', ...snakes],
      { selectLabel: 'Όλα τα ερπετά', note: 'Ένωση επαληθευμένων κλάδων. Ορισμένες οικογένειες φιδιών συνδέονται απευθείας με τα Χορδωτά στο GBIF.', children: [
        mapped('snakes', 'Φίδια', snakes, { note: 'Επιλεγμένες επαληθευμένες οικογένειες φιδιών.' }),
        mapped('lizards', 'Σαύρες', lizards, { note: 'Επιλεγμένες οικογένειες σαυρών. Οι αμφίσβαινες μένουν εκτός.' }),
        mapped('turtles', 'Χελώνες', ['Testudines']),
      ] }),
    mapped('amphibians', 'Αμφίβια', ['Amphibia']),
    mapped('insects', 'Έντομα', ['Insecta']),
    mapped('fish', 'Ιχθύες', fish, {
      note: 'Επιλεγμένες κλάσεις και τάξεις ιχθύων. Ορισμένες ομάδες δεν έχουν κοινό αποδεκτό γονέα στο GBIF.',
    }),
    mapped('other-invertebrates', 'Λοιπά ασπόνδυλα', ['Animalia'], {
      exclude: ['Insecta', 'Chordata'],
      note: 'Καλύπτονται ζώα εκτός εντόμων και Χορδωτών. Εξαιρούνται και τα ασπόνδυλα Χορδωτά.',
    }),
  ]),
  kingdom('flora', 'Χλωρίδα', 'Όλη η χλωρίδα', 'Plantae', [
    mapped('conifers', 'Κωνοφόρα', ['Pinopsida']),
    growthForm('broadleaf-trees', 'Πλατύφυλλα δέντρα'),
    growthForm('shrubs', 'Θάμνοι'),
    growthForm('herbs', 'Ποώδη φυτά'),
    mapped('ferns', 'Φτέρες', ['Polypodiopsida'], {
      exclude: ['Equisetales'], note: 'Χρησιμοποιείται η κλάση Polypodiopsida, με εξαίρεση τα ιππουριδοειδή (Equisetales).',
    }),
  ], excludedBryophyteTaxonKeys),
  kingdom('fungi', 'Μύκητες', 'Όλοι οι μύκητες', 'Fungi', [
    awaiting('gilled-fungi', 'Ελασματοφόροι', 'Απαιτείται τεκμηρίωση της μορφής του καρποσώματος ανά είδος.'),
    awaiting('boletes', 'Βωλίτες', 'Η τάξη Boletales περιλαμβάνει διαφορετικές μορφές καρποσωμάτων.'),
    awaiting('polypores', 'Πολύποροι', 'Η μορφή πολύπορου απαντά σε πολλούς ταξινομικούς κλάδους.'),
    mapped('ascomycetes', 'Ασκομύκητες', ['Ascomycota']),
    awaiting('other-fungi', 'Λοιποί μύκητες', 'Εκκρεμεί ο ορισμός των ομάδων που θα εξαιρεθούν.'),
  ]),
];

export function kingdomCategory(taxonKey) {
  return SPECIES_CATEGORIES.find(category => category.query.taxonKey === String(taxonKey)) ?? SPECIES_CATEGORIES[0];
}

const groupsByCategory = new Map();
for (const root of SPECIES_CATEGORIES) {
  function collect(category) {
    groupsByCategory.set(category.id, root.id);
    category.children?.forEach(collect);
  }
  collect(root);
}

export function catalogueGroup(category) {
  return groupsByCategory.get(category.id);
}

const photographs = new Map([
  [5231190, ['Passer domesticus', 'Passer_domesticus_male_(4).jpg', 'f/f5', 330, 220,
    'Tony Alter', 'by/2.0', 'CC BY 2.0', 'Φωτογραφία αρσενικού Passer domesticus']],
  [2878688, ['Quercus robur', 'Quercus_robur.jpg', 'a/af', 500, 676,
    'MPF', 'by-sa/3.0', 'CC BY-SA 3.0', 'Φύλλα και βελανίδια του Quercus robur']],
  [5954958, ['Boletus edulis', 'Boletus_edulis_(2).jpg', '9/98', 500, 584,
    'Dezidor', 'by/3.0', 'CC BY 3.0', 'Φωτογραφία του Boletus edulis']],
]);

export function commonsPhotograph(subject, signal) {
  signal?.throwIfAborted();
  const row = photographs.get(Number(subject.key));
  if (!row || row[0] !== subject.name) return undefined;
  const [scientificName, file, directory, width, height, creator, licensePath, license, alt] = row;
  const encoded = encodeURIComponent(file).replace(/[()]/g, char => char === '(' ? '%28' : '%29');
  return {
    speciesKey: String(subject.key), scientificName, verified: 'verified', reviewStatus: 'approved', creator, license, alt, width, height,
    imageUrl: `https://upload.wikimedia.org/wikipedia/commons/${directory}/${encoded}`,
    matchingEvidence: 'Ελεγμένο αρχείο Wikimedia Commons και ακριβής αποδεκτή ταυτότητα GBIF',
    url: `https://thumb.wikimedia.org/wikipedia/commons/thumb/${directory}/${encoded}/${width}px-${encoded}`,
    licenseUrl: 'https://creativecommons.org/licenses/' + licensePath + '/',
    source: { name: 'Wikimedia Commons · ' + file.replaceAll('_', ' '),
      url: 'https://commons.wikimedia.org/wiki/File:' + encoded },
    version: 'Έλεγχος αρχείου 30.11.2026',
  };
}

// The colors/patterns follow the original printed 1978 legend.
const vegetationLegend = [
  ['#cf573c','Θερμομεσογειακές διαπλάσεις (ελιά – χαρουπιά)'],
  ['#ffec35','Μεσομεσογειακή διάπλαση αριάς'],
  ['repeating-linear-gradient(45deg,#ddeb70 0 2px,#7b961f 2px 3px)','Υπομεσογειακή διάπλαση οστρυάς – γάβρου'],
  ['#87c943','Θερμόφιλα φυλλοβόλα δρυοδάση'],
  ['repeating-linear-gradient(0deg,#f3fafb 0 3px,#b5d7de 3px 4px)','Ορεινή διάπλαση κεφαλληνιακής ελάτης'],
  ['repeating-linear-gradient(90deg,#50ae3c 0 3px,#2d772d 3px 4px)','Ορεινή διάπλαση κυπαρίσσου'],
  ['#269bc6','Ορεινή διάπλαση οξιάς – υβριδογενούς ελάτης'],
  ['repeating-linear-gradient(45deg,#258dc6 0 3px,#1b3444 3px 4px)','Ορεινή διάπλαση μαύρης πεύκης'],
  ['repeating-linear-gradient(0deg,#1590ab 0 2px,#174b64 2px 3px)','Δασική πεύκη – ερυθρελάτη'],
  ['#913c36','Αζωνικές παρόχθιες διαπλάσεις'],
];
export function createVegetationLegendControl(leaflet) {
  const control = leaflet.control({ position: 'topright' });
  control.onAdd = () => {
    const details = document.createElement('details');
    details.className = 'vegetation-map-legend';
    details.open = true;
    const heading = document.createElement('summary');
    heading.textContent = 'Υπόμνημα βλάστησης';
    const body = document.createElement('div');
    body.className = 'vegetation-legend-content';
    const info = document.createElement('small');
    info.textContent = 'Μαυρομμάτης (1978) · 1:1.000.000';
    body.append(info);
    const list = document.createElement('ul');
    for (const [color, label] of vegetationLegend) {
      const row = document.createElement('li');
      const chip = document.createElement('span');
      chip.className = 'vegetation-swatch';
      chip.style.background = color;
      chip.setAttribute('aria-hidden', 'true');
      row.append(chip, document.createTextNode(label));
      list.append(row);
    }
    body.append(list);
    details.append(heading, body);
    leaflet.DomEvent.disableClickPropagation(details);
    leaflet.DomEvent.disableScrollPropagation(details);
    leaflet.DomEvent.on(details, 'keydown', leaflet.DomEvent.stopPropagation);
    return details;
  };
  return control;
}

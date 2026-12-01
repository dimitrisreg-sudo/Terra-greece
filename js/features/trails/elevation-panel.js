import { ELEVATION_SOURCE } from '../location/fields.js';
import { analyzeTrailGeometry, planTrailSamples } from './trail-geometry.js';
import { createTrailElevationRequest } from './trail-elevation.js';

const number = new Intl.NumberFormat('el-GR', { maximumFractionDigits: 1 });
const unavailable = 'Μη διαθέσιμο';
const meters = value => value === undefined ? unavailable : number.format(Math.round(value)) + ' m';
const lengthLabel = value => value === undefined ? unavailable
  : value < 1000 ? meters(value) : number.format(value / 1000) + ' km';

function node(tag, value) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  return element;
}

function svg(tag, attributes) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function profileChart(result, length) {
  const figure = node('figure');
  const present = result.segments.flat().map(point => point.elevation).filter(Number.isFinite);
  const low = Math.min(...present);
  const high = Math.max(...present);
  const span = Math.max(1, high - low);
  const chart = svg('svg', { viewBox: '0 0 320 110', role: 'img', 'aria-label': 'Διάγραμμα δειγματοληψίας υψομέτρου' });
  const x = point => 4 + point.distance / length * 312;
  const y = point => high === low ? 55 : 104 - (point.elevation - low) / span * 98;
  for (const [index, segment] of result.segments.entries()) {
    if (index) {
      const split = x(segment[0]);
      chart.append(svg('line', { x1: split, y1: 2, x2: split, y2: 108, stroke: '#66594b', 'stroke-dasharray': '3 3' }));
    }
    let path = '';
    let connected = false;
    for (const point of segment) {
      if (point.elevation === undefined) {
        connected = false;
        continue;
      }
      path += `${connected ? 'L' : 'M'}${x(point)} ${y(point)} `;
      chart.append(svg('circle', { cx: x(point), cy: y(point), r: 2, fill: '#344c3d' }));
      connected = true;
    }
    if (path) chart.append(svg('path', { d: path, fill: 'none', stroke: '#344c3d', 'stroke-width': 2 }));
  }
  figure.append(node('figcaption', 'Υψόμετρο (m) ως προς την αθροιστική οριζόντια απόσταση. Κενά: δείγματα που λείπουν. Διακεκομμένες κατακόρυφες γραμμές: όρια τμημάτων.'),
    node('p', `Κλίμακα δείγματος: ${meters(low)} έως ${meters(high)}`), chart,
    node('p', `Οριζόντια απόσταση: 0 m έως ${lengthLabel(length)}`));
  return figure;
}

function sampleTable(segments) {
  const details = node('details');
  const table = node('table');
  const head = node('tr');
  for (const label of ['Τμήμα', 'Απόσταση (m)', 'Υψόμετρο (m)']) {
    const cell = node('th', label);
    cell.scope = 'col';
    head.append(cell);
  }
  table.createTHead().append(head);
  const rows = table.createTBody();
  for (const [index, segment] of segments.entries()) {
    for (const point of segment) {
      const row = node('tr');
      for (const value of [index + 1, number.format(Math.round(point.distance)),
        point.elevation === undefined ? unavailable : number.format(Math.round(point.elevation))]) row.append(node('td', String(value)));
      rows.append(row);
    }
  }
  details.append(node('summary', 'Αριθμητικά δείγματα υψομέτρου'), table);
  return details;
}

export function renderTrailElevation(container, trail, load, {
  geometry = analyzeTrailGeometry(trail),
  lengthPrefix = trail.route ? 'Άθροισμα διαθέσιμων τμημάτων μελών: ' : 'Οριζόντιο μήκος χαρτογραφημένης γεωμετρίας: ',
  requestNotice,
} = {}) {
  const plan = planTrailSamples(geometry);
  const panel = node('section');
  panel.className = 'trail-elevation';
  panel.setAttribute('aria-label', 'Μήκος και υψόμετρο');
  const button = node('button', 'Υπολογισμός υψομετρικού προφίλ');
  button.type = 'button';
  button.className = 'action';
  button.disabled = !plan;
  const status = node('p', plan ? 'Το υψόμετρο υπολογίζεται κατόπιν επιλογής.' : 'Η γεωμετρία δεν επιτρέπει δειγματοληψία εντός των ορίων.');
  status.setAttribute('role', 'status');
  const metrics = node('dl');
  const cells = ['Εύρος δειγμάτων', 'Συνολική ανάβαση', 'Συνολική κατάβαση'].map(label => {
    const cell = node('dd', unavailable);
    metrics.append(node('dt', label), cell);
    return cell;
  });
  const output = node('div');
  const hint = node('p');
  const source = node('a', ELEVATION_SOURCE.label + ' (περ. 90 m)');
  source.href = ELEVATION_SOURCE.url;
  hint.append(source, ' · Εκτιμήσεις εδάφους, όχι μετρήσεις στο μονοπάτι. Μικρές υψομετρικές μεταβολές μπορεί να εξομαλύνονται.');
  panel.append(node('h4', 'Μήκος και υψόμετρο'),
    node('p', lengthPrefix + lengthLabel(geometry.length)));
  if (requestNotice) panel.append(node('p', requestNotice));
  if (geometry.incomplete) panel.append(node('p', 'Η γεωμετρία είναι τμηματική ή μη επαληθευμένη ως συνεχής. Η προβολή δεν τεκμηριώνει πλήρη διέλευση.'));
  if (geometry.duplicates) panel.append(node('p', 'Επαναλαμβανόμενες ακμές αφαιρέθηκαν από το άθροισμα μήκους.'));
  panel.append(button, status, metrics, output, hint, node('small', ELEVATION_SOURCE.citation));
  container.append(panel);
  const request = createTrailElevationRequest(load, ({ status: state, result, retryAfter }) => {
    button.disabled = state === 'loading';
    output.replaceChildren();
    cells[0].textContent = result?.minimum === undefined ? unavailable : `${meters(result.minimum)} – ${meters(result.maximum)}`;
    cells[1].textContent = meters(result?.ascent);
    cells[2].textContent = meters(result?.descent);
    if (state === 'loading') status.textContent = 'Λήψη δειγμάτων υψομέτρου…';
    else if (state === 'error') status.textContent = retryAfter
      ? `Ο πάροχος περιορίζει τα αιτήματα. Νέα προσπάθεια σε περίπου ${retryAfter} δευτ.`
      : 'Τα υψόμετρα δεν ήταν διαθέσιμα. Το μήκος παραμένει διαθέσιμο.';
    else {
      status.textContent = `${result.validCount} από ${result.expected} έγκυρα δείγματα. `
        + (result.minimum === undefined ? 'Ανεπαρκή δεδομένα για εκτίμηση εύρους.' : '');
      if (result.validCount) output.append(profileChart(result, geometry.length));
      output.append(sampleTable(result.segments));
    }
  });
  button.onclick = () => request.start(plan, !trail.route && !geometry.incomplete && !geometry.duplicates);
  return request.cancel;
}

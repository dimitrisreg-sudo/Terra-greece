import { layerGroups } from '../map/layer-registry.js';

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
function createVegetationLegend() {
  const details=document.createElement('details');
  details.className='vegetation-legend';
  const heading=document.createElement('summary');heading.textContent='Υπόμνημα βλάστησης';details.append(heading);
  const info=document.createElement('small');info.className='muted';
  info.textContent='Ιστορικός χάρτης 1978 · 1:1.000.000. Ενδεικτικά όρια, όχι σημερινή καταγραφή βλάστησης.';
  details.append(info);
  const list=document.createElement('ul');
  for(const [color,label] of vegetationLegend){
    const li=document.createElement('li'),chip=document.createElement('span');
    chip.className='vegetation-swatch';chip.style.background=color;chip.setAttribute('aria-hidden','true');
    li.append(chip,document.createTextNode(label));list.append(li);
  }
  details.append(list);
  return details;
}

const statusText = {
  idle: 'Αναμονή δεδομένων', loading: 'Φόρτωση…', ready: 'Διαθέσιμο',
  error: 'Αποτυχία φόρτωσης μέρους ή όλου του επιπέδου',
  paused: 'Αναστολή στην ιδιωτική προβολή',
};

export function renderLayerManager(content, registry, { renderGis, privateView, basemapsOnly = false }) {
  const panel = document.createElement('section');
  panel.className = 'layer-manager';
  content.append(panel);
  const privacy = document.createElement('p');
  privacy.className = 'muted';
  privacy.textContent = 'Ιδιωτική προβολή · τα υπόβαθρα έχουν ανασταλεί.';
  panel.append(privacy);
  const groups = new Map();
  for (const [key, title] of Object.entries(layerGroups)) {
    if (key === 'personal' || (basemapsOnly && key !== 'basemaps')) continue;
    const field = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = title;
    field.append(legend);
    panel.append(field);
    groups.set(key, field);
  }
  const rows = new Map();
  function createRow(entry) {
    const row = document.createElement('div');
    let input;
    if (entry.set) {
      const label = document.createElement('label');
      label.className = 'option';
      input = document.createElement('input');
      input.id = entry.id;
      input.type = entry.kind === 'radio' ? 'radio' : 'checkbox';
      if (entry.kind === 'radio') { input.name = 'base'; input.value = entry.value; }
      input.onchange = () => entry.set(input.checked);
      label.append(input, document.createTextNode(entry.label));
      row.append(label);
    } else {
      const title = document.createElement('p');
      title.textContent = entry.label;
      row.append(title);
    }
    const status = document.createElement('small');
    status.id = entry.id + '-layer-status';
    status.className = 'muted';
    status.setAttribute('role', 'status');
    row.append(status);
    const details=entry.id==='base-vegetation' ? createVegetationLegend() : undefined;
    if(details)row.append(details);
    input?.setAttribute('aria-describedby', status.id);
    groups.get(entry.group).append(row);
    const item = { input, status, details };
    rows.set(entry.id, item);
    return item;
  }
  function update() {
    privacy.hidden = !privateView();
    for (const entry of registry.entries()) {
      if (!groups.has(entry.group) || entry.kind === 'gis') continue;
      const { input, status, details } = rows.get(entry.id) ?? createRow(entry);
      const { checked, status: state } = entry.read();
      if (input) input.checked = Boolean(checked);
      if(details)details.hidden=!checked;
      const text = statusText[state] ?? state ?? '';
      if (status.textContent !== text) status.textContent = text;
      status.hidden = !text;
    }
  }
  const unsubscribe = registry.subscribe(update);
  const personal = groups.get('personal');
  const disposeGis = personal ? renderGis?.(personal) : undefined;
  return () => { unsubscribe(); disposeGis?.(); };
}


import { layerGroups } from '../map/layer-registry.js';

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
    input?.setAttribute('aria-describedby', status.id);
    groups.get(entry.group).append(row);
    const item = { input, status };
    rows.set(entry.id, item);
    return item;
  }
  function update() {
    privacy.hidden = !privateView();
    for (const entry of registry.entries()) {
      if (!groups.has(entry.group) || entry.kind === 'gis') continue;
      const { input, status } = rows.get(entry.id) ?? createRow(entry);
      const { checked, status: state } = entry.read();
      if (input) input.checked = Boolean(checked);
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


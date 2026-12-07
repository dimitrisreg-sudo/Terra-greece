import { checkGpxFile, parseGpx, serializeGpx } from './gpx.js';
import { formatRouteLength, renderRouteAnalysis } from './route-analysis.js';
import { decimal } from './route-model.js';

function setOptions(select, values) {
  select.replaceChildren(...values.map((label, index) => new Option(label, index)));
}

function download(model) {
  const blob = new Blob([serializeGpx(model)], { type: 'application/gpx+xml' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  const name = model.groups[0].name.replace(/[^\p{L}\p{N}_ -]/gu, '_').trim();
  a.download = (name || 'terra-greece-route') + '.gpx';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
}

export function renderRoutePanel(content, editor, layer, loadElevation) {
  const panel = document.createElement('section');
  panel.className = 'route-planner';
  panel.setAttribute('aria-label', 'Σχεδιασμός διαδρομής');
  panel.innerHTML = `
    <h3>Σχεδιασμός διαδρομής</h3>
    <p class="notice">Χειροκίνητη χάραξη — οι συνδέσεις μεταξύ σημείων δεν ακολουθούν απαραίτητα υπαρκτά μονοπάτια.</p>
    <p>Το σχέδιο διατηρείται όσο παραμένει ανοιχτή η σελίδα. Αποθήκευσέ το με λήψη GPX πριν την ανανέωση ή το κλείσιμο.</p>
    <label class="option"><input id="routeVisible" type="checkbox"> Εμφάνιση σχεδίου στον χάρτη</label>
    <label class="field" id="routeGroupField">Ίχνος ή διαδρομή<select id="routeGroup"></select></label>
    <label class="field">Όνομα διαδρομής <input id="routeName" type="text" maxlength="120"></label>
    <p id="routeSummary"></p>
    <p id="routeImportedHint" hidden>Για νέα χειροκίνητη χάραξη, αποθήκευσε το εισαγμένο σχέδιο και επίλεξε «Εκκαθάριση σχεδίου».</p>
    <div class="route-controls">
      <button class="action" type="button" id="routeAddMap" aria-pressed="false">Προσθήκη από τον χάρτη</button>
      <button class="action" type="button" id="routeMoveMap" aria-pressed="false">Μετακίνηση στον χάρτη</button>
      <button class="action" type="button" id="routeDone">Τέλος επεξεργασίας χάρτη</button>
    </div>
    <p id="routeMode" class="muted" role="status"></p>
    <fieldset>
      <legend>Σημεία διαδρομής</legend>
      <label class="field">Τμήμα<select id="routeSegment"></select></label>
      <label class="field">Αριθμός σημείου<input id="routePoint" type="number" min="1" step="1"></label>
      <div class="route-controls">
        <button class="action" type="button" id="routePrevious" aria-label="Προηγούμενο σημείο">Προηγούμενο</button>
        <button class="action" type="button" id="routeNext" aria-label="Επόμενο σημείο">Επόμενο</button>
      </div>
      <label class="field">Γεωγραφικό πλάτος<input id="routeLat" inputmode="decimal" autocomplete="off"></label>
      <label class="field">Γεωγραφικό μήκος<input id="routeLon" inputmode="decimal" autocomplete="off"></label>
      <p class="muted" id="routeRecorded" hidden></p>
      <div class="route-controls">
        <button class="action" type="button" id="routeAddCoordinates">Προσθήκη συντεταγμένων</button>
        <button class="action" type="button" id="routeApply">Ενημέρωση σημείου</button>
        <button class="action" type="button" id="routeRemove">Αφαίρεση σημείου</button>
      </div>
    </fieldset>
    <div class="route-controls">
      <button class="action" type="button" id="routeUndo">Αναίρεση</button>
      <button class="action" type="button" id="routeClear">Εκκαθάριση σχεδίου</button>
    </div>
    <label class="field">Εισαγωγή τοπικού GPX 1.1<input id="routeImport" type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml"></label>
    <button class="action" type="button" id="routeCancelImport" hidden>Ακύρωση εισαγωγής</button>
    <button class="action" type="button" id="routeExport">Λήψη GPX</button>
    <p class="muted" id="routeStatus" role="status"></p>
    <div id="routeAnalysis"></div>`;
  content.append(panel);
  const find = id => panel.querySelector('#' + id);
  const status = find('routeStatus');
  const lat = find('routeLat');
  const lon = find('routeLon');
  const visible = find('routeVisible');
  const name = find('routeName');
  const pointNumber = find('routePoint');
  const segmentSelect = find('routeSegment');
  const groupSelect = find('routeGroup');
  const file = find('routeImport');
  const cancelImport = find('routeCancelImport');
  const analysis = find('routeAnalysis');
  let activeImport;
  let previousState;
  let cancelAnalysis;
  function notify(message) { status.textContent = message; }
  function edit(operation, message) {
    try {
      operation();
      notify(message);
    } catch (error) { notify(error.message); }
  }
  const readPosition = () => ({
    lat: decimal(lat.value.replace(',', '.')),
    lon: decimal(lon.value.replace(',', '.')),
  });
  const selectCurrent = delta => {
    const { group, segment, point } = editor.state();
    editor.select(group, segment, Math.max(0, point + delta));
  };
  name.onchange = () => edit(() => editor.rename(name.value), 'Το όνομα ενημερώθηκε.');
  visible.checked = layer.visible;
  visible.onchange = () => {
    layer.setVisible(visible.checked);
    if (!visible.checked) editor.setMode('off');
    else sync(editor.state());
  };
  groupSelect.onchange = () => editor.select(Number(groupSelect.value), 0, 0);
  segmentSelect.onchange = () => editor.select(editor.state().group, Number(segmentSelect.value), 0);
  pointNumber.onchange = () => {
    const { group, segment } = editor.state();
    editor.select(group, segment, Math.max(0, Math.floor(Number(pointNumber.value) || 1) - 1));
  };
  find('routePrevious').onclick = () => selectCurrent(-1);
  find('routeNext').onclick = () => selectCurrent(1);
  find('routeAddMap').onclick = () => editor.setMode(editor.state().mode === 'add' ? 'off' : 'add');
  find('routeMoveMap').onclick = () => editor.setMode(editor.state().mode === 'move' ? 'off' : 'move');
  find('routeDone').onclick = () => {
    const mode = editor.state().mode;
    editor.setMode('off');
    const target = find(mode === 'move' ? 'routeMoveMap' : 'routeAddMap');
    if (!target.disabled) target.focus();
  };
  find('routeAddCoordinates').onclick = () => edit(() => editor.add(readPosition()), 'Το σημείο προστέθηκε.');
  find('routeApply').onclick = () => edit(() => editor.move(readPosition()), 'Το σημείο ενημερώθηκε.');
  find('routeRemove').onclick = () => {
    edit(() => editor.remove(), 'Το σημείο αφαιρέθηκε.');
    if (find('routeRemove').disabled) lat.focus();
  };
  find('routeUndo').onclick = () => {
    edit(editor.undo, 'Η τελευταία ενέργεια αναιρέθηκε.');
    if (find('routeUndo').disabled) name.focus();
  };
  find('routeClear').onclick = () => {
    if (!window.confirm('Να καθαριστεί ολόκληρο το σχέδιο;')) return;
    edit(editor.clear, 'Το σχέδιο καθαρίστηκε.');
    name.focus();
  };
  find('routeExport').onclick = () => edit(() => download(editor.state().model), 'Η λήψη GPX ξεκίνησε.');

  function stopImport() {
    activeImport = undefined;
    editor.cancelImport();
    cancelImport.hidden = true;
  }
  file.onchange = async () => {
    const selected = file.files[0];
    file.value = '';
    if (!selected) return;
    const token = {};
    activeImport = token;
    editor.setMode('off');
    cancelImport.hidden = false;
    notify('Ανάγνωση τοπικού GPX…');
    try {
      const loaded = await editor.import(async () => {
        checkGpxFile(selected);
        const text = new TextDecoder('utf-8', { fatal: true }).decode(await selected.arrayBuffer());
        return parseGpx(text);
      });
      if (activeImport === token) notify(loaded ? 'Το GPX εισήχθη τοπικά.' : 'Η εισαγωγή ακυρώθηκε.');
    } catch (error) {
      if (activeImport === token) notify(error.message);
    } finally {
      if (activeImport === token) stopImport();
    }
  };
  cancelImport.onclick = () => {
    stopImport();
    notify('Η εισαγωγή ακυρώθηκε.');
    file.focus();
  };

  function sync(state) {
    const { model, metrics, mode, group, segment, point } = state;
    const manual = model.source === 'manual';
    const current = model.groups[group];
    const part = current.segments[segment];
    const chosen = part[point];
    const priorGroup = previousState?.model.groups[previousState.group];
    if (previousState?.model !== model) {
      setOptions(groupSelect, model.groups.map((item, index) =>
        `${item.name || (item.type === 'track' ? 'Ίχνος' : 'Διαδρομή')} · ${index + 1}`));
    }
    if (priorGroup?.segments !== current.segments) {
      setOptions(segmentSelect, current.segments.map((item, index) => `Τμήμα ${index + 1} · ${item.length} σημεία`));
    }
    find('routeGroupField').hidden = model.groups.length === 1;
    find('routeImportedHint').hidden = manual;
    const recorded = find('routeRecorded');
    const capture = [chosen?.ele === undefined ? '' : `Καταγεγραμμένο υψόμετρο GPX: ${chosen.ele} m`,
      chosen?.time ? `Χρόνος GPX: ${chosen.time}` : ''].filter(Boolean);
    recorded.hidden = !capture.length;
    recorded.textContent = capture.join(' · ');
    groupSelect.value = group;
    segmentSelect.value = segment;
    if (name.value !== current.name && (priorGroup !== current || document.activeElement !== name)) name.value = current.name;
    pointNumber.value = chosen ? point + 1 : '';
    pointNumber.max = part.length || 1;
    pointNumber.disabled = !chosen;
    if (!previousState || previousState.model !== model || previousState.group !== group
      || previousState.segment !== segment || previousState.point !== point) {
      lat.value = chosen?.lat ?? '';
      lon.value = chosen?.lon ?? '';
    }
    find('routePrevious').disabled = point === 0;
    find('routeNext').disabled = !chosen || point >= part.length - 1;
    find('routeAddCoordinates').disabled = !manual;
    find('routeAddMap').disabled = !manual || !visible.checked;
    find('routeMoveMap').disabled = !chosen || !visible.checked;
    find('routeAddMap').setAttribute('aria-pressed', String(mode === 'add'));
    find('routeMoveMap').setAttribute('aria-pressed', String(mode === 'move'));
    find('routeDone').disabled = mode === 'off';
    find('routeApply').disabled = find('routeRemove').disabled = !chosen;
    find('routeUndo').disabled = !state.canUndo;
    find('routeClear').disabled = !metrics.count && !current.name;
    find('routeExport').disabled = !metrics.count;
    find('routeMode').textContent = ({
      add: 'Λειτουργία προσθήκης: επίλεξε σημεία στον χάρτη.',
      move: 'Λειτουργία μετακίνησης: επίλεξε τη νέα θέση στον χάρτη.',
      off: 'Η επεξεργασία με κλικ στον χάρτη είναι ανενεργή.',
    })[mode];
    const count = metrics.count === 1 ? '1 σημείο' : `${metrics.count} σημεία`;
    const segments = metrics.segments === 1 ? '1 τμήμα' : `${metrics.segments} τμήματα`;
    find('routeSummary').textContent = `${manual ? 'Χειροκίνητο σχέδιο' : model.source === 'gis' ? 'Αντίγραφο γραμμής GIS' : 'Εισαγμένο GPX'} · ${count} · ${segments} · ${formatRouteLength(metrics.length)} συνολικά.`;
    if (priorGroup?.segments !== current.segments || previousState?.model.source !== model.source) {
      cancelAnalysis?.();
      analysis.replaceChildren();
      cancelAnalysis = metrics.count > 0 ? renderRouteAnalysis(analysis, model.source, current, loadElevation) : undefined;
    }
    previousState = state;
  }

  const unsubscribe = editor.subscribe(sync);
  return {
    notify(message, mode) {
      notify(message);
      if (mode === 'move' && !find('routeMoveMap').disabled) find('routeMoveMap').focus({ preventScroll: true });
    },
    dispose() {
      unsubscribe();
      stopImport();
      cancelAnalysis?.();
      editor.setMode('off');
    },
  };
}

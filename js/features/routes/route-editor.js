import { cleanName, emptyManualRoute, validateRouteModel } from './route-model.js';

export function createRouteEditor() {
  let model = emptyManualRoute();
  let metrics = validateRouteModel(model);
  let group = 0;
  let segment = 0;
  let point = 0;
  let mode = 'off';
  let importToken;
  const history = [];
  const listeners = new Set();

  const state = () => ({ model, metrics, group, segment, point, mode, canUndo: history.length > 0 });
  const publish = () => listeners.forEach(listener => listener(state()));
  function clampSelection() {
    group = Math.min(group, model.groups.length - 1);
    segment = Math.min(segment, model.groups[group].segments.length - 1);
    point = Math.min(point, Math.max(0, model.groups[group].segments[segment].length - 1));
  }

  function commit(candidate, choose = () => {}) {
    const next = validateRouteModel(candidate);
    history.push({ model, metrics, group, segment, point });
    if (history.length > 20) history.shift();
    importToken = undefined;
    model = candidate;
    metrics = next;
    choose();
    clampSelection();
    publish();
  }

  function setGroup(update, choose) {
    commit({ ...model, groups: model.groups.map((item, index) => index === group ? update(item) : item) }, choose);
  }

  function editPoints(update, choose) {
    setGroup(item => {
      const updated = update(item.segments[segment]);
      if (!updated.length && model.source !== 'manual') {
        if (item.segments.length === 1) throw new Error('Το εισαγμένο ίχνος ή η διαδρομή πρέπει να διατηρήσει ένα σημείο.');
        return { ...item, segments: item.segments.filter((_, index) => index !== segment) };
      }
      return { ...item, segments: item.segments.map((part, index) => index === segment ? updated : part) };
    }, choose);
  }

  return {
    state,
    subscribe(listener) {
      listeners.add(listener);
      listener(state());
      return () => listeners.delete(listener);
    },
    setMode(next) {
      if (next === 'add' && model.source !== 'manual') next = 'off';
      if (next === 'move' && !model.groups[group].segments[segment][point]) next = 'off';
      mode = next;
      publish();
    },
    select(nextGroup, nextSegment, nextPoint) {
      if (![nextGroup, nextSegment, nextPoint].every(value => Number.isInteger(value) && value >= 0)) return;
      [group, segment, point] = [nextGroup, nextSegment, nextPoint];
      if (mode === 'move') mode = 'off';
      clampSelection();
      publish();
    },
    rename(value) {
      const name = cleanName(value);
      if (model.groups[group].name !== name) setGroup(item => ({ ...item, name }));
    },
    add(position) {
      if (model.source !== 'manual') return;
      editPoints(part => [...part, { lat: position.lat, lon: position.lon }], () => {
        point = model.groups[group].segments[segment].length - 1;
      });
    },
    move(position) {
      const previous = model.groups[group].segments[segment][point];
      if (!previous || (previous.lat === position.lat && previous.lon === position.lon)) return;
      editPoints(part => part.map((item, index) => index === point ? { lat: position.lat, lon: position.lon } : item),
        () => { mode = 'off'; });
    },
    remove() {
      if (model.groups[group].segments[segment][point]) {
        editPoints(part => part.filter((_, index) => index !== point), () => { mode = 'off'; });
      }
    },
    undo() {
      const previous = history.pop();
      if (!previous) return;
      ({ model, metrics, group, segment, point } = previous);
      mode = 'off';
      importToken = undefined;
      publish();
    },
    clear() {
      if (metrics.count || model.groups[group].name) commit(emptyManualRoute(), () => { mode = 'off'; });
    },
    cancelImport() { importToken = undefined; },
    async import(read) {
      const active = {};
      importToken = active;
      try {
        const candidate = await read();
        if (importToken !== active) return false;
        commit(candidate, () => { group = segment = point = 0; mode = 'off'; });
        return true;
      } catch (error) {
        if (importToken !== active) return false;
        importToken = undefined;
        throw error;
      }
    },
  };
}

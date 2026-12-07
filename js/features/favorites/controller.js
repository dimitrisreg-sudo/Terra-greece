import { mergePlaces, validateCollection, validatePlace } from './model.js';

export function createPlaceController(storage, newId = () => crypto.randomUUID()) {
  const loaded = storage.load();
  let { places, kind, raw } = loaded;
  let selected;
  let visible = true;
  let picking = false;
  const listeners = new Set();
  const state = () => ({ places, kind, selected, visible, picking });
  const publish = () => listeners.forEach(callback => callback(state()));
  function commit(candidate, replace = false) {
    const checked = validateCollection(candidate);
    if (kind === 'corrupt' && !replace) throw new Error('Χρειάζεται ρητή αντικατάσταση για ανάκτηση της τοπικής αποθήκευσης.');
    if (kind !== 'unavailable') {
      try { raw = storage.save(checked, raw); }
      catch (error) {
        if (error.name === 'QuotaExceededError') throw new Error('Δεν υπάρχει χώρος. Οι προηγούμενες εγγραφές διατηρήθηκαν.');
        throw error;
      }
      kind = 'ready';
    }
    places = checked;
    if (!places.some(place => place.id === selected)) selected = undefined;
    publish();
  }
  return {
    state,
    recoveryText() { return kind === "corrupt" ? raw : ""; },
    subscribe(callback) {
      listeners.add(callback); callback(state());
      return () => listeners.delete(callback);
    },
    select(id) { selected = places.some(place => place.id === id) ? id : undefined; publish(); },
    setVisible(value) { visible = value; publish(); },
    setPicking(value) { picking = value; publish(); },
    save(draft) {
      const place = validatePlace({ ...draft, id: draft.id || newId() });
      const editing = places.some(existing => existing.id === place.id);
      if (!draft.id && editing) throw new Error('Σύγκρουση αναγνωριστικού. Δοκίμασε ξανά.');
      if (draft.id && !editing) throw new Error('Το σημείο δεν είναι πλέον διαθέσιμο.');
      commit(editing ? places.map(existing => existing.id === place.id ? place : existing) : [...places, place]);
      selected = place.id;
      publish();
    },
    remove(id) { commit(places.filter(place => place.id !== id)); },
    restore(incoming, mode, confirm) {
      const checked = validateCollection(incoming);
      if (mode === 'replace') {
        if ((places.length || kind === 'corrupt') && !confirm()) return null;
        commit(checked, true);
        return { count: checked.length, skipped: 0 };
      }
      if (mode !== 'merge') throw new Error('Άγνωστος τρόπος εισαγωγής.');
      const { places: merged, skipped } = mergePlaces(places, checked);
      commit(merged);
      return { count: checked.length - skipped, skipped };
    },
  };
}

import { trailArea } from './trail-data.js';

export function createTrailController({ map, layer, loadTrails }) {
  let area = trailArea(map.getBounds(), map.getZoom());
  let displayedArea;
  let request;
  let listener;
  const state = { enabled: false, records: [], selected: undefined, limited: false, status: 'idle' };
  const publish = () => listener?.({ ...state, area, previousArea: Boolean(displayedArea && displayedArea !== area) });

  function cancel() {
    request?.abort();
    request = undefined;
    if (state.status === 'loading') state.status = displayedArea ? 'ready' : 'idle';
  }

  map.on('movestart', () => {
    cancel();
    area = undefined;
    publish();
  });
  map.on('moveend', () => {
    const nextArea = trailArea(map.getBounds(), map.getZoom());
    if (nextArea !== area) cancel();
    area = nextArea;
    publish();
  });

  return {
    subscribe(callback) {
      listener = callback;
      publish();
      return () => {
        if (listener !== callback) return;
        listener = undefined;
        cancel();
      };
    },
    setEnabled(enabled) {
      if (!enabled) cancel();
      state.enabled = enabled;
      layer.setVisible(enabled);
      publish();
    },
    select(key) {
      if (!state.enabled) return;
      const record = state.records.find(item => item.key === key);
      if (!record) return;
      state.selected = record;
      layer.select(record);
      publish();
    },
    async explore() {
      if (!state.enabled || !area || request) return;
      const requestedArea = area;
      const active = new AbortController();
      request = active;
      state.status = 'loading';
      publish();
      try {
        const result = await loadTrails(requestedArea, active.signal);
        if (request !== active) return;
        displayedArea = requestedArea;
        state.records = result.records;
        state.limited = result.limited;
        state.selected = state.records.find(item => item.key === state.selected?.key);
        layer.setRecords(state.records);
        layer.select(state.selected);
        state.status = 'ready';
      } catch (error) {
        if (request !== active) return;
        state.status = error?.retryAfter ? 'limited' : 'error';
        state.retryAfter = error?.retryAfter;
      } finally {
        if (request === active) {
          request = undefined;
          publish();
        }
      }
    },
  };
}

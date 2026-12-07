import { getElevations } from '../../services/elevation.js';
import { getGeologicUnit } from '../../services/macrostrat.js';

export function createCompactLocationData(publish, { elevation = getElevations, geology = getGeologicUnit } = {}) {
  const sources = [
    { field: 'elevation', cache: new Map(), load: async (point, signal) => {
      const [value] = await elevation([point], signal);
      return Number.isFinite(value) ? value : undefined;
    } },
    { field: 'lithology', cache: new Map(), load: async (point, signal) => {
      const unit = await geology(point, signal);
      return typeof unit?.lithology === 'string' ? unit.lithology.trim() || undefined : undefined;
    } },
  ];
  let active;
  function cancel() {
    active?.controller.abort();
    active = undefined;
  }
  async function load(source, point, request) {
    const { field, cache } = source;
    if (cache.has(request.key)) {
      publish(field, cache.get(request.key));
      return;
    }
    publish(field, { status: 'loading' });
    try {
      const value = await source.load(point, request.controller.signal);
      if (active !== request) return;
      const result = value === undefined ? { status: 'missing' } : { status: 'ready', value };
      if (cache.size >= 32) cache.delete(cache.keys().next().value);
      cache.set(request.key, result);
      publish(field, result);
    } catch {
      if (active === request) publish(field, { status: 'error' });
    }
  }
  return {
    select(point) {
      const key = point.lat.toFixed(5) + ',' + point.lng.toFixed(5);
      if (active?.key === key) return;
      cancel();
      active = { key, controller: new AbortController() };
      for (const source of sources) void load(source, point, active);
    },
    cancel,
  };
}

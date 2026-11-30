import { loadSpeciesOccurrences } from '../../services/gbif.js';
import { occurrenceGrid } from './occurrence-grid.js';

const CACHE_SIZE = 12;
const CACHE_MS = 10 * 60 * 1000;

export function createOccurrenceData() {
  const cache = new Map();
  return async function getOccurrences(filters, key, signal, onProgress) {
    signal.throwIfAborted();
    const id = JSON.stringify([key, filters.radius, filters.month, filters.point?.lat, filters.point?.lng]);
    const cached = cache.get(id);
    if (cached && Date.now() - cached.time < CACHE_MS) return cached.result;

    const { records, ...summary } = await loadSpeciesOccurrences(filters, key, signal, onProgress);
    signal.throwIfAborted();
    const cells = occurrenceGrid(records, filters);
    const retained = cells.reduce((total, cell) => total + cell.count, 0);
    const result = { ...summary, cells, retained };
    if (!result.interrupted) {
      if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value);
      cache.set(id, { time: Date.now(), result });
    }
    return result;
  };
}

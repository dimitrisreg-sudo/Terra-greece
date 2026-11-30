import { occurrenceAccuracy, occurrenceIdentifier, passesOccurrenceGeography } from '../../services/gbif-geography.js';

// Apply the same grid to local and nationwide results so a local query cannot expose finer positions.
export function occurrenceGrid(records, filters = { radius: 0 }) {
  const cells = new Map();
  const seen = new Set();
  for (const record of records) {
    const id = occurrenceIdentifier(record);
    if (id && seen.has(id)) continue;
    if (id) seen.add(id);
    if (!passesOccurrenceGeography(record, filters)) continue;
    const row = Math.min(899, Math.floor(record.decimalLatitude * 10));
    const column = Math.min(1799, Math.floor(record.decimalLongitude * 10));
    const key = `${row},${column}`;
    if (!cells.has(key)) {
      cells.set(key, { row, column, position: [(row + 0.5) / 10, (column + 0.5) / 10], count: 0, unknownAccuracy: 0 });
    }
    const cell = cells.get(key);
    cell.count++;
    if (occurrenceAccuracy(record) === null) cell.unknownAccuracy++;
  }
  return [...cells.values()];
}

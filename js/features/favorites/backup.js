import { validateCollection, version } from './model.js';

export const maxBackupBytes = 2 * 1024 * 1024;
export function decodeBackup(text) {
  if (new TextEncoder().encode(text).length > maxBackupBytes) throw new Error('Το αντίγραφο υπερβαίνει τα 2 MiB.');
  let document;
  try { document = JSON.parse(text); }
  catch { throw new Error('Το αρχείο δεν περιέχει έγκυρο JSON.'); }
  if (document?.format !== 'terra-greece-personal-places' || document.version !== version) {
    throw new Error('Άγνωστη μορφή ή μη υποστηριζόμενη έκδοση αρχείου.');
  }
  return validateCollection(document.places);
}
export function encodeBackup(places) {
  return JSON.stringify({ format: 'terra-greece-personal-places', version, places: validateCollection(places) });
}
export async function readBackup(file) {
  if (!file || file.size > maxBackupBytes) throw new Error('Επίλεξε αρχείο JSON έως 2 MiB.');
  return decodeBackup(new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()));
}
export function downloadBackup(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'terra-greece-favorites.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

import { decodeBackup, encodeBackup } from './backup.js';

const key = 'terra-greece:personal-places';

export function createPlaceStorage(getStorage = () => window.localStorage) {
  return {
    load() {
      let raw;
      try { raw = getStorage().getItem(key); }
      catch { return { places: [], kind: 'unavailable' }; }
      try { return { places: raw === null ? [] : decodeBackup(raw), kind: 'ready', raw }; }
      catch { return { places: [], kind: 'corrupt', raw }; }
    },
    save(places, expected) {
      const storage = getStorage();
      if (storage.getItem(key) !== expected) throw new Error('Η αποθήκευση άλλαξε σε άλλη καρτέλα. Ανανέωσε πριν συνεχίσεις.');
      const raw = encodeBackup(places);
      storage.setItem(key, raw);
      return raw;
    },
  };
}

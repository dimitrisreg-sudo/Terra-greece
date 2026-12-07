export const layerGroups = Object.freeze({
  basemaps: 'Υπόβαθρα',
  environment: 'Φυσικό περιβάλλον',
  routes: 'Μονοπάτια και διαδρομές',
  personal: 'Προσωπικά και εισαγόμενα δεδομένα',
  tools: 'Προσωρινά εργαλεία',
});

export function createLayerRegistry() {
  const entries = new Map();
  const listeners = new Set();
  const refresh = () => listeners.forEach(listener => listener());
  return {
    entries: () => Array.from(entries.values()),
    refresh,
    register(entry) {
      if (!Object.hasOwn(layerGroups, entry.group) || entries.has(entry.id)) throw new Error('Invalid layer registration: ' + entry.id);
      entries.set(entry.id, entry);
      refresh();
      const id = entry.id;
      let registered = true;
      return () => {
        if (!registered) return;
        registered = false;
        entries.delete(id);
        refresh();
      };
    },
    subscribe(listener) {
      listeners.add(listener);
      listener();
      return () => listeners.delete(listener);
    },
  };
}

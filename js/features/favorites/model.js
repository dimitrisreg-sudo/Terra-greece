export const version = 1;
export const limit = 250;
export const categories = {
  interest: 'Σημείο ενδιαφέροντος', water: 'Πηγή / νερό', view: 'Θέα / παρατηρητήριο',
  refuge: 'Καταφύγιο', access: 'Πρόσβαση / στάθμευση', other: 'Άλλο',
};
const recordKeys = ['id', 'name', 'notes', 'category', 'lat', 'lon'];

export function validatePlace(place) {
  if (!place || !/^[a-zA-Z0-9_-]{1,64}$/.test(place.id ?? '') || typeof place.id !== 'string'
    || !Number.isFinite(place.lat) || Math.abs(place.lat) > 90 || !Number.isFinite(place.lon) || Math.abs(place.lon) > 180) {
    throw new Error('Οι συντεταγμένες WGS84 ή το αναγνωριστικό είναι άκυρα.');
  }
  if (typeof place.name !== 'string' || !place.name.trim() || place.name.length > 100
    || typeof place.notes !== 'string' || place.notes.length > 1000 || !Object.hasOwn(categories, place.category)) {
    throw new Error('Απαιτείται όνομα έως 100 χαρακτήρες, έγκυρη κατηγορία και σημειώσεις έως 1.000 χαρακτήρες.');
  }
  return Object.fromEntries(recordKeys.map(key => [key, typeof place[key] === 'string' ? place[key].trim() : place[key]]));
}

export function validateCollection(places) {
  if (!Array.isArray(places) || places.length > limit) throw new Error('Επιτρέπονται έως ' + limit + ' σημεία.');
  const checked = places.map(validatePlace);
  if (new Set(checked.map(place => place.id)).size !== checked.length) throw new Error('Το αρχείο έχει διπλά αναγνωριστικά.');
  return checked;
}

const normalize = value => value.toLocaleLowerCase('el').normalize('NFD').replace(/\p{M}/gu, '').replace(/ς/g, 'σ');
export function filterPlaces(places, query, category) {
  const match = normalize(query.trim());
  return places.filter(place => (!category || place.category === category) && normalize(place.name).includes(match));
}

function duplicateKey(place) {
  return JSON.stringify([normalize(place.name), place.lat, Math.abs(place.lon) === 180 ? 180 : place.lon]);
}

export function mergePlaces(current, incoming) {
  const ids = new Set(current.map(place => place.id));
  const keys = new Set(current.map(duplicateKey));
  const places = [...current];
  let skipped = 0;
  for (const place of incoming) {
    const key = duplicateKey(place);
    if (ids.has(place.id) || keys.has(key)) {
      skipped++;
      continue;
    }
    ids.add(place.id);
    keys.add(key);
    places.push(place);
  }
  return { places: validateCollection(places), skipped };
}

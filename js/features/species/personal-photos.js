// Personal images never leave this browser. Only exact, unique catalogue matches are accepted.
const dbName = 'terra-personal-photos-v1';
export const photoLimits = { files: 1500, bytes: 500 * 1024 * 1024, perFile: 20 * 1024 * 1024 };
const normalize = value => String(value).normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
// Spelling adjustments are not taxonomic synonyms and apply only to filename matching.
const spelling = new Map([
  ['cyrtopodium kotschyi','cyrtopodion kotschyi'],
  ['felis sylvestris','felis silvestris'],
  ['ovies aries musimon','ovis aries musimon'],
  ['rupicarpa rupicapra','rupicapra rupicapra'],
]);
export function photoName(filename) {
  const name = normalize(filename.replace(/\.(?:jpe?g|png|webp)$/i, '').trim().replace(/\s*\d+$/, ''));
  return spelling.get(name) ?? name;
}
export function photoMatches(rows) {
  const names = new Map();
  for (const row of rows) {
    for (const raw of [row.name, ...(row.synonyms ?? [])]) {
      const n = normalize(raw);
      if (!names.has(n)) names.set(n, new Set());
      names.get(n).add(String(row.key));
    }
  }
  return filename => {
    const keys = names.get(photoName(filename));
    return keys?.size === 1 ? [...keys][0] : null;
  };
}
export function photoType(bytes) {
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  if ([137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)) return 'image/png';
  if (String.fromCharCode(...bytes.slice(0,4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8,12)) === 'WEBP') return 'image/webp';
  return null;
}
let opening;
function open() {
  if (!opening) opening = new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('photos', { keyPath: 'id' });
      store.createIndex('species', 'key');
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); opening = undefined; };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch(error => { opening = undefined; throw error; });
  return opening;
}
async function request(mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('photos', mode);
    const req = action(tx.objectStore('photos'));
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error ?? new Error('Photo database aborted'));
    tx.onerror = () => reject(tx.error ?? req.error);
  });
}
export async function readPersonalPhotos(key) {
  return request('readonly', store => store.index('species').getAll(String(key)));
}
export async function personalPhotoCount() {
  return request('readonly', store => store.count());
}
export async function clearPersonalPhotos() {
  return request('readwrite', store => store.clear());
}
async function decode(blob) {
  const url = URL.createObjectURL(blob);
  try {
    await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
  } finally { URL.revokeObjectURL(url); }
}
export async function importPersonalPhotos(files, rows, progress = () => {}) {
  const selected = Array.from(files);
  if (selected.length > photoLimits.files || selected.reduce((n,f)=>n+f.size,0) > photoLimits.bytes) throw new Error('Selection too large');
  const match = photoMatches(rows);
  const report = { added: 0, duplicates: 0, unmatched: [], invalid: [], failed: [] };
  // Sequential processing bounds memory and avoids competing write transactions.
  for (const [i,file] of selected.entries()) {
    progress(i+1, selected.length);
    if (!/\.(jpe?g|png|webp)$/i.test(file.name) || !file.size || file.size > photoLimits.perFile) { report.invalid.push(file.name); continue; }
    const key = match(file.name);
    if (!key) { report.unmatched.push(file.name); continue; }
    let bytes, blob, id;
    try {
      bytes = await file.arrayBuffer();
      const type = photoType(new Uint8Array(bytes).subarray(0,12));
      if (!type) throw new Error('Invalid image');
      blob = new Blob([bytes], {type});
      id = key + ':' + Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b=>b.toString(16).padStart(2,'0')).join('');
      await decode(blob);
    } catch { report.invalid.push(file.name); continue; }
    try {
      const exists = await request('readonly', store => store.getKey(id));
      if (exists !== undefined) { report.duplicates++; continue; }
      await request('readwrite', store => store.add({id, key, blob}));
      report.added++;
    } catch { report.failed.push(file.name); }
  }
  return report;
}

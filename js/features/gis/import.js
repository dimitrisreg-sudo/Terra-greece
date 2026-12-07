import { readDbf } from './dbf.js';
import { parseGpx } from '../routes/gpx.js';
import { namedCrs, normalizeVector, prjCrs } from './geometry.js';

const sizeLimit = 12 * 1024 * 1024;
const expandedLimit = 24 * 1024 * 1024;
const decode = bytes => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
const ext = name => name.toLowerCase().split('.').at(-1);
const base = name => name.slice(0, name.lastIndexOf('.'));

async function archive(bytes, kind) {
  const { unzipSync } = await import('../../../vendor/gis/fflate.mjs');
  let total = 0;
  let entries = 0;
  const names = new Set();
  const accepted = kind === 'kmz' ? ['kml'] : ['shp', 'shx', 'dbf', 'prj', 'cpg'];
  const files = unzipSync(bytes, { filter(entry) {
    if (++entries > 128) throw new Error('Υπέρβαση ορίου καταχωρίσεων ZIP.');
    if (entry.name.split(/[\\/]/).includes('..') || entry.name.includes('\0')) throw new Error('Μη έγκυρο όνομα καταχώρισης ZIP.');
    const name = entry.name.replaceAll('\\', '/').toLowerCase();
    if (names.has(name) || /^[a-z]:/.test(name) || name.startsWith('/')) throw new Error('Αμφίσημη καταχώριση ZIP.');
    names.add(name);
    if (!accepted.includes(ext(entry.name))) return false;
    if (![0, 8].includes(entry.compression) || (entry.compression === 0 && entry.size !== entry.originalSize)
      || !Number.isSafeInteger(entry.originalSize) || entry.originalSize < 0) throw new Error('Ασυνεπές μέγεθος ZIP.');
    total += entry.originalSize;
    if (total > expandedLimit) throw new Error('Το αποσυμπιεσμένο αρχείο υπερβαίνει τα 24 MiB.');
    return true;
  } });
  return new Map(Object.entries(files));
}

function checkIndex(shp, shx) {
  const header = bytes => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (shp.length < 100 || shx.length < 100 || (shx.length - 100) % 8) throw new Error('Άκυρο SHP ή SHX.');
  const shape = header(shp);
  const index = header(shx);
  if (shape.getInt32(0) !== 9994 || index.getInt32(0) !== 9994 || shape.getInt32(24) * 2 !== shp.length
    || index.getInt32(24) * 2 !== shx.length || index.getInt32(32, true) !== shape.getInt32(32, true)) throw new Error('Ασυνεπή SHP/SHX.');
  let offset = 100;
  for (let i = 100; i < shx.length; i += 8) {
    const length = index.getInt32(i + 4) * 2;
    if (index.getInt32(i) * 2 !== offset || length < 4 || offset + 8 + length > shp.length
      || shape.getInt32(offset + 4) * 2 !== length) throw new Error('Άκυρο ευρετήριο SHX.');
    offset += 8 + length;
  }
  if (offset !== shp.length || (shx.length - 100) / 8 > 5000) throw new Error('Ελλιπές ή υπερβολικά μεγάλο ευρετήριο SHX.');
  return (shx.length - 100) / 8;
}

async function shapes(files, proj4, encoding) {
  const { parseShp } = await import('../../../vendor/gis/shp.mjs');
  const lookup = new Map([...files].map(([name, bytes]) => [name.toLowerCase(), bytes]));
  if (lookup.size !== files.size) throw new Error('Διπλό όνομα συστατικού Shapefile.');
  const results = [];
  for (const [name, shp] of files) {
    if (ext(name) !== 'shp') continue;
    const prefix = base(name).toLowerCase();
    const [shx, dbf, prj] = ['shx', 'dbf', 'prj'].map(suffix => lookup.get(prefix + '.' + suffix));
    if (!shx || !dbf || !prj) throw new Error('Απαιτούνται SHP, SHX, DBF και PRJ με κοινό όνομα.');
    const count = checkIndex(shp, shx);
    if (dbf.length < 32 || new DataView(dbf.buffer, dbf.byteOffset, dbf.byteLength).getUint32(4, true) !== count) throw new Error('Το DBF δεν αντιστοιχεί στο SHP.');
    const crs = prjCrs(decode(prj), proj4);
    const cpg = lookup.get(prefix + '.cpg');
    const rows = readDbf(dbf, count, { cpg: cpg === undefined ? undefined : decode(cpg), encoding });
    const geometries = parseShp(shp);
    if (geometries.length !== rows.length) throw new Error('Ασυνεπές πλήθος εγγραφών SHP/DBF.');
    results.push({ name: base(name), crs, features: geometries.flatMap((geometry, index) =>
      geometry && rows[index] ? [{ geometry, properties: rows[index] }] : []) });
  }
  if (!results.length) throw new Error('Δεν βρέθηκε Shapefile.');
  return results;
}

async function fromKml(text) {
  if (/<!\s*(?:DOCTYPE|ENTITY)\b|<\?(?!xml\s)/i.test(text)) throw new Error('Μη επιτρεπτή δήλωση XML.');
  const document = new DOMParser().parseFromString(text, 'application/xml');
  if (document.querySelector('parsererror') || document.documentElement.localName !== 'kml'
    || document.documentElement.namespaceURI !== 'http://www.opengis.net/kml/2.2') throw new Error('Μη έγκυρο KML 2.2.');
  const { kml } = await import('../../../vendor/gis/togeojson.mjs');
  return kml(document).features.flatMap(function unpack(feature) {
    if (feature.geometry?.type !== 'GeometryCollection') return [feature];
    return feature.geometry.geometries.flatMap(geometry => unpack({ ...feature, geometry }));
  });
}

export async function importVectors(input, proj4, { encoding = 'auto', signal } = {}) {
  signal?.throwIfAborted();
  const files = [...input];
  if (!files.length || files.length > 32 || files.reduce((total, file) => total + file.size, 0) > sizeLimit) throw new Error('Επίλεξε έως 32 αρχεία, συνολικά έως 12 MiB.');
  const entries = new Map(await Promise.all(files.map(async file => [file.name, new Uint8Array(await file.arrayBuffer())])));
  signal?.throwIfAborted();
  if (entries.size !== files.length) throw new Error('Διπλό όνομα αρχείου.');
  let datasets;
  if (files.every(file => ['shp', 'shx', 'dbf', 'prj', 'cpg'].includes(ext(file.name)))) datasets = await shapes(entries, proj4, encoding);
  else {
    if (files.length !== 1) throw new Error('Επίλεξε ένα αρχείο ή τα συστατικά Shapefile μαζί.');
    const [[name, bytes]] = entries;
    const kind = ext(name);
    let features;
    let crs = 4326;
    if (kind === 'zip') datasets = await shapes(await archive(bytes, kind), proj4, encoding);
    else if (kind === 'kml' || kind === 'kmz') {
      let content = bytes;
      if (kind === 'kmz') {
        const members = await archive(bytes, kind);
        content = [...members].find(([key]) => key.toLowerCase() === 'doc.kml')?.[1] ?? (members.size === 1 ? members.values().next().value : undefined);
        if (!content) throw new Error('Το KMZ χρειάζεται doc.kml ή ένα μοναδικό KML.');
      }
      features = await fromKml(decode(content));
    } else if (kind === 'geojson' || kind === 'json') {
      const json = JSON.parse(decode(bytes));
      if (json.crs !== undefined) crs = namedCrs(json.crs?.properties?.name);
      features = json.type === 'FeatureCollection' ? json.features : json.type === 'Feature' ? [json] : [{ geometry: json }];
    } else if (kind === 'gpx') {
      features = parseGpx(decode(bytes)).groups.flatMap(group => group.segments.map(part => ({
        properties: { name: group.name }, geometry: {
          type: part.length === 1 ? 'Point' : 'LineString',
          coordinates: part.length === 1 ? [part[0].lon, part[0].lat] : part.map(point => [point.lon, point.lat]),
        },
      })));
    } else throw new Error('Ο τύπος αρχείου δεν υποστηρίζεται.');
    datasets ??= [{ name, crs, features }];
  }
  signal?.throwIfAborted();
  if (datasets.length > 8) throw new Error('Έως οκτώ επίπεδα ανά εισαγωγή.');
  return datasets.map(({ name, crs, features }) => ({
    name, crs, data: { type: 'FeatureCollection', features: normalizeVector(features, crs, proj4) },
  }));
}

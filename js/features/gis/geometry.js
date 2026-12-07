export const supportedCrs = new Set([4326, 2100, 3857]);
const greekGrid = '+proj=tmerc +lat_0=0 +lon_0=24 +k=0.9996 +x_0=500000 +y_0=0 +ellps=GRS80 +towgs84=-199.87,74.79,246.62,0,0,0,0 +units=m +no_defs';

export function namedCrs(name) {
  if (typeof name !== 'string') throw new Error('Μη υποστηριζόμενο σύστημα αναφοράς.');
  if (/^(?:CRS84|OGC:CRS84|urn:ogc:def:crs:OGC:1\.3:CRS84)$/i.test(name)) return 4326;
  const match = /^(?:EPSG:|urn:ogc:def:crs:EPSG:[^:]*:|https?:\/\/www\.opengis\.net\/def\/crs\/EPSG\/0\/)(\d+)$/i.exec(name);
  if (!match || !supportedCrs.has(Number(match[1]))) throw new Error('Υποστηρίζονται μόνο EPSG:4326, EPSG:2100 και EPSG:3857.');
  return Number(match[1]);
}

export function prjCrs(wkt, proj4) {
  let parsed;
  try { parsed = new proj4.Proj(wkt); } catch { throw new Error('Το PRJ δεν αναγνωρίστηκε.'); }
  const title = /^\s*(?:PROJCS|PROJCRS|GEOGCS|GEOGCRS|GEODCRS)\s*\[\s*"([^"]+)"/i.exec(wkt)?.[1] ?? '';
  const token = title.toLowerCase().replace(/[^a-z0-9]/g, '');
  const projection = String(parsed.projName).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (projection === 'longlat' && /^(gcs)?(wgs84|wgs1984|wgs84longitudelatitude)$/.test(token)
    && Math.abs(parsed.a - 6378137) < 1e-6) return 4326;
  if (['tmerc', 'etmerc', 'transversemercator'].includes(projection)
    && /(?:ggrs(?:19)?87greekgrid|greekgrid|greeknationalgrid)/.test(token)
    && Math.abs(parsed.long0 - Math.PI * 24 / 180) < 1e-8 && Math.abs(parsed.k0 - .9996) < 1e-8
    && parsed.x0 === 500000 && parsed.y0 === 0 && Math.abs(parsed.lat0) < 1e-8 && parsed.to_meter === 1
    && Math.abs(parsed.rf - 298.257222101) < .001) return 2100;
  if (/mercator|^merc$/.test(projection) && /(?:pseudomercator|webmercator|popularvisualisation|auxiliarysphere)/.test(token)
    && Math.abs(parsed.long0 || 0) < 1e-8 && !parsed.x0 && !parsed.y0 && parsed.to_meter === 1
    && Math.abs(parsed.a - 6378137) < 1e-6) return 3857;
  throw new Error('Το PRJ δεν αντιστοιχεί σε υποστηριζόμενο CRS (4326, 2100, 3857).');
}

const depth = { Point: 0, MultiPoint: 1, LineString: 1, MultiLineString: 2, Polygon: 2, MultiPolygon: 3 };

export function normalizeVector(features, crs, proj4) {
  if (!supportedCrs.has(crs)) throw new Error('Μη υποστηριζόμενο CRS.');
  if (!Array.isArray(features) || !features.length || features.length > 5000) throw new Error('Απαιτούνται 1–5.000 γεωγραφικά στοιχεία.');
  const transform = crs === 4326 ? value => value : proj4(crs === 2100 ? greekGrid : 'EPSG:3857', 'EPSG:4326').forward;
  let points = 0;
  function verify(coordinates, level, ring = false, min = 1, line = false) {
    if (!Array.isArray(coordinates)) throw new Error('Άκυρη γεωμετρία.');
    if (level) {
      if (coordinates.length < min) throw new Error('Ελλιπής γεωμετρία.');
      if (ring && level === 1) {
        const first = coordinates[0];
        const last = coordinates.at(-1);
        if (!Array.isArray(first) || !Array.isArray(last) || first[0] !== last[0] || first[1] !== last[1]) throw new Error('Ανοιχτός δακτύλιος πολυγώνου.');
      }
      return coordinates.map(child => verify(child, level - 1, ring, ring && level === 2 ? 4 : line && level === 2 ? 2 : 1, line));
    }
    if (++points > 100000 || coordinates.length < 2 || !coordinates.slice(0, 2).every(Number.isFinite)) throw new Error('Άκυρες συντεταγμένες ή υπέρβαση ορίου.');
    const [lon, lat] = transform(coordinates.slice(0, 2));
    if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) throw new Error('Συντεταγμένες εκτός WGS84.');
    return [lon, lat];
  }
  return features.map(feature => {
    const { type, coordinates } = feature?.geometry ?? {};
    if (!Object.hasOwn(depth, type)) throw new Error('Μη υποστηριζόμενη γεωμετρία.');
    const properties = Object.fromEntries(Object.entries(feature.properties ?? {}).slice(0, 30)
      .filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value))
      .map(([key, value]) => [key.slice(0, 80), String(value).slice(0, 300)]));
    return { type: 'Feature', properties, geometry: { type, coordinates: verify(coordinates, depth[type],
      type.includes('Polygon'), type === 'LineString' ? 2 : 1, type === 'MultiLineString') } };
  });
}

import { cleanName, decimal, maxGpxBytes, maxRoutePoints, maxRouteSegments, validateRouteModel } from './route-model.js';

export const gpxNamespace = 'http://www.topografix.com/GPX/1/1';
const invalid = () => new Error('Μη έγκυρο ή μη υποστηριζόμενο GPX 1.1.');

function children(parent, allowed) {
  if ([...parent.childNodes].some(node => (node.nodeType === 3 || node.nodeType === 4) && node.textContent.trim())) throw invalid();
  const elements = [...parent.children];
  if (elements.some(node => node.namespaceURI !== gpxNamespace || !allowed.includes(node.localName))) throw invalid();
  return elements;
}

function readValue(elements, key) {
  const matching = elements.filter(node => node.localName === key);
  if (matching.length > 1 || matching[0]?.children.length) throw invalid();
  return matching[0]?.textContent.trim();
}

function validTime(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-](?:0\d|1[0-3]):[0-5]\d|[+-]14:00)$/.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const [year, month, day, hour, minute, seconds] = match.slice(1).map(Number);
  const local = new Date(value.slice(0, 10) + 'T00:00:00Z');
  return year > 0 && local.getUTCMonth() + 1 === month && local.getUTCDate() === day
    && hour <= 23 && minute <= 59 && seconds <= 59;
}

const metadata = ['name', 'cmt', 'desc', 'src', 'link', 'number', 'type', 'extensions'];
const pointMetadata = ['ele', 'time', 'magvar', 'geoidheight', 'name', 'cmt', 'desc', 'src', 'link',
  'sym', 'type', 'fix', 'sat', 'hdop', 'vdop', 'pdop', 'ageofdgpsdata', 'dgpsid', 'extensions'];

export function parseGpx(text, Parser = globalThis.DOMParser) {
  if (typeof text !== 'string' || text.length > maxGpxBytes || new TextEncoder().encode(text).length > maxGpxBytes) {
    throw new Error('Το GPX υπερβαίνει τα 2 MiB.');
  }
  if (/<!\s*(?:DOCTYPE|ENTITY)\b|<\?(?!xml\s)/i.test(text)) throw new Error('Μη επιτρεπτή δήλωση XML.');
  const document = new Parser().parseFromString(text, 'application/xml');
  const root = document.documentElement;
  if (document.doctype || document.getElementsByTagNameNS('http://www.mozilla.org/newlayout/xml/parsererror.xml', 'parsererror').length
    || !root || root.localName !== 'gpx' || root.namespaceURI !== gpxNamespace
    || root.getAttribute('version') !== '1.1' || !root.getAttribute('creator')?.trim()) throw invalid();
  const groups = [];
  let points = 0;
  let segments = 0;

  function segment(elements) {
    if (++segments > maxRouteSegments) throw new Error('Υπέρβαση ορίου 100 τμημάτων.');
    return elements.map(point => {
      if (++points > maxRoutePoints) throw new Error('Υπέρβαση ορίου 10.000 σημείων.');
      const values = children(point, pointMetadata);
      const eleText = readValue(values, 'ele');
      const time = readValue(values, 'time');
      const ele = eleText === undefined ? undefined : decimal(eleText);
      if (eleText !== undefined && (!Number.isFinite(ele) || ele < -12000 || ele > 100000)) throw new Error('Μη έγκυρο υψόμετρο GPX.');
      if (time !== undefined && !validTime(time)) throw new Error('Μη έγκυρη χρονική σήμανση GPX.');
      return { lat: decimal(point.getAttribute('lat')), lon: decimal(point.getAttribute('lon')), ele, time };
    });
  }

  for (const child of children(root, ['metadata', 'trk', 'rte', 'extensions'])) {
    if (child.localName === 'trk') {
      const entries = children(child, [...metadata, 'trkseg']);
      const parts = entries.filter(node => node.localName === 'trkseg');
      groups.push({ type: 'track', name: cleanName(readValue(entries, 'name')),
        segments: parts.map(part => segment(children(part, ['trkpt', 'extensions']).filter(node => node.localName === 'trkpt'))) });
    } else if (child.localName === 'rte') {
      const entries = children(child, [...metadata, 'rtept']);
      groups.push({ type: 'route', name: cleanName(readValue(entries, 'name')),
        segments: [segment(entries.filter(node => node.localName === 'rtept'))] });
    }
  }
  const model = { source: 'gpx', groups };
  validateRouteModel(model);
  return model;
}

export function checkGpxFile(file) {
  if (!file || file.size < 1 || file.size > maxGpxBytes) throw new Error('Επίλεξε τοπικό αρχείο GPX έως 2 MiB.');
}

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
const escape = text => String(text).replace(/[&<>"']/g, char => entities[char]);
function decimalText(value) {
  const [mantissa, exponent] = String(value).split('e');
  if (exponent === undefined) return mantissa;
  const [whole, fraction = ''] = mantissa.replace('-', '').split('.');
  const digits = whole + fraction;
  const index = whole.length + Number(exponent);
  const expanded = index <= 0 ? '0.' + '0'.repeat(-index) + digits
    : index >= digits.length ? digits + '0'.repeat(index - digits.length) : digits.slice(0, index) + '.' + digits.slice(index);
  return (value < 0 ? '-' : '') + expanded;
}

export function serializeGpx(model) {
  if (!validateRouteModel(model).count) throw new Error('Η διαδρομή δεν έχει σημεία.');
  const serializePoint = (point, tag) => {
    if (point.ele !== undefined && (!Number.isFinite(point.ele) || point.ele < -12000 || point.ele > 100000)) throw invalid();
    if (point.time !== undefined && !validTime(point.time)) throw invalid();
    return `<${tag} lat="${decimalText(point.lat)}" lon="${decimalText(point.lon === 180 ? -180 : point.lon)}">`
      + (point.ele === undefined ? '' : `<ele>${decimalText(point.ele)}</ele>`)
      + (point.time === undefined ? '' : `<time>${escape(point.time)}</time>`) + `</${tag}>`;
  };
  const groups = [...model.groups.filter(group => group.type === 'route'), ...model.groups.filter(group => group.type === 'track')].map(group => {
    const name = group.name ? `<name>${escape(cleanName(group.name))}</name>` : '';
    if (group.type === 'track') {
      return '<trk>' + name + group.segments.map(part =>
        '<trkseg>' + part.map(point => serializePoint(point, 'trkpt')).join('') + '</trkseg>').join('') + '</trk>';
    }
    return '<rte>' + name + group.segments[0].map(point => serializePoint(point, 'rtept')).join('') + '</rte>';
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + `<gpx xmlns="${gpxNamespace}" version="1.1" creator="Terra Greece">\n${groups.join('\n')}\n</gpx>\n`;
}

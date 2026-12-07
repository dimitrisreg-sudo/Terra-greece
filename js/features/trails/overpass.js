import { withRequestDeadline } from '../../services/request-signal.js';
import { boundedTrailArea, normalizeTrails, pathLimit, routeLimit } from './trail-data.js';

export const overpassEndpoint = 'https://ovp.dresel.systems/api/interpreter';
const maxBytes = 2 * 1024 * 1024;

function queryFor(bbox) {
  return `[out:json][timeout:8][maxsize:33554432];
(way["highway"="path"](${bbox});way["highway"="footway"]["sac_scale"](${bbox});
way["highway"="footway"]["hiking"="yes"](${bbox}););
out geom(${bbox}) ${pathLimit + 1};
relation["type"="route"]["route"="hiking"](${bbox});
out geom(${bbox}) ${routeLimit + 1};`;
}

async function boundedJSON(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let length = 0;
  let json = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return JSON.parse(json + decoder.decode());
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        throw new Error('Overpass response exceeds byte limit');
      }
      json += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export function createOverpassProvider({ fetcher = (...args) => fetch(...args), now = Date.now } = {}) {
  const cache = new Map();
  let nextRequest = 0;
  return async function loadTrails(area, signal) {
    signal.throwIfAborted();
    if (typeof area !== 'string') throw new TypeError('Bounded trail area required');
    const parts = area.split(',');
    if (!parts.every(part => /^-?\d+(?:\.\d{1,4})?$/.test(part)) || !boundedTrailArea(parts.map(Number))) {
      throw new TypeError('Bounded trail area required');
    }
    const saved = cache.get(area);
    if (saved && saved.until > now()) return saved.data;
    const wait = () => Math.max(1, Math.ceil((nextRequest - now()) / 1000));
    if (nextRequest > now()) throw Object.assign(new Error('Overpass cooldown'), { retryAfter: wait() });
    nextRequest = now() + 12000;
    const url = new URL(overpassEndpoint);
    url.searchParams.set('data', queryFor(area));
    const data = await withRequestDeadline(async requestSignal => {
      const response = await fetcher(url, { signal: requestSignal });
      if ([429, 503, 504].includes(response.status)) {
        const retry = response.headers.get('Retry-After');
        const requested = /^\d+$/.test(retry ?? '') ? Number(retry) : (Date.parse(retry) - now()) / 1000;
        nextRequest = Math.max(nextRequest, now() + (Number.isFinite(requested) && requested > 0 ? requested : 60) * 1000);
        throw Object.assign(new Error('Overpass unavailable'), { retryAfter: wait() });
      }
      if (!response.ok) throw new Error('Overpass HTTP ' + response.status);
      return normalizeTrails(await boundedJSON(response));
    }, signal);
    signal.throwIfAborted();
    if (cache.size >= 8) cache.delete(cache.keys().next().value);
    cache.set(area, { data, until: now() + 300000 });
    return data;
  };
}

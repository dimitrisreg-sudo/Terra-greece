import { getElevations } from '../../services/elevation.js';

const sourceVersion = 'Open-Meteo/Copernicus-GLO-90-2021';

function ascentAndDescent(values) {
  const filtered = values.map((value, i) => i === 0 || i === values.length - 1 ? value
    : [values[i - 1], value, values[i + 1]].sort((a, b) => a - b)[1]);
  let anchor = filtered[0];
  let extreme = anchor;
  let direction = 0;
  let ascent = 0;
  let descent = 0;
  const add = end => {
    const change = end - anchor;
    if (change >= 5) ascent += change;
    if (change <= -5) descent -= change;
  };
  for (const value of filtered.slice(1)) {
    if (!direction && Math.abs(value - anchor) >= 5) direction = Math.sign(value - anchor);
    if (!direction) continue;
    if ((value - extreme) * direction > 0) extreme = value;
    else if ((extreme - value) * direction >= 5) {
      add(extreme);
      anchor = extreme;
      extreme = value;
      direction *= -1;
    }
  }
  add(extreme);
  return { ascent, descent };
}

export function summarizeTrailElevation(plan, elevations, canTotal) {
  const expected = plan.flat().length;
  if (!Array.isArray(elevations) || elevations.length !== expected) throw new Error('Unaligned elevation response');
  let i = 0;
  const segments = plan.map(part => part.map(point => {
    const value = elevations[i++];
    return { ...point, elevation: Number.isFinite(value) && value >= -500 && value <= 9000 ? value : undefined };
  }));
  const present = segments.flat().map(point => point.elevation).filter(Number.isFinite);
  const sufficientlySampled = present.length >= 3 && present.length / expected >= .75;
  const range = sufficientlySampled ? { minimum: Math.min(...present), maximum: Math.max(...present) } : {};
  const totals = canTotal && segments.length === 1 && present.length >= 4
    && present.length === expected ? ascentAndDescent(present) : {};
  return { segments, validCount: present.length, expected, ...range, ...totals };
}

export function createTrailElevationProvider({ fetchElevations = getElevations, now = Date.now } = {}) {
  const cache = new Map();
  let nextRequest = 0;
  return async function load(plan, canTotal, signal) {
    signal.throwIfAborted();
    const points = plan.flat();
    if (points.length < 2 || points.length > 100) throw new Error('Invalid trail sample count');
    const key = JSON.stringify([sourceVersion, canTotal, plan]);
    const prior = cache.get(key);
    if (prior && prior.until > now()) return prior.value;
    if (now() < nextRequest) throw Object.assign(new Error('Elevation cooldown'), {
      retryAfter: Math.ceil((nextRequest - now()) / 1000),
    });
    nextRequest = now() + 3000;
    let values;
    try {
      values = await fetchElevations(points, signal);
    } catch (error) {
      if ([429, 503, 504].includes(error.status)) {
        const requested = /^\d+$/.test(error.retryAfter ?? '') ? Number(error.retryAfter) : (Date.parse(error.retryAfter) - now()) / 1000;
        const wait = Number.isFinite(requested) && requested > 0 ? Math.ceil(requested) : 60;
        nextRequest = Math.max(nextRequest, now() + wait * 1000);
        throw Object.assign(new Error('Elevation service limited'), { retryAfter: wait });
      }
      throw error;
    }
    signal.throwIfAborted();
    const value = summarizeTrailElevation(plan, values, canTotal);
    if (value.minimum !== undefined) {
      if (cache.size >= 8) cache.delete(cache.keys().next().value);
      cache.set(key, { value, until: now() + 15 * 60 * 1000 });
    }
    return value;
  };
}

export function createTrailElevationRequest(load, publish) {
  let request;
  function cancel() {
    request?.abort();
    request = undefined;
  }
  return {
    cancel,
    async start(plan, canTotal) {
      cancel();
      const active = new AbortController();
      request = active;
      publish({ status: 'loading' });
      try {
        const result = await load(plan, canTotal, active.signal);
        if (request === active) publish({ status: 'ready', result });
      } catch (error) {
        if (request === active) publish({ status: 'error', retryAfter: error?.retryAfter });
      } finally {
        if (request === active) request = undefined;
      }
    },
  };
}

import { withRequestDeadline } from './request-signal.js';

const API = 'https://api.gbif.org/v1';
let blockedUntil = 0;

function limited(seconds) {
  const error = new Error('GBIF 429');
  error.status = 429;
  error.retryAfter = seconds;
  return error;
}

export async function getGbifJson(path, signal) {
  const endpoint = new URL(API + path);
  const allowedParams = {
    q: true, rank: true, datasetKey: true, limit: true, offset: true, higherTaxonKey: true, status: true,
  };
  const search = endpoint.pathname === '/v1/species/search';
  const profile = /^\/v1\/species\/\d+(?:\/parents)?$/.test(endpoint.pathname);
  if ((!search && !profile) || endpoint.hash || (profile && endpoint.search)
    || [...endpoint.searchParams.keys()].some(key => !Object.hasOwn(allowedParams, key))) {
    throw new Error('GBIF publication policy permits taxonomy endpoints only');
  }
  if (signal?.aborted) throw signal.reason;
  const wait = Math.ceil((blockedUntil - Date.now()) / 1000);
  if (wait > 0) throw limited(wait);
  return withRequestDeadline(async requestSignal => {
    const response = await fetch(endpoint.href, { signal: requestSignal, redirect: 'error' });
    if (response.status === 429) {
      const retry = response.headers.get('retry-after');
      const seconds = /^\d+$/.test(retry ?? '') ? Number(retry) : (Date.parse(retry) - Date.now()) / 1000;
      const duration = Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 60;
      blockedUntil = Math.max(blockedUntil, Date.now() + duration * 1000);
      throw limited(duration);
    }
    if (!response.ok) {
      const error = new Error('GBIF ' + response.status);
      error.status = response.status;
      throw error;
    }
    return response.json();
  }, signal);
}

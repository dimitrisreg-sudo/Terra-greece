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
  if (signal?.aborted) throw signal.reason;
  const wait = Math.ceil((blockedUntil - Date.now()) / 1000);
  if (wait > 0) throw limited(wait);
  return withRequestDeadline(async requestSignal => {
    const response = await fetch(API + path, { signal: requestSignal });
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

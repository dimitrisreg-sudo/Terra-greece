import { validPosition } from '../routes/route-model.js';

export const fixLifetime = 15000;

export function readPosition(value, now) {
  const fix = {
    lat: value?.coords?.latitude, lon: value?.coords?.longitude,
    accuracy: value?.coords?.accuracy, timestamp: value?.timestamp,
  };
  if (!validPosition(fix) || !Number.isFinite(fix.accuracy) || fix.accuracy <= 0
    || !Number.isFinite(fix.timestamp) || fix.timestamp < 0 || fix.timestamp > now + 1000) return { status: 'invalid' };
  return now - fix.timestamp >= fixLifetime ? { status: 'stale' } : { status: 'active', fix };
}

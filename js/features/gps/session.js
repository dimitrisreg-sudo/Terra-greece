import { positionError } from './browser-geolocation.js';
import { fixLifetime, readPosition } from './position.js';

export function createGpsSession({ geolocation, visible, publish, now = Date.now, schedule = setTimeout, unschedule = clearTimeout }) {
  let watch;
  let timer;
  let lastTimestamp;
  let token;

  function forget() {
    if (timer !== undefined) unschedule(timer);
    timer = undefined;
  }

  function stop(status = 'stopped') {
    token = undefined;
    if (watch !== undefined) geolocation.clear(watch);
    watch = undefined;
    forget();
    lastTimestamp = undefined;
    publish({ status, tracking: false });
  }

  function start() {
    if (token) return;
    if (!visible()) return stop('hidden');
    if (!geolocation) return stop('unsupported');
    const active = {};
    token = active;
    publish({ status: 'waiting', tracking: true });
    try {
      const id = geolocation.watch(value => {
        if (token !== active || !visible()) return;
        const reading = readPosition(value, now());
        if (Number.isFinite(value?.timestamp) && lastTimestamp !== undefined && value.timestamp <= lastTimestamp) return;
        forget();
        if (reading.fix) {
          lastTimestamp = reading.fix.timestamp;
          timer = schedule(() => {
            if (token !== active) return;
            forget();
            publish({ status: 'stale', tracking: true });
          }, fixLifetime - (now() - lastTimestamp));
        }
        publish({ ...reading, tracking: true });
      }, error => {
        if (token !== active) return;
        const status = positionError(error);
        if (status === 'denied') stop(status);
        else {
          forget();
          publish({ status, tracking: true });
        }
      });
      if (token === active) watch = id;
      else geolocation.clear(id);
    } catch (error) {
      stop(error?.name === 'SecurityError' ? 'denied' : 'unavailable');
    }
  }

  return { start, stop, visibilityChanged() { if (token && !visible()) stop('hidden'); } };
}

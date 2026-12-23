import { positionError } from './browser-geolocation.js';
import { fixLifetime, readPosition } from './position.js';

export function createGpsSession({ geolocation, visible, publish, now = Date.now, schedule = setTimeout, unschedule = clearTimeout, remember = () => {} }) {
  let watch;
  let timer;
  let lastTimestamp;
  let token;
  let enabled = false;
  let pageInactive = false;

  function forget() {
    if (timer !== undefined) unschedule(timer);
    timer = undefined;
  }

  function pause(status = 'hidden') {
    token = undefined;
    if (watch !== undefined) geolocation.clear(watch);
    watch = undefined;
    forget();
    lastTimestamp = undefined;
    publish({ status, tracking: false });
  }

  function setEnabled(value) {
    enabled = value;
    remember(value);
  }

  function stop(status = 'stopped') {
    setEnabled(false);
    pause(status);
  }

  function resume() {
    if (!enabled || token || pageInactive) return;
    if (!visible()) return pause();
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

  function start() {
    setEnabled(true);
    resume();
  }

  return {
    start, stop,
    get enabled() { return enabled; },
    visibilityChanged() {
      if (!visible()) {
        if (token) pause();
      } else resume();
    },
    pageHidden() {
      pageInactive = true;
      if (enabled) pause();
    },
    pageShown() {
      pageInactive = false;
      resume();
    },
  };
}

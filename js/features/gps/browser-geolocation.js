export function browserGeolocation(window) {
  if (!window.isSecureContext || !window.navigator.geolocation) return undefined;
  const api = window.navigator.geolocation;
  return {
    watch(success, failure) {
      return api.watchPosition(success, failure, { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 });
    },
    clear(id) { api.clearWatch(id); },
  };
}

export function positionError(error) {
  if (error?.code === 1) return 'denied';
  if (error?.code === 3) return 'timeout';
  return 'unavailable';
}

const EARTH_RADIUS_KM = 6371.0088;
const radians = degrees => degrees * Math.PI / 180;
const degrees = angle => angle * 180 / Math.PI;

export function radiusPolygon({ lat, lng }, radius) {
  const latitude = radians(lat);
  const longitude = radians(lng);
  const distance = radius / EARTH_RADIUS_KM;
  const vertices = Array.from({ length: 72 }, (_, index) => {
    const bearing = -2 * Math.PI * index / 72;
    const y = Math.asin(Math.sin(latitude) * Math.cos(distance)
      + Math.cos(latitude) * Math.sin(distance) * Math.cos(bearing));
    const x = longitude + Math.atan2(Math.sin(bearing) * Math.sin(distance) * Math.cos(latitude),
      Math.cos(distance) - Math.sin(latitude) * Math.sin(y));
    return `${degrees(x).toFixed(7)} ${degrees(y).toFixed(7)}`;
  });
  return `POLYGON((${[...vertices, vertices[0]].join(',')}))`;
}

export function distanceKm(point, lat, lng) {
  const a = Math.sin(radians(lat - point.lat) / 2) ** 2
    + Math.cos(radians(point.lat)) * Math.cos(radians(lat))
    * Math.sin(radians(lng - point.lng) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function usableCoordinates(record) {
  if (!record || (record.issues != null && !Array.isArray(record.issues))) return false;
  const { decimalLatitude: lat, decimalLongitude: lng } = record;
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    && !record.informationWithheld && !record.dataGeneralizations && !record.hasGeospatialIssues
    && !record.issues?.some(issue => ['COORDINATE_INVALID', 'COORDINATE_OUT_OF_RANGE',
      'COUNTRY_COORDINATE_MISMATCH', 'ZERO_COORDINATE'].includes(issue));
}

export function occurrenceAccuracy(record) {
  const value = record.coordinateUncertaintyInMeters;
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function passesOccurrenceGeography(record, { point, radius }) {
  if (!usableCoordinates(record) || (record.occurrenceStatus && !['PRESENT', 'DETECTED'].includes(record.occurrenceStatus))) {
    return false;
  }
  if (radius === 0) return true;
  const distance = distanceKm(point, record.decimalLatitude, record.decimalLongitude);
  return distance + (occurrenceAccuracy(record) ?? 0) / 1000 <= radius;
}

export function occurrenceIdentifier(record) {
  if (!record) return null;
  if (record.key != null) return 'gbif:' + String(record.key);
  if (record.datasetKey && record.occurrenceID) {
    return JSON.stringify([record.datasetKey, record.occurrenceID]);
  }
  return null;
}

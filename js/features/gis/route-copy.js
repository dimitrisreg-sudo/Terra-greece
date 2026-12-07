import { cleanName, validateRouteModel } from '../routes/route-model.js';

export function routeCopy(feature, title) {
  const { type, coordinates } = feature.geometry;
  if (!['LineString', 'MultiLineString'].includes(type)) throw new Error('Επίλεξε γραμμή.');
  const segments = (type === 'MultiLineString' ? coordinates : [coordinates]).map(line =>
    line.map(([lon, lat]) => ({ lat, lon })));
  const model = { source: 'gis', groups: [{
    type: segments.length > 1 ? 'track' : 'route',
    name: cleanName(feature.properties?.name || title), segments,
  }] };
  validateRouteModel(model);
  return model;
}

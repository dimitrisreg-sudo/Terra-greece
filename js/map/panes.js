export const paneOrder = Object.freeze({
  'atlas-basemap': 200, 'atlas-geology': 250, 'local-gis': 410,
  'hiking-trails': 415, 'published-trails': 416, 'planned-route': 425, 'personal-places': 430,
  measurements: 445, 'gps-location': 470,
});

export function atlasPane(map, name, interactive = false) {
  const pane = map.createPane(name);
  pane.style.zIndex = String(paneOrder[name]);
  if (!interactive) pane.style.pointerEvents = 'none';
  return pane;
}


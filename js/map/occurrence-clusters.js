export const CELL_ZOOM = 11;
const DISTANCE = 58;
const MAX_LATITUDE = 85.05112878;

function project([lat, lng], zoom) {
  const scale = 256 * 2 ** zoom;
  const sine = Math.sin(Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, lat)) * Math.PI / 180);
  return [scale * (lng + 180) / 360, scale * (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI))];
}

function groupAtZoom(children, zoom) {
  const groups = [];
  const bins = new Map();
  for (const item of children) {
    const [x, y] = project(item.position, zoom);
    const i = Math.floor(x / DISTANCE);
    const j = Math.floor(y / DISTANCE);
    let closest;
    let distance = DISTANCE ** 2;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const anchor of bins.get(`${i + dx},${j + dy}`) ?? []) {
          const squared = (x - anchor.x) ** 2 + (y - anchor.y) ** 2;
          if (squared < distance) {
            closest = anchor.group;
            distance = squared;
          }
        }
      }
    }
    if (!closest) {
      const group = { ...item };
      groups.push(group);
      const key = `${i},${j}`;
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push({ x, y, group });
      continue;
    }
    closest.cells += item.cells;
    closest.count += item.count;
    closest.unknownAccuracy += item.unknownAccuracy;
    const [[south, west], [north, east]] = closest.bounds;
    const [[itemSouth, itemWest], [itemNorth, itemEast]] = item.bounds;
    closest.bounds = [[Math.min(south, itemSouth), Math.min(west, itemWest)],
      [Math.max(north, itemNorth), Math.max(east, itemEast)]];
  }
  return groups;
}

export function createOccurrenceClusterIndex(cells) {
  const individual = [...cells].sort((a, b) => a.row - b.row || a.column - b.column)
    .map(cell => ({
      key: `${cell.row},${cell.column}`,
      cells: 1,
      count: cell.count,
      unknownAccuracy: cell.unknownAccuracy,
      position: cell.position,
      bounds: [[cell.row / 10, cell.column / 10], [(cell.row + 1) / 10, (cell.column + 1) / 10]],
    }));
  const levels = new Map([[CELL_ZOOM, individual]]);
  function atZoom(zoom) {
    const level = Math.max(0, Math.min(CELL_ZOOM, Math.floor(zoom)));
    if (!levels.has(level)) levels.set(level, groupAtZoom(atZoom(level + 1), level));
    return levels.get(level);
  }
  return atZoom;
}

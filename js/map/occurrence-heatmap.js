// Colors ordered from light to dark so the scale also works without hue distinctions.
export const HEAT_COLORS = ['#fff4ce', '#dfd394', '#a5a866', '#637c50', '#164436'];

export function occurrenceHeatmap(cells) {
  const valid = cells.filter(({ row, column, count }) => Number.isInteger(row) && row >= -900 && row < 900
    && Number.isInteger(column) && column >= -1800 && column < 1800 && Number.isSafeInteger(count) && count > 0);
  if (!valid.length) return { cells: [] };
  let min = Infinity;
  let max = 0;
  for (const { count } of valid) {
    min = Math.min(min, count);
    max = Math.max(max, count);
  }
  const span = Math.log(max / min);
  return {
    min, max,
    cells: valid.map(({ row, column, count }) => {
      const index = span ? Math.min(HEAT_COLORS.length - 1,
        Math.floor(Math.log(count / min) / span * HEAT_COLORS.length)) : 2;
      return {
        count,
        color: HEAT_COLORS[index],
        bounds: [[row / 10, column / 10], [(row + 1) / 10, (column + 1) / 10]],
      };
    }),
  };
}

export function createOccurrenceHeatLayer(leaflet, map) {
  const pane = map.createPane('occurrenceDensity');
  pane.className += ' occurrence-density-pane';
  pane.setAttribute('aria-hidden', 'true');
  let renderer;
  return {
    build(cells) {
      renderer = leaflet.canvas({ pane: 'occurrenceDensity', padding: 0.15 });
      return leaflet.layerGroup(cells.map(({ bounds, color }) => leaflet.rectangle(bounds, {
        renderer,
        pane: 'occurrenceDensity',
        interactive: false,
        stroke: false,
        fillColor: color,
        fillOpacity: 0.93,
      })));
    },
    detach() {
      if (renderer && map.hasLayer(renderer)) map.removeLayer(renderer);
      renderer = undefined;
    },
  };
}

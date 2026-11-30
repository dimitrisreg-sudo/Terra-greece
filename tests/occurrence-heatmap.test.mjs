import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HEAT_COLORS, occurrenceHeatmap } from '../js/map/occurrence-heatmap.js';
import { createOccurrenceClusterIndex } from '../js/map/occurrence-clusters.js';

const cell = (column, count) => ({ row: 400, column, count, unknownAccuracy: 0,
  position: [40.05, (column + 0.5) / 10] });

test('normalization uses the sample range, compresses uneven counts and orders luminance', () => {
  const heat = occurrenceHeatmap([cell(220, 1), cell(221, 10), cell(222, 100), cell(223, 1000)]);
  assert.equal(heat.min, 1);
  assert.equal(heat.max, 1000);
  assert.deepEqual(heat.cells.map(x => x.color), [0, 1, 3, 4].map(i => HEAT_COLORS[i]));
  const luminance = hex => {
    const channels = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255)
      .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
    return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  };
  const scale = HEAT_COLORS.map(luminance);
  assert.ok(scale.every((value, i) => i === 0 || value < scale[i - 1]));
});

test('sparse, uniform, empty and invalid values do not imply intensity differences', () => {
  assert.deepEqual(occurrenceHeatmap([]), { cells: [] });
  assert.deepEqual(occurrenceHeatmap([cell(220, 0), cell(1800, 9), cell(1.2, 2),
    { ...cell(0, 2), row: 900 }, cell(219, NaN)]), { cells: [] });
  const sparse = occurrenceHeatmap([cell(220, 92)]);
  assert.equal(sparse.min, sparse.max);
  assert.equal(sparse.cells[0].color, HEAT_COLORS[2]);
  const uniform = occurrenceHeatmap([cell(220, 3), cell(221, 3)]);
  assert.ok(uniform.cells.every(x => x.color === HEAT_COLORS[2]));
});

test('density output uses only the bounds of public cells and conserves aggregate counts', () => {
  const cells = [cell(220, 1), cell(221, 22), cell(222, 4)];
  const contaminated = { ...cells[0], position: [39.1234567, 21.1234567],
    decimalLatitude: 39.1234567, decimalLongitude: 21.1234567, key: 'unrelated' };
  const heat = occurrenceHeatmap([contaminated, ...cells.slice(1),
    { decimalLatitude: 39.1234567, decimalLongitude: 21.1234567, count: 1 }]);
  assert.deepEqual(heat.cells[0], { bounds: [[40, 22], [40.1, 22.1]], count: 1, color: HEAT_COLORS[0] });
  assert.equal(JSON.stringify(heat).includes('1234567'), false);
  const total = heat.cells.reduce((sum, x) => sum + x.count, 0);
  const atZoom = createOccurrenceClusterIndex(cells);
  for (const zoom of [5, 8, 11]) assert.equal(atZoom(zoom).reduce((sum, x) => sum + x.count, 0), total);
});

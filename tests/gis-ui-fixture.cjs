// The GIS importer is no longer surfaced in the thematic panel. Keep its browser
// regressions running in an isolated test-only host using the real component.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');

async function enableGisFixture(page) {
  const source = readFileSync(join(__dirname, '../js/ui/layer-manager.js'), 'utf8');
  const guard = "if (key === 'personal' || (basemapsOnly && key !== 'basemaps')) continue;";
  assert.ok(source.includes(guard));
  const fixture = source.replace(guard, "if (basemapsOnly && key !== 'basemaps') continue;");
  await page.route('**/js/ui/layer-manager.js', route => route.fulfill({
    body: fixture, contentType: 'application/javascript'
  }));
}
module.exports = { enableGisFixture };

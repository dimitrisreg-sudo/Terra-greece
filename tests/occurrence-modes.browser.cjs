const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');

const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8794/Terra-greece/';
const vendor = path.join(__dirname, '../vendor/leaflet');
const leaf = fs.readFileSync(path.join(vendor, 'leaflet.js'), 'utf8');
const tile = fs.readFileSync(path.join(vendor, 'images/layers.png'));
const viewports = [{ width: 1440, height: 900 }, { width: 800, height: 600 }, { width: 390, height: 844 },
  { width: 320, height: 568 }, { width: 740, height: 390 }];

async function checkModes(browser, viewport) {
  const mobile = viewport.width < 800;
  const context = await browser.newContext({ ...(mobile ? devices['iPhone 13'] : {}), viewport });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const calls = [];
    const errors = [];
    const find = selector => page.locator(selector);
    const view = () => page.evaluate(() => [testMap.getZoom(), ...Object.values(testMap.getCenter())]);
    const canvas = find('.occurrence-density-pane canvas');
    const legend = find('.occurrence-legend');
    const openPanel = async id => {
      if (mobile) await find('#menuToggle').click();
      await find(id).click();
    };
    const selectMode = value => find('#occurrenceMode').selectOption(value);
    const draw = () => page.waitForFunction(() => {
      const canvas = document.querySelector('.occurrence-density-pane canvas');
      if (!canvas?.width || !canvas.height) return false;
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      return pixels.some((value, i) => i % 4 === 3 && value > 0);
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/vendor/leaflet/leaflet.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: leaf + '\nL.Map.addInitHook(function () { window.testMap = this; });',
    }));
    await page.route(/^https:\/\//, async route => {
      const target = new URL(route.request().url());
      const query = target.searchParams;
      if (target.hostname !== 'api.gbif.org') return route.fulfill({ contentType: 'image/png', body: tile });
      calls.push(query);
      if (query.has('facet')) return route.fulfill({ json: { facets: [
        { field: 'SPECIES_KEY', counts: [{ name: '42' }, { name: '43' }] },
      ] } });
      const key = query.get('speciesKey');
      if (query.get('limit') === '1') {
        return route.fulfill({ json: { count: 1800, results: [{ species: 'Test ' + key }] } });
      }
      if (key === '43') {
        return route.fulfill({ json: { count: 1, endOfRecords: true, results: [
          { key: 1, decimalLatitude: 40.0200273, decimalLongitude: 22.3200273, informationWithheld: 'sensitive' },
        ] } });
      }
      const offset = Number(query.get('offset'));
      const results = Array.from({ length: 300 }, (_, i) => {
        const id = offset + i;
        return { key: id, decimalLatitude: id % 4 ? 40.02 : 39.92,
          decimalLongitude: id % 5 ? 22.32 : 22.42, ...(id === 0 ? { informationWithheld: 'sensitive' } : {}) };
      });
      return route.fulfill({ json: { count: 1800, results } });
    });

    await page.goto(url);
    await openPanel('#btnSpecies');
    await find('#radius').selectOption('0');
    await find('#month').selectOption('12,1,2');
    await find('#loadSpecies').click();
    await page.evaluate(() => testMap.setView([40.05, 22.35], 6, { animate: false }));
    await find('#speciesList .entry').first().click();
    await find('#speciesMapStatus').getByText(/Διατηρήθηκαν: 1.199/).waitFor();
    const before = await view();
    const network = calls.length;
    assert.equal(await find('.occurrence-cluster').first().innerText(), '1.199');
    await selectMode('heatmap');
    await draw();
    assert.equal(await canvas.count(), 1);
    assert.equal(await find('.occurrence-marker').count(), 0);
    assert.deepEqual(await view(), before);
    assert.equal(await find('#speciesList .entry').first().getAttribute('aria-pressed'), 'true');
    await legend.locator('summary').click();
    assert.match(await legend.innerText(), /Ολόκληρη η Ελλάδα · Χειμώνας/);
    assert.match(await legend.innerText(), /Μερικό δείγμα/);
    assert.match(await legend.innerText(), /λογαριθμικές κλάσεις/);
    assert.match(await legend.innerText(), /Διατηρήθηκαν: 1.199/);
    await legend.locator('summary').click();
    for (const zoom of [8, 10, 11, 6]) {
      await page.evaluate(level => {
        testMap.setView([40.05, 22.35], level, { animate: false });
        testMap.panBy([8, -10], { animate: false });
      }, zoom);
      await draw();
      assert.equal(await canvas.count(), 1);
    }
    const switchPoint = await view();
    await selectMode('clusters');
    assert.equal(await canvas.count(), 0);
    assert.deepEqual(await view(), switchPoint);
    await find('.occurrence-cluster').first().click();
    assert.ok((await view())[0] > switchPoint[0]);
    await page.evaluate(() => testMap.setView([40.05, 22.35], 11, { animate: false }));
    assert.equal(await find('.occurrence-cluster').count(), 0);
    assert.ok(await find('.occurrence-cell').count() > 0);
    await selectMode('heatmap');
    await draw();
    assert.equal(calls.length, network);

    await find('#closeSheet').click();
    await openPanel('#btnLayers');
    await find('#obscheck').uncheck();
    assert.equal(await canvas.count(), 0);
    assert.equal(await legend.isVisible(), false);
    await find('#obscheck').check();
    await draw();
    await find('#closeSheet').click();
    await openPanel('#btnBase');
    for (const key of ['osm', 'topo', 'geology', 'sat']) {
      await find(`input[name=base][value=${key}]`).check();
      await draw();
    }
    await find('#closeSheet').click();
    await openPanel('#btnSpecies');
    assert.equal(await find('#occurrenceMode').inputValue(), 'heatmap');
    assert.equal(calls.length, network);
    await find('#radius').selectOption('0');
    await find('#loadSpecies').click();
    await find('#speciesList .entry').nth(1).click();
    await find('#speciesMapStatus').getByText(/Δεν υπάρχουν έγκυρα κελιά/).waitFor();
    assert.equal(await canvas.count(), 0);
    assert.equal(await find('.occurrence-marker').count(), 0);
    await legend.locator('summary').click();
    assert.match(await legend.innerText(), /Δεν υπάρχουν έγκυρα κελιά/);
    assert.doesNotMatch(await legend.innerText(), /0200273|3200273/);
    assert.deepEqual(errors, []);
    assert.equal(await find('.atlas').evaluate(node => node.clientWidth === node.scrollWidth), true);
    console.log(`${viewport.width}×${viewport.height} PASS`);
  } finally {
    await context.close();
  }
}

(async () => {
  const executablePath = process.env.TERRA_CHROMIUM;
  const browser = await chromium.launch(executablePath ? { executablePath, args: ['--no-sandbox'] } : {});
  try {
    for (const viewport of viewports) await checkModes(browser, viewport);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

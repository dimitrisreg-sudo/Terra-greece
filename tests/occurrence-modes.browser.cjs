const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');

const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8795/Terra-greece/';
const leaf = fs.readFileSync(path.join(__dirname, '../vendor/leaflet/leaflet.js'), 'utf8');
const tile = fs.readFileSync(path.join(__dirname, '../vendor/leaflet/images/layers.png'));
const viewports = [[1440, 900], [800, 600], [390, 844], [320, 568], [740, 390]];

async function check(browser, width, height) {
  const mobile = width < 800;
  const context = await browser.newContext({ ...(mobile ? devices['iPhone 13'] : {}), viewport: { width, height } });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const calls = [];
    const failures = [];
    let pending = false;
    page.on('pageerror', error => failures.push(error.message));
    const find = selector => page.locator(selector);
    const row = { key: 990001, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Testus example' };
    await page.route('**/vendor/leaflet/leaflet.js', route => route.fulfill({
      contentType: 'application/javascript', body: leaf + '\nL.Map.addInitHook(function () { window.testMap = this; });',
    }));
    await page.route(/^https:\/\//, async route => {
      const target = new URL(route.request().url());
      if (target.hostname === 'api.open-meteo.com') return route.fulfill({ json: { elevation: Array(9).fill(321) } });
      if (target.hostname === 'macrostrat.org') return route.fulfill({ json: { success: { data: [] } } });
      if (target.hostname !== 'api.gbif.org') return route.fulfill({ contentType: 'image/png', body: tile });
      calls.push(target);
      if (target.pathname.endsWith('/parents')) return route.fulfill({ json: [{ key: 1 }] });
      if (target.pathname.endsWith('/990001')) {
        if (pending) await new Promise(resolve => setTimeout(resolve, 400));
        return route.fulfill({ json: row }).catch(() => {});
      }
      return route.fulfill({ json: { results: [row], endOfRecords: true } });
    });
    await page.goto(url);
    for (const point of [[40.05, 22.35], [40.051, 22.353], [40.053, 22.356]]) {
      await page.evaluate(([lat, lng]) => testMap.fire('click', { latlng: L.latLng(lat, lng) }), point);
      await find('#location-pane-overview').getByText(/Η τοπική σύνοψη καταγραφών έχει περιοριστεί/).waitFor();
    }
    await find('#location-tab-vegetation').click();
    await find('#location-pane-vegetation').getByText(/Η τοπική σύνοψη καταγραφών έχει περιοριστεί/).waitFor();
    assert.equal(calls.length, 0);
    await find('#location-tab-overview').click();
    await find('#location-pane-overview').getByRole('button', { name: 'Άνοιγμα Εξερεύνησης ειδών' }).click();
    await find('#loadSpecies').click();
    await find('#speciesList .entry').click();
    await find('#speciesMapStatus').getByText(/δεν έχει αξιολογηθεί/).waitFor();
    assert.doesNotMatch(await find('#speciesList').innerText(), /εγγραφές|καταμετρήσεις/);
    pending = true;
    await find('#taxonomyQuery').fill('Testus example');
    await find('#taxonomyQuery').press('ArrowDown');
    await find('#taxonomyOptions [role=option]').waitFor();
    await find('#taxonomyQuery').press('ArrowDown');
    const requested = page.waitForRequest(req => req.url().endsWith('/species/990001'));
    await find('#taxonomyQuery').press('Enter');
    await requested;
    await find('#closeSheet').click();
    await page.waitForTimeout(420);
    assert.equal(await find('#taxonomyResult').count(), 0);

    const result = await page.evaluate(async () => {
      const { createOccurrenceLayer } = await import('./js/map/occurrence-layer.js');
      const { createPublicationPolicy } = await import('./js/features/species/publication-policy.js');
      const release = { source: 'reviewed-aggregates', id: 'fixture', scope: 'fixed' };
      const reviewed = createPublicationPolicy([{ speciesKey: '990001', sensitivity: 'reviewed',
        evidence: 'synthetic fixture', releaseId: 'fixture', scope: 'fixed', validUntil: Date.now() + 60000, cellDegrees: .1, minCellCount: 3 }]);
      let revoked = false;
      const layer = createOccurrenceLayer(L, testMap, (...args) => revoked ? { mode: 'suppressed' } : reviewed(...args));
      testMap.setView([40.05, 22.35], 6, { animate: false });
      const cells = [{ row: 400, column: 223, position: [40.05, 22.35], count: 3, unknownAccuracy: 0 }];
      const dataset = { speciesKey: '990001', release, name: 'Synthetic only', filters: 'Fixture', cells,
        total: 3, retrieved: 3, retained: 3 };
      layer.show({ ...dataset, cells: [{ ...cells[0], count: 1 }] });
      const singleton = document.querySelectorAll('.occurrence-marker').length;
      layer.show(dataset);
      const clustered = document.querySelectorAll('.occurrence-marker').length;
      layer.setMode('heatmap');
      const heated = document.querySelectorAll('.occurrence-density-pane canvas').length;
      revoked = true;
      layer.setMode('clusters');
      const after = document.querySelectorAll('.occurrence-marker, .occurrence-density-pane canvas').length;
      layer.show(dataset);
      layer.setMode('heatmap');
      testMap.panBy([8, 6], { animate: false });
      const rejected = document.querySelectorAll('.occurrence-marker, .occurrence-density-pane canvas').length;
      return { singleton, clustered, heated, after, rejected };
    });
    assert.deepEqual(result, { singleton: 0, clustered: 1, heated: 1, after: 0, rejected: 0 });
    assert.ok(calls.length >= 3 && calls.every(target => target.pathname.startsWith('/v1/species/')
      && !['country', 'geometry', 'month', 'speciesKey'].some(key => target.searchParams.has(key))));
    assert.deepEqual(failures, []);
    assert.equal(await find('.atlas').evaluate(node => node.clientWidth === node.scrollWidth), true);
    console.log(`${width}×${height} PASS`);
  } finally {
    await context.close();
  }
}

(async () => {
  const executablePath = process.env.TERRA_CHROMIUM;
  const browser = await chromium.launch(executablePath ? { executablePath, args: ['--no-sandbox'] } : {});
  try {
    for (const [width, height] of viewports) await check(browser, width, height);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

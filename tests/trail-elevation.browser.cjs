const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8798/Terra-greece/';
const vendor = path.join(__dirname, '../vendor/leaflet');
const leaf = fs.readFileSync(path.join(vendor, 'leaflet.js'), 'utf8');
const tile = fs.readFileSync(path.join(vendor, 'images/layers.png'));
const line = (lat, start, end) => [{ lat, lon: start }, { lat, lon: end }];
const payload = { elements: [
  { type: 'way', id: 21, tags: { highway: 'path', name: 'Δοκιμαστικό μονοπάτι' }, geometry: line(40.09, 22.3575, 22.3625) },
  { type: 'relation', id: 55, tags: { type: 'route', route: 'hiking', name: 'Δοκιμαστική σχέση' },
    members: [line(40.0913, 22.3575, 22.3600), line(40.092, 22.361, 22.3635)].map(geometry => ({ type: 'way', geometry })) },
] };

async function checkViewport(browser, width, height) {
  const mobile = width < 800;
  const context = await browser.newContext({ ...(mobile ? devices['iPhone 13'] : {}), viewport: { width, height } });
  try {
    const page = await context.newPage();
    await page.addInitScript(() => {
      const now = Date.now;
      window.elevationTestOffset = 0;
      Date.now = () => now() + window.elevationTestOffset;
    });
    const requests = [];
    const gbif = [];
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(15000);
    await page.route('**/vendor/leaflet/leaflet.js', route => route.fulfill({
      body: leaf + '\nL.Map.addInitHook(function () { window.testMap = this; });', contentType: 'text/javascript',
    }));
    await page.route(/^https:\/\//, route => {
      const target = new URL(route.request().url());
      if (target.hostname === 'ovp.dresel.systems') return route.fulfill({ json: payload });
      if (target.hostname === 'api.gbif.org') gbif.push(target.pathname);
      if (target.hostname === 'api.open-meteo.com' && target.pathname === '/v1/elevation') {
        const points = target.searchParams.get('latitude').split(',');
        requests.push(points.length);
        assert.ok(points.length < 101);
        if (requests.length === 2) return route.fulfill({ status: 500, json: {} });
        const elevation = points.map((_, i) => requests.length === 3 && i === 1 ? null : 400 + i * 10);
        return route.fulfill({ json: { elevation } });
      }
      return route.fulfill({ body: tile, contentType: 'image/png' });
    });

    const find = selector => page.locator(selector);
    const panel = find('.trail-elevation');
    const load = panel.getByRole('button', { name: 'Υπολογισμός υψομετρικού προφίλ' });
    const way = find('[data-trail-key="way/21"]');
    const relation = find('[data-trail-key="relation/55"]');
    const view = () => page.evaluate(() => [testMap.getCenter().lat, testMap.getCenter().lng, testMap.getZoom()]);
    const advance = () => page.evaluate(() => { window.elevationTestOffset += 4000; });

    await page.goto(url);
    if (mobile) await find('#menuToggle').click();
    await find('#btnTrails').click();
    await find('#trailVisibility').check();
    await find('#trailScopeLocal').check();
    await page.evaluate(() => testMap.setView([40.09, 22.36], 15, { animate: false }));
    const currentView = await view();
    await find('#exploreTrails').click();
    await find('#trailStatus').getByText(/χαρτογραφημένα στοιχεία/).waitFor();
    await find('#trailResultsSummary').click();
    await way.click();
    assert.match(await panel.innerText(), /Οριζόντιο μήκος χαρτογραφημένης γεωμετρίας: \d+ m/);
    assert.deepEqual(requests, []);
    await load.focus();
    await page.keyboard.press('Enter');
    const chart = panel.getByRole('img', { name: 'Διάγραμμα δειγματοληψίας υψομέτρου' });
    await chart.waitFor();
    assert.match(await panel.innerText(), /Συνολική ανάβαση\s+50 m/);
    const numerical = panel.locator('summary');
    await numerical.focus();
    await page.keyboard.press('Enter');
    await panel.getByRole('table').waitFor();
    assert.equal(await panel.locator('tbody tr').count(), requests[0]);
    assert.deepEqual(await view(), currentView);
    assert.equal(await panel.evaluate(element => element.scrollWidth === element.clientWidth), true);

    await relation.click();
    assert.match(await panel.innerText(), /Άθροισμα διαθέσιμων τμημάτων μελών: \d+ m/);
    await advance();
    await load.click();
    await panel.getByRole('status').getByText(/Τα υψόμετρα δεν ήταν διαθέσιμα/).waitFor();
    assert.match(await panel.innerText(), /Άθροισμα διαθέσιμων τμημάτων μελών: \d+ m/);
    await advance();
    await load.click();
    await chart.waitFor();
    assert.equal(await chart.locator('line[stroke-dasharray]').count(), 1);
    assert.match(await panel.innerText(), /Συνολική ανάβαση\s+Μη διαθέσιμο/);
    await panel.locator('summary').click();
    await panel.getByRole('table').getByText('Μη διαθέσιμο', { exact: true }).waitFor();

    await way.click();
    await load.click();
    await chart.waitFor();
    assert.equal(requests.length, 3);
    assert.deepEqual(await view(), currentView);
    await find('#trailVisibility').uncheck();
    assert.equal(await panel.isVisible(), false);
    assert.ok(gbif.every(endpoint => endpoint.startsWith('/v1/species/')));
    assert.deepEqual(errors, []);
    console.log(`${width}×${height} PASS`);
  } finally {
    await context.close();
  }
}

(async () => {
  const executablePath = process.env.TERRA_CHROMIUM;
  const browser = await chromium.launch(executablePath ? { executablePath, args: ['--no-sandbox'] } : {});
  try {
    for (const [width, height] of [[1440, 900], [800, 600], [390, 844], [320, 568], [740, 390]]) {
      await checkViewport(browser, width, height);
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});


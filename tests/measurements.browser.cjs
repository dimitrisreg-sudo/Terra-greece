const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8798/Terra-greece/';
const vendor = path.join(__dirname, '../vendor/leaflet');
const leaf = fs.readFileSync(path.join(vendor, 'leaflet.js'), 'utf8');
const tile = fs.readFileSync(path.join(vendor, 'images/layers.png'));
const line = [[22.3575, 40.09], [22.3625, 40.09]];
const feature = { type: 'Feature', properties: { name: 'Συνθετική γραμμή' },
  geometry: { type: 'LineString', coordinates: line } };
const trail = { elements: [{ type: 'way', id: 21, tags: { highway: 'path', name: 'Συνθετικό μονοπάτι' },
  geometry: line.map(([lon, lat]) => ({ lat, lon })) }] };
const species = { key: 5231190, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Passer domesticus', kingdom: 'Animalia' };

async function check(browser, width, height) {
  const mobile = width < 800;
  const context = await browser.newContext({ ...(mobile ? devices['iPhone 13'] : {}), viewport: { width, height } });
  try {
    await context.addInitScript(() => {
      const gps = { starts: 0, stops: 0 };
      Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
        watchPosition(success) { gps.starts++; gps.fix = success; return 73; },
        clearWatch(id) { if (id === 73) gps.stops++; },
        getCurrentPosition() { throw new Error('Unexpected GPS request'); },
      } });
      window.testGps = gps;
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    const remote = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/vendor/leaflet/leaflet.js', route => route.fulfill({
      body: leaf + '\nL.Map.addInitHook(function () { window.testMap = this; });', contentType: 'text/javascript',
    }));
    await page.route(/^https?:\/\//, route => {
      const request = route.request();
      const target = new URL(request.url());
      if (target.origin === new URL(url).origin) return route.fallback();
      remote.push({ target, type: request.resourceType() });
      if (target.hostname === 'ovp.dresel.systems') return route.fulfill({ json: trail });
      if (target.hostname === 'api.gbif.org') {
        return route.fulfill({ json: target.pathname.endsWith('/parents') ? [{ key: 1 }] : { results: [species], endOfRecords: true } });
      }
      return route.fulfill({ contentType: 'image/png', body: tile });
    });
    const find = id => page.locator('#' + id);
    const nav = async id => {
      if (mobile && await page.locator('.atlas.species-reading').count()) {
        await page.locator('#closeSheet').click();
      }
      if (mobile) await find('menuToggle').click();
      await find(id).click();
    };
    const mode = value => find('measureMode').selectOption(value);
    const view = () => page.evaluate(() => [testMap.getCenter().lat, testMap.getCenter().lng, testMap.getZoom()]);
    const sameView = async expected => {
      const current = await view();
      assert.equal(current[2], expected[2]);
      const pixels = await page.evaluate(([before, after]) =>
        testMap.project(before.slice(0, 2), before[2]).distanceTo(testMap.project(after.slice(0, 2), after[2])), [expected, current]);
      assert.ok(pixels <= 1, 'Viewport resize shifted the map by ' + pixels + ' pixels');
    };
    const gps = () => page.evaluate(() => [testGps.starts, testGps.stops]);
    const point = async (lat, lon, control = 'measureSubmit') => {
      await find('measureLat').fill(String(lat));
      await find('measureLon').fill(String(lon));
      await find(control).click();
    };
    const clickMap = async () => {
      const screen = await page.evaluate(() => {
        const rect = testMap.getContainer().getBoundingClientRect();
        const p = testMap.latLngToContainerPoint([40.09, 22.36]);
        return [rect.x + p.x, rect.y + p.y];
      });
      if (mobile) await page.touchscreen.tap(...screen);
      else await page.mouse.click(...screen);
    };
    const layerCount = () => page.evaluate(() => {
      let count = 0;
      testMap.eachLayer(layer => { if (layer instanceof L.Path && layer.options?.pane === 'measurements') count++; });
      return count;
    });
    const storage = () => page.evaluate(() => [localStorage.length, sessionStorage.length]);

    await page.goto(url);
    await page.evaluate(() => testMap.setView([40.09, 22.36], 15, { animate: false }));
    const savedView = await view();
    const savedStorage = await storage();
    await nav('btnSpecies');
    await find('loadSpecies').click();
    await page.locator('[data-species-key="5231190"]').waitFor();
    await find('speciesSearch').fill('Passer');
    await nav('btnMeasurements');
    await nav('btnSpecies');
    assert.equal(await find('speciesSearch').inputValue(), 'Passer');
    await page.locator('[data-species-key="5231190"]').waitFor();

    await nav('btnLayers');
    await find('gisFiles').setInputFiles({ name: 'synthetic.geojson', mimeType: 'application/geo+json', buffer: Buffer.from(JSON.stringify(feature)) });
    await find('gisStatus').getByText(/Εισήχθησαν 1/).waitFor();
    await nav('btnTrails');
    await find('trailVisibility').check();
    await find('trailScopeLocal').check();
    await find('exploreTrails').click();
    await find('trailStatus').getByText(/χαρτογραφημένα στοιχεία/).waitFor();
    await find('trailResultsSummary').click();
    await page.locator('[data-trail-key="way/21"]').click();
    const planner = page.getByRole('button', { name: 'Σχεδιασμός διαδρομής', exact: true });
    const mapped = page.getByRole('button', { name: 'Χαρτογραφημένα μονοπάτια', exact: true });
    await planner.click();
    for (const [lon, lat] of line) {
      await find('routeLat').fill(String(lat));
      await find('routeLon').fill(String(lon));
      await find('routeAddCoordinates').click();
    }
    await find('routeSummary').getByText(/2 σημεία · 1 τμήμα/).waitFor();
    await find('routeAddMap').click();
    const firstMeasurementRequest = remote.length;
    await nav('btnMeasurements');
    await sameView(savedView);
    assert.deepEqual(await gps(), [0, 0]);
    assert.equal(await find('sheetTitle').evaluate(el => el === document.activeElement), true);
    assert.equal(await page.locator('.measurement-panel').evaluate(el => el.scrollWidth === el.clientWidth), true);
    const tapSize = await find('measureExit').boundingBox();
    assert.ok(tapSize.height >= 44);
    await clickMap();
    await find('measureResult').getByText(/1 κορυφές/).waitFor();
    assert.ok(await layerCount() > 0);
    assert.equal(await find('info').isVisible(), false);
    await point(40.092, '22,36');
    await find('measureResult').getByText(/2 κορυφές · Απόσταση .* m/).waitFor();
    await find('measureVertex').selectOption('0');
    await point(40.091, 22.36, 'measureReplace');
    assert.equal(await find('measureLat').inputValue(), '40.091');
    await find('measureMove').click();
    await clickMap();
    assert.notEqual(await find('measureLat').inputValue(), '40.091');
    await find('measureRemove').click();
    await find('measureResult').getByText(/1 κορυφές/).waitFor();
    await find('measureUndo').focus();
    await page.keyboard.press('Enter');
    await find('measureResult').getByText(/2 κορυφές/).waitFor();
    await find('measureClear').click();
    await find('measureResult').getByText(/0 κορυφές/).waitFor();
    await find('measureUndo').click();
    await mode('area');
    for (const [lat, lon] of [[0, 179], [0, -179], [1, -179], [1, 179]]) await point(lat, lon);
    await find('measureResult').getByText(/4 κορυφές · Περίμετρος .* Εμβαδόν .*m²/).waitFor();
    await find('measureVertex').selectOption('3');
    await point(-1, 180, 'measureReplace');
    await find('measureResult').getByText(/εμβαδόν μη διαθέσιμα/).waitFor();
    await find('measureMessage').getByText(/τέμνεται/).waitFor();
    await find('measureUndo').click();
    await mode('coordinates');
    await point(40.09, 22.36);
    assert.equal(await find('measureCopy').inputValue(), '40.0900000, 22.3600000');
    await find('measureResult').getByText(/Χειροκίνητη εισαγωγή/).waitFor();
    await clickMap();
    await find('measureResult').getByText(/Επιλογή χάρτη/).waitFor();
    await point(91, 22.36);
    await find('measureMessage').getByText(/Δώσε πλάτος/).waitFor();
    await mode('distance');
    await find('measureResult').getByText(/2 κορυφές/).waitFor();
    await sameView(savedView);
    assert.deepEqual(await storage(), savedStorage);
    assert.deepEqual(await gps(), [0, 0]);
    assert.ok(remote.slice(firstMeasurementRequest).every(item => item.type === 'image'));
    await find('measureExit').click();
    assert.equal(await layerCount(), 0);
    assert.equal(await find('sheet').isVisible(), false);
    assert.equal(await find(mobile ? 'menuToggle' : 'btnMeasurements').evaluate(el => el === document.activeElement), true);

    await nav('btnTrails');
    await mapped.click();
    assert.equal(await page.locator('[data-trail-key="way/21"]').getAttribute('aria-pressed'), 'true');
    await planner.click();
    await find('routeSummary').getByText(/2 σημεία · 1 τμήμα/).waitFor();
    await nav('btnLayers');
    assert.equal(await page.locator('#gisLayers input[type=checkbox]').isChecked(), true);
    await find('btnLocate').click();
    await find('startGps').click();
    await page.evaluate(() => testGps.fix({ coords: { latitude: 40.09, longitude: 22.36, accuracy: 5 }, timestamp: Date.now() }));
    await find('gpsAccuracy').getByText('±5 m').waitFor();
    await find('gpsFollow').check();
    const gpsView = await view();
    await nav('btnMeasurements');
    assert.deepEqual(await gps(), [1, 0]);
    await page.evaluate(() => testGps.fix({ coords: { latitude: 40.0903, longitude: 22.363, accuracy: 6 }, timestamp: Date.now() }));
    await sameView(gpsView);
    await find('measureExit').click();
    await find('gpsAccuracy').getByText('±6 m').waitFor();
    assert.equal(await find('gpsFollow').isChecked(), false);
    assert.deepEqual(await gps(), [1, 0]);
    await find('stopGps').click();
    assert.deepEqual(await gps(), [1, 1]);
    assert.equal(remote.filter(({ target }) => target.hostname === 'ovp.dresel.systems').length, 1);
    assert.ok(remote.every(({ target }) => !/\/occurrence(?:\/|$)/.test(target.pathname)));
    assert.deepEqual(errors, []);
    console.log(`${width}×${height} PASS`);
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [width, height] of [[1440, 900], [800, 600], [390, 844], [320, 568], [740, 390]]) {
      await check(browser, width, height);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });


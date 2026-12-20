const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8798/Terra-greece/';
const vendor = path.join(__dirname, '../vendor/leaflet');
const leaf = fs.readFileSync(path.join(vendor, 'leaflet.js'), 'utf8');
const tile = fs.readFileSync(path.join(vendor, 'images/layers.png'));
const species = { key: 5231190, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Passer domesticus', kingdom: 'Animalia' };
const features = Array.from({ length: 1000 }, (_, i) => ({
  type: 'Feature', properties: { name: 'Δοκιμή ' + i },
  geometry: { type: 'LineString', coordinates: [[22.35, 40.09 + i / 100000], [22.36, 40.09 + i / 100000]] },
}));
const shape = (name, selected) => ({ name: name + '.geojson', mimeType: 'application/geo+json',
  buffer: Buffer.from(JSON.stringify({ type: 'FeatureCollection', features: selected })) });
const viewports = [[1440, 900], [800, 600], [390, 844], [320, 568], [740, 390]];

async function check(browser, width, height) {
  const mobile = width < 800;
  const context = await browser.newContext({ ...(mobile ? devices['iPhone 13'] : {}), viewport: { width, height } });
  try {
    await context.addInitScript(() => {
      const gps = { started: 0, stopped: 0 };
      Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
        watchPosition(success) { gps.started++; gps.fix = success; return 73; },
        clearWatch(id) { if (id === 73) gps.stopped++; },
      } });
      window.testGps = gps;
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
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
      remote.push(target);
      if (target.hostname === 'api.gbif.org') return route.fulfill({ json: target.pathname.endsWith('/parents') ? [{ key: 1 }] : { results: [species], endOfRecords: true } });
      if (target.hostname === 'tiles.macrostrat.org') return route.fulfill({ status: 503, body: '' });
      return route.fulfill({ body: tile, contentType: 'image/png' });
    });
    const el = id => page.locator('#' + id);
    const nav = async id => {
      if (mobile && await page.locator('.atlas.species-reading').count()) {
        await page.locator('#closeSheet').click();
      }
      if (mobile) await el('menuToggle').click();
      await el(id).click();
    };
    const view = () => page.evaluate(() => [testMap.getCenter().lat, testMap.getCenter().lng, testMap.getZoom()]);
    const sameView = async expected => {
      const current = await view();
      assert.equal(current[2], expected[2]);
      const distance = await page.evaluate(([before, after]) =>
        testMap.project(before.slice(0, 2), before[2]).distanceTo(testMap.project(after.slice(0, 2), after[2])), [expected, current]);
      assert.ok(distance <= 1, 'Viewport changed by ' + distance + ' pixels');
    };
    const panes = () => page.evaluate(() => ['atlas-basemap', 'atlas-geology'].map(name =>
      testMap.getPane(name).querySelectorAll('img').length));
    const gps = () => page.evaluate(() => [testGps.started, testGps.stopped]);
    const manager = page.locator('.layer-manager');

    await page.goto(url);
    await nav('btnSpecies');
    await el('loadSpecies').click();
    await page.locator('[data-species-key="5231190"]').waitFor();
    await el('speciesSearch').fill('Passer');
    await page.evaluate(() => testMap.setZoom(19, { animate: false }));
    const saved = await view();
    await nav('btnLayers');
    assert.deepEqual(await manager.getByRole('group').all().then(groups => Promise.all(groups.map(group => group.locator('legend').textContent()))),
      ['Υπόβαθρα', 'Φυσικό περιβάλλον', 'Μονοπάτια και διαδρομές', 'Προσωπικά και εισαγόμενα δεδομένα', 'Προσωρινά εργαλεία']);
    assert.equal(await manager.locator('input[name=base]').count(), 4);
    await el('base-topo').check();
    await sameView(saved);
    assert.deepEqual(await manager.locator('input[name=base]:checked').evaluateAll(nodes => nodes.map(node => node.value)), ['topo']);
    await el('geocheck').check();
    await el('geocheck-layer-status').getByText(/Αποτυχία φόρτωσης/).waitFor();
    assert.ok((await panes()).every(count => count > 0));
    await el('geocheck').uncheck();
    assert.equal((await panes())[1], 0);
    assert.equal(await manager.getByText(/Κελιά καταγραφών/).count(), 0);
    assert.equal(await manager.evaluate(node => node.scrollWidth === node.clientWidth), true);
    await el('manager-published-trails').check();
    await el('manager-published-trails-layer-status').getByText(/40 τμήματα/).waitFor();
    assert.equal(await page.evaluate(() => {
      let count = 0;
      testMap.eachLayer(layer => { if (layer.options?.pane === 'published-trails' && layer.feature && layer.options.interactive) count++; });
      return count;
    }), 40);
    await el('manager-published-trails').uncheck();
    assert.equal(await page.evaluate(() => {
      let count = 0; testMap.eachLayer(layer => { if (layer.options?.pane === 'published-trails' && layer.feature) count++; });
      return count;
    }), 0);
    await el('manager-trails').check();
    await el('manager-route').uncheck();
    await el('manager-places').uncheck();

    await el('gisFiles').setInputFiles(shape('regional', features));
    await el('gisStatus').getByText(/Εισήχθησαν 1/).waitFor();
    await el('gisFiles').setInputFiles(shape('other', features.slice(0, 1)));
    await el('gisStatus').getByText(/Εισήχθησαν 1/).waitFor();
    const rows = el('gisLayers').locator(':scope > section');
    assert.equal(await rows.count(), 2);
    const first = rows.first();
    await first.getByText('Μεταδεδομένα και εμφάνιση', { exact: true }).click();
    await first.getByLabel('Χρώμα επιπέδου').fill('#cc0000');
    await first.getByLabel('Αδιαφάνεια γραμμής (%)').fill('45');
    await first.getByRole('button', { name: 'Πιο μπροστά' }).click();
    await rows.last().getByText(/regional\.geojson · EPSG/).waitFor();
    const stacking = await page.evaluate(() => {
      const ids = ['atlas-basemap', 'atlas-geology', 'local-gis', 'hiking-trails', 'published-trails', 'planned-route',
        'personal-places', 'measurements', 'gps-location'];
      let count = 0;
      let top;
      testMap.eachLayer(layer => {
        if (layer.options?.pane === 'local-gis' && layer.feature) {
          count++;
          top = layer._renderer._drawLast.layer.options;
        }
      });
      return { values: ids.map(id => Number(testMap.getPane(id).style.zIndex)), count, color: top.color, opacity: top.opacity };
    });
    assert.deepEqual(stacking, { values: [200, 250, 410, 415, 416, 425, 430, 445, 470], count: 1001, color: '#cc0000', opacity: .45 });
    await rows.last().getByRole('checkbox').uncheck();
    await nav('btnTrails');
    assert.equal(await el('trailVisibility').isChecked(), true);
    await el('trailVisibility').uncheck();
    await page.getByRole('button', { name: 'Σχεδιασμός διαδρομής', exact: true }).click();
    assert.equal(await el('routeVisible').isChecked(), false);
    await el('routeVisible').check();
    await nav('btnFavorites');
    assert.equal(await el('placeVisibility').isChecked(), false);
    await el('placeVisibility').check();
    await el('placeNew').click();
    await el('placeName').fill('Ιδιωτικό δοκιμαστικό');
    await el('placeLat').fill('35.125');
    await el('placeLon').fill('62.75');
    await page.getByRole('button', { name: 'Αποθήκευση σημείου' }).click();
    await page.waitForLoadState('networkidle');
    await el('placeZoom').click();
    const privatePosition = await view();
    const afterZoom = remote.length;
    await nav('btnLayers');
    await sameView(privatePosition);
    assert.equal(await el('manager-trails').isChecked(), false);
    assert.equal(await el('manager-route').isChecked(), true);
    assert.equal(await el('manager-places').isChecked(), true);
    assert.equal(await rows.last().getByRole('checkbox').isChecked(), false);
    assert.equal(await rows.last().getByRole('button', { name: 'Μετάβαση: regional.geojson' }).isDisabled(), true);
    await el('base-osm').check();
    await el('geocheck').check();
    await el('geocheck-layer-status').getByText(/Αναστολή/).waitFor();
    assert.deepEqual(await panes(), [0, 0]);
    assert.equal(remote.length, afterZoom);
    await el('closeSheet').click();
    await el('placePrivate').waitFor();
    await sameView(privatePosition);
    await el('placeReturn').click();
    await sameView(saved);
    await el('btnLocate').click();
    await el('startGps').click();
    await page.evaluate(() => testGps.fix({ coords: { latitude: 38, longitude: 26.75, accuracy: 5 }, timestamp: Date.now() }));
    await el('gpsFollow').check();
    await el('gpsPrivacy').waitFor();
    const gpsView = await view();
    const privateGpsRequests = remote.length;
    await nav('btnLayers');
    await el('manager-gps-layer-status').getByText(/Ενεργή συνεδρία/).waitFor();
    await el('base-sat').check();
    await el('geocheck').uncheck();
    assert.deepEqual(await panes(), [0, 0]);
    assert.equal(remote.length, privateGpsRequests);
    assert.deepEqual(await gps(), [1, 0]);
    await sameView(gpsView);
    await el('closeSheet').click();
    await el('gpsAccuracy').getByText('±5 m').waitFor();
    await el('stopGps').click();
    assert.deepEqual(await gps(), [1, 1]);

    await nav('btnMeasurements');
    await el('measureLat').fill('40.1');
    await el('measureLon').fill('22.35');
    await el('measureSubmit').click();
    await nav('btnLayers');
    await el('manager-measurements-layer-status').getByText(/Πρόχειρο/).waitFor();
    await nav('btnMeasurements');
    await el('measureResult').getByText(/1 κορυφές/).waitFor();
    await nav('btnSpecies');
    assert.equal(await el('speciesSearch').inputValue(), 'Passer');
    assert.ok(remote.every(target => !/\/occurrence(?:\/|$)/.test(target.pathname) && target.hostname !== 'ovp.dresel.systems'));
    assert.deepEqual(errors, []);
    console.log(`${width}×${height} PASS`);
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch();
  try { for (const [width, height] of viewports) await check(browser, width, height); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

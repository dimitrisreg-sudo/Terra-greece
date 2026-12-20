const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8798/Terra-greece/';
const vendor = path.join(__dirname, '../vendor/leaflet');
const leaf = fs.readFileSync(path.join(vendor, 'leaflet.js'), 'utf8');
const tile = fs.readFileSync(path.join(vendor, 'images/layers.png'));
const species = { key: 5231190, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Passer domesticus', kingdom: 'Animalia' };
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
      if (target.hostname === 'www.geogreece.gr' && target.pathname === '/images/vlastisi0.jpg') {
        return route.fulfill({ contentType:'image/svg+xml', headers:{'access-control-allow-origin':'*'}, body:'<svg xmlns="http://www.w3.org/2000/svg" width="1757" height="2208"><rect width="1757" height="2208" fill="#9dbf70"/></svg>' });
      }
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
      ['Υπόβαθρα', 'Φυσικό περιβάλλον', 'Μονοπάτια και διαδρομές', 'Προσωρινά εργαλεία']);
    assert.equal(await manager.locator('input[name=base]').count(), 5);
    await el('base-vegetation').check();
    await sameView(saved);
    await el('base-vegetation-layer-status').getByText('Διαθέσιμο',{exact:true}).waitFor();
    await page.locator('.vegetation-map-tile.leaflet-tile-loaded').first().waitFor();
    assert.ok(await page.locator('.vegetation-map-tile.leaflet-tile-loaded').evaluateAll(nodes=>nodes.some(c=>{
      const sample=c.getContext('2d').getImageData(128,128,1,1).data;
      return sample[3]===255;
    })));
    const legend = page.locator('#map .vegetation-map-legend');
    await el('closeSheet').click();
    await legend.waitFor({state:'visible'});
    assert.equal(await legend.getAttribute('open'), '');
    assert.equal(await legend.locator('li').count(), 10);
    assert.ok(await legend.evaluate(node => {
      const box = node.getBoundingClientRect();
      return box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight;
    }), 'Legend fits inside viewport');
    await legend.locator('summary').click();
    assert.equal(await legend.getAttribute('open'), null);
    await legend.locator('summary').click();
    assert.equal(await legend.getAttribute('open'), '');
    await sameView(saved);
    await nav('btnLayers');
    await el('base-topo').check();
    await legend.waitFor({state:'detached'});
    await sameView(saved);
    assert.deepEqual(await manager.locator('input[name=base]:checked').evaluateAll(nodes => nodes.map(node => node.value)), ['topo']);
    await el('geocheck').check();
    await el('geocheck-layer-status').getByText(/Αποτυχία φόρτωσης/).waitFor();
    assert.ok((await panes()).every(count => count > 0));
    await el('geocheck').uncheck();
    assert.equal((await panes())[1], 0);
    assert.equal(await manager.getByText(/Κελιά καταγραφών/).count(), 0);
    assert.equal(await manager.evaluate(node => node.scrollWidth === node.clientWidth), true);
    assert.equal(await el('manager-published-trails').count(), 0);
    await el('manager-trails').check();
    await el('manager-route').uncheck();
    assert.equal(await el('manager-places').count(), 0);
    assert.equal(await el('gisFiles').count(), 0);
    assert.equal(await manager.getByText('Προσωπικά και εισαγόμενα δεδομένα',{exact:true}).count(),0);
    const stacking = await page.evaluate(() => {
      const ids = ['atlas-basemap', 'atlas-geology', 'local-gis', 'hiking-trails', 'planned-route',
        'personal-places', 'measurements', 'gps-location'];
      return ids.map(id => Number(testMap.getPane(id).style.zIndex));
    });
    assert.deepEqual(stacking, [200, 250, 410, 415, 425, 430, 445, 470]);
    await nav('btnTrails');
    assert.equal(await el('trailVisibility').isChecked(), true);
    await el('trailVisibility').uncheck();
    await page.getByRole('button', { name: 'Σχεδιασμός διαδρομής', exact: true }).click();
    assert.equal(await el('routeVisible').isChecked(), false);
    await el('routeVisible').check();
    await nav('btnFavorites');
    assert.equal(await el('placeVisibility').isChecked(), true);
    await el('placeVisibility').uncheck();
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
    assert.equal(await el('manager-places').count(), 0);
    assert.equal(await el('gisFiles').count(), 0);
    await el('base-vegetation').check();
    assert.equal(await legend.count(), 0);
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



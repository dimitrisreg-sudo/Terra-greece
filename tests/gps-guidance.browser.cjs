const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8798/Terra-greece/';
const vendor = path.join(__dirname, '../vendor/leaflet');
const leaf = fs.readFileSync(path.join(vendor, 'leaflet.js'), 'utf8');
const tile = fs.readFileSync(path.join(vendor, 'images/layers.png'));
const gpx = `<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="Fixture">
<trk><name>Κοντινό ίχνος</name><trkseg><trkpt lat="38" lon="23.70"/><trkpt lat="38" lon="23.72"/></trkseg></trk>
<trk><name>Μακρινό ίχνος</name><trkseg><trkpt lat="38.07" lon="23.70"/><trkpt lat="38.07" lon="23.72"/></trkseg></trk>
</gpx>`;

async function checkViewport(browser, width, height) {
  const mobile = width < 800;
  const context = await browser.newContext({ ...(mobile ? devices['iPhone 13'] : {}), viewport: { width, height } });
  try {
    await context.addInitScript(() => {
      let visibility = 'visible';
      let serial = 0;
      const data = { watches: [], cleared: [], latest: null };
      Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
        watchPosition(success, failure, options) {
          const id = serial++;
          data.watches.push({ id, success, failure, options });
          data.latest = id;
          return id;
        },
        clearWatch(id) { data.cleared.push(id); },
        getCurrentPosition() { throw new Error('Unexpected non-session geolocation'); },
      } });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
      window.mockGps = {
        count: () => data.watches.length,
        cleared: () => data.cleared,
        fix(lat, lon, accuracy, age = 0, id = data.latest) {
          data.watches.find(watch => watch.id === id).success({
            coords: { latitude: lat, longitude: lon, accuracy }, timestamp: Date.now() - age,
          });
        },
        error(code) { data.watches[data.latest].failure({ code }); },
        hide() { visibility = 'hidden'; document.dispatchEvent(new Event('visibilitychange')); },
        show() { visibility = 'visible'; document.dispatchEvent(new Event('visibilitychange')); },
      };
    });
    const page = await context.newPage();
    const errors = [];
    const remote = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(15000);
    await page.route('**/vendor/leaflet/leaflet.js', route => route.fulfill({
      body: leaf + '\nL.Map.addInitHook(function () { window.testMap = this; });', contentType: 'text/javascript',
    }));
    await page.route(/^https:\/\//, route => {
      remote.push(route.request().url());
      return route.fulfill({ contentType: 'image/png', body: tile });
    });
    const find = id => page.locator('#' + id);
    const nav = async id => {
      if (mobile) await find('menuToggle').click();
      await find(id).click();
    };
    const positionLayers = () => page.evaluate(() => {
      const result = [];
      testMap.eachLayer(layer => { if (layer.options?.pane === 'gps-location' && layer instanceof L.CircleMarker) result.push(layer.getRadius()); });
      return result.sort((a, b) => (a ?? 0) - (b ?? 0));
    });
    const view = () => page.evaluate(() => [testMap.getCenter().lat, testMap.getCenter().lng, testMap.getZoom()]);
    const fix = (...args) => page.evaluate(values => mockGps.fix(...values), args);

    await page.goto(url);
    await nav('btnTrails');
    await page.getByRole('button', { name: 'Σχεδιασμός διαδρομής', exact: true }).click();
    await find('routeImport').setInputFiles({ name: 'fixture.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(gpx) });
    await find('routeStatus').getByText('Το GPX εισήχθη τοπικά.').waitFor();
    await find('btnLocate').click();
    const start = find('startGps');
    const stop = find('stopGps');
    const status = find('gpsSessionStatus');
    assert.equal(await page.evaluate(() => mockGps.count()), 0);
    const originalView = await view();
    await start.focus();
    await page.keyboard.press('Enter');
    assert.equal(await stop.evaluate(el => el === document.activeElement), true);
    await page.evaluate(() => mockGps.error(1));
    await status.getByText(/Δεν δόθηκε άδεια/).waitFor();
    assert.deepEqual(await page.evaluate(() => mockGps.cleared()), [0]);
    await start.click();
    await fix(38.00001, 23.71, 5);
    await find('gpsGuidance').getByText('Κοντά στη χαραγμένη γραμμή.').waitFor();
    assert.match(await find('gpsAccuracy').innerText(), /±5 m/);
    assert.deepEqual(await positionLayers(), [5, 8]);
    assert.deepEqual(await view(), originalView);

    await find('gpsRoute').selectOption('1');
    await find('gpsGuidance').getByText('Πιθανή απόκλιση από τη χαραγμένη γραμμή.').waitFor();
    await fix(38.00002, 23.71, 200);
    await find('gpsGuidance').getByText('Αβέβαιη θέση σε σχέση με τη γραμμή.').waitFor();
    await page.evaluate(() => mockGps.error(3));
    await status.getByText(/Έληξε ο χρόνος/).waitFor();
    assert.equal(await find('gpsDistance').innerText(), 'Μη διαθέσιμη');
    assert.deepEqual(await positionLayers(), []);
    await fix(38.00002, 23.71, 200, 30000);
    assert.equal(await find('gpsDistance').innerText(), 'Μη διαθέσιμη');

    await find('gpsRoute').selectOption('0');
    await fix(38.00003, 23.71, 8);
    await find('gpsGuidance').getByText('Κοντά στη χαραγμένη γραμμή.').waitFor();
    await page.waitForLoadState('networkidle');
    const counter = remote.length;
    await page.evaluate(() => testMap.fire('click', { latlng: L.latLng(38.00003, 23.71) }));
    assert.equal(await find('info').isVisible(), false);
    await find('gpsFollow').check();
    await find('gpsPrivacy').waitFor();
    assert.ok(Math.abs((await view())[0] - 38.00003) < .001);
    await page.evaluate(() => testMap.panBy([10, 10], { animate: false }));
    assert.equal(await find('gpsFollow').isChecked(), false);
    const dragged = await view();
    await fix(38.00004, 23.71, 8);
    assert.deepEqual(await view(), dragged);
    assert.equal(remote.length, counter);
    await page.evaluate(() => mockGps.hide());
    await status.getByText(/GPS είναι σε αναμονή/).waitFor();
    assert.deepEqual(await positionLayers(), []);
    assert.deepEqual(await view(), originalView);
    await page.evaluate(() => mockGps.show());
    assert.equal(await page.evaluate(() => mockGps.count()), 3);
    await status.getByText(/Αναμονή για άδεια/).waitFor();

    await page.evaluate(() => mockGps.error(2));
    await status.getByText(/εντοπισμός δεν είναι διαθέσιμος/).waitFor();
    await fix(38.00004, 23.71, 6);
    await find('gpsGuidance').getByText('Κοντά στη χαραγμένη γραμμή.').waitFor();
    await stop.click();
    assert.equal(await start.evaluate(el => el === document.activeElement), true);
    await fix(39, 24, 6);
    assert.deepEqual(await positionLayers(), []);
    await start.click();
    await fix(38.00005, 23.71, 7);
    await find('gpsFollow').check();
    await find('gpsPrivacy').waitFor();
    await find('closeSheet').click();
    assert.deepEqual(await page.evaluate(() => mockGps.cleared()), [0, 1, 2]);
    assert.equal(await find('btnLocate').evaluate(el => el === document.activeElement), true);
    assert.deepEqual(await positionLayers(), [7, 8]);
    await fix(38.00006, 23.71, 9);
    assert.deepEqual(await positionLayers(), [8, 9]);
    assert.ok(Math.abs((await view())[0] - 38.00006) < .001);
    await find('btnLocate').click();
    assert.equal(await find('gpsFollow').isChecked(), true);
    await find('gpsAccuracy').getByText('±9 m').waitFor();
    assert.equal(await page.evaluate(() => mockGps.count()), 4);
    await find('closeSheet').click();

    await nav('btnTrails');
    assert.deepEqual(await page.evaluate(() => mockGps.cleared()), [0, 1, 2]);
    assert.deepEqual(await positionLayers(), [8, 9]);
    await page.getByRole('button', { name: 'Σχεδιασμός διαδρομής', exact: true }).click();
    await find('routeSummary').getByText(/4 σημεία/).waitFor();
    page.once('dialog', dialog => dialog.accept());
    await find('routeClear').click();
    await find('btnLocate').click();
    await find('gpsGuidance').getByText(/Δεν υπάρχει επιλέξιμη γραμμή/).waitFor();
    assert.equal(await find('sheetContent').evaluate(el => el.scrollWidth === el.clientWidth), true);
    assert.equal(await find('gpsFollow').isChecked(), false);
    assert.equal(await stop.isEnabled(), true);
    await find('closeSheet').click();
    // Reload with the GPS panel closed; only the activation preference is restored.
    assert.equal(await page.evaluate(() => localStorage.getItem('terra-greece:gps-enabled')), '1');
    await page.reload();
    await find('btnLocate').waitFor();
    await find('btnLocate').click();
    await status.getByText(/Αναμονή για άδεια/).waitFor();
    assert.equal(await page.evaluate(() => mockGps.count()), 1);
    assert.deepEqual(await positionLayers(), []);
    await fix(38.00007, 23.71, 11);
    await find('gpsAccuracy').getByText('±11 m').waitFor();
    await stop.click();
    assert.equal(await page.evaluate(() => localStorage.getItem('terra-greece:gps-enabled')), null);
    await page.reload();
    await find('btnLocate').click();
    await status.getByText(/ανενεργή/).waitFor();
    assert.equal(await page.evaluate(() => mockGps.count()), 0);
    assert.ok(remote.every(value => !/overpass|api\.gbif|open-meteo|macrostrat.*(lat=|lng=)/i.test(value)));
    assert.deepEqual(errors, []);
    console.log(`${width}×${height} PASS`);
  } finally { await context.close(); }
}

(async () => {
  const executablePath = process.env.TERRA_CHROMIUM;
  const browser = await chromium.launch(executablePath ? { executablePath, args: ['--no-sandbox'] } : {});
  try {
    for (const [width, height] of [[1440, 900], [800, 600], [390, 844], [320, 568], [740, 390]]) await checkViewport(browser, width, height);
  } finally { await browser.close(); }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

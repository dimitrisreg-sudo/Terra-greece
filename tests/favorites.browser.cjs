const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8798/Terra-greece/';
const vendor = path.join(__dirname, '../vendor/leaflet');
const leaf = fs.readFileSync(path.join(vendor, 'leaflet.js'), 'utf8');
const tile = fs.readFileSync(path.join(vendor, 'images/layers.png'));
const key = 'terra-greece:personal-places';

async function check(browser, width, height) {
  const mobile = width < 800;
  const context = await browser.newContext({ ...(mobile ? devices['iPhone 13'] : {}), viewport: { width, height } });
  try {
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
        watchPosition() { throw new Error('Unexpected GPS watch'); },
        getCurrentPosition() { throw new Error('Unexpected GPS request'); },
      } });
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
      return request.resourceType() === 'image' ? route.fulfill({ contentType: 'image/png', body: tile })
        : route.fulfill({ status: 503, json: {} });
    });
    const el = id => page.locator('#' + id);
    const nav = async id => {
      if (mobile) await el('menuToggle').click();
      await el(id).click();
    };
    const storage = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
    const view = () => page.evaluate(() => [testMap.getCenter().lat, testMap.getCenter().lng, testMap.getZoom()]);
    const sameView = async expected => {
      const current = await view();
      assert.equal(current[2], expected[2]);
      const pixels = await page.evaluate(([before, after]) =>
        testMap.project(before.slice(0, 2), before[2]).distanceTo(testMap.project(after.slice(0, 2), after[2])), [expected, current]);
      assert.ok(pixels <= 1, 'Viewport resize shifted the map by ' + pixels + ' pixels');
    };
    const clickMap = async () => {
      const [x,y] = await page.evaluate(() => {
        const rect = testMap.getContainer().getBoundingClientRect();
        return [rect.x + rect.width * .55, rect.y + rect.height * .45];
      });
      if (mobile) await page.touchscreen.tap(x,y);
      else await page.mouse.click(x,y);
    };
    const save = () => page.getByRole('button', { name: 'Αποθήκευση σημείου', exact: true }).click();
    const markers = () => page.evaluate(() => {
      let count = 0;
      testMap.eachLayer(layer => { if (layer instanceof L.CircleMarker && layer.options.pane === 'personal-places') count++; });
      return count;
    });
    const confirmNext = accept => page.once('dialog', dialog => accept ? dialog.accept() : dialog.dismiss());

    await page.goto(url);
    const initial = await view();
    await nav('btnFavorites');
    await sameView(initial);
    const start = remote.length;
    await el('placeNew').focus();
    await page.keyboard.press('Enter');
    assert.equal(await el('placeName').evaluate(e => e === document.activeElement), true);
    await el('placeName').fill('Πηγή Όλυμπος');
    await el('placeCategory').selectOption('water');
    await el('placeNotes').fill('<img src="https://invalid.example/">');
    await el('placeLat').fill('91');
    await el('placeLon').fill('62,75');
    await save();
    await el('placeStatus').getByText(/συντεταγμένες WGS84/).waitFor();
    assert.equal(await storage(), null);
    await el('placeLat').fill('35,125');
    await save();
    await el('placeStatus').getByText(/αποθηκεύτηκαν/).waitFor();
    assert.equal(await markers(), 1);
    assert.deepEqual((await storage()).places.map(p => [p.lat, p.lon]), [[35.125, 62.75]]);
    await el('placeDetails').getByText(/<img/).waitFor();
    await el('placeVisibility').uncheck();
    assert.equal(await markers(), 0);
    await el('placeVisibility').check();
    await el('placeSearch').fill('πηγη ολυμποσ');
    assert.equal(await el('placeList').getByRole('button').count(), 1);
    await el('placeFilter').selectOption('view');
    assert.equal(await el('placeList').getByRole('button').count(), 0);
    await el('placeFilter').selectOption('');
    await el('placeSearch').fill('');
    await el('placeEdit').click();
    await el('placeName').fill('Πηγή δοκιμής');
    await save();
    await sameView(initial);
    assert.ok(remote.slice(start).every(item => item.type === 'image'));
    await page.waitForLoadState('networkidle');
    const beforePrivate = remote.length;
    await el('placeZoom').click();
    await el('placePrivate').waitFor();
    assert.deepEqual((await view()).map((value, i) => i < 2 ? Math.round(value * 1000) / 1000 : value), [35.125, 62.75, 15]);
    await clickMap();
    await page.waitForLoadState('networkidle');
    assert.equal(remote.length, beforePrivate);
    assert.equal(await el('info').isVisible(), false);
    await nav('btnMeasurements');
    await sameView(initial);
    await el('measureMode').waitFor();
    await nav('btnFavorites');
    assert.equal(await el('placeList').getByRole('button').count(), 1);
    await el('placeNew').click();
    await el('placePick').click();
    await clickMap();
    assert.equal(await el('placePick').getAttribute('aria-pressed'), 'false');
    assert.notEqual(await el('placeLat').inputValue(), '');
    assert.equal(await el('info').isVisible(), false);
    await el('placeName').fill('Σημείο χάρτη');
    await save();
    assert.equal((await storage()).places.length, 2);
    assert.equal(await page.locator('.personal-places-panel').evaluate(e => e.scrollWidth === e.clientWidth), true);

    await el('closeSheet').click();
    await clickMap();
    await el('saveScientificPlace').waitFor();
    await el('saveScientificPlace').click();
    assert.notEqual(await el('placeLat').inputValue(), '');
    assert.equal((await storage()).places.length, 2);
    await el('placeName').fill('Επιστημονικό σημείο');
    await save();
    assert.equal((await storage()).places.length, 3);

    await page.reload();
    await nav('btnFavorites');
    await el('placeCount').getByText(/Σύνολο: 3/).waitFor();
    await el('placeList').getByRole('button', { name: /Πηγή δοκιμής/ }).click();
    confirmNext(false);
    await el('placeDelete').click();
    assert.equal((await storage()).places.length, 3);
    confirmNext(true);
    await el('placeDelete').click();
    assert.equal((await storage()).places.length, 2);
    await page.getByText('Αντίγραφα ασφαλείας', { exact: true }).click();
    const downloadPromise = page.waitForEvent('download');
    await el('placeExport').click();
    const download = await downloadPromise;
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    assert.equal(exported.places.length, 2);
    const replacement = { ...exported, places: [] };
    await el('placeImport').setInputFiles({ name: 'backup.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(replacement)) });
    await el('placeImportMode').selectOption('replace');
    confirmNext(false);
    await el('placeRestore').click();
    await el('placeStatus').getByText(/ακυρώθηκε/).waitFor();
    assert.equal((await storage()).places.length, 2);
    confirmNext(true);
    await el('placeRestore').click();
    await el('placeCount').getByText(/Σύνολο: 0/).waitFor();
    await el('placeImport').setInputFiles({ name: 'original.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(exported)) });
    await el('placeImportMode').selectOption('merge');
    await el('placeRestore').click();
    await el('placeCount').getByText(/Σύνολο: 2/).waitFor();
    await el('placeRestore').click();
    await el('placeStatus').getByText(/Παραλείφθηκαν: 2/).waitFor();
    assert.ok(remote.every(({ target }) => target.hostname !== 'invalid.example' && !/\/occurrence(?:\/|$)/.test(target.pathname)));
    assert.deepEqual(errors, []);
    console.log(`${width}×${height} PASS`);
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [width, height] of [[1440, 900], [800, 600], [390, 844], [320, 568], [740, 390]]) await check(browser, width, height);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

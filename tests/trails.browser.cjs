const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8798/Terra-greece/';
const vendor = path.join(__dirname, '../vendor/leaflet');
const leaf = fs.readFileSync(path.join(vendor, 'leaflet.js'), 'utf8');
const tile = fs.readFileSync(path.join(vendor, 'images/layers.png'));
const pathGeometry = [{ lat: 40.09, lon: 22.3575 }, { lat: 40.09, lon: 22.3625 }];
const trailResponse = { elements: [
  { type: 'way', id: 21, tags: { highway: 'path', surface: 'ground' }, geometry: pathGeometry },
  { type: 'relation', id: 55, tags: { type: 'route', route: 'hiking', name: 'Δοκιμαστική διαδρομή' },
    members: [{ type: 'way', geometry: pathGeometry.map(point => ({ ...point, lat: point.lat + .0013 })) }] },
] };
const species = { key: 5231190, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Passer domesticus', kingdom: 'Animalia' };

async function checkViewport(browser, width, height) {
  const mobile = width < 800;
  const context = await browser.newContext({ ...(mobile ? devices['iPhone 13'] : {}), viewport: { width, height } });
  try {
    const page = await context.newPage();
    const errors = [];
    const gbif = [];
    const overpass = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(15000);
    await page.route('**/vendor/leaflet/leaflet.js', route => route.fulfill({
      body: leaf + '\nL.Map.addInitHook(function () { window.testMap = this; });', contentType: 'text/javascript',
    }));
    await page.route(/^https:\/\//, route => {
      const target = new URL(route.request().url());
      if (target.hostname === 'ovp.dresel.systems') {
        overpass.push(target.searchParams.get('data'));
        return route.fulfill({ json: trailResponse });
      }
      if (target.hostname === 'api.gbif.org') {
        gbif.push(target.pathname);
        if (target.pathname.endsWith('/parents')) return route.fulfill({ json: [{ key: 1 }] });
        return route.fulfill({ json: { results: [species], endOfRecords: true } });
      }
      return route.fulfill({ body: tile, contentType: 'image/png' });
    });
    const find = selector => page.locator(selector);
    const nav = async id => {
      if (mobile && await page.locator('.atlas.species-reading').count()) {
        await page.locator('#closeSheet').click();
      }
      if (mobile) await find('#menuToggle').click();
      await find(id).click();
    };
    const view = () => page.evaluate(() => [testMap.getCenter().lat, testMap.getCenter().lng, testMap.getZoom()]);
    const selectedCount = () => page.evaluate(() => {
      let count = 0;
      testMap.eachLayer(layer => { if (layer.options?.color === '#f3bd55') count++; });
      return count;
    });

    await page.goto(url);
    await nav('#btnSpecies');
    await find('#loadSpecies').click();
    await find('[data-species-key="5231190"]').waitFor();
    await find('#speciesSearch').fill('Passer');
    await nav('#btnTrails');
    await find('#trailVisibility').check();
    await find('#trailStatus').getByText(/καταχωρισμένα στοιχεία|στοιχεία στην προβολή/).waitFor({timeout:30000});
    assert.equal(await find('#trailScopeNational').isChecked(), true);
    await find('#trailPaths').uncheck();
    assert.equal(await find('#trailRoutes').isChecked(), true);
    await find('#trailPaths').check();
    await find('#trailRoutes').uncheck();
    assert.equal(await find('#trailPaths').isChecked(), true);
    await find('#trailRoutes').check();
    await find('#trailScopeLocal').check();
    assert.equal(await find('#exploreTrails').isDisabled(), true);
    assert.equal(overpass.length, 0);
    await page.evaluate(() => testMap.setView([40.09, 22.36], 15, { animate: false }));
    const currentView = await view();
    await find('#exploreTrails').click();
    await find('#trailStatus').getByText(/χαρτογραφημένα στοιχεία/).waitFor();
    await find('#trailResultsSummary').click();
    await find('[data-trail-key="relation/55"]').waitFor();
    assert.equal(overpass.length, 1);
    assert.match(overpass[0], /out geom 161/);
    const relation = find('[data-trail-key="relation/55"]');
    await relation.focus();
    await page.keyboard.press('Enter');
    assert.equal(await relation.getAttribute('aria-pressed'), 'true');
    await find('#trailDetails').getByText('Καταχωρισμένη πεζοπορική διαδρομή', { exact: true }).waitFor();
    assert.equal(await find('#trailDetails a').count(),0);
    assert.equal(await selectedCount(), 1);
    assert.deepEqual(await view(), currentView);
    await find('#trailVisibility').uncheck();
    assert.equal(await selectedCount(), 0);
    assert.equal(await relation.isVisible(), false);
    await find('#trailVisibility').check();
    assert.equal(await selectedCount(), 1);
    await find('[data-trail-key="way/21"]').click();
    await find('#trailDetails').getByText('Μεμονωμένο μονοπάτι', { exact: true }).waitFor();
    assert.equal(await find('#trailDetails').getByText('Στοιχείο OpenStreetMap', {exact:true}).count(),0);
    assert.equal(await find('#trailDetails').getByText('Μη διαθέσιμο στο OpenStreetMap').count(),0);
    assert.equal(await find('.atlas').evaluate(element => element.clientWidth === element.scrollWidth), true);

    await nav('#btnSpecies');
    assert.equal(await find('#speciesSearch').inputValue(), 'Passer');
    await find('[data-species-key="5231190"]').waitFor();
    assert.deepEqual(await view(), currentView);
    await find('#closeSheet').click();
    await page.evaluate(() => testMap.invalidateSize({ animate: false }));
    const clickPoint = await page.evaluate(() => {
      const screen = testMap.getContainer().getBoundingClientRect();
      const p = testMap.latLngToContainerPoint([40.0913, 22.36]);
      return [screen.x + p.x, screen.y + p.y];
    });
    if (mobile) await page.touchscreen.tap(...clickPoint);
    else await page.mouse.click(...clickPoint);
    await find('#trailDetails').getByText('Καταχωρισμένη πεζοπορική διαδρομή',{exact:true}).waitFor();
    assert.equal(await find('#trailDetails a').count(),0);
    await nav('#btnAbout');
    await find('.about-group').getByText('Πηγές επιλεγμένων μονοπατιών',{exact:true}).click();
    assert.equal(await find('#sheetContent a[href="https://www.openstreetmap.org/relation/55"]').count(),1);
    await find('#closeSheet').click();
    assert.equal(overpass.length, 1);
    assert.deepEqual(gbif, []);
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


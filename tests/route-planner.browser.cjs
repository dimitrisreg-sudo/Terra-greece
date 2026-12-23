const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8798/Terra-greece/';
const vendor = path.join(__dirname, '../vendor/leaflet');
const leaf = fs.readFileSync(path.join(vendor, 'leaflet.js'), 'utf8');
const tile = fs.readFileSync(path.join(vendor, 'images/layers.png'));
const namespace = 'http://www.topografix.com/GPX/1/1';
const fixture = `<gpx xmlns="${namespace}" version="1.1" creator="Fixture">
<rte><name>Διαδρομή GPX</name><rtept lat="40.08" lon="22.34"/></rte>
<trk><name>Τμηματικό &amp; ίχνος</name>
<trkseg><trkpt lat="40.09" lon="22.36"><ele>432.5</ele><time>2025-01-03T11:00:00Z</time></trkpt><trkpt lat="40.094" lon="22.36"/></trkseg>
<trkseg><trkpt lat="41.09" lon="23.36"/></trkseg>
</trk></gpx>`;
const bird = { key: 5231190, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Passer domesticus', kingdom: 'Animalia' };

async function checkViewport(browser, width, height) {
  const mobile = width < 800;
  const context = await browser.newContext({ ...(mobile ? devices['iPhone 13'] : {}), viewport: { width, height } });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    const gbif = [];
    const elevation = [];
    const invalidHosts = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/vendor/leaflet/leaflet.js', route => route.fulfill({
      body: leaf + '\nL.Map.addInitHook(function () { window.testMap = this; });', contentType: 'text/javascript',
    }));
    await page.route(/^https:\/\//, route => {
      const target = new URL(route.request().url());
      if (target.hostname.endsWith('example.invalid')) invalidHosts.push(target.hostname);
      if (target.hostname === 'api.gbif.org') {
        gbif.push(target.pathname);
        if (target.pathname.endsWith('/parents')) return route.fulfill({ json: [{ key: 1 }] });
        return route.fulfill({ json: { results: [bird], endOfRecords: true } });
      }
      if (target.hostname === 'api.open-meteo.com' && target.pathname === '/v1/elevation') {
        elevation.push(target.searchParams);
        return route.fulfill({ json: { elevation: target.searchParams.get('latitude').split(',').map((_, i) => 400 + i * 5) } });
      }
      return route.fulfill({ body: tile, contentType: 'image/png' });
    });

    const find = id => page.locator('#' + id);
    const planner = page.getByRole('region', { name: 'Σχεδιασμός διαδρομής' });
    const status = find('routeStatus');
    const nav = async id => {
      if (mobile && await page.locator('.atlas.species-reading').count()) {
        await page.locator('#closeSheet').click();
      }
      if (mobile) await find('menuToggle').click();
      await find(id).click();
    };
    const mode = () => page.getByRole('button', { name: 'Σχεδιασμός διαδρομής', exact: true }).click();
    const view = () => page.evaluate(() => [testMap.getCenter().lat, testMap.getCenter().lng, testMap.getZoom()]);
    const clickMap = async fraction => {
      const p = await page.evaluate(f => {
        const box = testMap.getContainer().getBoundingClientRect();
        return [box.x + box.width * f, box.y + 100];
      }, fraction);
      if (mobile) await page.touchscreen.tap(...p);
      else await page.mouse.click(...p);
    };
    const download = async () => {
      const saved = page.waitForEvent('download');
      await find('routeExport').click();
      const file = await saved;
      assert.match(file.suggestedFilename(), /\.gpx$/);
      return fs.readFileSync(await file.path(), 'utf8');
    };

    await page.goto(url);
    await nav('btnSpecies');
    await find('loadSpecies').click();
    await page.locator('[data-species-key="5231190"]').waitFor();
    await find('speciesSearch').fill('Passer');
    await nav('btnTrails');
    await mode();
    await page.evaluate(() => testMap.setView([40.09, 22.36], 15, { animate: false }));
    const currentView = await view();
    await find('routeName').fill('Εκδρομή <&>');
    await find('routeName').press('Tab');
    await find('routeAddMap').focus();
    await page.keyboard.press('Enter');
    assert.equal(await find('routeAddMap').getAttribute('aria-pressed'), 'true');
    await clickMap(.28);
    await clickMap(.43);
    await find('routeSummary').getByText(/2 σημεία/).waitFor();
    assert.equal(await find('info').isVisible(), false);
    await find('routeDone').click();
    assert.equal(await find('routeAddMap').getAttribute('aria-pressed'), 'false');
    await find('routeMoveMap').click();
    await clickMap(.49);
    await status.getByText('Το σημείο μετακινήθηκε.').waitFor();
    assert.equal(await find('routeMoveMap').evaluate(el => el === document.activeElement), true);
    await find('routeLat').fill('40.095');
    await find('routeLon').fill('22.362');
    await find('routeApply').click();
    assert.equal(await find('routeLat').inputValue(), '40.095');
    await find('routeRemove').click();
    await find('routeSummary').getByText(/1 σημείο/).waitFor();
    await find('routeUndo').click();
    await find('routeSummary').getByText(/2 σημεία/).waitFor();
    await find('routeVisible').uncheck();
    assert.equal(await find('routeAddMap').isDisabled(), true);
    await find('routeVisible').check();
    assert.equal(await find('routeAddMap').isEnabled(), true);
    assert.deepEqual(await view(), currentView);
    assert.equal(await planner.evaluate(el => el.scrollWidth === el.clientWidth), true);

    assert.equal(elevation.length, 0);
    await planner.getByRole('button', { name: 'Υπολογισμός υψομετρικού προφίλ' }).click();
    await planner.getByRole('img', { name: 'Διάγραμμα δειγματοληψίας υψομέτρου' }).waitFor();
    assert.equal(elevation.length, 1);
    assert.equal(elevation[0].has('name'), false);
    const manual = await download();
    assert.match(manual, /Εκδρομή &lt;&amp;&gt;/);
    assert.doesNotMatch(manual, /<ele>|<time>/);
    page.once('dialog', dialog => dialog.dismiss());
    await find('routeClear').click();
    await find('routeSummary').getByText(/2 σημεία/).waitFor();
    page.once('dialog', dialog => dialog.accept());
    await find('routeClear').click();
    await find('routeSummary').getByText(/0 σημεία/).waitFor();
    await find('routeUndo').click();
    await find('routeSummary').getByText(/2 σημεία/).waitFor();

    await find('routeImport').setInputFiles({ name: 'sample.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(fixture) });
    await status.getByText('Το GPX εισήχθη τοπικά.').waitFor();
    await find('routeGroup').selectOption('1');
    assert.equal(await find('routeSegment').locator('option').count(), 2);
    assert.match(await find('routeRecorded').innerText(), /432\.5 m.*2025-01-03T11:00:00Z/);
    assert.match(await find('routeAnalysis').innerText(), /Μήκος εισαγμένου ίχνους GPX: 445 m/);
    assert.equal(await planner.getByRole('button', { name: 'Υπολογισμός υψομετρικού προφίλ' }).count(), 0);
    const imported = await download();
    const verified = await page.evaluate(async ({ original, generated, ns }) => {
      const { parseGpx } = await import('./js/features/routes/gpx.js');
      const bad = [
        '<gpx',
        '<gpx xmlns="urn:wrong" version="1.1" creator="x"/>',
        `<gpx xmlns="${ns}" version="1.1" creator="x"><wpt lat="40" lon="22"/></gpx>`,
        `<gpx xmlns="${ns}" version="1.1" creator="x"><rte><rtept lat="95" lon="22"/></rte></gpx>`,
        `<gpx xmlns="${ns}" version="1.1" creator="x"><rte><rtept lat="40" lon="22"><ele>NaN</ele></rtept></rte></gpx>`,
        `<gpx xmlns="${ns}" version="1.1" creator="x"><rte><rtept lat="40" lon="22"><time>2025-02-30T00:00:00Z</time></rtept></rte></gpx>`,
        '<!DOCTYPE gpx SYSTEM "https://example.invalid/x"><gpx/>',
      ];
      return {
        matches: JSON.stringify(parseGpx(original)) === JSON.stringify(parseGpx(generated)),
        rejects: bad.filter(xml => { try { parseGpx(xml); return false; } catch { return true; } }).length,
      };
    }, { original: fixture, generated: imported, ns: namespace });
    assert.deepEqual(verified, { matches: true, rejects: 7 });
    assert.equal(elevation.length, 1);
    assert.deepEqual(invalidHosts, []);

    await nav('btnSpecies');
    assert.equal(await find('speciesSearch').inputValue(), 'Passer');
    await nav('btnTrails');
    await mode();
    await find('routeSummary').getByText(/4 σημεία/).waitFor();
    assert.deepEqual(await view(), currentView);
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
    for (const [width, height] of [[1440, 900], [800, 600], [390, 844], [320, 568], [740, 390]]) await checkViewport(browser, width, height);
  } finally { await browser.close(); }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

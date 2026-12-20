const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const { enableGisFixture } = require('./gis-ui-fixture.cjs');

const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8798/Terra-greece/';
const kml = '<kml xmlns="http://www.opengis.net/kml/2.2"><Placemark><name>Περιοχή δοκιμής</name><Point><coordinates>24,38</coordinates></Point></Placemark></kml>';
const gpx = '<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="test"><trk><trkseg><trkpt lat="38" lon="24"/><trkpt lat="39" lon="24"/></trkseg><trkseg><trkpt lat="40" lon="25"/></trkseg></trk></gpx>';

(async () => {
  const { zipSync } = await import('../vendor/gis/fflate.mjs');
  const browser = await chromium.launch();
  try {
    for (const [width, height] of [[1440, 900], [800, 600], [390, 844], [320, 568], [740, 390]]) {
      const context = await browser.newContext({ ...(width < 800 ? devices['iPhone 13'] : {}), viewport: { width, height } });
      try {
        const page = await context.newPage();
        const errors = [];
        const remote = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route(/^https:\/\//, route => {
          remote.push(route.request().url());
          return route.abort();
        });
        await enableGisFixture(page);
        await page.goto(url);
        if (width < 800) await page.locator('#menuToggle').click();
        await page.locator('#btnLayers').click();
        const input = page.locator('#gisFiles');
        const status = page.locator('#gisStatus');
        for (const [name, buffer] of [
          ['forest.kml', Buffer.from(kml)],
          ['data.kmz', Buffer.from(zipSync({ 'doc.kml': Buffer.from(kml) }))],
          ['path.gpx', Buffer.from(gpx)],
          ['city.geojson', Buffer.from('{"type":"Point","coordinates":[24,39]}')],
        ]) {
          await input.setInputFiles({ name, mimeType: 'application/octet-stream', buffer });
          await status.getByText('Εισήχθησαν 1 επίπεδα.').waitFor();
        }
        assert.equal(await page.locator('#gisLayers input[type=checkbox]:checked').count(), 4);
        await page.locator('#gisLayers input[type=checkbox]').first().uncheck();
        assert.equal(await page.locator('#gisLayers input[type=checkbox]:checked').count(), 3);
        await page.getByRole('button', { name: 'Αφαίρεση: data.kmz' }).click();
        assert.equal(await page.locator('#gisLayers input[type=checkbox]').count(), 3);
        await input.setInputFiles({ name: 'bad.kml', mimeType: 'application/xml',
          buffer: Buffer.from('<!DOCTYPE kml SYSTEM "https://example.invalid/x">' + kml) });
        await status.getByText(/Μη επιτρεπτή/).waitFor();
        assert.equal(await page.locator('#gisLayers input[type=checkbox]').count(), 3);
        assert.equal(await page.locator('.gis-panel').evaluate(el => el.scrollWidth === el.clientWidth), true);
        assert.ok(remote.every(value => !value.includes('example.invalid') && !value.includes('/occurrence/')));
        assert.deepEqual(errors, []);
        console.log(`${width}×${height} PASS`);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

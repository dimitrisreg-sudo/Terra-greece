const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const { enableGisFixture } = require('./gis-ui-fixture.cjs');
const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8798/Terra-greece/';
const features = Array.from({ length: 1000 }, (_, i) => ({
  type: 'Feature',
  properties: { Όνομα: 'Δοκιμή ' + (i + 1), Σημείωση: '<img src="https://example.invalid/x">' },
  geometry: { type: 'MultiLineString', coordinates: [
    [[24, 39 + i / 100000], [24.01, 39 + i / 100000]], [[24.2, 39], [24.21, 39]],
  ] },
}));
const payload = { name: 'regional.geojson', mimeType: 'application/geo+json',
  buffer: Buffer.from(JSON.stringify({ type: 'FeatureCollection', features })) };

(async () => {
  const { shapeFixture } = await import('./gis-fixture.mjs');
  const example = shapeFixture();
  example['gis.dbf'][32] = 188;
  example['gis.dbf'][33] = 237;
  example['gis.dbf'][34] = 239;
  example['gis.dbf'][35] = 0;
  example['gis.dbf'].set([208, 222, 235, 233], 66);
  const localShape = Object.entries(example).map(([name, data]) =>
    ({ name, buffer: Buffer.from(data), mimeType: 'application/octet-stream' }));
  const browser = await chromium.launch();
  try {
    for (const [width, height] of [[1440, 900], [800, 600], [390, 844], [320, 568], [740, 390]]) {
      const context = await browser.newContext({ ...(width < 800 ? devices['iPhone 13'] : {}), viewport: { width, height } });
      try {
        await context.addInitScript(() => {
          const read = File.prototype.arrayBuffer;
          File.prototype.arrayBuffer = async function () {
            if (this.name === 'slow.geojson') await new Promise(resolve => setTimeout(resolve, 750));
            return read.call(this);
          };
        });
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
        const panel = page.locator('.gis-panel');
        const input = page.locator('#gisFiles');
        const status = page.locator('#gisStatus');
        await input.setInputFiles({ ...payload, name: 'slow.geojson' });
        await panel.getByRole('button', { name: 'Ακύρωση εισαγωγής' }).click();
        await status.getByText('Η εισαγωγή ακυρώθηκε.').waitFor();
        await input.setInputFiles(localShape);
        await status.getByText(/Αβέβαιη κωδικοποίηση/).waitFor();
        await panel.locator('#gisPreview').getByText(/windows-1253:.*Πήλι/).waitFor();
        await panel.getByLabel('Κωδικοποίηση DBF').selectOption('windows-1253');
        await panel.getByRole('button', { name: 'Εισαγωγή με επιλεγμένη κωδικοποίηση' }).click();
        await status.getByText('Εισήχθησαν 1 επίπεδα.').waitFor();
        await panel.getByRole('button', { name: 'Αφαίρεση: gis' }).click();
        await input.setInputFiles(payload);
        await status.getByText('Εισήχθησαν 1 επίπεδα.').waitFor();
        await panel.getByText(/1000 στοιχεία · Έκταση WGS84/).waitFor();
        const visible = page.locator('#gisLayers input[type="checkbox"]');
        await visible.uncheck();
        await panel.getByText('Μεταδεδομένα και εμφάνιση', { exact: true }).click();
        await panel.getByLabel('Τίτλος', { exact: true }).fill('Τοπικό δοκιμαστικό δίκτυο');
        await panel.getByLabel('Φορέας ή πηγή').fill('Δοκιμαστικός φορέας');
        await panel.getByLabel('Άδεια', { exact: true }).fill('Άγνωστη');
        await panel.getByLabel('Χρώμα επιπέδου').fill('#cc0000');
        await panel.getByLabel('Αδιαφάνεια γραμμής (%)').fill('45');
        assert.equal(await visible.isChecked(), false);
        assert.equal(await panel.getByLabel('Αρχικό CRS (τεκμηρίωση)').inputValue(), 'EPSG:4326');
        await panel.getByText('Επιθεώρηση στοιχείου', { exact: true }).click();
        await panel.getByLabel('Αριθμός στοιχείου').fill('1000');
        await panel.getByLabel('Αριθμός στοιχείου').press('Tab');
        await panel.getByText('Δοκιμή 1000', { exact: true }).waitFor();
        await panel.getByText('MultiLineString', { exact: true }).waitFor();
        await panel.getByText('<img src="https://example.invalid/x">', { exact: true }).waitFor();
        assert.equal(await panel.evaluate(el => el.scrollWidth === el.clientWidth), true);
        await panel.getByRole('button', { name: 'Αντιγραφή στον Σχεδιασμό' }).click();
        await page.locator('#routeSummary').getByText(/4 σημεία · 2 τμήματα/).waitFor();
        assert.ok(remote.every(value => !value.includes('example.invalid') && !value.includes('/occurrence/')));
        assert.deepEqual(errors, []);
        console.log(`${width}×${height} PASS`);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

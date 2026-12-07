const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8798/Terra-greece/';
const vendor = path.join(__dirname, '../vendor/leaflet');
const leaf = fs.readFileSync(path.join(vendor, 'leaflet.js'), 'utf8');
const tile = fs.readFileSync(path.join(vendor, 'images/layers.png'));
const fox = { key: 5219243, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Vulpes vulpes', kingdom: 'Animalia' };
const bird = { key: 5231190, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Passer domesticus', kingdom: 'Animalia' };
const oak = { key: 2878688, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Quercus robur', kingdom: 'Plantae' };
const fungus = { key: 5954958, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED', canonicalName: 'Boletus edulis', kingdom: 'Fungi' };
const fictional = { key: 990001, rank: 'SPECIES', taxonomicStatus: 'ACCEPTED',
  canonicalName: 'Synthetic fixture', kingdom: 'Animalia' };

async function checkViewport(browser, width, height) {
  const mobile = width < 800;
  const context = await browser.newContext({ ...(mobile ? devices['iPhone 13'] : {}), viewport: { width, height } });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const requests = [];
    const errors = [];
    const network = [];
    page.on('pageerror', error => errors.push(error.message));
    const find = selector => page.locator(selector);
    const view = () => page.evaluate(() => [testMap.getZoom(), testMap.getCenter().lat, testMap.getCenter().lng]);
    await page.route('**/vendor/leaflet/leaflet.js', route => route.fulfill({
      body: leaf + '\nL.Map.addInitHook(function () { window.testMap = this; });', contentType: 'text/javascript',
    }));
    await page.route(/^https:\/\//, async route => {
      const target = new URL(route.request().url());
      network.push(target);
      if (target.hostname === 'api.open-meteo.com') {
        return route.fulfill({ json: { elevation: [321] } });
      }
      if (target.hostname === 'macrostrat.org') {
        return route.fulfill({ json: { success: { data: [{ lith: 'limestone', name: 'Hidden unit', best_int_name: 'Hidden age' }] } } });
      }
      if (target.hostname === 'thumb.wikimedia.org' && target.pathname.includes('Quercus')) return route.fulfill({ status: 503 });
      if (target.hostname !== 'api.gbif.org') return route.fulfill({ contentType: 'image/png', body: tile });
      requests.push(target.pathname);
      if (target.pathname.endsWith('/parents')) return route.fulfill({ json: [{ key: target.pathname.includes('5954958') ? 5 : 1 }] });
      if (target.pathname.endsWith('/990001')) {
        return route.fulfill({ json: fictional }).catch(() => {});
      }
      if (target.pathname.endsWith('/5231190')) return route.fulfill({ json: bird });
      if (target.pathname.endsWith('/2878688')) return route.fulfill({ json: oak });
      if (target.pathname.endsWith('/5219243')) return route.fulfill({ json: fox });
      if (target.pathname.endsWith('/5954958')) return route.fulfill({ json: fungus });
      if (target.searchParams.get('q') === 'Boletus edulis') {
        return route.fulfill({ json: { results: [fungus] } });
      }
      if (target.searchParams.has('q')) {
        return route.fulfill({ json: { results: [
          { ...fox, key: 8141224, canonicalName: 'Canis vulpes', accepted: 'Vulpes vulpes',
            acceptedKey: 5219243, taxonomicStatus: 'SYNONYM' },
        ] } });
      }
      return route.fulfill({ json: { results: [fox, fictional, bird, oak], endOfRecords: true } });
    });
    await page.goto(url);
    const nav = async id => {
      if (mobile) await find('#menuToggle').click();
      await find(id).click();
    };
    await page.evaluate(() => testMap.fire('click', { latlng: L.latLng(40.05, 22.35) }));
    await find('#compactElevation').getByText('321 m', { exact: true }).waitFor();
    await find('#compactLithology').getByText('limestone', { exact: true }).waitFor();
    await find('#infoContent').getByText(/Εκκρεμεί η γεωαναφορά/).waitFor();
    assert.equal(await find('#info').getByRole('tab').count(), 0);
    assert.deepEqual(await find('#infoContent dt').allTextContents(), ['Υψόμετρο', 'Λιθολογία', 'Βλαστητικός σχηματισμός']);
    assert.doesNotMatch(await find('#infoContent').innerText(), /Hidden|CORINE|Κλίμα|Έδαφος|Κλίση/);
    await find('#infoContent summary').click();
    await find('#infoContent').getByText(/Μαυρομμάτης.*1978.*1:1.000.000/).waitFor();
    const elevation = network.filter(target => target.hostname === 'api.open-meteo.com');
    assert.equal(elevation.length, 1);
    assert.equal(elevation[0].searchParams.get('latitude'), '40.05');
    assert.ok(Math.abs(Number(elevation[0].searchParams.get('longitude')) - 22.35) < 1e-10);
    assert.equal(network.filter(target => target.hostname === 'macrostrat.org').length, 1);
    await find('#closeInfo').click();
    const start = await view();
    await nav('#btnSpecies');
    await find('#loadSpecies').click();
    const card = key => find('#speciesList [data-species-key="' + key + '"]');
    await card('990001').locator('i').getByText('Synthetic fixture').waitFor();
    assert.equal(await card('990001').locator('strong, img, details').count(), 0);
    await card('5231190').locator('img').waitFor();
    await card('5231190').getByText('Σπιτοσπουργίτης', { exact: true }).waitFor();
    await card('5231190').locator('i').getByText('Passer domesticus').waitFor();
    await card('5231190').locator('summary').focus();
    await page.keyboard.press('Enter');
    await card('5231190').getByRole('link', { name: 'CC BY 2.0' }).waitFor();
    assert.match(await card('5231190').innerText(), /Tony Alter/);
    await card('2878688').locator('i').getByText('Quercus robur').waitFor();
    await card('2878688').locator('img').waitFor({ state: 'detached' });
    assert.equal(await card('2878688').locator('strong').count(), 0);
    await find('#speciesSearch').fill('Synthetic');
    assert.equal(await find('#speciesList article').count(), 1);
    assert.equal(await find('[data-profile-key], .species-profile').count(), 0);
    await find('#taxonomyQuery').fill('Canis vulpes');
    await find('#taxonomyOptions [role=option]').first().click();
    await find('#taxonomyResult i').getByText('Vulpes vulpes').waitFor();
    assert.doesNotMatch(await find('#taxonomyResult').innerText(), /Canis vulpes|Ταξινομία|Βιολογία/);

    // Select the fungi root through the existing accessible category tree.
    await find('#speciesCategories summary').getByText('Μύκητες', { exact: true }).click();
    await find('#speciesCategories input[value=fungi]').check();
    await find('#taxonomyQuery').fill('Boletus edulis');
    await find('#taxonomyOptions [role=option]').first().click();
    const fungi = find('#taxonomyResult .species-card');
    await fungi.locator('i').getByText('Boletus edulis').waitFor();
    await fungi.getByText('Βασιλομανίταρο', { exact: true }).waitFor();
    await fungi.locator('img').waitFor();
    assert.equal(await find('.atlas').evaluate(element => element.scrollWidth === element.clientWidth), true);
    assert.equal((await view())[0], start[0]);
    assert.ok(requests.length && requests.every(value => value.startsWith('/v1/species/')));
    assert.ok(network.every(target => ['server.arcgisonline.com', 'api.open-meteo.com', 'macrostrat.org',
      'api.gbif.org', 'thumb.wikimedia.org'].includes(target.hostname)));
    assert.deepEqual(errors, []);
    console.log(`${width}×${height} PASS`);
  } finally {
    await context.close();
  }
}

(async () => {
  const binary = process.env.TERRA_CHROMIUM;
  const browser = await chromium.launch(binary ? { executablePath: binary, args: ['--no-sandbox'] } : {});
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

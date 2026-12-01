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
    let delay = true;
    page.on('pageerror', error => errors.push(error.message));
    const find = selector => page.locator(selector);
    const view = () => page.evaluate(() => [testMap.getZoom(), testMap.getCenter().lat, testMap.getCenter().lng]);
    await page.route('**/vendor/leaflet/leaflet.js', route => route.fulfill({
      body: leaf + '\nL.Map.addInitHook(function () { window.testMap = this; });', contentType: 'text/javascript',
    }));
    await page.route(/^https:\/\//, async route => {
      const target = new URL(route.request().url());
      if (target.hostname === 'thumb.wikimedia.org' && target.pathname.includes('Quercus')) return route.fulfill({ status: 503 });
      if (target.hostname !== 'api.gbif.org') return route.fulfill({ contentType: 'image/png', body: tile });
      requests.push(target.pathname);
      if (target.pathname.endsWith('/parents')) return route.fulfill({ json: [{ key: 1 }] });
      if (target.pathname.endsWith('/990001')) {
        if (delay) await new Promise(resolve => setTimeout(resolve, 500));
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
    if (mobile) await find('#menuToggle').click();
    await find('#btnSpecies').click();
    await find('#loadSpecies').click();
    await find('[data-profile-key="990001"]').waitFor();
    await find('#speciesSearch').fill('Synthetic');
    const start = await view();
    const triggering = find('[data-profile-key="990001"]');
    const started = page.waitForRequest(request => request.url().endsWith('/species/990001'));
    await triggering.click();
    await started;
    await find('.profile-back').click();
    assert.equal(await find('#speciesSearch').inputValue(), 'Synthetic');
    await find('[data-profile-key="990001"]:focus').waitFor();
    await page.waitForTimeout(540);
    assert.equal(await find('.species-profile').isVisible(), false);
    assert.equal(await find('.profile-content').innerText(), '');
    delay = false;
    await triggering.click();
    await find('.profile-header h4').getByText('Synthetic fixture').waitFor();
    await find('#species-profile-title:focus').waitFor();
    await page.keyboard.press('Tab');
    await find('.profile-back:focus').waitFor();
    await find('.species-profile').getByText('Δεν υπάρχει επαληθευμένη ελληνική ονομασία.').waitFor();
    await find('.species-profile').getByText('Δεν υπάρχει διαθέσιμη αδειοδοτημένη φωτογραφία.').waitFor();
    await find('.profile-sections').getByRole('link', { name: 'Μορφολογία' }).click();
    await find('#species-profile-morphology:focus').waitFor();
    assert.match(await find('#species-profile-morphology').innerText(), /Χαρακτηριστικά σώματος/);
    assert.match(await find('#species-profile-morphology').innerText(), /Δεν υπάρχουν ακόμη διαθέσιμα/);
    assert.match(await find('#species-profile-distribution').innerText(), /δεν αποτελεί ένδειξη απουσίας/);
    await page.keyboard.press('Escape');
    assert.equal(await find('#sheet').isVisible(), true);
    assert.equal(await find('.species-profile').isVisible(), false);
    assert.equal(await find('#speciesSearch').inputValue(), 'Synthetic');
    assert.equal(await find('[data-species-key="990001"]').getAttribute('aria-pressed'), 'true');

    await find('#taxonomyQuery').fill('Canis vulpes');
    await find('#taxonomyOptions [role=option]').waitFor();
    await find('#taxonomyQuery').press('ArrowDown');
    await find('#taxonomyQuery').press('Enter');
    await find('#taxonomyResult [data-profile-key="5219243"]').click();
    await find('.profile-header h4').getByText('Κόκκινη αλεπού').waitFor();
    await find('.profile-header').getByText('Vulpes vulpes').waitFor();
    await find('#species-profile-taxonomy').getByText('Canis vulpes', { exact: false }).waitFor();
    const citation = find('#species-profile-sources').getByRole('link', { name: 'GBIF Backbone · Ταξινομικό προφίλ' });
    assert.equal(await citation.getAttribute('href'), 'https://www.gbif.org/species/5219243');
    await find('.profile-back').click();
    await find('#taxonomyResult [data-profile-key="5219243"]:focus').waitFor();
    await find('#speciesSearch').fill('');
    await find('#speciesList [data-profile-key="5231190"]').click();
    await find('.profile-header img:visible').waitFor();
    assert.match(await find('.profile-header figcaption').innerText(), /Tony Alter.*CC BY 2.0/);
    const profileRegion = page.getByRole('region', { name: 'Πληροφορίες είδους' });
    const sectionMenu = profileRegion.getByRole('navigation', { name: 'Ενότητες προφίλ είδους' });
    const photo = profileRegion.getByRole('img', { name: 'Φωτογραφία αρσενικού Passer domesticus' });
    assert.ok((await sectionMenu.boundingBox()).y < (await photo.boundingBox()).y);
    assert.ok((await find('.profile-back').boundingBox()).height >= 44);
    const sectionLinks = await sectionMenu.getByRole('link').all();
    assert.equal(sectionLinks.length, 6);
    for (const link of sectionLinks) assert.ok((await link.boundingBox()).height >= 44);
    assert.equal(await find('.profile-content').evaluate(element => element.scrollWidth === element.clientWidth), true);
    await find('.species-profile').getByText(/Μήκος 15–17 cm και μάζα 27–30 g/).waitFor();
    await find('.species-profile').getByText(/Βόρεια Αμερική · οδηγός Cornell/).first().waitFor();
    await find('.profile-header').getByText(/Εναλλακτική ονομασία: Σπιτοσπουργίτι/).waitFor();
    await find('#species-profile-distribution').getByText('Παγκόσμια κατάσταση διατήρησης').waitFor();
    assert.equal(await find('#species-profile-distribution').getByText('Ευρωπαϊκή αξιολόγηση', { exact: true }).count(), 2);
    await find('#species-profile-distribution').getByText('Ελληνική αξιολόγηση', { exact: true }).waitFor();
    await find('#species-profile-distribution').getByRole('link', { name: 'Ελληνικός Κόκκινος Κατάλογος · Passer domesticus' }).waitFor();
    await find('#species-profile-distribution').getByText('Γενικό καθεστώς · Ελλάδα', { exact: true }).waitFor();
    await find('.profile-back').click();
    await find('#speciesList [data-profile-key="2878688"]').click();
    await find('.profile-header').getByText(/Η φωτογραφία δεν ήταν διαθέσιμη/).waitFor();
    await find('.profile-header h4').getByText('Quercus robur').waitFor();
    await find('#species-profile-morphology').getByText('Μεγάλο, μακρόβιο φυλλοβόλο δέντρο.').waitFor();
    await find('#species-profile-distribution').getByText(/Παράρτημα I · τύπος οικοτόπου 91F0/).waitFor();
    const oakProtection = find('#species-profile-distribution');
    assert.equal(await oakProtection.getByRole('link', { name: 'The IUCN Red List of Threatened Species' }).getAttribute('href'),
      'https://powo.science.kew.org/taxon/304293-2/general-information');
    assert.equal(await oakProtection.getByRole('link', { name: 'European Red List of Trees' }).getAttribute('href'),
      'https://iucn.org/resources/publication/european-red-list-trees');
    await find('#species-profile-morphology').getByText(/Δεν υπάρχουν ακόμη διαθέσιμα/).first().waitFor();
    await find('.profile-back').click();
    await find('#taxonomyQuery').fill('Boletus edulis');
    await find('#taxonomyOptions [role=option]').waitFor();
    await find('#taxonomyQuery').press('ArrowDown');
    await find('#taxonomyQuery').press('Enter');
    await find('#taxonomyResult [data-profile-key="5954958"]').click();
    await find('#species-profile-morphology').getByText(/Στην κάτω πλευρά του πίλου υπάρχουν σωλήνες/).waitFor();
    await find('#species-profile-biology').getByText(/Ιούνιος–Οκτώβριος στη Βρετανία και την Ιρλανδία/).waitFor();
    await find('#species-profile-sources').getByRole('link', { name: /Boletus edulis, Cep/ }).waitFor();
    await find('#species-profile-distribution').getByText('Παγκόσμια κατάσταση διατήρησης').waitFor();
    await find('#species-profile-distribution').getByText('Δεν υπάρχουν ακόμη διαθέσιμα τεκμηριωμένα δεδομένα.').waitFor();
    await find('.profile-back').click();
    assert.deepEqual(await view(), start);
    assert.ok(requests.every(request => request.startsWith('/v1/species/')));
    assert.deepEqual(errors, []);
    assert.equal(await find('.atlas').evaluate(element => element.clientWidth === element.scrollWidth), true);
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

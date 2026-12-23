const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const url = process.env.TERRA_TEST_URL || 'http://127.0.0.1:8798/Terra-greece/';
const vendor = path.join(__dirname, '../vendor/leaflet');
const leaf = fs.readFileSync(path.join(vendor, 'leaflet.js'), 'utf8');
const tile = fs.readFileSync(path.join(vendor, 'images/layers.png'));
async function checkViewport(browser, width, height) {
  const mobile = width < 800;
  const context = await browser.newContext({ ...(mobile ? devices['iPhone 13'] : {}), viewport: { width, height } });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const requests = [];
    const errors = [];
    const network = [];
    const catalogueFiles = [];
    page.on('request', request => { if (request.url().includes('/data/species/')) catalogueFiles.push(request.url()); });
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
      return route.abort();
    });
    await page.goto(url);
    assert.equal(await find('#pin, #btnHome, .nav-map-actions').count(), 0);
    const nav = async id => {
      if (mobile) await find('#menuToggle').click();
      await find(id).click();
    };
    await page.evaluate(() => testMap.fire('click', { latlng: L.latLng(40.05, 22.35) }));
    await find('#compactElevation').getByText('321 m', { exact: true }).waitFor();
    await find('#compactLithology').getByText('limestone', { exact: true }).waitFor();
    await find('#infoContent').getByText('Μη διαθέσιμος', {exact:true}).waitFor();
    assert.equal(await find('#info').getByRole('tab').count(), 0);
    assert.deepEqual(await find('#infoContent dt').allTextContents(), ['Υψόμετρο', 'Λιθολογία', 'Βλαστητικός σχηματισμός']);
    assert.doesNotMatch(await find('#infoContent').innerText(), /Hidden|CORINE|Κλίμα|Έδαφος|Κλίση/);
    assert.equal(await find('#infoContent a, #infoContent summary').count(),0);
    const elevation = network.filter(target => target.hostname === 'api.open-meteo.com');
    assert.equal(elevation.length, 1);
    assert.equal(elevation[0].searchParams.get('latitude'), '40.05');
    assert.ok(Math.abs(Number(elevation[0].searchParams.get('longitude')) - 22.35) < 1e-10);
    assert.equal(network.filter(target => target.hostname === 'macrostrat.org').length, 1);
    await find('#closeInfo').click();
    await nav('#btnAbout');
    await find('.about-group').getByText('Ανάγλυφο και γεωλογία', {exact:true}).click();
    await find('.about-group').getByText('Υπόβαθρα χάρτη', {exact:true}).click();
    const vegetationSource = find('#sheetContent').locator('li').filter({hasText:'Χάρτης βλάστησης Ελλάδος – Γ. Μαυρομμάτης, 1978'});
    await vegetationSource.getByText('Χάρτης βλάστησης Ελλάδος – Γ. Μαυρομμάτης, 1978', {exact:true}).waitFor();
    await vegetationSource.getByText(/1:1\.000\.000/).waitFor();
    await find('#closeSheet').click();
    const start = await view();
    await nav('#btnSpecies');
    assert.deepEqual(catalogueFiles, []);
    if (mobile) {
      const bounds = await find('#sheet').boundingBox();
      assert.ok(Math.abs(bounds.x) < 1 && Math.abs(bounds.y) < 1);
      assert.ok(Math.abs(bounds.width - width) < 1 && Math.abs(bounds.height - height) < 1);
      assert.equal(await find('.map-stage').isVisible(), false);
      assert.equal(await find('.navigation').isVisible(), false);
    } else {
      assert.equal(await find('.map-stage').isVisible(), true);
      assert.ok((await find('#sheet').boundingBox()).width < width);
    }
    assert.equal(await find('#speciesCategories input[value=insects]').count(),0);
    assert.equal(await find('#speciesCategories').getByText('Έντομα', {exact:true}).count(),0);
    await find('#loadSpecies').click();
    await find('#speciesList article').first().waitFor();
    assert.equal(await find('#speciesList article').count(), 24);
    assert.ok(catalogueFiles.some(file => file.endsWith('/fauna.json')));
    assert.ok(catalogueFiles.every(file => !/\/(?:flora|fungi|macrofungi)\.json(?:\?|$)/.test(file)));
    await find('#loadMoreSpecies').click();
    assert.equal(await find('#speciesList article').count(), 48);
    const card = key => find('#speciesList [data-species-key="' + key + '"]');
    await card('5231190').locator('img').waitFor();
    await card('5231190').getByText('Σπιτοσπουργίτης', { exact: true }).waitFor();
    await card('5231190').locator('i').getByText('Passer domesticus').waitFor();
    assert.match(await card('5231190').innerText(), /Tony Alter/);
    await card('5231190').locator('.photo-credit').click();
    await find('#aboutSpeciesResults').getByRole('link', { name: 'CC BY 2.0' }).first().waitFor();
    await find('#closeSheet').click();
    await find('#speciesSearch').fill('ΣΠΙΤΟΣΠΟΥΡΓΙΤΗΣ');
    assert.equal(await find('#speciesList article').count(), 1);
    assert.equal(await find('[data-profile-key], .species-profile').count(), 0);
    await find('#taxonomyQuery').fill('Fringilla domestica');
    const birdSuggestion = find('#taxonomyOptions [role=option]').first();
    await birdSuggestion.locator('i').getByText('Passer domesticus').waitFor();
    await birdSuggestion.getByText('Σπιτοσπουργίτης', { exact: false }).waitFor();
    await birdSuggestion.click();
    await find('#taxonomyResult i').getByText('Passer domesticus').waitFor();
    await find('#taxonomyQuery').fill('Pica pica');
    await find('#taxonomyOptions [role=option]').first().getByText('Καρακάξα', { exact: false }).waitFor();
    await find('#taxonomyQuery').fill('Testudo marginata');
    await find('#taxonomyOptions [role=option]').first().locator('i').getByText('Testudo marginata').waitFor();
    await find('#taxonomyOptions [role=option]').first().click();
    await find('#taxonomyResult img').waitFor();
    await find('#taxonomyResult .species-description').waitFor();
    await find('#taxonomyResult .species-map-action').click();
    await find('#speciesMapStatus').getByText(/Testudo marginata/).waitFor();
    await find('#speciesMapStatus').getByText(/Δεν υπάρχουν ακόμη εγκεκριμένες/).waitFor();
    assert.equal(await find('#sheet').isVisible(), false);
    assert.equal(await find('.map-stage').isVisible(), true);
    assert.equal(await find('.occurrence-marker').count(), 0);
    assert.equal((await view())[0], start[0]);
    await find('#backToSpecies').click();
    await find('#taxonomyResult i').getByText('Testudo marginata').waitFor();
    assert.equal(await find('#speciesMapStatus').isVisible(), false);
    if (mobile) assert.equal(await find('.map-stage').isVisible(), false);
    await find('#taxonomyResult .photo-credit').click();
    await find('#aboutSpeciesResults').getByRole('link',{name:/CC BY|Public Domain|CC0/}).first().waitFor();
    await find('#closeSheet').click();
    await find('#taxonomyQuery').fill('Testus example');
    await find('#taxonomyStatus').getByText(/Δεν βρέθηκε/).waitFor();
    assert.equal(await find('#taxonomyOptions [role=option]').count(), 0);

    await find('#taxonomyQuery').fill('Vipera graeca');
    await find('#taxonomyOptions [role=option]').first().locator('i').getByText('Vipera graeca').waitFor();
    await find('#taxonomyOptions [role=option]').first().click();
    await find('#taxonomyResult i').getByText('Vipera graeca').waitFor();
    assert.deepEqual(await find('#taxonomyResult .conifer-characteristics dt').allTextContents(),
      ['Μορφολογία','Μέγεθος','Βιότοπος','Εξάπλωση στην Ελλάδα','Διατροφή','Δηλητήριο']);
    await find('#taxonomyResult .species-photo-trigger').click();
    await find('dialog.species-photo-viewer[open]').getByRole('img').waitFor();
    await find('dialog.species-photo-viewer[open]').getByRole('button',{name:'Κλείσιμο φωτογραφίας'}).click();

    await find('#taxonomyQuery').fill('Callinectes sapidus');
    await find('#taxonomyOptions [role=option]').first().locator('i').getByText('Callinectes sapidus').waitFor();
    await find('#taxonomyOptions [role=option]').first().click();
    await find('#taxonomyResult i').getByText('Callinectes sapidus').waitFor();
    assert.deepEqual(await find('#taxonomyResult .conifer-characteristics dt').allTextContents(),
      ['Ομάδα','Μορφολογία','Βιότοπος','Διατροφή','Παρουσία στην Ελλάδα']);
    await find('#taxonomyResult .species-photo-trigger').click();
    await find('dialog.species-photo-viewer[open]').getByRole('img').waitFor();
    await find('dialog.species-photo-viewer[open]').getByRole('button',{name:'Κλείσιμο φωτογραφίας'}).click();

    await find('#speciesCategories summary').getByText('Χλωρίδα', { exact: true }).click();
    assert.equal(await find('#speciesCategories input[value=bryophytes]').count(), 0);
    assert.equal(await find('#speciesCategories').getByText('Βρυόφυτα', {exact:true}).count(), 0);
    await find('#speciesCategories input[value=flora]').check();
    await find('#loadSpecies').click();
    await find('#taxonomyQuery').fill('Quercus robur');
    await find('#taxonomyOptions [role=option]').first().locator('i').getByText('Quercus robur').waitFor();
    await find('#taxonomyOptions [role=option]').first().click();
    await find('#taxonomyResult i').getByText('Quercus robur').waitFor();
    await find('#taxonomyResult img').waitFor({ state: 'detached' });
    assert.equal(await find('#taxonomyResult .species-description dl dt').count(),4);
    await find('#taxonomyQuery').fill('ΠΟΥΡΝΑΡΙ');
    const plantSuggestion = find('#taxonomyOptions [role=option]').first();
    await plantSuggestion.locator('i').getByText('Quercus coccifera').waitFor();
    await plantSuggestion.getByText('Πουρνάρι', { exact: false }).waitFor();
    await plantSuggestion.click();
    await find('#taxonomyResult i').getByText('Quercus coccifera').waitFor();

    await find('#speciesCategories input[value=broadleaf-trees]').check();
    await find('#taxonomyQuery').fill('Fagus sylvatica');
    await find('#taxonomyOptions [role=option]').first().locator('i').getByText('Fagus sylvatica').waitFor();
    await find('#taxonomyOptions [role=option]').first().click();
    await find('#taxonomyResult i').getByText('Fagus sylvatica').waitFor();
    assert.deepEqual(await find('#taxonomyResult .conifer-characteristics dt').allTextContents(),
      ['Μορφολογία','Φύλλωμα','Καρπός / σπέρματα','Εξάπλωση']);
    await find('#taxonomyResult .species-photo-trigger').click();
    await find('dialog.species-photo-viewer[open]').getByRole('img').waitFor();
    await find('dialog.species-photo-viewer[open]').getByRole('button',{name:'Κλείσιμο φωτογραφίας'}).click();
    await find('dialog.species-photo-viewer[open]').waitFor({state:'detached'});
    await find('#speciesCategories input[value=conifers]').check();
    await find('#taxonomyQuery').fill('ΡΟΜΠΟΛΟ');
    await find('#taxonomyOptions [role=option]').first().locator('i').getByText('Pinus heldreichii').waitFor();
    await find('#taxonomyOptions [role=option]').first().click();
    await find('#taxonomyResult i').getByText('Pinus heldreichii').waitFor();
    await find('#taxonomyResult img').waitFor();
    assert.deepEqual(await find('#taxonomyResult .conifer-characteristics dt').allTextContents(),
      ['Μορφολογία','Φύλλωμα','Κώνοι / σπέρματα','Εξάπλωση']);
    assert.match(await find('#taxonomyResult .conifer-characteristics').innerText(),/Πίνδο/);
    assert.equal(await find('#taxonomyResult .species-description a').count(),0);
    const photoTrigger = find('#taxonomyResult .species-photo-trigger');
    await photoTrigger.click();
    const photoViewer = find('dialog.species-photo-viewer[open]');
    await photoViewer.waitFor();
    assert.equal(await photoViewer.getByRole('img').getAttribute('alt'),'Φωτογραφία Pinus heldreichii');
    assert.ok(await photoViewer.evaluate(el=>el.clientWidth > window.innerWidth * .85 && el.clientHeight > window.innerHeight * .85));
    await photoViewer.getByRole('button',{name:'Κλείσιμο φωτογραφίας'}).click();
    await photoViewer.waitFor({state:'detached'});
    await find('#taxonomyResult i').getByText('Pinus heldreichii').waitFor();
    await photoTrigger.click();
    await photoViewer.waitFor();
    await page.keyboard.press('Escape');
    await photoViewer.waitFor({state:'detached'});
    await find('#taxonomyResult .photo-credit').click();
    await find('#aboutSpeciesResults').getByRole('link',{name:'Χαρακτηριστικά'}).first().waitFor();
    await find('#aboutSpeciesResults').getByRole('link',{name:/CC BY|CC0/}).first().waitFor();
    await find('#closeSheet').click();

    await find('#speciesCategories input[value=conifers]').check();
    await find('#taxonomyQuery').fill('Abies cephalonica');
    await find('#taxonomyOptions [role=option]').first().locator('i').getByText('Abies cephalonica').waitFor();
    await find('#taxonomyOptions [role=option]').first().click();
    await find('#taxonomyResult i').getByText('Abies cephalonica').waitFor();
    await find('#taxonomyResult').getByRole('button',{name:'Καταγραφές στον χάρτη'}).click();
    await find('#speciesMapStatus').getByText(/ενδεικτικές δασικές περιοχές/).waitFor();
    assert.ok(await find('.forest-reference-exact').count() > 0);
    assert.ok(await find('.forest-reference-genus').count() > 0);
    await find('#backToSpecies').click();
    assert.equal(await find('.forest-reference-marker').count(),0);
    await find('#taxonomyResult').getByRole('button',{name:'Όλες οι αναφορές ελάτης'}).click();
    await find('#speciesMapStatus').getByText(/Ελάτη – όλα τα είδη/).waitFor();
    assert.ok(await find('.forest-reference-marker').count() > 5);
    await find('#backToSpecies').click();
    assert.equal((await view())[0], start[0]);
    await find('#speciesCategories summary').getByText('Μύκητες', { exact: true }).click();
    await find('#speciesCategories input[value=fungi]').check();
    assert.equal(await find('#speciesCategories input[value=boletes]').count(), 1);
    await find('#loadSpecies').click();
    await find('#speciesStatus').getByText(/από 150 είδη/).waitFor();
    assert.equal(await find('#speciesList article').count(),24);
    await find('#speciesCategories input[value=boletes]').check();
    await find('#loadSpecies').click();
    await find('#speciesStatus').getByText(/από 12 είδη/).waitFor();
    await find('#taxonomyQuery').fill('ΒΑΣΙΛΟΜΑΝΙΤΑΡΟ');
    await find('#taxonomyOptions [role=option]').first().locator('i').getByText('Boletus edulis').waitFor();
    await find('#taxonomyOptions [role=option]').first().click();
    const fungi = find('#taxonomyResult .species-card');
    await fungi.locator('i').getByText('Boletus edulis').waitFor();
    await fungi.getByText('Βασιλομανίταρο', { exact: true }).waitFor();
    await fungi.locator('img').waitFor();
    await fungi.getByText('Βωλίτες',{exact:true}).waitFor();
    await fungi.getByText('Καταγραφές στην Ελλάδα',{exact:true}).waitFor();
    assert.match(await fungi.locator('.species-description').innerText(),/κατανάλωση/);
    await find('#speciesAllGroups').check();
    await find('#taxonomyQuery').fill('Abrostola agnorista');
    await find('#taxonomyStatus').getByText(/Δεν βρέθηκε/).waitFor();
    assert.equal(await find('#taxonomyOptions [role=option]').count(),0);
    await find('#taxonomyQuery').fill('Pica pica');
    await find('#taxonomyOptions [role=option]').first().locator('i').getByText('Pica pica').waitFor();
    await find('#taxonomyOptions [role=option]').first().click();
    await find('#taxonomyResult i').getByText('Pica pica').waitFor();
    await find('#taxonomyResult img').waitFor();
    const description = find('#taxonomyResult .species-description');
    await description.getByText(/πολύ μακριά ουρά/).waitFor();
    assert.equal(await description.getByRole('link').count(),0);
    await find('#taxonomyResult .photo-credit').click();
    assert.match(await find('#aboutSpeciesResults').getByRole('link',{name:'Χαρακτηριστικά'}).first().getAttribute('href'), /^https:\/\//);
    await find('#aboutSpeciesResults').getByRole('link', {name:'CC BY 4.0'}).first().waitFor();
    await find('#closeSheet').click();
    // Synthetic images only: private collection matches a catalogue name and persists.
    await find('.personal-photos summary').click();
    const localInput = find('#personalPhotoFiles');
    const sample = { name: 'Pica pica 2.png', mimeType:'image/png', buffer: tile };
    await localInput.setInputFiles([sample, { ...sample, name:'Unknown species.png' }]);
    await find('#personalPhotoStatus').getByText(/Προστέθηκαν 1/).waitFor();
    await find('#personalPhotoReport').getByText(/Χωρίς ασφαλή αντιστοίχιση \(1\)/).waitFor();
    await find('#taxonomyResult .local-photo-gallery img').waitFor();
    assert.ok(await find('#taxonomyResult .local-photo-gallery img').evaluate(img=>img.src.startsWith('blob:')));
    await find('#taxonomyResult .local-photo-gallery .species-photo-trigger').click();
    await photoViewer.getByRole('img').waitFor();
    assert.ok(await photoViewer.getByRole('img').evaluate(img=>img.src.startsWith('blob:')));
    await photoViewer.getByRole('button',{name:'Κλείσιμο φωτογραφίας'}).click();
    await photoViewer.waitFor({state:'detached'});
    await description.getByText(/πολύ μακριά ουρά/).waitFor();
    assert.ok(await description.evaluate(el=>Boolean(el.previousElementSibling?.classList.contains('local-photo-gallery'))));
    await localInput.setInputFiles([sample]);
    await find('#personalPhotoStatus').getByText(/διπλότυπα 1/).waitFor();
    assert.equal(await find('#taxonomyResult .local-photo-gallery img').count(),1);
    // Inspect persisted data through the same module.
    assert.equal(await page.evaluate(async () => {
      const m = await import(new URL('js/features/species/personal-photos.js', location.href));
      return m.personalPhotoCount();
    }), 1);
    page.once('dialog', dialog => dialog.accept());
    await find('#clearPersonalPhotos').click();
    await find('#personalPhotoStatus').getByText('0 προσωπικές φωτογραφίες στη συσκευή.').waitFor();
    await find('#taxonomyResult .local-photo-gallery').waitFor({state:'detached'});
    // Fish cards use the existing full-screen species experience and local catalogue.
    await find('#taxonomyQuery').fill('ΛΑΥΡΑΚΙ');
    const fishOption = find('#taxonomyOptions [role=option]').filter({hasText:'Dicentrarchus labrax'});
    await fishOption.waitFor();
    await fishOption.click();
    await find('#taxonomyResult i').getByText('Dicentrarchus labrax').waitFor();
    await find('#taxonomyResult strong').getByText('Λαυράκι').waitFor();
    await find('#taxonomyResult img').waitFor();
    await find('#taxonomyResult .species-description').getByText(/ασημόγκρι/).waitFor();
    if (mobile) assert.equal(await find('.map-stage').isVisible(), false);
    await find('#taxonomyQuery').fill('Silurus glanis');
    await find('#taxonomyOptions [role=option]').first().click();
    await find('#taxonomyResult i').getByText('Silurus glanis').waitFor();
    await find('#taxonomyResult strong').getByText('Γουλιανός').waitFor();
    await find('#taxonomyResult img').waitFor();
    await find('#taxonomyResult .species-photo-trigger').click();
    await photoViewer.waitFor();
    await photoViewer.getByRole('button',{name:'Κλείσιμο φωτογραφίας'}).click();
    await photoViewer.waitFor({state:'detached'});
    await find('#taxonomyResult .photo-credit').click();
    await find('#aboutSpeciesResults').getByRole('link',{name:'iNaturalist'}).first().waitFor();
    await find('#closeSheet').click();
    assert.equal(await find('.atlas').evaluate(element => element.scrollWidth === element.clientWidth), true);
    assert.equal((await view())[0], start[0]);
    assert.deepEqual(requests, []);
    assert.ok(network.every(target => ['server.arcgisonline.com', 'api.open-meteo.com', 'macrostrat.org',
      'thumb.wikimedia.org', 'upload.wikimedia.org', 'inaturalist-open-data.s3.amazonaws.com'].includes(target.hostname)));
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



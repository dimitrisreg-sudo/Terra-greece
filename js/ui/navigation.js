import { CORINE_SOURCE, ELEVATION_SOURCE, ERA5_SOURCE, GBIF_SOURCE,
  GEOLOGY_SOURCE, KOPPEN_SOURCE, SOIL_SOURCE } from '../features/location/fields.js';
import { BASEMAPS } from '../map/layer-catalog.js';

function renderBasemaps(content, layers) {
  const options = Object.entries(BASEMAPS).map(([key, { name }]) => {
    const checked = layers.basemapKey === key ? 'checked' : '';
    return `<label class="option"><input type="radio" name="base" value="${key}" ${checked}>${name}</label>`;
  }).join('');
  content.innerHTML = `${options}<p class="muted">Ο γεωλογικός χάρτης είναι χαρτογραφική σύνθεση και η κάλυψή του ενδέχεται να διαφέρει ανά περιοχή.</p>`;
  for (const input of content.querySelectorAll('input')) {
    input.onchange = () => layers.setBasemap(input.value);
  }
}

function renderOverlays(content, layers) {
  const geologyChecked = layers.hasOverlay('geology') ? 'checked' : '';
  const observationsChecked = layers.hasOverlay('observations') ? 'checked' : '';
  content.innerHTML = `
    <label class="option"><input id="geocheck" type="checkbox" ${geologyChecked}> Γεωλογία πάνω στο υπόβαθρο</label>
    <label class="option"><input id="obscheck" type="checkbox" ${observationsChecked}> Κελιά καταγραφών επιλεγμένου είδους</label>
    <p class="muted">Οι γεωλογικοί σχηματισμοί προέρχονται από Macrostrat. Οι καταγραφές ειδών από GBIF δεν αποτελούν εκτιμήσεις πληθυσμών.</p>
  `;
  content.querySelector('#geocheck').onchange = event => layers.setOverlay('geology', event.target.checked);
  content.querySelector('#obscheck').onchange = event => layers.setOverlay('observations', event.target.checked);
}

function renderAbout(content) {
  content.innerHTML = `
    <p>Διαδραστικός επιστημονικός άτλαντας του φυσικού περιβάλλοντος της Ελλάδας.</p>
    <h3>Πηγές δεδομένων</h3>
    <ul class="sources">
      ${[ELEVATION_SOURCE, GEOLOGY_SOURCE, SOIL_SOURCE, ERA5_SOURCE, KOPPEN_SOURCE,
        CORINE_SOURCE, GBIF_SOURCE].map(({ url, label }) => `<li><a href="${url}">${label}</a></li>`).join('')}
    </ul>
    <p class="muted">Οι πηγές των υποβάθρων αναγράφονται στον χάρτη.</p>
  `;
}

export function bindNavigation(layers, renderSpecies, resetView, renderTrails, renderGps, renderGis, renderMeasurements, renderFavorites) {
  const navigation = document.querySelector('.navigation');
  const menu = document.getElementById('menuToggle');
  const links = document.getElementById('atlasLinks');
  const sheet = document.getElementById('sheet');
  const title = document.getElementById('sheetTitle');
  const content = document.getElementById('sheetContent');
  const desktop = matchMedia('(min-width: 800px)');
  let compact = false;
  let menuOpen = false;
  let activeButton;
  let disposePanel;
  let panelTrigger;
  let retainedSpecies;
  let retainedGps;
  const speciesButton = document.getElementById('btnSpecies');
  const trailsButton = document.getElementById('btnTrails');
  const measurementsButton = document.getElementById('btnMeasurements');
  const favoritesButton = document.getElementById('btnFavorites');
  const gpsButton = document.getElementById('btnLocate');

  function syncNavigation() {
    navigation.classList.toggle('compact', desktop.matches && compact);
    navigation.classList.toggle('menu-open', !desktop.matches && menuOpen);
    const expanded = desktop.matches ? !compact : menuOpen;
    const label = desktop.matches
      ? (compact ? 'Ανάπτυξη μενού' : 'Σύμπτυξη μενού')
      : (menuOpen ? 'Κλείσιμο μενού' : 'Άνοιγμα μενού');
    menu.setAttribute('aria-expanded', String(expanded));
    menu.setAttribute('aria-label', label);
    menu.title = label;
    menu.querySelector('.nav-label').textContent = label;
  }

  function collapseMobileMenu(restoreFocus = false) {
    if (desktop.matches || !menuOpen) return;
    menuOpen = false;
    syncNavigation();
    if (restoreFocus) menu.focus();
  }

  function closePanel(restoreFocus = false, keepSpecies = false) {
    if (keepSpecies && activeButton === speciesButton) {
      retainedSpecies = { body: content.firstElementChild, dispose: disposePanel, scrollTop: content.scrollTop };
    } else {
      disposePanel?.();
    }
    disposePanel = undefined;
    sheet.hidden = true;
    content.replaceChildren();
    activeButton?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) {
      const target = panelTrigger?.getClientRects().length ? panelTrigger : desktop.matches || menuOpen ? activeButton : menu;
      target?.focus();
    }
    panelTrigger = undefined;
    activeButton = undefined;
  }

  function openPanel(button, label, render, trigger) {
    if (button === measurementsButton && activeButton === gpsButton && disposePanel?.isTracking?.()) {
      retainedGps = { body: content.firstElementChild, dispose: disposePanel, scrollTop: content.scrollTop };
      retainedGps.dispose.pauseFollow();
      disposePanel = undefined;
    } else if (button !== measurementsButton) {
      retainedGps?.dispose();
      retainedGps = undefined;
    }
    closePanel(false, button === trailsButton || button === gpsButton || button === measurementsButton || button === favoritesButton);
    collapseMobileMenu();
    activeButton = button;
    panelTrigger = trigger;
    button.setAttribute('aria-expanded', 'true');
    title.textContent = label;
    disposePanel = render(content);
    sheet.hidden = false;
    content.scrollTop = 0;
    title.focus();
  }

  function openSpecies(options) {
    const saved = retainedSpecies;
    retainedSpecies = undefined;
    if (options) saved?.dispose?.();
    openPanel(speciesButton, 'Εξερεύνηση ειδών', panel => {
      const body = !options && saved ? saved.body : document.createElement('div');
      panel.append(body);
      return !options && saved ? saved.dispose : renderSpecies(body, options, content);
    }, options?.trigger);
    if (!options && saved) content.scrollTop = saved.scrollTop;
  }

  function openFavorites(point, trigger) {
    openPanel(favoritesButton, 'Αγαπημένα', panel => renderFavorites(panel, point), trigger);
    if (point) content.querySelector('#placeName')?.focus();
  }
  favoritesButton.addEventListener('click', () => openFavorites());

  function openTrails() {
    if (activeButton !== trailsButton) openPanel(trailsButton, 'Μονοπάτια', renderTrails);
  }

  const panels = [
    ['btnBase', 'Υπόβαθρο χάρτη', panel => renderBasemaps(panel, layers)],
    ['btnLayers', 'Θεματικές ενότητες', panel => { renderOverlays(panel, layers); return renderGis(panel); }],
    ['btnMeasurements', 'Εργαλεία μέτρησης', panel => renderMeasurements(panel, exitPanel, Boolean(retainedGps))],
    ['btnAbout', 'Πληροφορίες', renderAbout],
  ];
  for (const [id, label, render] of panels) {
    const button = document.getElementById(id);
    button.addEventListener('click', () => openPanel(button, label, render));
  }

  speciesButton.addEventListener('click', () => openSpecies());
  trailsButton.addEventListener('click', openTrails);

  menu.addEventListener('click', () => {
    if (desktop.matches) compact = !compact;
    else menuOpen = !menuOpen;
    syncNavigation();
    if (!desktop.matches && menuOpen) links.querySelector('button').focus();
  });
  desktop.addEventListener('change', () => {
    const focusInLinks = links.contains(document.activeElement);
    menuOpen = false;
    syncNavigation();
    if (!desktop.matches && focusInLinks) menu.focus();
  });

  function openGps() {
    if (activeButton === gpsButton) return;
    const saved = retainedGps;
    retainedGps = undefined;
    openPanel(gpsButton, 'Η θέση μου', panel => {
      if (!saved) return renderGps(panel);
      panel.append(saved.body);
      return saved.dispose;
    }, gpsButton);
    if (saved) content.scrollTop = saved.scrollTop;
  }

  function exitPanel() {
    if (activeButton === measurementsButton && retainedGps) openGps();
    else closePanel(true);
  }

  document.getElementById('closeSheet').addEventListener('click', exitPanel);
  document.getElementById('btnHome').addEventListener('click', () => {
    retainedGps?.dispose();
    retainedGps = undefined;
    closePanel();
    collapseMobileMenu(true);
    resetView();
  });
  document.getElementById('pin').addEventListener('click', () => {
    if (!desktop.matches) exitPanel();
    collapseMobileMenu();
  }, { capture: true });
  gpsButton.addEventListener('click', openGps);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (menuOpen) collapseMobileMenu(true);
    else if (!sheet.hidden && (!desktop.matches || !document.getElementById('info').contains(document.activeElement))) exitPanel();
    else return;
    event.preventDefault();
  });
  syncNavigation();
  return { openSpecies, openTrails, openFavorites };
}

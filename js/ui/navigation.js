import { renderAbout } from './about.js';

export function bindNavigation(renderSpecies, renderTrails, renderGps, renderLayers, renderMeasurements, renderFavorites, forestLayer) {
  const atlas = document.querySelector('.atlas');
  const navigation = document.querySelector('.navigation');
  const mapStatus = document.getElementById('speciesMapStatus');
  const mapSpecies = document.getElementById('mapSpeciesName');
  const mapMessage = document.getElementById('speciesMapMessage');
  const mapLegend = document.getElementById('forestReferenceLegend');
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
  let returnToGps = false;
  let retainedFavorites;
  const aboutButton = document.getElementById('btnAbout');
  let aboutReturn = false;
  const speciesButton = document.getElementById('btnSpecies');
  const trailsButton = document.getElementById('btnTrails');
  const measurementsButton = document.getElementById('btnMeasurements');
  const favoritesButton = document.getElementById('btnFavorites');
  const layerButton = document.getElementById('btnLayers');
  const baseButton = document.getElementById('btnBase');
  const isLayerPanel = button => button === layerButton || button === baseButton;
  const gpsButton = document.getElementById('btnLocate');
  const gpsContainer = document.createElement('div');
  const gpsController = renderGps(gpsContainer);
  const gpsBody = gpsContainer.firstElementChild;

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
    } else if (activeButton !== gpsButton) {
      disposePanel?.();
    }
    disposePanel = undefined;
    sheet.hidden = true;
    atlas.classList.remove('species-reading');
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
    exitSpeciesMap();
    const managing = isLayerPanel(button);
    if (button === measurementsButton || managing) {
      returnToGps = gpsController.isTracking() && (activeButton === gpsButton || returnToGps);
      gpsController.pauseFollow();
    } else {
      returnToGps = false;
      if (button !== gpsButton) gpsController.pauseFollow(true);
    }
    if (managing && activeButton === favoritesButton) {
      retainedFavorites = { body: content.firstElementChild, dispose: disposePanel, scrollTop: content.scrollTop, trigger: panelTrigger };
      retainedFavorites.dispose.pausePicking();
      disposePanel = undefined;
    } else if (!managing) {
      retainedFavorites?.dispose();
      retainedFavorites = undefined;
    }
    closePanel(false, managing || button === trailsButton || button === gpsButton || button === measurementsButton || button === favoritesButton || button === aboutButton);
    collapseMobileMenu();
    activeButton = button;
    panelTrigger = trigger;
    button.setAttribute('aria-expanded', 'true');
    title.textContent = label;
    disposePanel = render(content);
    atlas.classList.toggle('species-reading', button === speciesButton);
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
      return !options && saved ? saved.dispose : renderSpecies(body, { ...options, onMap: showSpeciesOnMap });
    }, options?.trigger);
    if (!options && saved) content.scrollTop = saved.scrollTop;
  }

  function exitSpeciesMap() {
    forestLayer?.clear();
    atlas.classList.remove('species-map-only');
    mapStatus.hidden = true;
  }

  function showSpeciesOnMap(item) {
    closePanel(false, true);
    atlas.classList.add('species-map-only');
    mapSpecies.textContent = item.commonName ? item.commonName + ' · ' + item.name : item.name;
    mapStatus.hidden = false;
    const records = forestLayer?.show(item) ?? [];
    const exact = records.filter(record => record.basis === 'species').length;
    const generic = records.length - exact;
    mapMessage.textContent = records.length
      ? records.length + ' ενδεικτικές δασικές περιοχές · ' + exact + ' με συγκεκριμένο είδος, ' + generic + ' μόνο με γένος. Όχι ακριβή σημεία παρατήρησης.'
      : 'Δεν υπάρχουν ακόμη εγκεκριμένες χωρικές καταγραφές προς προβολή.';
    mapLegend.hidden = records.length === 0;
    mapStatus.focus();
  }

  document.getElementById('backToSpecies').addEventListener('click', () => openSpecies());
  document.getElementById('closeSpeciesMap').addEventListener('click', () => {
    exitSpeciesMap();
    (desktop.matches ? speciesButton : menu).focus();
  });

  function openFavorites(point, trigger) {
    const saved = retainedFavorites;
    retainedFavorites = undefined;
    if (point) saved?.dispose();
    openPanel(favoritesButton, 'Αγαπημένα', panel => {
      if (!saved || point) return renderFavorites(panel, point);
      panel.append(saved.body);
      return saved.dispose;
    }, trigger ?? saved?.trigger);
    if (saved && !point) content.scrollTop = saved.scrollTop;
    if (point) content.querySelector('#placeName')?.focus();
  }
  favoritesButton.addEventListener('click', () => openFavorites());

  function openTrails() {
    if (activeButton !== trailsButton) openPanel(trailsButton, 'Μονοπάτια', renderTrails);
  }

  const panels = [
    ['btnBase', 'Υπόβαθρο χάρτη', panel => renderLayers(panel, true)],
    ['btnLayers', 'Θεματικές ενότητες', panel => renderLayers(panel, false)],
    ['btnMeasurements', 'Εργαλεία μέτρησης', panel => renderMeasurements(panel, exitPanel, returnToGps)],
  ];
  for (const [id, label, render] of panels) {
    const button = document.getElementById(id);
    button.addEventListener('click', () => openPanel(button, label, render));
  }

  function openAbout(options) {
    aboutReturn = activeButton === speciesButton;
    openPanel(aboutButton, 'Πληροφορίες', panel => renderAbout(panel, options));
  }
  aboutButton.addEventListener('click', () => openAbout());
  document.addEventListener('terra:information', event => openAbout(event.detail));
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
    openPanel(gpsButton, 'Η θέση μου', panel => {
      panel.append(gpsBody);
      return gpsController;
    }, gpsButton);
  }

  function exitPanel() {
    if (activeButton === aboutButton && aboutReturn && retainedSpecies) {
      aboutReturn = false; openSpecies(); return;
    }
    if (isLayerPanel(activeButton) && retainedFavorites) openFavorites();
    else if ((activeButton === measurementsButton || isLayerPanel(activeButton)) && returnToGps) openGps();
    else closePanel(true, !desktop.matches && activeButton === speciesButton);
  }

  document.getElementById('closeSheet').addEventListener('click', exitPanel);
  gpsButton.addEventListener('click', openGps);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (menuOpen) collapseMobileMenu(true);
    else if (!sheet.hidden && (!desktop.matches || !document.getElementById('info').contains(document.activeElement))) exitPanel();
    else if (!mapStatus.hidden) {
      exitSpeciesMap();
      (desktop.matches ? speciesButton : menu).focus();
    } else return;
    event.preventDefault();
  });
  syncNavigation();
  return { openSpecies, openTrails, openFavorites };
}

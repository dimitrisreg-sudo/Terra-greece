import { createLandCoverData } from './land-cover-data.js';
import { createClimateData } from './climate-data.js';
import { createLocationData } from './location-data.js';
import { createLocationPanel } from './location-panel.js';
import { createSoilData } from './soil-data.js';

export function bindLocation(leaflet, map, openSpecies, canSelectOnMap = () => true, openFavorites) {
  const panel = document.getElementById('info');
  let locationValues = {};
  let soilValues = {};
  let climateValues = {};
  let landCoverValues = {};
  const render = () => view.update({ ...locationValues, ...soilValues, ...climateValues, ...landCoverValues });
  const soil = createSoilData(values => {
    soilValues = values;
    render();
  });
  const climate = createClimateData(values => {
    climateValues = values;
    render();
  });
  const landCover = createLandCoverData(values => {
    landCoverValues = values;
    render();
  });
  const view = createLocationPanel(document.getElementById('locationTabs'), document.getElementById('infoContent'), {
    onTabChange(tab) {
      soil.setVisible(tab === 'soil');
      climate.setVisible(tab === 'climate');
      landCover.setVisible(tab === 'vegetation');
    },
    onSoilDepthChange: soil.setDepth,
    exploreBiodiversity(taxonKey, trigger) {
      if (!selectedPoint) return;
      openSpecies({ taxonKey, trigger });
    },
  });
  const selectData = createLocationData(values => {
    locationValues = values;
    render();
  });
  const title = document.getElementById('infoTitle');
  let marker;
  let focusReturn;
  let selectedPoint = null;

  function showInfo(point, { trigger } = {}) {
    selectedPoint = point;
    if (trigger) focusReturn = trigger;
    else focusReturn = map.getContainer();
    if (marker) marker.remove();
    marker = leaflet.marker(point).addTo(map);
    panel.hidden = false;
    view.overview();
    soil.selectPoint(point);
    climate.selectPoint(point);
    landCover.selectPoint(point);
    selectData(point);
    if (trigger) title.focus({ preventScroll: true });
    return point;
  }

  function closeInfo() {
    panel.hidden = true;
    soil.setVisible(false);
    climate.setVisible(false);
    landCover.setVisible(false);
    if (focusReturn?.getClientRects().length && !focusReturn.disabled) focusReturn.focus();
    else document.getElementById('menuToggle').focus();
  }

  map.on('click', event => {
    if (canSelectOnMap()) showInfo(event.latlng);
  });
  document.getElementById('saveScientificPlace').onclick = event => {
    if (selectedPoint) {
      const { lat, lng } = selectedPoint.wrap();
      openFavorites({ lat, lon: lng }, event.currentTarget);
    }
  };
  document.getElementById('closeInfo').onclick = closeInfo;
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    closeInfo();
  });
  const pin = document.getElementById('pin');
  pin.onclick = () => {
    if (canSelectOnMap()) showInfo(map.getCenter(), { trigger: pin });
  };

}

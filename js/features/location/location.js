import { createCompactLocationData } from './compact-location-data.js';

const metres = new Intl.NumberFormat('el-GR', { maximumFractionDigits: 0 });

export function bindLocation(leaflet, map, canSelectOnMap = () => true, openFavorites) {
  const panel = document.getElementById('info');
  const content = document.getElementById('infoContent');
  content.innerHTML = `
    <dl class="compact-location">
      <dt>Υψόμετρο</dt><dd id="compactElevation" aria-live="polite"></dd>
      <dt>Λιθολογία</dt><dd id="compactLithology" aria-live="polite"></dd>
      <dt>Βλαστητικός σχηματισμός</dt>
      <dd>Μη διαθέσιμος</dd>
    </dl>`;
  const outputs = { elevation: content.querySelector('#compactElevation'), lithology: content.querySelector('#compactLithology') };
  const data = createCompactLocationData((field, { status, value }) => {
    outputs[field].textContent = status === 'ready'
      ? (field === 'elevation' ? metres.format(value) + ' m' : value)
      : { loading: 'Φόρτωση…', missing: 'Μη διαθέσιμο', error: 'Αδυναμία φόρτωσης' }[status];
  });
  let marker;
  let focusReturn;
  let selectedPoint = null;

  function showInfo(point) {
    selectedPoint = point;
    focusReturn = map.getContainer();
    if (marker) marker.remove();
    marker = leaflet.marker(point).addTo(map);
    panel.hidden = false;
    data.select(point.wrap());
    return point;
  }

  function closeInfo() {
    panel.hidden = true;
    data.cancel();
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
}

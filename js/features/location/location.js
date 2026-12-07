import { createCompactLocationData } from './compact-location-data.js';
import { ELEVATION_SOURCE, GEOLOGY_SOURCE } from './fields.js';

const metres = new Intl.NumberFormat('el-GR', { maximumFractionDigits: 0 });

export function bindLocation(leaflet, map, canSelectOnMap = () => true, openFavorites) {
  const panel = document.getElementById('info');
  const content = document.getElementById('infoContent');
  content.innerHTML = `
    <dl class="compact-location">
      <dt>Υψόμετρο</dt><dd id="compactElevation" aria-live="polite"></dd>
      <dt>Λιθολογία</dt><dd id="compactLithology" aria-live="polite"></dd>
      <dt>Βλαστητικός σχηματισμός</dt>
      <dd>Μη διαθέσιμος. Εκκρεμεί η γεωαναφορά, επαλήθευση και άδεια αναδιανομής του ιστορικού χάρτη.</dd>
    </dl>
    <details class="compact-sources">
      <summary>Πηγές και ακρίβεια</summary>
      <p><a href="${ELEVATION_SOURCE.url}">Open-Meteo · Copernicus DEM GLO-90</a>. Προσεγγιστικό υψόμετρο σημείου από μοντέλο ανάλυσης 90 m.</p>
      <p><a href="${GEOLOGY_SOURCE.url}">Macrostrat</a>. Η ακρίβεια και κάλυψη εξαρτώνται από την κλίμακα του χάρτη πηγής.</p>
      <p>Γ. Μαυρομμάτης, Υπουργείο Γεωργίας, 1978, 1:1.000.000. Προβλεπόμενη πηγή βλάστησης.</p>
    </details>`;
  const outputs = { elevation: content.querySelector('#compactElevation'), lithology: content.querySelector('#compactLithology') };
  const data = createCompactLocationData((field, { status, value }) => {
    outputs[field].textContent = status === 'ready'
      ? (field === 'elevation' ? metres.format(value) + ' m' : value)
      : { loading: 'Φόρτωση…', missing: 'Μη διαθέσιμο', error: 'Αδυναμία φόρτωσης' }[status];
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
    data.select(point.wrap());
    if (trigger) title.focus({ preventScroll: true });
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
  const pin = document.getElementById('pin');
  pin.onclick = () => {
    if (canSelectOnMap()) showInfo(map.getCenter(), { trigger: pin });
  };

}

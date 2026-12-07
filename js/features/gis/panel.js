import { importVectors } from './import.js';

export function createGisPanel(leaflet, map) {
  const datasets = [];
  const palette = ['#67416a', '#006f91', '#9c4a24', '#237251'];
  function draw(dataset) {
    const color = palette[datasets.length % palette.length];
    return leaflet.geoJSON(dataset.data, {
      style: { color, weight: 3, fillOpacity: .18, bubblingMouseEvents: false },
      pointToLayer: (_feature, latlng) => leaflet.circleMarker(latlng, {
        radius: 6, color, weight: 2, fillOpacity: .8, bubblingMouseEvents: false,
      }),
      onEachFeature(feature, layer) {
        const content = document.createElement('dl');
        for (const [label, value] of Object.entries(feature.properties)) {
          const key = document.createElement('dt');
          const text = document.createElement('dd');
          key.textContent = label;
          text.textContent = value;
          content.append(key, text);
        }
        if (content.childElementCount) layer.bindPopup(content);
      },
    });
  }

  return function render(container) {
    const panel = document.createElement('section');
    panel.className = 'gis-panel';
    panel.innerHTML = `
      <h3>Τοπικά επίπεδα GIS</h3>
      <p>Εισαγωγή KML, KMZ, GeoJSON, GPX, ZIP ή SHP, SHX, DBF και PRJ μαζί.</p>
      <p class="muted">Τα αρχεία μένουν στον browser μέχρι την ανανέωση. Η μετάβαση σε επίπεδο μπορεί να φορτώσει πλακίδια της αντίστοιχης περιοχής.</p>
      <label class="field">Αρχεία GIS<input id="gisFiles" type="file" multiple accept=".kml,.kmz,.geojson,.json,.gpx,.zip,.shp,.shx,.dbf,.prj"></label>
      <p id="gisStatus" role="status"></p><div id="gisLayers"></div>
    `;
    container.append(panel);
    const input = panel.querySelector('#gisFiles');
    const status = panel.querySelector('#gisStatus');
    const list = panel.querySelector('#gisLayers');
    let active = true;
    function refresh() {
      list.replaceChildren();
      for (const entry of datasets) {
        const row = document.createElement('div');
        const label = document.createElement('label');
        label.className = 'option';
        const show = document.createElement('input');
        show.type = 'checkbox';
        show.checked = map.hasLayer(entry.layer);
        label.append(show, document.createTextNode(entry.name + ' · EPSG:' + entry.crs));
        show.onchange = () => show.checked ? entry.layer.addTo(map) : entry.layer.remove();
        const zoom = document.createElement('button');
        zoom.className = 'action';
        zoom.textContent = 'Μετάβαση';
        zoom.setAttribute('aria-label', 'Μετάβαση: ' + entry.name);
        zoom.onclick = () => map.fitBounds(entry.layer.getBounds(), { maxZoom: 16 });
        const remove = document.createElement('button');
        remove.className = 'action';
        remove.textContent = 'Αφαίρεση';
        remove.setAttribute('aria-label', 'Αφαίρεση: ' + entry.name);
        remove.onclick = () => {
          entry.layer.remove();
          datasets.splice(datasets.indexOf(entry), 1);
          refresh();
          input.focus();
        };
        const actions = document.createElement('div');
        actions.className = 'gis-actions';
        actions.append(zoom, remove);
        row.append(label, actions);
        list.append(row);
      }
    }
    input.onchange = async () => {
      const files = [...input.files];
      if (!files.length) return;
      input.disabled = true;
      status.textContent = 'Ανάγνωση τοπικών αρχείων…';
      try {
        const results = await importVectors(files, globalThis.proj4);
        if (!active) return;
        if (datasets.length + results.length > 12) throw new Error('Έως 12 επίπεδα ανά συνεδρία.');
        const added = results.map(dataset => ({ ...dataset, layer: draw(dataset) }));
        for (const entry of added) {
          datasets.push(entry);
          entry.layer.addTo(map);
        }
        refresh();
        status.textContent = `Εισήχθησαν ${results.length} επίπεδα.`;
      } catch (error) {
        if (active) status.textContent = error.message || 'Η εισαγωγή απέτυχε.';
      } finally {
        if (active) {
          input.disabled = false;
          input.value = '';
        }
      }
    };
    refresh();
    return () => { active = false; };
  };
}

import { bindLocation } from './features/location/location.js';
import { createSpeciesPanel } from './features/species/species.js';
import { createOverpassProvider } from './features/trails/overpass.js';
import { createTrailController } from './features/trails/trail-controller.js';
import { createTrailElevationProvider } from './features/trails/trail-elevation.js';
import { createTrailLayer } from './features/trails/trail-layer.js';
import { renderTrailPanel } from './features/trails/trail-panel.js';
import { createMap, resetMapView } from './map/create-map.js';
import { createLayerController } from './map/layer-controller.js';
import { bindNavigation } from './ui/navigation.js';

function showFatalError(error) {
  console.error('Terra Greece map initialization failed:', error);
  const overlay = document.createElement('div');
  const box = document.createElement('div');
  const title = document.createElement('h2');
  const message = document.createElement('p');
  overlay.className = 'error';
  title.textContent = 'Δεν φορτώθηκε ο χάρτης';
  message.textContent = error?.message || 'Παρουσιάστηκε απρόσμενο σφάλμα κατά την αρχικοποίηση.';
  box.append(title, message);
  overlay.append(box);
  document.body.append(overlay);
}

function boot() {
  try {
    const leaflet = window.L;
    if (!leaflet) {
      throw new Error('Δεν φορτώθηκε το τοπικό Leaflet (./vendor/leaflet/leaflet.js). Έλεγξε ότι το αρχείο υπάρχει στο repository.');
    }

    const map = createMap(leaflet);
    const layers = createLayerController(leaflet, map);
    bindLocation(leaflet, map, options => navigation.openSpecies(options));
    const species = createSpeciesPanel(layers);
    const trailLayer = createTrailLayer(leaflet, map, key => {
      navigation.openTrails();
      trails.select(key);
    });
    const trails = createTrailController({ map, layer: trailLayer, loadTrails: createOverpassProvider() });
    const loadTrailElevation = createTrailElevationProvider();
    const navigation = bindNavigation(layers, species, () => resetMapView(map),
      panel => renderTrailPanel(panel, trails, loadTrailElevation));
  } catch (error) {
    showFatalError(error);
  }
}

boot();

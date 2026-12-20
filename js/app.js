import { createLayerRegistry } from './map/layer-registry.js';
import { registerWorkspaceLayers } from './map/register-workspace-layers.js';
import { renderLayerManager } from './ui/layer-manager.js';
import { createPlaceController } from './features/favorites/controller.js';
import { createPlaceStorage } from './features/favorites/storage.js';
import { createPlaceLayer } from './features/favorites/layer.js';
import { renderPlacePanel } from './features/favorites/panel.js';
import { createMeasurementController } from './features/measurements/controller.js';
import { createMeasurementLayer } from './features/measurements/layer.js';
import { renderMeasurementPanel } from './features/measurements/panel.js';
import { createGisPanel } from './features/gis/panel.js';
import { bindLocation } from './features/location/location.js';
import { createSpeciesPanel } from './features/species/species.js';
import { createOverpassProvider } from './features/trails/overpass.js';
import { createTrailController } from './features/trails/trail-controller.js';
import { createTrailElevationProvider } from './features/trails/trail-elevation.js';
import { createTrailLayer } from './features/trails/trail-layer.js';
import { renderTrailPanel } from './features/trails/trail-panel.js';
import { createPublishedTrails, renderPublishedTrails } from './features/trails/published-trails.js';
import { createRouteEditor } from './features/routes/route-editor.js';
import { createRouteLayer } from './features/routes/route-layer.js';
import { renderTrailsWorkspace } from './features/routes/trails-workspace.js';
import { createGpsLayer } from './features/gps/gps-layer.js';
import { renderGuidancePanel } from './features/gps/guidance-panel.js';
import { createMap } from './map/create-map.js';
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
    const registry = createLayerRegistry();
    const layers = createLayerController(leaflet, map, registry);
    const routeEditor = createRouteEditor();
    const gpsLayer = createGpsLayer(leaflet, map, layers, registry.refresh);
    const measurements = createMeasurementController();
    const isMeasuring = () => measurements.state().active;
    createMeasurementLayer(leaflet, map, measurements);
    const places = createPlaceController(createPlaceStorage());
    const placeLayer = createPlaceLayer(leaflet, map, places, layers);
    const ownsMapClick = () => isMeasuring() || places.state().picking || placeLayer.privateView;
    let trailWorkspace;
    bindLocation(leaflet, map,
      () => !ownsMapClick() && routeEditor.state().mode === 'off' && !gpsLayer.privateView && !gpsLayer.hasPosition,
      (point, trigger) => navigation.openFavorites(point, trigger));
    const routeLayer = createRouteLayer(leaflet, map, routeEditor, (message, mode) => trailWorkspace?.notify(message, mode), ownsMapClick, registry.refresh);
    const species = createSpeciesPanel(layers);
    const trailLayer = createTrailLayer(leaflet, map, key => {
      if (ownsMapClick()) return;
      navigation.openTrails();
      trailWorkspace?.showMapped();
      trails.select(key);
    });
    const trails = createTrailController({ map, layer: trailLayer, loadTrails: createOverpassProvider() });
    const loadTrailElevation = createTrailElevationProvider();
    const publishedTrails = createPublishedTrails({ leaflet, map, registry, ownsMapClick });
    registerWorkspaceLayers(registry, { trails, routeEditor, routeLayer, gpsLayer, measurements, places });
    const renderGis = createGisPanel(leaflet, map, async model => {
      if (routeEditor.state().metrics.count
        && !window.confirm('Να αντικατασταθεί το τρέχον σχέδιο; Η αλλαγή μπορεί να αναιρεθεί.')) return;
      if (await routeEditor.import(async () => model)) {
        navigation.openTrails();
        trailWorkspace.showPlanner();
      }
    }, ownsMapClick, registry, () => layers.privateView);
    const navigation = bindNavigation(species, panel => {
      trailWorkspace = renderTrailsWorkspace(panel, body => {
        const disposePublished = renderPublishedTrails(body, publishedTrails);
        const disposeOsm = renderTrailPanel(body, trails, loadTrailElevation);
        return () => { disposePublished(); disposeOsm(); };
      },
        routeEditor, routeLayer, loadTrailElevation);
      return () => {
        trailWorkspace.dispose();
        trailWorkspace = undefined;
      };
    }, panel => renderGuidancePanel(panel, map, gpsLayer, routeEditor),
    (panel, basemapsOnly) => renderLayerManager(panel, registry, {
      basemapsOnly, renderGis: basemapsOnly ? undefined : renderGis, privateView: () => layers.privateView,
    }), (panel, exit, gpsActive) => renderMeasurementPanel(panel, measurements, exit, gpsActive),
    (panel, point) => renderPlacePanel(panel, places, placeLayer, map, point));
  } catch (error) {
    showFatalError(error);
  }
}

boot();


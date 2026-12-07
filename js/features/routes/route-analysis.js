import { renderTrailElevation } from '../trails/elevation-panel.js';
import { analyzeTrailGeometry } from '../trails/trail-geometry.js';
import { routeLength } from './route-model.js';

const number = new Intl.NumberFormat('el-GR', { maximumFractionDigits: 2 });
export const formatRouteLength = length => length < 1000
  ? number.format(Math.round(length)) + ' m' : number.format(length / 1000) + ' km';

export function renderRouteAnalysis(container, source, group, loadElevation) {
  if (source === 'manual') {
    const trail = { lines: group.segments.map(part => part.map(point => [point.lat, point.lon])) };
    return renderTrailElevation(container, trail, loadElevation, {
      geometry: analyzeTrailGeometry(trail, { deduplicate: false }),
      lengthPrefix: 'Οριζόντιο μήκος χειροκίνητης γραμμής: ',
      requestNotice: 'Με την επιλογή υπολογισμού, αποστέλλονται μόνο συντεταγμένες δειγμάτων της χειροκίνητης χάραξης στο Open-Meteo.',
    });
  }
  const note = document.createElement('p');
  if (source === 'gis') {
    note.textContent = 'Οριζόντιο μήκος αντιγράφου GIS: ' + formatRouteLength(routeLength(group.segments))
      + ' · Τα τμήματα παραμένουν χωριστά και η δυνατότητα διέλευσης δεν έχει επαληθευτεί.';
    container.append(note);
    return;
  }
  note.textContent = (group.type === 'track' ? 'Μήκος εισαγμένου ίχνους GPX: ' : 'Μήκος εισαγμένης διαδρομής GPX: ')
    + formatRouteLength(routeLength(group.segments)) + ' · Τα τμήματα παραμένουν χωριστά.';
  const text = document.createElement('p');
  text.textContent = 'Τα καταγεγραμμένα υψόμετρα διατηρούνται στο αρχείο. Η προέλευση και η ακρίβειά τους δεν έχουν επαληθευτεί. Οι εισαγμένες συντεταγμένες δεν αποστέλλονται για υπολογισμό DEM.';
  container.append(note, text);
}

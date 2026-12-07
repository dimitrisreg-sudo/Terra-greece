import { maxVertices, measureDistance, measurePolygon, validatePoint } from './geodesy.js';

const modes = ['distance', 'area', 'coordinates'];
const historyLimit = 40;

export function parseCoordinate(value) {
  const clean = value.trim().replace(',', '.');
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(clean) ? Number(clean) : NaN;
}

export function createMeasurementController() {
  const drafts = new Map(modes.map(mode => [mode, { points: [], history: [] }]));
  const listeners = new Set();
  let active = false;
  let mode = 'distance';
  let selected = -1;
  let moving = false;
  let message = '';
  let result;
  const draft = () => drafts.get(mode);
  const state = () => ({ active, mode, selected, moving, message, result,
    points: draft().points, canUndo: draft().history.length > 0 });
  function publish() {
    const current = state();
    for (const listener of listeners) listener(current);
  }
  function calculate() {
    result = undefined;
    message = '';
    try {
      if (mode === 'distance') result = measureDistance(draft().points);
      if (mode === 'area') result = measurePolygon(draft().points);
    } catch (error) {
      message = error.message;
    }
    publish();
  }
  function change(points, nextSelection) {
    const current = draft();
    current.history.push({ points: current.points, selected });
    if (current.history.length > historyLimit) current.history.shift();
    current.points = points;
    selected = nextSelection;
    moving = false;
    calculate();
  }
  function select(index) {
    if (!draft().points[index] && index !== -1) return;
    selected = index;
    moving = false;
    publish();
  }
  function addOrMove(value, source, move = moving) {
    if (!active) return;
    try {
      validatePoint(value);
      const point = { lat: value.lat, lon: value.lon, source };
      const points = draft().points;
      if (mode === 'coordinates') change([point], 0);
      else if (move && selected >= 0) change(points.map((p, index) => index === selected ? point : p), selected);
      else if (points.length < maxVertices) change([...points, point], points.length);
      else throw new Error('Όριο ' + maxVertices + ' κορυφών ανά μέτρηση.');
    } catch (error) {
      message = error.message;
      publish();
    }
  }
  return {
    state, select, addOrMove,
    hasDraft: () => Array.from(drafts.values()).some(value => value.points.length > 0),
    subscribe(listener) {
      listeners.add(listener);
      listener(state());
      return () => listeners.delete(listener);
    },
    setActive(value) {
      active = value;
      moving = false;
      calculate();
    },
    setMode(value) {
      if (!drafts.has(value) || mode === value) return;
      mode = value;
      selected = draft().points.length - 1;
      moving = false;
      calculate();
    },
    toggleMove() {
      if (selected < 0 || mode === 'coordinates') return;
      moving = !moving;
      publish();
    },
    remove() {
      if (selected < 0) return;
      const points = draft().points.filter((_, index) => index !== selected);
      change(points, Math.min(selected, points.length - 1));
    },
    clear() {
      if (draft().points.length) change([], -1);
    },
    undo() {
      const previous = draft().history.pop();
      if (!previous) return;
      draft().points = previous.points;
      selected = previous.selected;
      moving = false;
      calculate();
    },
  };
}

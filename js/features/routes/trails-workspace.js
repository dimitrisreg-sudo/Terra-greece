import { renderRoutePanel } from './route-panel.js';

export function renderTrailsWorkspace(content, renderMapped, editor, layer, loadElevation) {
  const toolbar = document.createElement('div');
  toolbar.className = 'route-controls trail-workspace-controls';
  toolbar.setAttribute('role', 'group');
  toolbar.setAttribute('aria-label', 'Προβολές μονοπατιών');
  const body = document.createElement('div');
  const views = ['Χαρτογραφημένα μονοπάτια', 'Σχεδιασμός διαδρομής'].map((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'action';
    button.textContent = label;
    button.onclick = () => show(index);
    return button;
  });
  toolbar.append(...views);
  content.append(toolbar, body);
  let current;
  let dispose;
  let notify;
  function show(index) {
    if (current === index) return;
    dispose?.();
    notify = undefined;
    current = index;
    for (const [position, button] of views.entries()) button.setAttribute('aria-pressed', String(position === index));
    body.replaceChildren();
    if (index === 0) dispose = renderMapped(body);
    else ({ dispose, notify } = renderRoutePanel(body, editor, layer, loadElevation));
  }
  show(0);
  return {
    showMapped() { show(0); },
    showPlanner() { show(1); },
    notify(message, mode) { notify?.(message, mode); },
    dispose() { dispose?.(); },
  };
}

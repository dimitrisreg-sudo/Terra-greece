import { createProfileService } from './service.js';
import { renderSpeciesProfile } from './view.js';
import { GBIF_RATE_LIMIT } from '../taxonomy-search.js';

const loadProfile = createProfileService();

export function bindSpeciesProfile(content, explorer, scrollContainer = content) {
  const panel = document.createElement('section');
  panel.className = 'species-profile';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'species-profile-title');
  panel.innerHTML = `
    <h3 id="species-profile-title" tabindex="-1">Πληροφορίες είδους</h3>
    <button type="button" class="profile-back">← Επιστροφή στην Εξερεύνηση</button>
    <p class="profile-status muted" role="status"></p>
    <div class="profile-content"></div>`;
  const heading = panel.querySelector('h3');
  const status = panel.querySelector('.profile-status');
  const body = panel.querySelector('.profile-content');
  content.append(panel);
  let request;
  let origin;
  let scrollTop;

  function cancel() {
    request?.abort();
    request = undefined;
  }

  function back() {
    cancel();
    panel.hidden = true;
    body.replaceChildren();
    explorer.hidden = false;
    scrollContainer.scrollTop = scrollTop ?? 0;
    const replacement = [...explorer.querySelectorAll('[data-profile-key]')]
      .find(button => button.dataset.profileKey === origin?.dataset.profileKey);
    (origin?.isConnected ? origin : replacement ?? explorer.querySelector('#loadSpecies'))?.focus({ preventScroll: true });
    origin = undefined;
  }
  panel.querySelector('.profile-back').onclick = back;
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      back();
    }
  });

  return {
    async open(key, trigger, synonym) {
      cancel();
      scrollTop = scrollContainer.scrollTop;
      origin = trigger;
      explorer.hidden = true;
      panel.hidden = false;
      scrollContainer.scrollTop = 0;
      heading.focus({ preventScroll: true });
      body.replaceChildren();
      status.textContent = 'Φόρτωση ταξινομικού προφίλ…';
      const active = new AbortController();
      request = active;
      try {
        const profile = await loadProfile(key, active.signal, synonym);
        if (request !== active) return;
        renderSpeciesProfile(body, profile, active.signal);
        status.textContent = 'Το ταξινομικό προφίλ φορτώθηκε.';
      } catch (error) {
        if (request !== active) return;
        status.textContent = error.retryAfter ? GBIF_RATE_LIMIT : 'Το προφίλ δεν ήταν διαθέσιμο. Επίστρεψε για νέα δοκιμή.';
      }
    },
    dispose: cancel,
  };
}

import { missingGreekName } from './greece-catalogue.js';
import { readPersonalPhotos } from './personal-photos.js';
import { approvedPhotograph } from './approved-photographs.js';

export function createSpeciesCard(item) {
  const card = document.createElement('article');
  card.className = 'species-card';
  card.dataset.speciesKey = item.key;
  const name = item.commonName;
  const scientific = document.createElement('i');
  scientific.lang = 'la';
  scientific.textContent = item.name;
  if (name) {
    const common = document.createElement('strong');
    common.textContent = name;
    card.append(common);
  }
  card.append(scientific);
  if (!name) {
    const note = document.createElement('small');
    note.textContent = missingGreekName;
    card.append(note);
  }
  if (item.note) {
    const note = document.createElement('small');
    note.textContent = item.note;
    card.append(note);
  }
  void readPersonalPhotos(item.key).then(photos => {
    if (!card.isConnected || !photos.length) return;
    const gallery = document.createElement('div');
    gallery.className = 'local-photo-gallery';
    const label = document.createElement('small');
    label.textContent = 'Προσωπικές φωτογραφίες';
    gallery.append(label);
    for (const {blob} of photos) {
      const image = document.createElement('img');
      image.alt = 'Προσωπική φωτογραφία ' + item.name;
      const url = URL.createObjectURL(blob);
      image.addEventListener('load', () => URL.revokeObjectURL(url), {once:true});
      image.addEventListener('error', () => { URL.revokeObjectURL(url); image.remove(); }, {once:true});
      image.src = url;
      gallery.append(image);
    }
    card.append(gallery);
  }).catch(() => {});
  const photo = approvedPhotograph(item);
  if (!photo) return card;
  const image = document.createElement('img');
  const credit = document.createElement('details');
  const summary = document.createElement('summary');
  const original = document.createElement('a');
  const license = document.createElement('a');
  image.alt = photo.alt;
  if (photo.width && photo.height) { image.width = photo.width; image.height = photo.height; }
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('error', () => { image.remove(); credit.remove(); }, { once: true });
  image.src = photo.url;
  summary.textContent = 'Πηγή φωτογραφίας';
  original.href = photo.source.url;
  original.textContent = photo.source.name.split(' · ')[0];
  license.href = photo.licenseUrl;
  license.textContent = photo.license;
  credit.append(summary, photo.creator + ' · ', license, ' · ', original);
  card.prepend(image);
  card.append(credit);
  return card;
}

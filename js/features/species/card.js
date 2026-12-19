import { missingGreekName } from './greece-catalogue.js';
import { readPersonalPhotos } from './personal-photos.js';
import { fieldDescription } from './field-descriptions.js';
import { approvedPhotograph } from './approved-photographs.js';

export function createSpeciesCard(item, onMap) {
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
  const description = fieldDescription(item.name);
  let profile = null;
  if (description) {
    profile = document.createElement('div');
    profile.className = 'species-description';
    const text = document.createElement('p');
    text.textContent = description.text;
    const source = document.createElement('a');
    source.className = 'species-description-source';
    source.href = description.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.textContent = 'Πηγή χαρακτηριστικών';
    profile.append(text, source);
    card.append(profile);
  }
  if (onMap) {
    const mapButton = document.createElement('button');
    mapButton.type = 'button';
    mapButton.className = 'action species-map-action';
    mapButton.textContent = 'Καταγραφές στον χάρτη';
    mapButton.addEventListener('click', () => onMap(item));
    card.append(mapButton);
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
    card.insertBefore(gallery, profile);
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
  summary.textContent = photo.sourceMatched ? 'Πηγή φωτογραφίας · αντιστοίχιση καταλόγου' : 'Πηγή φωτογραφίας';
  original.href = photo.source.url;
  original.textContent = photo.source.name.split(' · ')[0];
  license.href = photo.licenseUrl;
  license.textContent = photo.license;
  credit.append(summary, photo.creator + ' · ', license, ' · ', original);
  if (photo.sourceScientificName && photo.sourceScientificName !== item.name) {
    const sourceName = document.createElement('small');
    sourceName.textContent = 'Ονομασία στην πηγή: ' + photo.sourceScientificName;
    credit.append(sourceName);
  }
  card.prepend(image);
  card.insertBefore(credit, profile);
  return card;
}


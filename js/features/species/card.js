import { missingGreekName } from './greece-catalogue.js';
import { fungalGroups } from './fungal-groups.js';
import { readPersonalPhotos } from './personal-photos.js';
import { fieldDescription } from './field-descriptions.js';
import { photoTrigger } from './photo-viewer.js';
import { approvedPhotograph } from './approved-photographs.js';
import { registerSpeciesReference, informationCredit } from '../../ui/about.js';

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
  registerSpeciesReference(item);
  const description = fieldDescription(item.name);
  let profile = null;
  const macro = item.macrofungus;
  const form = macro && fungalGroups[macro.form];
  if (form) {
    profile = document.createElement('div');
    profile.className = 'species-description';
    const characteristics = document.createElement('dl');
    characteristics.className = 'conifer-characteristics';
    const entries = [
      ['Μορφολογική ομάδα', form.label],
      ['Χαρακτηριστικά ομάδας', form.text],
      ['Καταγραφές στην Ελλάδα', String(macro.recordCount) + ' · 21/12/2026'],
      ...(macro.habitat ? [['Βιότοπος', macro.habitat]] : []),
    ];
    for (const [label, value] of entries) {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = label; dd.textContent = value; characteristics.append(dt,dd);
    }
    const caution = document.createElement('p');
    caution.className = 'notice warning';
    caution.textContent = macro.riskSource
      ? 'Τεκμηριωμένος κίνδυνος δηλητηρίασης. Μην χρησιμοποιείς την εφαρμογή για αναγνώριση προς κατανάλωση.'
      : 'Η καρτέλα δεν πιστοποιεί την ταυτότητα ή την καταλληλότητα για κατανάλωση.';
    profile.append(characteristics,caution);
    card.append(profile);
  } else if (description) {
    profile = document.createElement('div');
    profile.className = 'species-description';
    if (description.sections && description.speciesKey === String(item.key)) {
      const characteristics = document.createElement('dl');
      characteristics.className = 'conifer-characteristics';
      for (const section of description.sections) {
        const heading = document.createElement('dt');
        heading.textContent = section.label;
        const text = document.createElement('dd');
        text.textContent = section.text;
        characteristics.append(heading, text);
      }
      profile.append(characteristics);
    } else {
      const text = document.createElement('p');
      text.textContent = description.text;
      profile.append(text);
    }
    card.append(profile);
  }
  if (onMap) {
    const mapButton = document.createElement('button');
    mapButton.type = 'button';
    mapButton.className = 'action species-map-action';
    mapButton.textContent = 'Καταγραφές στον χάρτη';
    mapButton.addEventListener('click', () => onMap(item));
    card.append(mapButton);
    if (/^Abies\s/i.test(item.name)) {
      const allFir = document.createElement('button');
      allFir.type = 'button';
      allFir.className = 'action';
      allFir.textContent = 'Όλες οι αναφορές ελάτης';
      allFir.addEventListener('click', () => onMap({ name: 'Abies', commonName: 'Ελάτη – όλα τα είδη', forestGenus: true }));
      card.append(allFir);
    }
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
      const trigger = photoTrigger(image, {title:name || item.name, blob});
      image.addEventListener('load', () => URL.revokeObjectURL(url), {once:true});
      image.addEventListener('error', () => { URL.revokeObjectURL(url); trigger.remove(); }, {once:true});
      image.src = url;
      gallery.append(trigger);
    }
    card.insertBefore(gallery, profile);
  }).catch(() => {});
  const photo = approvedPhotograph(item);
  if (!photo) return card;
  const image = document.createElement('img');
  const credit = informationCredit(item, photo);
  image.alt = photo.alt;
  if (photo.width && photo.height) { image.width = photo.width; image.height = photo.height; }
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  const trigger = photoTrigger(image, {title:name || item.name});
  image.addEventListener('error', () => { trigger.remove(); credit.remove(); }, { once: true });
  image.src = photo.url;
  card.prepend(trigger);
  card.insertBefore(credit, profile);
  return card;
}


import { distributionRestriction, unavailable } from './schema.js';

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function sourceLink(source) {
  const link = node('a', source.name);
  if (/^https:\/\//i.test(source.url)) link.href = source.url;
  return link;
}

function renderField(field) {
  const pair = document.createDocumentFragment();
  pair.append(node('dt', field.label));
  if (field.status === 'unavailable') pair.append(node('dd', unavailable, 'muted'));
  if (new Set(field.claims.map(claim => String(claim.value))).size > 1) {
    pair.append(node('dd', 'Οι πηγές δίνουν διαφορετικές τιμές.', 'muted'));
  }
  for (const claim of field.claims) {
    const value = node('dd', String(claim.value));
    const evidence = node('p', '', 'profile-evidence muted');
    if (claim.source) evidence.append(sourceLink(claim.source));
    const metadata = [
      claim.source?.author, claim.scope, claim.version ?? claim.publicationDate,
      claim.verified === 'verified' ? 'Επαληθευμένο' : 'Εκκρεμεί επαλήθευση', claim.limitations,
    ].filter(Boolean);
    evidence.append((claim.source ? ' · ' : '') + metadata.join(' · '));
    value.append(evidence);
    pair.append(value);
  }
  return pair;
}

const assessmentLabels = {
  global: 'Παγκόσμια κατάσταση διατήρησης',
  europe: 'Ευρωπαϊκή αξιολόγηση',
  greece: 'Ελληνική αξιολόγηση',
  other: 'Αξιολόγηση άλλης περιοχής',
};
const categoryLabels = {
  EX: 'Εξαφανισμένο', EW: 'Εξαφανισμένο στη φύση', RE: 'Περιφερειακά εξαφανισμένο',
  CR: 'Κρισίμως κινδυνεύον', EN: 'Κινδυνεύον', VU: 'Τρωτό', NT: 'Σχεδόν απειλούμενο',
  LC: 'Μειωμένου ενδιαφέροντος', DD: 'Ανεπαρκώς τεκμηριωμένο',
  NE: 'Μη αξιολογημένο', NA: 'Μη εφαρμόσιμο',
};
const legalLabels = {
  general: 'Γενικό καθεστώς', listing: 'Καταχώριση είδους', habitat: 'Καταχώριση τύπου οικοτόπου',
};

function protectionEvidence(record) {
  const evidence = node('p', 'Πηγή και ημερομηνία ελέγχου · ', 'profile-evidence muted');
  evidence.append(sourceLink(record.source), ' · ', [
    record.source.author, record.version, record.reviewedOn, 'Επαληθευμένο', record.limitations,
  ].join(' · '));
  return evidence;
}

function renderProtection({ assessments, legal }) {
  const result = document.createDocumentFragment();
  result.append(node('p', 'Οι αξιολογήσεις μετρούν τον κίνδυνο εξαφάνισης. Η νομική προστασία προκύπτει από συγκεκριμένες πράξεις και έχει τη δική της εδαφική εφαρμογή.'));
  const list = node('dl');
  if (!assessments.length) list.append(node('dt', 'Αξιολογήσεις διατήρησης'), node('dd', unavailable, 'muted'));
  for (const record of assessments) {
    const value = node('dd', `${record.category} · ${categoryLabels[record.category]}`);
    value.append(node('p', [record.scientificName, record.applicability, record.year, record.id].filter(Boolean).join(' · ')),
      protectionEvidence(record));
    list.append(node('dt', assessmentLabels[record.scope]), value);
  }
  list.append(node('dt', 'Νομικό καθεστώς προστασίας'));
  if (!legal.length) list.append(node('dd', unavailable, 'muted'));
  for (const record of legal) {
    const value = node('dd');
    value.append(node('strong', `${legalLabels[record.kind]} · ${record.jurisdiction}`), node('p', ['Νομοθετική πράξη / Παράρτημα', record.source.name, record.provision, record.annex].filter(Boolean).join(' · ')),
      node('p', `Έναρξη ισχύος ${record.effectiveOn} · ${record.applicability}`), protectionEvidence(record));
    list.append(value);
  }
  if (legal.length) result.append(list, node('p', 'Συνοπτική ενημέρωση. Για εφαρμογή σε συγκεκριμένη περίπτωση συμβουλευτείτε τα επίσημα κείμενα και την αρμόδια αρχή.', 'muted'));
  else result.append(list);
  return result;
}

const photoFailures = new Map();

function renderPhotograph(photo, signal) {
  const figure = node('figure');
  const status = node('p', 'Φόρτωση φωτογραφίας…', 'muted');
  status.setAttribute('role', 'status');
  const unavailable = 'Η φωτογραφία δεν ήταν διαθέσιμη. Η ταξινομία παραμένει διαθέσιμη.';
  if ((photoFailures.get(photo.url) ?? 0) > Date.now()) {
    status.textContent = unavailable;
    figure.append(status);
    return figure;
  }
  const img = node('img');
  img.alt = photo.alt;
  img.width = photo.width ?? 500;
  img.height = photo.height ?? 500;
  img.referrerPolicy = 'no-referrer';
  img.decoding = 'async';
  img.hidden = true;
  const caption = node('figcaption', photo.creator + ' · ');
  caption.append(sourceLink({ name: photo.license, url: photo.licenseUrl }), ' · ', sourceLink(photo.source),
    ' · Μικρογραφία χωρίς περικοπή από την εφαρμογή');
  caption.hidden = true;
  figure.append(status, img, caption);

  function cleanup() {
    clearTimeout(timer);
    img.onload = img.onerror = null;
    signal.removeEventListener('abort', cancel);
  }
  function cancel() {
    cleanup();
    img.removeAttribute('src');
  }
  function failed() {
    cancel();
    if (photoFailures.size >= 16) photoFailures.delete(photoFailures.keys().next().value);
    photoFailures.set(photo.url, Date.now() + 60_000);
    status.textContent = unavailable;
  }
  const timer = setTimeout(failed, 12_000);
  signal.addEventListener('abort', cancel, { once: true });
  img.onload = () => {
    cleanup();
    status.hidden = true;
    img.hidden = caption.hidden = false;
  };
  img.onerror = failed;
  img.src = photo.url;
  return figure;
}

export function renderSpeciesProfile(target, profile, signal) {
  const header = node('header', '', 'profile-header');
  const name = node('h4', profile.identity.commonName ?? profile.identity.name);
  header.append(name);
  if (profile.identity.commonName) header.append(node('p', profile.identity.name, 'profile-scientific'));
  header.append(node('p', [profile.group, `GBIF ${profile.identity.key}`].filter(Boolean).join(' · ')),
    node('p', 'Ταξινομία επαληθευμένη · Περιορισμένη κάλυψη άλλων πεδίων', 'muted'));
  if (!profile.identity.commonName) header.append(node('p', 'Δεν υπάρχει επαληθευμένη ελληνική ονομασία.', 'muted'));
  for (const entry of profile.names) {
    const line = node('p', `${entry.preferred ? 'Προτιμώμενη ονομασία' : 'Εναλλακτική ονομασία'}: ${entry.value} · `, 'muted');
    line.append(sourceLink(entry.source));
    header.append(line);
  }
  const navigation = node('nav', '', 'profile-sections');
  navigation.setAttribute('aria-label', 'Ενότητες προφίλ είδους');
  const sections = profile.sections.map(({ id, title, fields }) => {
    const section = node('section', '', 'profile-section');
    section.id = 'species-profile-' + id;
    section.tabIndex = -1;
    const heading = node('h4', title);
    heading.id = section.id + '-title';
    section.setAttribute('aria-labelledby', heading.id);
    section.append(heading);
    const link = node('a', title);
    link.href = '#' + section.id;
    link.onclick = event => {
      event.preventDefault();
      section.focus();
      section.scrollIntoView({ block: 'start' });
    };
    navigation.append(link);
    if (id === 'distribution') section.append(node('p', distributionRestriction, 'notice'), renderProtection(profile.protection));
    if (id === 'sources') {
      const sources = node('ul');
      for (const source of profile.sources) {
        const item = node('li');
        item.append(sourceLink(source));
        if (source.version) item.append(' · ' + source.version);
        sources.append(item);
      }
      section.append(sources);
    }
    if (fields.length) {
      const list = node('dl');
      for (const field of fields) list.append(renderField(field));
      section.append(list);
    }
    return section;
  });
  header.append(navigation);
  if (profile.photo) header.append(renderPhotograph(profile.photo, signal));
  else header.append(node('p', profile.photoStatus === 'error' ? 'Η υπηρεσία φωτογραφιών δεν ήταν διαθέσιμη.'
    : 'Δεν υπάρχει διαθέσιμη αδειοδοτημένη φωτογραφία.', 'muted'));

  target.replaceChildren(header, ...sections);
}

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
      claim.scope, claim.version ?? claim.publicationDate,
      claim.verified === 'verified' ? 'Επαληθευμένο' : 'Εκκρεμεί επαλήθευση', claim.limitations,
    ].filter(Boolean);
    evidence.append((claim.source ? ' · ' : '') + metadata.join(' · '));
    value.append(evidence);
    pair.append(value);
  }
  return pair;
}

export function renderSpeciesProfile(target, profile) {
  const header = node('header', '', 'profile-header');
  const name = node('h4', profile.identity.commonName ?? profile.identity.name);
  header.append(name);
  if (profile.identity.commonName) header.append(node('p', profile.identity.name, 'profile-scientific'));
  header.append(node('p', [profile.group, `GBIF ${profile.identity.key}`].filter(Boolean).join(' · ')),
    node('p', 'Ταξινομία επαληθευμένη · Περιορισμένη κάλυψη άλλων πεδίων', 'muted'));
  if (!profile.identity.commonName) header.append(node('p', 'Δεν υπάρχει επαληθευμένη ελληνική ονομασία.', 'muted'));
  if (profile.photo) {
    const figure = node('figure');
    const img = node('img');
    img.src = profile.photo.url;
    img.alt = profile.photo.alt;
    img.referrerPolicy = 'no-referrer';
    const caption = node('figcaption', profile.photo.creator + ' · ');
    caption.append(sourceLink({ name: profile.photo.license, url: profile.photo.licenseUrl }),
      ' · ', sourceLink(profile.photo.source));
    figure.append(img, caption);
    header.append(figure);
  } else header.append(node('p', 'Δεν υπάρχει διαθέσιμη αδειοδοτημένη φωτογραφία.', 'muted'));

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
    if (id === 'distribution') section.append(node('p', distributionRestriction, 'notice'));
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
  target.replaceChildren(header, navigation, ...sections);
}

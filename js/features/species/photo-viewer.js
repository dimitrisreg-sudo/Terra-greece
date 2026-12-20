// Request a larger rendition of the exact same public image only when opened.
export function enlargedPhotoURL(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return value;
    if (['upload.wikimedia.org', 'thumb.wikimedia.org'].includes(url.hostname)
        && url.pathname.startsWith('/wikipedia/commons/thumb/')) {
      const match = /\/(\d+)px-[^/]+$/.exec(url.pathname);
      if (match && Number(match[1]) < 1280) {
        url.pathname = url.pathname.replace(/\/\d+px-([^/]+)$/, '/1280px-$1');
        return url.href;
      }
    }
    if (url.hostname === 'inaturalist-open-data.s3.amazonaws.com'
        && /^\/photos\/\d+\/(square|small|medium)\.[a-z]+$/i.test(url.pathname)) {
      url.pathname = url.pathname.replace(/\/(square|small|medium)(\.[a-z]+)$/i, '/large$2');
      return url.href;
    }
  } catch { /* The original preview is still usable. */ }
  return value;
}

function openPhoto(trigger, preview, { title, blob }) {
  // A single native modal keeps the underlying species screen and its scroll position.
  if (document.querySelector('.species-photo-viewer[open]')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'species-photo-viewer';
  dialog.setAttribute('aria-label', 'Μεγέθυνση φωτογραφίας: ' + title);

  const header = document.createElement('div');
  header.className = 'species-photo-viewer-header';
  const heading = document.createElement('span');
  heading.textContent = title;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'species-photo-viewer-close';
  close.setAttribute('aria-label', 'Κλείσιμο φωτογραφίας');
  close.textContent = '×';
  close.autofocus = true;
  header.append(heading, close);

  const media = document.createElement('div');
  media.className = 'species-photo-viewer-media';
  const image = document.createElement('img');
  image.alt = preview.alt;
  image.referrerPolicy = 'no-referrer';
  // The card's local object URL may already have been revoked; create a fresh one.
  const localURL = blob ? URL.createObjectURL(blob) : null;
  const previewURL = localURL || preview.currentSrc || preview.src;
  image.src = previewURL;
  media.append(image);
  dialog.append(header, media);
  close.addEventListener('click', () => dialog.close());
  // Handle Escape before the map's global navigation shortcut sees it.
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    dialog.close();
  });
  // Native cancel (e.g. platform back gestures) also fires the close event.
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  let highResolution;
  dialog.addEventListener('close', () => {
    if (highResolution) { highResolution.onload = null; highResolution.onerror = null; }
    if (localURL) URL.revokeObjectURL(localURL);
    dialog.remove();
    if (trigger.isConnected) trigger.focus({preventScroll:true});
  }, {once:true});
  document.body.append(dialog);
  dialog.showModal();
  // Keep the preview visible if the larger image is slow or unavailable.
  const larger = blob ? previewURL : enlargedPhotoURL(previewURL);
  if (larger !== previewURL) {
    highResolution = new Image();
    highResolution.referrerPolicy = 'no-referrer';
    highResolution.onload = () => {
      if (dialog.open && highResolution.naturalWidth >= image.naturalWidth) image.src = larger;
    };
    highResolution.src = larger;
  }
}

export function photoTrigger(image, { title, blob } = {}) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'species-photo-trigger';
  const name = title || image.alt || 'Είδος';
  button.setAttribute('aria-label', 'Μεγέθυνση φωτογραφίας: ' + name);
  button.title = 'Προβολή σε μεγαλύτερο μέγεθος';
  button.append(image);
  button.addEventListener('click', () => openPhoto(button, image, {title:name, blob}));
  return button;
}

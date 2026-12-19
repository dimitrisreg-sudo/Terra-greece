import { catalogueGroups, loadGreekSpecies } from './greece-catalogue.js';
import { clearPersonalPhotos, importPersonalPhotos, personalPhotoCount } from './personal-photos.js';

export function bindPersonalPhotos(container, onChange) {
  const folder = container.querySelector('#personalPhotoFolder');
  const files = container.querySelector('#personalPhotoFiles');
  const clear = container.querySelector('#clearPersonalPhotos');
  const status = container.querySelector('#personalPhotoStatus');
  const report = container.querySelector('#personalPhotoReport');
  let busy = false;
  const count = async () => {
    try { return await personalPhotoCount(); } catch { return null; }
  };
  void count().then(n => { if (!busy) status.textContent = n === null ? 'Η τοπική αποθήκευση δεν είναι διαθέσιμη.' : n + ' προσωπικές φωτογραφίες στη συσκευή.'; });
  const enable = value => { busy = !value; folder.disabled = files.disabled = clear.disabled = !value; };
  async function importFiles(input) {
    if (busy || !input.files.length) return;
    enable(false);
    report.replaceChildren();
    try {
      status.textContent = 'Προετοιμασία καταλόγου…';
      const rows = (await Promise.all(catalogueGroups.map(loadGreekSpecies))).flat();
      const result = await importPersonalPhotos(input.files, rows, (i,n) => { status.textContent = 'Εισαγωγή ' + i + ' / ' + n; });
      const n = await count();
      status.textContent = 'Προστέθηκαν ' + result.added + ', διπλότυπα ' + result.duplicates + '. Σύνολο στη συσκευή: ' + (n ?? 'άγνωστο') + '.';
      for (const [label, names] of [['Χωρίς ασφαλή αντιστοίχιση',result.unmatched], ['Μη έγκυρα αρχεία',result.invalid], ['Αποτυχία αποθήκευσης',result.failed]]) {
        if (!names.length) continue;
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        const list = document.createElement('ul');
        summary.textContent = label + ' (' + names.length + ')';
        for (const name of names) { const li = document.createElement('li'); li.textContent = name; list.append(li); }
        details.append(summary,list); report.append(details);
      }
    } catch { status.textContent = 'Η εισαγωγή δεν ολοκληρώθηκε. Όριο: 1.500 αρχεία / 500 MB ανά επιλογή. Ελέγξτε την τοπική αποθήκευση.'; }
    finally { input.value = ''; enable(true); onChange(); }
  }
  folder.onchange = () => void importFiles(folder);
  files.onchange = () => void importFiles(files);
  clear.onclick = async () => {
    if (busy || !confirm('Να διαγραφούν όλες οι προσωπικές φωτογραφίες από αυτή τη συσκευή;')) return;
    enable(false);
    try { await clearPersonalPhotos(); report.replaceChildren(); status.textContent = '0 προσωπικές φωτογραφίες στη συσκευή.'; onChange(); }
    catch { status.textContent = 'Η διαγραφή απέτυχε.'; }
    finally { enable(true); }
  };
}
export const personalPhotoMarkup = `
  <details class="personal-photos">
    <summary>Προσωπικές φωτογραφίες</summary>
    <p class="notice">Αποσυμπίεσε πρώτα το αρχείο σου (7z ή ZIP). Επίλεξε φάκελο ή φωτογραφίες JPG, PNG, WebP με το επιστημονικό όνομα στο αρχείο. Αποθηκεύονται μόνο σε αυτόν τον browser· δεν ανεβαίνουν στο διαδίκτυο. Κράτησε το αρχικό αντίγραφο.</p>
    <label class="field">Εισαγωγή φακέλου <input id="personalPhotoFolder" type="file" webkitdirectory multiple></label>
    <label class="field">Επιλογή φωτογραφιών <input id="personalPhotoFiles" type="file" accept=".jpg,.jpeg,.png,.webp" multiple></label>
    <div id="personalPhotoStatus" class="muted" role="status"></div>
    <div id="personalPhotoReport"></div>
    <button id="clearPersonalPhotos" class="action" type="button">Διαγραφή προσωπικών φωτογραφιών</button>
  </details>`;

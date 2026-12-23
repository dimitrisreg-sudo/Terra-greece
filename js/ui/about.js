import { forestReferenceSources } from '../features/species/forest-references.js';
import { invertebrateProfiles } from '../features/species/invertebrate-profiles.js';
import { snakeProfiles, excludedSnakeNames } from '../features/species/snake-profiles.js';
import { ELEVATION_SOURCE, GEOLOGY_SOURCE, GBIF_SOURCE, FIELDS, SOIL_SOURCE, WRB_SOURCE, ERA5_SOURCE, KOPPEN_SOURCE, CORINE_SOURCE } from '../features/location/fields.js';
import { fieldDescriptions } from '../features/species/field-descriptions.js';
import { broadleafProfiles } from '../features/species/broadleaf-profiles.js';
import { coniferProfiles } from '../features/species/conifer-profiles.js';
import { fishProfiles } from '../features/species/fish-profiles.js';
import { catalogueVersion } from '../features/species/greece-catalogue.js';
import { reviewedFaunaSources } from '../features/species/reviewed-fauna.js';
import { ANKO_LINK, ANKO_LICENSE, ANKO_SOURCE } from '../features/trails/national-provider.js';

const seenSpecies = new Map(), seenTrails = new Map();
const catalogueSources = [
  { label: 'Λοιπά ασπόνδυλα – 79 επιλεγμένα είδη με καταγραφές στην Ελλάδα', url: 'https://www.inaturalist.org/places/7094', text: 'Επιλογή αντιπροσωπευτικών ομάδων και ειδών με ερευνητικής βαθμίδας καταγραφές. Δεν είναι εξαντλητική απογραφή ή κατάταξη πραγματικής αφθονίας.' },
  { label: 'SPIDOnet – αράχνες της Ελλάδας', url: 'https://araneae.nmbe.ch/spidonet/about' },
  { label: 'Ελληνικές εμπορικές ονομασίες αλιευμάτων', url: 'https://alieia.hcg.gr/fishes/OSTRAKA/OSTRAKA_KAT.php' },
  { label: 'World Register of Marine Species', url: 'https://www.marinespecies.org/' },

  { label: 'Ελληνική Ερπετοπανίδα – φίδια και ασφάλεια', url: 'https://www.herpetofauna.gr/how-to-tell-a-viper/' },
  { label: 'Άτλαντας Ερπετών και Αμφιβίων Ελλάδας – κατάλογος 23 ειδών φιδιών', url: 'https://herpatlas.gr/wp-content/uploads/2021/02/Atlas_Amphibians_and_Reptiles_of_Greece.pdf' },
  {
    "label": "EOD – eBird Observation Dataset",
    "url": "https://doi.org/10.15468/aomfnb",
    "license": "https://creativecommons.org/licenses/by/4.0/legalcode",
    "version": "2026-10-27T13:05:35.448+00:00"
  },
  {
    "label": "EBCC Atlas of European Breeding Birds",
    "url": "https://doi.org/10.15468/adtfvf",
    "license": "https://creativecommons.org/licenses/by/4.0/legalcode",
    "version": "1.3"
  },
  {
    "label": "Natural History Museum (London) Collection Specimens",
    "url": "https://doi.org/10.5519/qd.njtl6pgb",
    "license": "https://creativecommons.org/publicdomain/zero/1.0/legalcode",
    "version": "2026-12-03T23:39:30.290+00:00"
  },
  {
    "label": "The reptiles and amphibians collection (RA) of the Muséum national d'Histoire Naturelle (MNHN - Paris)",
    "url": "https://doi.org/10.15468/whdzq3",
    "license": "https://creativecommons.org/licenses/by/4.0/legalcode",
    "version": "55.424"
  },
  {
    "label": "Royal Botanic Gardens, Kew - Fungarium Specimens",
    "url": "https://doi.org/10.15468/ngrz4b",
    "license": "https://creativecommons.org/licenses/by/4.0/legalcode",
    "version": "2026-12-03T19:17:24.804+00:00"
  },
  {
    "label": "Lichens at Herbarium Berolinense, Berlin (B)",
    "url": "https://doi.org/10.15468/gmyyyu",
    "license": "https://creativecommons.org/publicdomain/zero/1.0/legalcode",
    "version": "2026-09-09T12:11:45.306+00:00"
  },
  {
    "label": "World Checklist of Vascular Plants",
    "url": "https://doi.org/10.15468/6h8ucr",
    "license": "CC BY 4.0",
    "version": "2026-06-04"
  },
  {
    "label": "Global Register of Introduced and Invasive Species",
    "url": "https://doi.org/10.15468/td6afd",
    "license": "CC BY 4.0",
    "version": "1.3"
  },
  {
    "label": "Ελληνική Ορνιθολογική Εταιρεία",
    "url": "https://ornithologiki.gr/el/ta-poulia-ths-elladas/katalogos-ton-poulion-tis-elladas",
    "license": "No stated open licence; individual factual names only",
    "version": "2026-12-07"
  },
  {
    "label": "World Checklist of Vascular Plants",
    "url": "https://doi.org/10.15468/6h8ucr",
    "license": "CC BY 4.0",
    "version": "2026-06-10"
  },
  {
    "label": "Global Register of Introduced and Invasive Species",
    "url": "https://doi.org/10.15468/td6afd",
    "license": "CC BY 4.0",
    "version": "1.3"
  },
  {
    "label": "Royal Botanic Gardens, Kew",
    "url": "https://doi.org/10.15468/ngrz4b",
    "license": "CC BY 4.0",
    "version": "2026-12-03"
  },
  {
    "label": "Ελληνικές κοινές ονομασίες",
    "url": "https://doi.org/10.48580/dgyy9",
    "license": "CC BY 4.0",
    "version": "2026-09-21"
  },
  {
    "label": "GBIF Backbone Taxonomy",
    "url": "https://doi.org/10.15468/39omei",
    "license": "CC BY 4.0",
    "version": "2023-08-28"
  }
];
const node = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
function link(label, url) {
  if (!/^https?:\/\//i.test(url || '')) return node('span', label);
  const a = node('a', label); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a;
}
function listItem(data) {
  const li = node('li');
  li.append(link(data.label, data.url));
  for (const text of [data.version && 'Έκδοση: ' + data.version, data.text, data.citation, data.resolution && 'Ανάλυση: ' + data.resolution, data.period, data.methodology, data.limitations].filter(Boolean)) li.append(node('p', text, 'muted'));
  if(data.license) {
    const p = node('p');
    p.append(/^https?:\/\//i.test(data.license) ? link('Άδεια χρήσης',data.license) : node('span',data.license)); li.append(p);
  }
  return li;
}
function group(parent, title, rows, open = false) {
  const details = node('details', '', 'about-group');
  details.open = open;
  const list = node('ul', '', 'sources');
  for(const row of rows) list.append(listItem(row));
  details.append(node('summary', title),list); parent.append(details); return details;
}
export function registerSpeciesReference(item, photo) {
  if (!item?.name) return;
  const existing = seenSpecies.get(item.name);
  seenSpecies.set(item.name, { ...existing, name:item.name, commonName:item.commonName || existing?.commonName, photo:photo || existing?.photo,
    note:item.note || existing?.note, macrofungus:item.macrofungus || existing?.macrofungus });
}
export function registerTrailReference(item) {
  if(!item?.key) return;
  seenTrails.delete(item.key);
  seenTrails.set(item.key,{label:item.name || item.ref || (item.route?'Καταχωρισμένη διαδρομή':'Μεμονωμένο μονοπάτι'),
    url:item.sourceUrl || 'https://www.openstreetmap.org/'+item.key, text:item.source || 'OpenStreetMap', license:item.licenseUrl});
  if(seenTrails.size>100)seenTrails.delete(seenTrails.keys().next().value);
}
export function informationCredit(item, photo) {
  registerSpeciesReference(item,photo);
  const button = node('button','© '+photo.creator,'photo-credit');
  button.type='button';
  button.setAttribute('aria-label','Πληροφορίες φωτογραφίας '+item.name);
  button.onclick=()=>document.dispatchEvent(new CustomEvent('terra:information',{detail:{species:item.name}}));
  return button;
}
let photoData;
async function allPhotoReferences(){
  photoData ??= Promise.all(['photos.json','source-matched-photos.json','fish-photos.json','conifer-photos.json','broadleaf-photos.json','fungi-photos.json','snake-photos.json','invertebrate-photos.json'].map(async name=>{
    const response=await fetch(new URL('../../data/species/'+catalogueVersion+'/'+name,import.meta.url));
    if(!response.ok)throw new Error('Photo catalogue unavailable');
    return response.json();
  })).then(sets=>sets.flatMap(set=>Object.values(set)).filter(p=>!excludedSnakeNames.includes(p.scientificName))).catch(error=>{photoData=undefined;throw error;});
  return photoData;
}
function appendPhoto(list,photo){
  if(!photo?.creator)return;
  const li=node('li');
  li.append('Φωτογραφία: '+photo.creator+' · ',link(photo.license,photo.licenseUrl),' · ',link(photo.source?.name || photo.matchingEvidence?.provider || 'Πρωτότυπο',photo.source?.url || photo.sourceUrl));
  const taxon=photo.sourceScientificName || photo.matchingEvidence?.sourceScientificName;
  if(taxon)li.append(' · '+taxon);
  list.append(li);
}
function speciesReferences(parent, initial=''){
  const section=node('details','','about-group');
  section.append(node('summary','Πηγές και φωτογραφίες ανά είδος'));
  const label=node('label','Επιστημονικό ή ελληνικό όνομα','field');
  const input=node('input'); input.type='search';input.id='aboutSpeciesSearch';input.placeholder='Αναζήτηση είδους';input.value=initial;
  label.append(input);
  const status=node('p','','muted');status.setAttribute('role','status');
  const results=node('div');results.id='aboutSpeciesResults';
  section.append(label,status,results);parent.append(section);
  let photos=[], token=0;
  function paint(){
    const term=input.value.trim().toLocaleLowerCase('el');
    const names=new Set([...Object.keys(invertebrateProfiles),...Object.keys(snakeProfiles),...Object.keys(fieldDescriptions),...Object.keys(fishProfiles),...Object.keys(coniferProfiles),...Object.keys(broadleafProfiles),...seenSpecies.keys(),...photos.map(p=>p.scientificName)].filter(Boolean));
    const matches=[...names].filter(name=>name.toLowerCase().includes(term)||(seenSpecies.get(name)?.commonName||invertebrateProfiles[name]?.commonName||snakeProfiles[name]?.commonName||fishProfiles[name]?.commonName||coniferProfiles[name]?.commonName||broadleafProfiles[name]?.commonName||'').toLocaleLowerCase('el').includes(term)).sort();
    const shown=term?matches.slice(0,40):[...seenSpecies.keys()].slice(-15).reverse();
    results.replaceChildren();
    for(const name of shown){
      const seen=seenSpecies.get(name), data=invertebrateProfiles[name]||snakeProfiles[name]||fieldDescriptions[name]||fishProfiles[name]||coniferProfiles[name]||broadleafProfiles[name];
      const heading=node('h4',[seen?.commonName||invertebrateProfiles[name]?.commonName||snakeProfiles[name]?.commonName||fishProfiles[name]?.commonName||coniferProfiles[name]?.commonName||broadleafProfiles[name]?.commonName,name].filter(Boolean).join(' · '));
      const list=node('ul','','sources');
      if(data?.source){const li=node('li');li.append(link('Χαρακτηριστικά',data.source));list.append(li);}
      if(data?.nameSource){const li=node('li');li.append(link('Ελληνική ονομασία',data.nameSource));list.append(li);}
      if(data?.taxonomySource){const li=node('li');li.append(link('Ταξινομική αντιστοίχιση',data.taxonomySource));list.append(li);}
      if(data?.rangeSource){const li=node('li');li.append(link('Εξάπλωση και ταξινομία',data.rangeSource));list.append(li);}
      if(data?.regionalSource){const li=node('li');li.append(link('Εξάπλωση στην Ελλάδα',data.regionalSource));list.append(li);}
      if(seen?.note || data?.note) list.append(node('li',seen?.note || data?.note));
      if (seen?.macrofungus) {
        const macro=seen.macrofungus;
        for (const [label,url] of [['Καταγραφές στην Ελλάδα',macro.sourceUrl],['Ελληνική ονομασία',macro.nameSource],['Ταξινομική αντιστοίχιση',macro.nomenclatureSource],['Βιότοπος και εξάπλωση',macro.regionalSource],['Τοξικότητα',macro.riskSource]]) {
          if(url) {const li=node('li');li.append(link(label,url));list.append(li);}
        }
      }
      const seenUrl=seen?.photo?.source?.url;
      if(seen?.photo)appendPhoto(list,seen.photo);
      for(const p of photos.filter(p=>p.scientificName===name&&p.sourceUrl!==seenUrl))appendPhoto(list,p);
      if(list.childNodes.length)results.append(heading,list);
    }
    status.textContent=term?(matches.length?matches.length+' είδη'+(matches.length>40?' · πρώτα 40':''):'Δεν βρέθηκε είδος.'):'Αναζήτησε είδος για όλες τις διαθέσιμες αναφορές.';
  }
  async function load(){
    const current=++token;
    paint();
    try {const records=await allPhotoReferences();if(current===token){photos=records;paint();}}
    catch{if(current===token)status.textContent='Δεν φορτώθηκε ο πλήρης κατάλογος φωτογραφιών. Οι ήδη διαθέσιμες αναφορές παραμένουν.';}
  }
  input.oninput=paint;
  section.ontoggle=()=>{if(section.open)void load();};
  if(initial){section.open=true;void load();}
}
export function renderAbout(content,{species}={}){
  const panel=node('div','','about-panel');
  panel.append(node('h3','Πηγές δεδομένων'));
  group(panel,'Υπόβαθρα χάρτη',[
    {label:'Esri World Imagery · Esri, Maxar, Earthstar Geographics',url:'https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9'},
    {label:'OpenStreetMap contributors',url:'https://www.openstreetmap.org/copyright',license:'ODbL 1.0'},
    {label:'OpenTopoMap',url:'https://opentopomap.org/'},GEOLOGY_SOURCE,
    {label:'Χάρτης βλάστησης Ελλάδος – Γ. Μαυρομμάτης, 1978',url:'https://opendata.fdlmes.gr/en/dataset/chartis_vlastisis_tis_ellados_g_mavrommatis_1978',text:'Υπουργείο Γεωργίας / ΙΔΕ Αθηνών, 1:1.000.000. Ιστορικός χάρτης βλαστητικών σχηματισμών. Στο πρωτότυπο PDF δεν δηλώνεται ειδική άδεια αναδιανομής.'},
    {label:'GeoGreece – Ελληνική βλάστηση',url:'https://www.geogreece.gr/vegit.php',text:'Η εμφανιζόμενη εικόνα φορτώνεται απευθείας από την αναπαραγωγή του χάρτη στη GeoGreece (η σελίδα επιτρέπει αντιγραφή με αναφορά). Γεωαναφορά με ενδεικτικά όρια, χωριστή προσαρμογή ενθέτων Δωδεκανήσων και Καστελλορίζου. Περιορισμένη ακρίβεια, όχι κατάλληλη για λεπτομερή επιτόπια ταυτοποίηση. Δεν παράγεται αυτόματη αναγνώριση ζώνης βλάστησης ανά σημείο από την εικόνα.'},
    {label:'Natural Earth',url:'https://www.naturalearthdata.com/',text:'Ακτογραμμή 1:10m για τον ενδεικτικό έλεγχο της γεωαναφοράς.'},
    {label:'Leaflet',url:'https://leafletjs.com/'}
  ]);
  group(panel,'Ανάγλυφο και γεωλογία',[
    ELEVATION_SOURCE,GEOLOGY_SOURCE
  ]);
  group(panel,'Μονοπάτια και διαδρομές',[
    {label:'OpenStreetMap contributors – Geofabrik Greece',url:'https://download.geofabrik.de/europe/greece.html',text:'Εξαγωγή 20/12/2026 · 47.864 μεμονωμένα μονοπάτια, 1.409 καταχωρισμένες διαδρομές.',license:'https://www.openstreetmap.org/copyright'},
    {label:'Overpass API',url:'https://wiki.openstreetmap.org/wiki/Overpass_API',text:'Προαιρετική ζωντανή αναζήτηση.'},
    {label:ANKO_SOURCE,url:ANKO_LINK,license:ANKO_LICENSE,text:'Ορειβατικά μονοπάτια 1:50.000, 2014-v1 · 40 τμήματα Ε4 και Ε6. Μετατροπή σε WGS84.'},
    ELEVATION_SOURCE
  ]);
  if(seenTrails.size)group(panel,'Πηγές επιλεγμένων μονοπατιών',[...seenTrails.values()].reverse());
  group(panel,'Κατάλογος ειδών Ελλάδας',[
    GBIF_SOURCE,...catalogueSources,
    {label:'Επιλογή 150 μακρομυκήτων της Ελλάδας · iNaturalist',url:'https://www.inaturalist.org/observations?place_id=7094&taxon_id=47170&quality_grade=research&view=species',text:'Συγκεντρωτικά δεδομένα Research Grade στις 21/12/2026. Φθίνουσα συχνότητα καταγραφών, με επιλεγμένες εξαιρέσεις για σημαντικά δηλητηριώδη είδη και υποεκπροσωπούμενες μορφές. Εξαιρούνται λειχήνες και μικροσκοπικοί μύκητες. Οι αριθμοί δεν είναι μετρήσεις αφθονίας ή απόδειξη σημερινής εξάπλωσης. Τα ονόματα αντιστοιχίστηκαν στο GBIF Backbone.'},
    {label:'Australian National Botanic Gardens · μορφές καρποσωμάτων μυκήτων',url:'https://anbg.gov.au/fungi/types-of-fungi.html',text:'Μορφολογικές ομάδες για πρακτική περιήγηση, όχι ταξινομικές βαθμίδες ούτε κλειδί ταυτοποίησης.'},
    {label:'Agricultural University of Athens Mycological Collections',url:'https://doi.org/10.15468/fqkbkf',text:'Συλλογή μακρομυκήτων Ελλάδας για περαιτέρω διασταύρωση.'},
    {label:'Μανιταρόφιλοι Ελλάδας · ευρετήριο',url:'https://www.mycohellas.gr/mch/viewindex.asp',text:'Ελληνικό ευρετήριο, συμπληρωματική αναφορά.'},
    {label:'National Poisons Centre · Wild mushrooms',url:'https://poisons.co.nz/articles-and-info/seasonal-poisonings/view/poisonous-mushrooms-in-new-zealand/',text:'Η ομοιότητα ειδών μπορεί να οδηγήσει σε σοβαρή δηλητηρίαση. Οι καρτέλες δεν πιστοποιούν την καταλληλότητα για κατανάλωση.'},
    ...Object.entries(reviewedFaunaSources).map(([key,url])=>({label:({bird:'Ελληνική Ορνιθολογική Εταιρεία',herp:'Atlas of Amphibians and Reptiles of Greece',mammals:'WWF Ελλάς – Θηλαστικά',newt:'Amphibian Species of the World',mouflon:'Γεωπονικό Πανεπιστήμιο Αθηνών'})[key]||key,url})),
    {label:'FishBase',url:'https://www.fishbase.se/'},
    {label:'World Checklist of Vascular Plants (WCVP), v16',url:'https://sftp.kew.org/pub/data-repositories/WCVP/',text:'Έλεγχος αυτοφυών πλατύφυλλων σε Ελλάδα, Κρήτη και ανατολικό Αιγαίο. Αμφίβολες και εισαγόμενες εγγραφές δεν περιλαμβάνονται στην κατηγορία πλατύφυλλων δέντρων.'},
    {label:'Trees and Shrubs Online',url:'https://www.treesandshrubsonline.org/',text:'Βοτανικά χαρακτηριστικά πλατύφυλλων ειδών.'},
    {label:'The Gymnosperm Database',url:'https://www.conifers.org/',text:'Βοτανικά χαρακτηριστικά και φυσική εξάπλωση κωνοφόρων.'},
    {label:'Plants of the World Online · Royal Botanic Gardens, Kew',url:'https://powo.science.kew.org/',text:'Ταξινομία και διάκριση αυτοφυών και εισαγόμενων ειδών.'},
    {label:'Τα δάση της Ελλάδας',url:'https://greekforests.gr/images/assets/Forest_Book.pdf',text:'Δασικά είδη και εξάπλωση στην Ελλάδα.'},
    {label:'NatureBank · ΕΜΠ',url:'https://filotis.itia.ntua.gr/species/',text:'Ελληνικές ονομασίες ειδών.'},
    {label:'Εθνικός Κήπος',url:'https://green-athens.gr/',text:'Βοτανική περιγραφή και εξάπλωση στην Ελλάδα.'},
    {label:'Wikimedia Commons',url:'https://commons.wikimedia.org/'},
    {label:'iNaturalist',url:'https://www.inaturalist.org/'}
  ]);
  speciesReferences(panel,species);
  group(panel,'Δασικά είδη – ενδεικτικές περιοχές',[
    {label:'Μέθοδος',text:'Συγκεντρωτικές αναφορές από διαχειριστικές μελέτες, τεχνικές περιγραφές, δασοδιαχειριστικές έρευνες και φορείς διαχείρισης. Κάθε βούλα δείχνει στρογγυλοποιημένη αντιπροσωπευτική θέση ευρύτερης περιοχής, όχι συστάδα ή ατομικό δέντρο. Το πράσινο επιβεβαιώνει την ονομασία του είδους στο έγγραφο, όχι τη σημερινή παρουσία. Ο πορτοκαλί κύκλος δείχνει αναφορά μόνο στο γένος. Η κάλυψη είναι μερική και περιλαμβάνει ιστορικά στοιχεία. Η απουσία βούλας δεν δηλώνει απουσία του είδους.'},
    ...forestReferenceSources
  ]);
  group(panel,'Πρόσθετα επιστημονικά σύνολα',[
    SOIL_SOURCE,WRB_SOURCE,ERA5_SOURCE,KOPPEN_SOURCE,CORINE_SOURCE,FIELDS.accuracy.source
  ]);
  panel.append(node('h3','Χρήση και περιορισμοί'));
  group(panel,'Χάρτες, μονοπάτια, GPS και μετρήσεις',[
    {label:'Μονοπάτια',text:'Η πανελλαδική προεπισκόπηση είναι απλοποιημένη. Η μεγέθυνση εμφανίζει τα διαθέσιμα πλήρη στοιχεία του αρχείου. Οι καταγραφές μπορεί να επικαλύπτονται, να είναι ελλιπείς ή παρωχημένες και δεν επιβεβαιώνουν πρόσβαση, βατότητα ή ασφάλεια.'},
    {label:'Υψομετρικά προφίλ',text:'Εκτιμήσεις εδάφους από μοντέλο, όχι επιτόπιες μετρήσεις. Μικρές μεταβολές μπορεί να εξομαλύνονται. Οι ελλιπείς γεωμετρίες δεν τεκμηριώνουν συνεχή διέλευση.'},
    {label:'GPS',text:'Το GPS συνεχίζει όταν κλείνεις το πάνελ. Αν η εφαρμογή φύγει από το προσκήνιο, επανεκκινείται στην επιστροφή εφόσον το επιτρέψει ο browser. Η επιλογή ενεργοποίησης αποθηκεύεται μόνο τοπικά, όχι οι θέσεις. Βοηθητική καθοδήγηση, όχι υποκατάστατο χαρτών εκτός σύνδεσης, σήμανσης και κατάλληλου εξοπλισμού.'},
    {label:'Μετρήσεις και σχέδια',text:'WGS84 (EPSG:4326), οριζόντιες σφαιρικές εκτιμήσεις· ακατάλληλες για κτηματολογική ή νομική χρήση. Τα χειροκίνητα σχέδια δεν ακολουθούν απαραίτητα μονοπάτια.'},
    {label:'Βιοποικιλότητα',text:'Ο κατάλογος είναι μερικός. Η απουσία εγκεκριμένων χωρικών καταγραφών δεν υποδηλώνει απουσία είδους. Οι περιγραφές δεν επαρκούν για ασφαλή αναγνώριση ή κατανάλωση άγριων οργανισμών.'}
  ]);
  group(panel,'Τοπικά αρχεία και ιδιωτικότητα',[
    {label:'Αγαπημένα και φωτογραφίες',text:'Αποθηκεύονται σε αυτόν τον browser και μπορεί να διαγραφούν. Διατήρησε αντίγραφα. Τα JSON αντίγραφα περιέχουν ιδιωτικές συντεταγμένες και σημειώσεις. Οι προσωπικές ετικέτες δεν πιστοποιούν πρόσβαση ή ασφάλεια.'},
    {label:'GIS και GPX',text:'Τα εισαγμένα αρχεία και τα πρόχειρα σχέδια διατηρούνται όσο παραμένει ανοιχτή η σελίδα. Αποθήκευσε πριν από ανανέωση. Τα εισαγμένα GPX δεν αποστέλλονται για DEM· η ρητή επιλογή υπολογισμού υψομέτρου χειροκίνητης χάραξης αποστέλλει μόνο συντεταγμένες δειγμάτων στο Open-Meteo.'},
    {label:'Ιδιωτική προβολή',text:'Κατά τη συνεδρία GPS ή την ιδιωτική θέαση απομακρυσμένα υπόβαθρα και χωρικά ερωτήματα αναστέλλονται.'}
  ]);
  content.append(panel);
}



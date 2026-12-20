import { minimumTrailZoom } from './trail-data.js';
import { renderTrailElevation } from './elevation-panel.js';
import { ANKO_LINK, ANKO_LICENSE, ANKO_SOURCE, OSM_SOURCE } from './national-provider.js';

function element(tag,text){
  const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;
}
function reference(label,url){
  const link=element('a',label);link.href=url;link.target='_blank';link.rel='noopener noreferrer';return link;
}
const trailLabel=item=>item.name||item.ref||(item.route?'Ανώνυμη πεζοπορική διαδρομή':'Ανώνυμο μονοπάτι');
function details(panel,item,controller){
  panel.replaceChildren();
  if(!item)return;
  const source=item.source||OSM_SOURCE;
  panel.append(element('h3',trailLabel(item)),element('p',item.route?'Καταχωρισμένη πεζοπορική διαδρομή':'Μεμονωμένο μονοπάτι'));
  const actions=element('div');
  actions.className='route-controls';
  const fit=element('button','Προβολή ολόκληρης της διαδρομής');fit.type='button';fit.className='action';fit.onclick=()=>controller.fitSelection();
  const close=element('button','Καθαρισμός επιλογής');close.type='button';close.className='action';close.onclick=()=>controller.clearSelection();
  actions.append(fit,close);panel.append(actions);
  const cite=element('p');cite.className='muted';
  cite.append(reference(source,item.sourceUrl||'https://www.openstreetmap.org/'+item.key));
  if(item.licenseUrl)cite.append(' · ',reference('Άδεια χρήσης',item.licenseUrl));
  panel.append(cite);
}

export function renderTrailPanel(content,controller,loadElevation){
  const panel=element('div');panel.className='trail-panel';
  panel.innerHTML=`
    <label class="option"><input id="trailVisibility" type="checkbox"> Εμφάνιση μονοπατιών στον χάρτη</label>
    <div id="trailOptions">
      <fieldset>
        <legend>Κατηγορίες</legend>
        <label class="option"><input id="trailPaths" type="checkbox"> Μεμονωμένα μονοπάτια <span aria-hidden="true" style="color:#24483d">┄┄</span></label>
        <label class="option"><input id="trailRoutes" type="checkbox"> Καταχωρισμένες διαδρομές <span aria-hidden="true" style="color:#77502a">━━</span></label>
      </fieldset>
      <fieldset>
        <legend>Περιοχή προβολής</legend>
        <label class="option"><input id="trailScopeNational" type="radio" name="trailScope" value="national"> Όλη η Ελλάδα · αυτόματα</label>
        <label class="option"><input id="trailScopeLocal" type="radio" name="trailScope" value="local"> Περιοχή του χάρτη</label>
        <button class="action" id="exploreTrails" type="button" hidden>Αναζήτηση στην περιοχή του χάρτη</button>
      </fieldset>
    </div>
    <p id="trailStatus" class="muted" role="status"></p>
    <button class="action" id="retryTrails" type="button" hidden>Επανάληψη φόρτωσης</button>
    <section id="trailDetails" aria-label="Πληροφορίες επιλεγμένου μονοπατιού" hidden></section>
    <details id="trailResultsList" hidden><summary id="trailResultsSummary">Διαδρομές της περιοχής</summary><div id="trailResults" aria-label="Αποτελέσματα μονοπατιών"></div></details>
    <p class="notice">Οι καταγραφές δεν επιβεβαιώνουν τη βατότητα ή τη σημερινή κατάσταση των μονοπατιών.</p>`;
  const q=id=>panel.querySelector('#'+id);
  const toggle=q('trailVisibility'),options=q('trailOptions'),paths=q('trailPaths'),routes=q('trailRoutes'),
    national=q('trailScopeNational'),local=q('trailScopeLocal'),explore=q('exploreTrails'),status=q('trailStatus'),
    retry=q('retryTrails'),results=q('trailResults'),list=q('trailResultsList'),summary=q('trailResultsSummary'),info=q('trailDetails');
  const source=element('p');source.className='muted';
  source.append(reference('OpenStreetMap · ODbL','https://www.openstreetmap.org/copyright'),' · ',
    reference(ANKO_SOURCE,ANKO_LINK),' · ',reference('CC BY-SA 3.0',ANKO_LICENSE));
  panel.append(source);content.append(panel);
  toggle.onchange=()=>controller.setEnabled(toggle.checked);
  paths.onchange=()=>controller.setFilter('paths',paths.checked);
  routes.onchange=()=>controller.setFilter('routes',routes.checked);
  national.onchange=()=>{if(national.checked)controller.setScope('national');};
  local.onchange=()=>{if(local.checked)controller.setScope('local');};
  explore.onclick=()=>controller.explore();
  retry.onclick=()=>controller.refresh();
  let selected,cancelElevation,lastRecords;
  const unsubscribe=controller.subscribe(state=>{
    toggle.checked=state.enabled;
    options.hidden=!state.enabled;
    paths.checked=state.paths;routes.checked=state.routes;
    national.checked=state.scope==='national';local.checked=state.scope==='local';
    explore.hidden=state.scope!=='local';
    explore.disabled=!state.enabled||!state.area||state.status==='loading';
    retry.hidden=!state.enabled||state.status!=='error'||state.scope!=='national';
    const count=new Intl.NumberFormat('el-GR');
    const localAdvice=state.area?'Πάτησε αναζήτηση στην περιοχή που βλέπεις.':state.zoom<minimumTrailZoom?'Μεγέθυνε τον χάρτη σε ζουμ 13 ή περισσότερο.':'Μεγέθυνε για μικρότερη περιοχή.';
    const overviewLabel=state.counts?`${count.format(state.paths?state.counts.paths:0)} μεμονωμένα · ${count.format(state.routes?state.counts.routes+(state.counts.published??0):0)} καταχωρισμένα στοιχεία. Μεγέθυνε για επιλογή.`:'Μεγέθυνε για επιλογή.';
    const nationalLabel=state.overview?overviewLabel:
      `${count.format(state.records.length)} στοιχεία στην προβολή.${state.records.length>2500?' Μεγέθυνε για επιλογή.':''}`;
    const messages={
      idle:state.scope==='local'?localAdvice:'Έτοιμο για φόρτωση.',
      loading:state.scope==='national'?'Φόρτωση μονοπατιών…':'Αναζήτηση στην περιοχή…',
      ready:state.scope==='national'?nationalLabel:`${count.format(state.records.length)} χαρτογραφημένα στοιχεία.`,
      limited:`Προσωρινός περιορισμός αιτημάτων. Νέα προσπάθεια σε περίπου ${state.retryAfter} δευτ.`,
      error:state.scope==='national'?'Η φόρτωση της πανελλαδικής βάσης απέτυχε.':'Η ζωντανή αναζήτηση απέτυχε. Δοκίμασε ξανά ή επίλεξε όλη την Ελλάδα.',
    };
    status.textContent=!state.enabled?'':!state.paths&&!state.routes?'Επίλεξε τουλάχιστον μία κατηγορία.':
      [messages[state.status],state.enabled&&state.previousArea?'Εμφανίζονται στοιχεία της προηγούμενης αναζήτησης.':'',
        state.enabled&&state.limited?'Μερικά αποτελέσματα λόγω ορίου δεδομένων.':''].filter(Boolean).join(' ');
    const rows=state.records;
    list.hidden=!state.enabled||!rows.length||state.overview||rows.length>2500;
    if(lastRecords!==rows){
      lastRecords=rows;
      const named=[...rows].sort((a,b)=>Number(!!b.name)-Number(!!a.name));
      const shown=named.slice(0,100);
      summary.textContent='Λίστα μονοπατιών'+(rows.length>shown.length?' (πρώτα '+shown.length+')':'');
      results.replaceChildren(...shown.map(item=>{
        const button=element('button',trailLabel(item)+(item.route?' · Διαδρομή':''));
        button.type='button';button.className='entry';button.dataset.trailKey=item.key;
        button.onclick=()=>controller.select(item.key);return button;
      }));
    }
    for(const button of results.children)button.setAttribute('aria-pressed',String(button.dataset.trailKey===state.selected?.key));
    const visibleSelection=state.enabled?state.selected:undefined;
    if(selected!==visibleSelection){
      cancelElevation?.();selected=visibleSelection;
      details(info,selected,controller);
      // Keep practical metrics; remove the technical OSM fields entirely.
      cancelElevation=selected&&renderTrailElevation(info,selected,loadElevation);
    }
    info.hidden=!visibleSelection;
  });
  return()=>{cancelElevation?.();unsubscribe();controller.cancel();};
}

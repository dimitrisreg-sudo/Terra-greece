import { trailArea } from './trail-data.js';
import { mapBounds } from './national-provider.js';

export function createTrailController({ map, layer, loadTrails, national }) {
  let area = trailArea(map.getBounds(), map.getZoom());
  let displayedArea;
  let request;
  let allRecords=[];
  let overview;
  const listeners = new Set();
  const state = { enabled: false, records: [], selected: undefined, limited: false, status: 'idle',
    scope: national ? 'national' : 'local', paths: true, routes: true, overview: false };
  const snapshot = () => ({ ...state, area, zoom: map.getZoom(), previousArea: state.scope==='local' && Boolean(displayedArea && displayedArea !== area) });
  const publish = () => listeners.forEach(callback => callback(snapshot()));
  const visible = r => r.route ? state.routes : state.paths;
  function repaint() {
    state.records=allRecords.filter(visible);
    if(state.selected&&!visible(state.selected)) state.selected=undefined;
    layer.setRecords(state.records,{overview:overview?.filter(visible)});
    layer.select(state.selected);
  }
  function cancel() {
    request?.abort();
    request = undefined;
    if (state.status === 'loading') state.status = displayedArea || allRecords.length || overview ? 'ready' : 'idle';
  }
  async function load(scope) {
    if(!state.enabled || (scope==='local' && !area))return;
    if(request)cancel();
    const requestedArea=area;
    const active=new AbortController();
    request=active;state.status='loading';state.retryAfter=undefined;publish();
    try {
      const result=scope==='national' ? await national.load(mapBounds(map.getBounds()), map.getZoom(),active.signal) :
        await loadTrails(requestedArea,active.signal);
      if(request!==active)return;
      let records=result.records;
      if(scope==='local'&&national){
        const published=await national.published(requestedArea.split(',').map(Number),active.signal);
        records=[...records,...published];
      }
      if(request!==active)return;
      displayedArea=requestedArea;
      allRecords=Array.from(new Map(records.map(r=>[r.key,r])).values());
      overview=result.overview;
      state.overview=!!overview;
      state.counts=result.counts;
      state.date=result.date;
      state.limited=!!result.limited;
      // Keep explicitly selected complete geometry even when the map is moved.
      state.selected=allRecords.find(item=>item.key===state.selected?.key) ?? state.selected;
      repaint();
      state.status='ready';
    } catch (error) {
      if(request!==active)return;
      state.status=error?.retryAfter?'limited':'error';state.retryAfter=error?.retryAfter;
    } finally {
      if(request===active){request=undefined;publish();}
    }
  }
  map.on('movestart', () => {cancel();area=undefined;publish();});
  map.on('moveend', () => {
    const nextArea=trailArea(map.getBounds(),map.getZoom());
    if(nextArea!==area) cancel();
    area=nextArea;publish();
    if(state.enabled&&state.scope==='national') load('national');
  });

  return {
    state:snapshot,
    subscribe(callback){listeners.add(callback);callback(snapshot());return()=>listeners.delete(callback);},
    // Closing a panel must not cancel background national-layer loading.
    cancel(){if(state.scope==='local'){cancel();publish();}},
    setEnabled(enabled){
      if(!enabled)cancel();
      state.enabled=enabled;layer.setVisible(enabled);publish();
      if(enabled&&state.scope==='national')return load('national');
    },
    setScope(scope){
      if(!['national','local'].includes(scope)||scope===state.scope||(!national&&scope==='national'))return;
      cancel();state.scope=scope;displayedArea=undefined;state.status='idle';state.limited=false;state.overview=false;
      allRecords=[];overview=undefined;state.selected=undefined;repaint();publish();
      if(state.enabled&&scope==='national')return load(scope);
    },
    setFilter(kind,enabled){
      if(!['paths','routes'].includes(kind))return;
      state[kind]=!!enabled;repaint();publish();
    },
    select(key){
      if(!state.enabled)return;
      const record=state.records.find(item=>item.key===key);
      if(!record)return;
      state.selected=record;layer.select(record);publish();
    },
    clearSelection(){state.selected=undefined;layer.select();publish();},
    fitSelection(){
      if(!state.selected)return;
      const points=state.selected.lines.flat();
      if(points.length)map.fitBounds(points,{padding:[25,25],maxZoom:16});
    },
    async explore(){
      if(!state.enabled||state.scope!=='local'||!area||request)return;
      return load('local');
    },
    refresh(){
      if(!state.enabled)return;
      return load(state.scope);
    },
  };
}

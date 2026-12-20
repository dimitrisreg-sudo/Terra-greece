import { atlasPane } from '../../map/panes.js';
import { ANKO_LINK, ANKO_LICENSE } from './national-provider.js';
const styles = {
  segment: { color:'#24483d',weight:3,dashArray:'5 4',opacity:.9 },
  route:{color:'#77502a',weight:4,opacity:.95},
  selection:{color:'#f3bd55',weight:6,opacity:1},
};
export function createTrailLayer(leaflet,map,onSelect){
  atlasPane(map,'hiking-trails',true);
  const renderer=leaflet.canvas({pane:'hiking-trails',tolerance:9});
  const network=leaflet.layerGroup(),selection=leaflet.layerGroup();
  const layer=leaflet.layerGroup([network,selection]);
  const line=(record,options)=>leaflet.polyline(record.lines,{pane:'hiking-trails',renderer,bubblingMouseEvents:false,...options});
  const attribution='<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · <a href="'+ANKO_LINK+'">ΑΝΚΟ (2014)</a> · <a href="'+ANKO_LICENSE+'">CC BY-SA 3.0 GR</a>';
  function aggregate(lines,route){
    if(!lines.length)return;
    const style=route?styles.route:styles.segment;
    line({lines},{...style,weight:route?2.5:1.6,dashArray:route?undefined:'3 3',interactive:false}).addTo(network);
  }
  return {
    setVisible(value){
      if(value===map.hasLayer(layer))return;
      if(value){layer.addTo(map);map.attributionControl?.addAttribution(attribution);}
      else{layer.remove();renderer.remove();map.attributionControl?.removeAttribution(attribution);}
    },
    setRecords(records,{overview}={}){
      network.clearLayers();
      if(overview) for(const group of overview)aggregate(group.lines,group.route);
      // Large collections are drawn as aggregated paths. Zoom in to select individual features.
      const dense=records.length>2500;
      if(dense){
        aggregate(records.filter(r=>!r.route).flatMap(r=>r.lines),false);
        aggregate(records.filter(r=>r.route).flatMap(r=>r.lines),true);
        return;
      }
      for(const record of records){
        const style=record.route?styles.route:styles.segment;
        line(record,{color:'#f5f4ef',weight:style.weight+3,opacity:.8,interactive:false}).addTo(network);
        line(record,style).on('click',()=>onSelect(record.key)).addTo(network);
      }
    },
    select(record){
      selection.clearLayers();if(!record)return;
      line(record,{color:'#303630',weight:9,interactive:false}).addTo(selection);
      line(record,{...styles.selection,interactive:false}).addTo(selection);
    },
  };
}

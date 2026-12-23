const root = new URL('../../../data/trails/', import.meta.url);
const national = new URL('national/', root);
const ankoUrl = new URL('anko-west-macedonia-2014.geojson',root);
export const ANKO_SOURCE = 'ΑΝΚΟ Δυτικής Μακεδονίας (2014)';
export const ANKO_LINK = 'https://www.geodm.gr/dataset/84g-600/resource/d19433fa-c724-49ad-8b89-ec7690ffd281';
export const ANKO_LICENSE = 'https://creativecommons.org/licenses/by-sa/3.0/gr/';
export const OSM_SOURCE = 'OpenStreetMap';
export const detailZoom = 11;

export function decodeLine(encoded) {
  if (typeof encoded !== 'string') throw new Error('Invalid encoded trail');
  let i = 0, lat = 0, lon = 0;
  const points = [];
  const read = () => {
    let n=0, shift=0, c;
    do {
      if (i>=encoded.length || shift>30) throw new Error('Invalid encoded trail coordinate');
      c=encoded.charCodeAt(i++)-63;
      if (c<0 || c>63) throw new Error('Invalid encoded trail character');
      n |= (c&31)<<shift; shift+=5;
    } while (c>=32);
    return n&1 ? ~(n>>1) : n>>1;
  };
  while (i<encoded.length) {
    lat+=read();lon+=read();
    if (Math.abs(lat)>90000000 || Math.abs(lon)>180000000) throw new Error('Trail coordinate outside WGS84');
    points.push([lat/1e6,lon/1e6]);
  }
  if (points.length<2) throw new Error('Trail needs two coordinates');
  return points;
}
const isBounds = b => Array.isArray(b) && b.length===4 && b.every(Number.isFinite) && b[0]<=b[2] && b[1]<=b[3];
export const intersect = (a,b) => isBounds(a) && isBounds(b) && a[0]<=b[2] && a[2]>=b[0] && a[1]<=b[3] && a[3]>=b[1];
export function mapBounds(bounds) {
  return [bounds.getSouth(),bounds.getWest(),bounds.getNorth(),bounds.getEast()];
}
function boundsFor(lines) {
  const b=[Infinity,Infinity,-Infinity,-Infinity];
  for (const line of lines) for (const [lat,lon] of line) {
    b[0]=Math.min(b[0],lat);b[1]=Math.min(b[1],lon);
    b[2]=Math.max(b[2],lat);b[3]=Math.max(b[3],lon);
  }
  return b;
}
export function normalizeAnko(data) {
  if(data?.type!=='FeatureCollection'||!Array.isArray(data.features)) throw new Error('Invalid ANKO file');
  return data.features.map(f=>{
    if(f.geometry?.type!=='LineString'||!['E4','E6'].includes(f.properties?.route)||typeof f.id!=='string') throw new Error('Invalid ANKO trail');
    const line=f.geometry.coordinates.map(c=>[c[1],c[0]]);
    if(line.length<2||!line.every(p=>p.every(Number.isFinite))) throw new Error('Invalid ANKO coordinates');
    const lines=[line];
    return {key:'anko/'+f.id,route:true,name:'Ευρωπαϊκό μονοπάτι '+f.properties.route,ref:f.properties.route,
      source:ANKO_SOURCE,sourceUrl:ANKO_LINK,licenseUrl:ANKO_LICENSE,lines,bounds:boundsFor(lines)};
  });
}
function normalizeRecord(row) {
  const [key,name,ref,bounds,encoded]=row ?? [];
  if(!/^(way|relation)\/\d+$/.test(key)||!isBounds(bounds)||!Array.isArray(encoded)||!encoded.length) throw new Error('Invalid OSM trail record');
  return {key,name:name||undefined,ref:ref||undefined,route:key.startsWith('relation/'),bounds,
    source:OSM_SOURCE,sourceUrl:'https://www.openstreetmap.org/'+key,lines:encoded.map(decodeLine)};
}
export function validateManifest(m) {
  const file = s => typeof s==='string' && /^(?:\d+-\d+-[01]-\d+|overview-[01]-\d+)\.json\.gz$/.test(s);
  if(m?.version!==1||m.precision!==6||!Number.isInteger(m.counts?.paths)||!Number.isInteger(m.counts?.routes)||
    !Array.isArray(m.chunks)||!m.chunks.every(c=>file(c.file)&&isBounds(c.bounds)&&typeof c.route==='boolean'&&Number.isInteger(c.count))||
    !Array.isArray(m.overview)||!m.overview.every(c=>file(c.file)&&typeof c.route==='boolean')) throw new Error('Invalid national trail index');
  return m;
}
async function gzipJSON(response) {
  if(!response.ok) throw new Error('Trail data HTTP '+response.status);
  const bytes=await response.arrayBuffer();
  const raw=new Uint8Array(bytes);
  if(raw[0]!==31||raw[1]!==139) return JSON.parse(new TextDecoder().decode(raw));
  // gzip file bytes hosted as static assets, independently of HTTP content encoding.
  if(typeof DecompressionStream!=='function') throw new Error('Browser does not support gzip trail data');
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
}
async function inBatches(items, load, signal) {
  const batches=[];
  for(let i=0;i<items.length;i+=6) {
    signal.throwIfAborted();
    batches.push(...await Promise.all(items.slice(i,i+6).map(load)));
  }
  signal.throwIfAborted();
  return batches;
}
export function createNationalProvider({fetcher=(...args)=>fetch(...args)}={}) {
  const cache=new Map();
  let manifest, anko, overview;
  function once(key, load) {
    if(cache.has(key)){
      const p=cache.get(key);cache.delete(key);cache.set(key,p);return p;
    }
    const p=Promise.resolve().then(load).catch(error=>{cache.delete(key);throw error});
    cache.set(key,p);
    if(cache.size>40) cache.delete(cache.keys().next().value);
    return p;
  }
  const getManifest=()=>manifest ??= fetcher(new URL('index.json',national)).then(async r=>{
    if(!r.ok) throw new Error('National trail catalogue unavailable');
    return validateManifest(await r.json());
  }).catch(e=>{manifest=undefined;throw e});
  const getAnko=()=>anko ??= fetcher(ankoUrl).then(async r=>{
    if(!r.ok) throw new Error('ANKO trails unavailable');return normalizeAnko(await r.json());
  }).catch(e=>{anko=undefined;throw e});
  const getChunk=entry=>once(entry.file,()=>fetcher(new URL(entry.file,national)).then(gzipJSON).then(rows=>rows.map(normalizeRecord)));
  return {
    async published(bounds,signal) {
      const result=await getAnko();signal.throwIfAborted();
      return bounds ? result.filter(r=>intersect(r.bounds,bounds)) : result;
    },
    async load(bounds,zoom,signal) {
      signal.throwIfAborted();
      const [m, a]=await Promise.all([getManifest(),getAnko()]);
      signal.throwIfAborted();
      if(zoom<detailZoom) {
        if(!overview) overview=inBatches(m.overview,entry=>once(entry.file,()=>fetcher(new URL(entry.file,national)).then(gzipJSON).then(lines=>({route:entry.route,lines:lines.map(decodeLine)}))),new AbortController().signal)
          .catch(e=>{overview=undefined;throw e});
        const grouped=await overview;
        signal.throwIfAborted();
        return {records:a,overview:grouped,counts:{...m.counts,published:a.length},date:m.date,limited:false};
      }
      // Full records intersecting the visible area. The spatial index selects whole records;
      // coordinates are never clipped to the map bounds, including long registered routes.
      const wanted=m.chunks.filter(c=>intersect(c.bounds,bounds));
      const sets=await inBatches(wanted,getChunk,signal);
      const records=[...sets.flat().filter(r=>intersect(r.bounds,bounds)),...a.filter(r=>intersect(r.bounds,bounds))];
      return {records,counts:{...m.counts,published:a.length},date:m.date,limited:false};
    },
  };
}

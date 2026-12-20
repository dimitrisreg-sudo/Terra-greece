import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createNationalProvider, validateManifest, decodeLine, intersect, normalizeAnko } from '../js/features/trails/national-provider.js';
import { createTrailController } from '../js/features/trails/trail-controller.js';

const base = new URL('../data/trails/national/',import.meta.url);
const m = validateManifest(JSON.parse(readFileSync(new URL('index.json',base))));
const read = file=>JSON.parse(gunzipSync(readFileSync(new URL(file,base))));
const signal = ()=>new AbortController().signal;
const points = lines=>lines.flatMap(decodeLine);
const mapBox = b=>({getSouth:()=>b[0],getWest:()=>b[1],getNorth:()=>b[2],getEast:()=>b[3]});

test('entire national catalogue is readable, unique, and preserves full record bounds',()=>{
  let paths=0,routes=0;
  let longRoute;
  const ids=new Set();
  for(const entry of m.chunks){
    const rows=read(entry.file);
    assert.equal(rows.length,entry.count);
    for(const [key,name,ref,bounds,lines] of rows){
      assert.ok(!ids.has(key),key);ids.add(key);
      const isRoute=key.startsWith('relation/');
      assert.equal(isRoute,entry.route);
      if(isRoute)routes++;else paths++;
      assert.ok(intersect(bounds,entry.bounds));
      const all=points(lines);
      let actual=[Infinity,Infinity,-Infinity,-Infinity];
      for(const [lat,lon] of all){
        actual=[Math.min(actual[0],lat),Math.min(actual[1],lon),Math.max(actual[2],lat),Math.max(actual[3],lon)];
      }
      assert.deepEqual(actual,bounds);
      if(isRoute && (!longRoute||bounds[2]-bounds[0]>longRoute[3][2]-longRoute[3][0]))longRoute=[key,name,ref,bounds,lines];
    }
  }
  assert.deepEqual({paths,routes},m.counts);
  assert.equal(paths,47864);assert.equal(routes,1409);
  assert.ok(longRoute[3][2]-longRoute[3][0]>.25);
  for(const entry of m.overview)for(const line of read(entry.file))assert.ok(decodeLine(line).length>=2);
  assert.equal(normalizeAnko(JSON.parse(readFileSync(new URL('../anko-west-macedonia-2014.geojson',base)))).length,40);
});

test('national provider loads the nationwide preview and full routes through a small viewport',async()=>{
  const provider=createNationalProvider({fetcher:async url=>new Response(readFileSync(url))});
  const broad=await provider.load([35,19,42,29],7,signal());
  assert.equal(broad.counts.published,40);
  assert.equal(broad.overview.length,m.overview.length);
  assert.equal(broad.records.length,40);
  const entry=m.chunks.find(c=>c.route&&c.bounds[2]-c.bounds[0]>.5);
  const row=read(entry.file).find(r=>r[3][2]-r[3][0]>.2);
  assert.ok(row);
  const [lat,lon]=decodeLine(row[4][0])[0];
  const tiny=[lat-.001,lon-.001,lat+.001,lon+.001];
  const details=await provider.load(tiny,14,signal());
  const record=details.records.find(r=>r.key===row[0]);
  assert.ok(record);
  assert.deepEqual(record.bounds,row[3]);
  assert.deepEqual(record.lines,row[4].map(decodeLine));
  assert.ok(record.lines.flat().some(p=>p[0]<tiny[0]||p[0]>tiny[2]));
});

test('national display is automatic, filters are independent and selection is fitted as a whole',async()=>{
  const records=[{key:'way/1',route:false,lines:[[[40,22],[40.1,22.1]]]},{key:'relation/2',route:true,lines:[[[39,22],[41,23]]]}];
  let calls=0,local=0,fitted;
  const handlers={};
  const ctl=createTrailController({
    map:{getBounds:()=>mapBox([40,22,40.1,22.1]),getZoom:()=>15,on:(n,fn)=>handlers[n]=fn,fitBounds:p=>fitted=p},
    layer:{setVisible(){},setRecords(){},select(){}},
    national:{load:async()=>{calls++;return {records}},published:async()=>[]},
    loadTrails:async()=>{local++;return {records}}
  });
  assert.equal(ctl.state().scope,'national');
  await ctl.setEnabled(true);
  assert.equal(calls,1);assert.equal(local,0);assert.equal(ctl.state().records.length,2);
  ctl.setFilter('paths',false);assert.deepEqual(ctl.state().records.map(r=>r.key),['relation/2']);
  ctl.select('relation/2');ctl.fitSelection();assert.deepEqual(fitted,records[1].lines.flat());
  ctl.setFilter('routes',false);assert.equal(ctl.state().records.length,0);
  ctl.setFilter('paths',true);assert.deepEqual(ctl.state().records.map(r=>r.key),['way/1']);
  ctl.setScope('local');await ctl.explore();assert.equal(local,1);
});

#!/usr/bin/env python3
"""Build a static, spatially indexed OSM hiking network from a Geofabrik .osm.pbf.
Run with system Python + GDAL: /usr/bin/python3 scripts/build-national-trails.py greece-latest.osm.pbf data/trails/national
License of generated OSM data: ODbL 1.0; © OpenStreetMap contributors.
"""
import argparse, collections, gzip, hashlib, json, math, os, pathlib, tempfile
from osgeo import gdal, ogr

parser = argparse.ArgumentParser()
parser.add_argument("pbf")
parser.add_argument("out")
parser.add_argument("--date", required=True, help="Date of extract/processing in YYYY-MM-DD format")
args = parser.parse_args()
out = pathlib.Path(args.out)
out.mkdir(parents=True, exist_ok=True)
gdal.UseExceptions()
# Retain only public geographic fields needed in the viewer.
config = pathlib.Path('/usr/share/gdal/osmconf.ini').read_text()
config = config.replace('attributes=name,highway,waterway,aerialway,barrier,man_made,railway','attributes=name,name:el,highway,sac_scale,hiking,ref')
config = config.replace('attributes=name,type\n','attributes=name,name:el,type,route,ref\n')
config = config.replace('#other_tags=no','other_tags=no')
config = config.replace('computed_attributes=z_order','## computed_attributes=z_order').replace('z_order_type=Integer','## z_order_type=Integer').replace('z_order_sql=','## z_order_sql=')
with tempfile.NamedTemporaryFile(mode='w', suffix='.ini', delete=False) as f:
    f.write(config)
    conf = f.name
gdal.SetConfigOption('OSM_CONFIG_FILE', conf)
gdal.SetConfigOption('OGR_INTERLEAVED_READING','YES')
ds = gdal.OpenEx(args.pbf, gdal.OF_VECTOR)
assert ds
lines = ds.GetLayerByName('lines')
routes = ds.GetLayerByName('multilinestrings')
lines.SetAttributeFilter("highway = 'path' OR (highway = 'footway' AND (sac_scale IS NOT NULL OR hiking = 'yes'))")
routes.SetAttributeFilter("type = 'route' AND route IN ('hiking','foot')")
# GetNextFeature uses dataset-level interleaved reading; ignore other layers.
def parts(g):
    if g is None or g.IsEmpty(): return
    typ = ogr.GT_Flatten(g.GetGeometryType())
    if typ == ogr.wkbLineString:
        pts = [(round(g.GetY(i),6), round(g.GetX(i),6)) for i in range(g.GetPointCount())]
        pts = [p for i,p in enumerate(pts) if i == 0 or p != pts[i-1]]
        if len(pts) >= 2 and all(-90<=a<=90 and -180<=b<=180 for a,b in pts): yield pts
    elif typ in (ogr.wkbMultiLineString, ogr.wkbGeometryCollection):
        for i in range(g.GetGeometryCount()):
            yield from parts(g.GetGeometryRef(i))
def enc(points, precision=6):
    scale=10**precision
    out=[]
    prev=[0,0]
    for pt in points:
        for i, val in enumerate(pt):
            n=int(round(val*scale))
            d=n-prev[i]; prev[i]=n
            v=~(d<<1) if d<0 else d<<1
            while v>=32:
                out.append(chr((v&31|32)+63));v>>=5
            out.append(chr(v+63))
    return ''.join(out)
def simp(points):
    # Approx. 60 m tolerance on the broad-scale preview. Retain every line and its endpoints.
    if len(points)<=2: return points
    keep=[points[0]]
    for p in points[1:-1]:
        prev=keep[-1]
        if (p[0]-prev[0])**2+(p[1]-prev[1])**2>=0.00055**2:
            keep.append(p)
    keep.append(points[-1]);return keep
def bounds(ps):
    return [min(p[0] for p in ps), min(p[1] for p in ps), max(p[0] for p in ps),max(p[1] for p in ps)]
def union(bb, b):
    return [min(bb[0], b[0]),min(bb[1],b[1]),max(bb[2],b[2]),max(bb[3],b[3])] if bb else b
def dump(name, obj):
    raw=json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode('utf-8')
    path=out/name
    # mtime=0 ensures reproducible binary output.
    path.write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    return path.stat().st_size
def txt(f,n):
    v=f.GetField(n)
    return v.strip()[:250] if isinstance(v,str) else ''
buckets=collections.defaultdict(list); overview=[[],[]]; counters=[0,0]; seen=set()
while True:
    result=ds.GetNextFeature(include_layer=True)
    if isinstance(result,(tuple,list)): feature, layer, *_ = result
    else: raise RuntimeError('Expected GDAL dataset interleaved feature and layer')
    if feature is None: break
    layer=layer.GetName()
    if layer not in ('lines','multilinestrings'): continue
    isroute = int(layer=='multilinestrings')
    if isroute and (txt(feature,'type')!='route' or txt(feature,'route') not in ('hiking','foot')): continue
    if not isroute and not (txt(feature,'highway')=='path' or (txt(feature,'highway')=='footway' and (txt(feature,'sac_scale') or txt(feature,'hiking')=='yes'))): continue
    osm_id = str(feature.GetField('osm_id'))
    key=('relation/' if isroute else 'way/')+osm_id
    if key in seen: continue
    ps=list(parts(feature.GetGeometryRef()))
    if not ps: continue
    seen.add(key)
    bb=bounds([p for part in ps for p in part])
    # Store every geometry once, uncut. Index chunks by union of their complete features.
    center=[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2]
    grid=(math.floor(center[0]*2),math.floor(center[1]*2),isroute)
    name=txt(feature,'name_el') or txt(feature,'name')
    ref=txt(feature,'ref')
    entry=[key,name,ref,[round(v,6) for v in bb],[enc(p) for p in ps]]
    buckets[grid].append(entry)
    overview[isroute].extend(enc(simp(p)) for p in ps)
    counters[isroute]+=1
    if sum(counters)%10000==0: print('features',counters,flush=True)
ds=None;os.unlink(conf)
assert counters[0] > 10000 and counters[1] > 100, f'Unexpectedly small national extract {counters}'
index=[]
# Bound chunks by number of records and record coordinate lengths for limited client memory.
for grid, records in sorted(buckets.items()):
    records.sort(key=lambda r:r[0])
    batch=[];size=0;number=0
    def flush(batch, number):
        bb=None
        for r in batch: bb=union(bb,r[3])
        name=f'{grid[0]}-{grid[1]}-{grid[2]}-{number}.json.gz'
        n=dump(name,batch)
        index.append({'file':name,'bounds':bb,'route':bool(grid[2]),'count':len(batch),'bytes':n})
    for r in records:
        n=sum(len(s) for s in r[4])
        if batch and (len(batch)>=1800 or size+n>650000):
            flush(batch,number);batch=[];size=0;number+=1
        batch.append(r);size+=n
    if batch:flush(batch,number)
overview_files=[];overview_size=0
for typ,lines in enumerate(overview):
    batch=[];size=0;number=0
    def flush_overview(batch,number):
        name=f'overview-{typ}-{number}.json.gz'
        n=dump(name,batch)
        overview_files.append({'file':name,'route':bool(typ),'bytes':n})
        return n
    for line in lines:
        if batch and size+len(line)>360000:
            overview_size+=flush_overview(batch,number);batch=[];size=0;number+=1
        batch.append(line);size+=len(line)
    if batch:overview_size+=flush_overview(batch,number)
manifest={'version':1,'date':args.date,'source':'Geofabrik Greece OpenStreetMap extract','license':'ODbL-1.0','precision':6,'counts':{'paths':counters[0],'routes':counters[1]},'overview':overview_files,'chunks':index}
(out/'index.json').write_text(json.dumps(manifest,separators=(',',':'))+'\n')
print(json.dumps({'counts':manifest['counts'],'chunks':len(index),'overview_bytes':overview_size,'total_bytes':overview_size+sum(i['bytes'] for i in index)},indent=2))

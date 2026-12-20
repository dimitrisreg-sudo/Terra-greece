import test from 'node:test';
import assert from 'node:assert/strict';
import { BASEMAPS } from '../js/map/layer-catalog.js';
import { IMAGE_SIZE,mainImagePoint,dodecaneseImagePoint,kastellorizoImagePoint,mercatorPoint,buildVegetationMesh,affineTransform } from '../js/map/vegetation-georeferencing.js';
test('the 1978 basemap is a separate historical raster, with fixed source dimensions',()=>{
  assert.equal(BASEMAPS.vegetation.kind,'historical-vegetation');
  assert.equal(BASEMAPS.vegetation.maxZoom,10);
  assert.deepEqual(IMAGE_SIZE,{width:955,height:1200,nativeWidth:1757,nativeHeight:2208});
});
test('mainland, Crete, Dodecanese and Megisti calibrations land in physically separate source regions',()=>{
  const near=(p,q,t)=>assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<t,JSON.stringify(p));
  near(mainImagePoint(23.7275,37.9838),[518,636],6);
  near(mainImagePoint(22.9444,40.6401),[412,199],6);
  near(mainImagePoint(25.134,35.339),[714,1067],6);
  near(dodecaneseImagePoint(28.22,36.44),[195,816],7);
  near(kastellorizoImagePoint(29.582,36.1422),[54,864],2);
  assert.ok(mainImagePoint(28.22,36.44)[0]>955);
  assert.ok(mercatorPoint(28.22,36.44)[0]>mercatorPoint(23.73,37.98)[0]);
  const mesh=buildVegetationMesh();
  assert.ok(mesh.length>700&&mesh.length<1500);
  assert.deepEqual([...new Set(mesh.map(t=>t.region))],['main','dodecanese','kastellorizo']);
  for(const tri of mesh){
    const t=affineTransform(tri.src,tri.dst);
    assert.ok(t?.every(Number.isFinite));
    for(let i=0;i<3;i++){
      const [x,y]=tri.src[i], [a,b,c,d,e,f]=t;
      near([a*x+c*y+e,b*x+d*y+f],tri.dst[i],1e-8);
    }
  }
});

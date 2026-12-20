import { createVegetationLegendControl } from './vegetation-legend.js';
import { IMAGE_SIZE, VEGETATION_IMAGE, buildVegetationMesh, affineTransform } from './vegetation-georeferencing.js';
let triangles;
const intersects=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
const path=(ctx,points)=>{
  points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
};

function paintTile(canvas,image,coords,size) {
  const ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('Canvas unavailable');
  const scale=256*2**coords.z, x=coords.x*size, y=coords.y*size;
  const target=[x/scale,y/scale,(x+size)/scale,(y+size)/scale];
  triangles ??= buildVegetationMesh();
  for(const tri of triangles) {
    if(!intersects(tri.bounds,target))continue;
    const dst=tri.dst.map(([px,py])=>[px*scale-x,py*scale-y]);
    const transform=affineTransform(tri.src,dst);
    if(!transform)continue;
    // Small overlap avoids antialias hairlines between neighboring affine triangles.
    const cx=dst.reduce((sum,p)=>sum+p[0],0)/3,cy=dst.reduce((sum,p)=>sum+p[1],0)/3;
    const clip=dst.map(([px,py])=>{const len=Math.hypot(px-cx,py-cy)||1;return [px+(px-cx)*.65/len,py+(py-cy)*.65/len];});
    ctx.save();ctx.beginPath();path(ctx,clip);ctx.clip();
    ctx.transform(...transform);
    ctx.beginPath();for(const polygon of tri.mask)path(ctx,polygon);ctx.clip('evenodd');
    ctx.drawImage(image,0,0,IMAGE_SIZE.width,IMAGE_SIZE.height);
    ctx.restore();
  }
}

export function createVegetationLayer(leaflet, options) {
  let imagePromise=null;
  function load() {
    imagePromise ??= new Promise((resolve,reject)=>{
      const image=new Image();
      image.crossOrigin='anonymous';
      image.referrerPolicy='no-referrer';
      image.onload=()=>{
        if(image.naturalWidth!==IMAGE_SIZE.nativeWidth||image.naturalHeight!==IMAGE_SIZE.nativeHeight) {
          reject(new Error('Vegetation source dimensions changed'));return;
        }
        resolve(image);
      };
      image.onerror=()=>reject(new Error('Vegetation map unavailable'));
      image.src=VEGETATION_IMAGE;
    }).catch(error=>{imagePromise=null;throw error;});
    return imagePromise;
  }
  const Grid=leaflet.GridLayer.extend({
    onAdd(map) {
      leaflet.GridLayer.prototype.onAdd.call(this, map);
      this._vegetationLegend = createVegetationLegendControl(leaflet);
      this._vegetationLegend.addTo(map);
    },
    onRemove(map) {
      this._vegetationLegend?.remove();
      this._vegetationLegend = null;
      leaflet.GridLayer.prototype.onRemove.call(this, map);
    },
    createTile(coords,done) {
      const tile=document.createElement('canvas'),size=this.getTileSize().x;
      tile.width=size;tile.height=size;
      tile.className='vegetation-map-tile';
      tile.setAttribute('aria-hidden','true');
      load().then(img=>{paintTile(tile,img,coords,size);done(null,tile);})
        .catch(error=>done(error,tile));
      return tile;
    }
  });
  return new Grid({...options, tileSize:256,noWrap:true,updateWhenIdle:true,
    bounds:leaflet.latLngBounds([34.65,19.30],[42.05,29.75])});
}

// Mavrommatis (1978), 1:1,000,000. The public GeoGreece scan is displayed directly,
// not bundled. Calibration uses the printed degree grid, checked and refined against
// generalized Natural Earth coastlines. Insets have separate transformations.
// The image coordinates refer to a 955 × 1200 reference rectangle.
export const IMAGE_SIZE = Object.freeze({width:955,height:1200,nativeWidth:1757,nativeHeight:2208});
export const VEGETATION_IMAGE = 'https://www.geogreece.gr/images/vlastisi0.jpg';
export const VEGETATION_SOURCE = 'https://www.geogreece.gr/vegit.php';
export const ORIGINAL_MAP = 'https://opendata.fdlmes.gr/en/dataset/chartis_vlastisis_tis_ellados_g_mavrommatis_1978';
export const mainCoefficients = [[488.1338137666977, 634.2247945495752], [129.69220665685788, -1.9272972078521344], [-3.5369012871286065, -164.75965003674574], [-0.10149834801533673, -0.659960700161806], [-1.8838128040342685, 0.0807758714416017], [-0.06898925447099696, -0.04275102220465331], [-0.013734164371187402, -0.020719459146555225], [-0.03574819537225557, 0.02993929680145503], [-0.012900806553539517, -0.040669780887043455], [0.18200884042704263, -0.040526322694675335]];
export const dodecaneseCoefficients = [[100.51519022854839, 807.264884189927], [131.89955716120008, -0.7183185906171554], [3.2060726176022474, -162.4468244934516]];
const dot = (features, coefficients) => [0,1].map(col=>features.reduce((sum,v,i)=>sum+v*coefficients[i][col],0));
export function mainImagePoint(lon,lat) {
  const x=lon-23.5,y=lat-38;
  return dot([1,x,y,x*x,x*y,y*y,x*x*x,x*x*y,x*y*y,y*y*y],mainCoefficients);
}
export function dodecaneseImagePoint(lon,lat) {
  return dot([1,lon-27.5,lat-36.5],dodecaneseCoefficients);
}
export function kastellorizoImagePoint(lon,lat) {
  // The small Megisti inset contains only one clearly plotted island.
  // Align it to the Getty geographic centre; its precision is necessarily lower.
  const x=lon-29.582,y=lat-36.1422;
  return [54+131.9*x+3.2*y,864-.72*x-162.45*y];
}
export const vegetationRegions = Object.freeze([
  { id:'main', bounds:[19.30,34.65,27.50,42.05], step:.4, source:mainImagePoint,
    mask:[[[0,0],[955,0],[955,1150],[437,1150],[437,1009],[235,1009],[233,805],[154,701],[0,701]]],
    imageBounds:[0,0,955,1150] },
  { id:'dodecanese', bounds:[26.62,35.27,28.59,37.40], step:.20, source:dodecaneseImagePoint,
    mask:[[[14,702],[153,702],[232,806],[232,1001],[15,1001]],[[14,845],[67,845],[67,900],[14,900]]],
    imageBounds:[14,702,232,1001] },
  { id:'kastellorizo', bounds:[29.25,35.90,29.75,36.29], step:.08, source:kastellorizoImagePoint,
    mask:[[[16,848],[64,848],[64,897],[16,897]]], imageBounds:[16,848,64,897] },
]);
export function mercatorPoint(lon,lat) {
  const phi=Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/180;
  return [(lon+180)/360,(1-Math.log(Math.tan(Math.PI/4+phi/2))/Math.PI)/2];
}
const boundsOf=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),
  Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
const intersects=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
export function buildVegetationMesh() {
  const result=[];
  for(const region of vegetationRegions) {
    const [west,south,east,north]=region.bounds;
    const nx=Math.ceil((east-west)/region.step),ny=Math.ceil((north-south)/region.step);
    const points=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>{
      const lon=west+(east-west)*i/nx,lat=south+(north-south)*j/ny;
      return { p:mercatorPoint(lon,lat), s:region.source(lon,lat) };
    }));
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)for(const nodes of [
      [points[j][i],points[j][i+1],points[j+1][i+1]], [points[j][i],points[j+1][i+1],points[j+1][i]]
    ]) {
      const src=nodes.map(v=>v.s), dst=nodes.map(v=>v.p);
      if(intersects(boundsOf(src),region.imageBounds))result.push({region:region.id,src,dst,bounds:boundsOf(dst),mask:region.mask});
    }
  }
  return result;
}
export function affineTransform(src,dst) {
  const [[sx,sy],[s1x,s1y],[s2x,s2y]]=src;
  const [[dx,dy],[d1x,d1y],[d2x,d2y]]=dst;
  const u=s1x-sx,v=s1y-sy,w=s2x-sx,t=s2y-sy,det=u*t-v*w;
  if(Math.abs(det)<1e-10)return null;
  const a=((d1x-dx)*t-(d2x-dx)*v)/det,c=((d2x-dx)*u-(d1x-dx)*w)/det;
  const b=((d1y-dy)*t-(d2y-dy)*v)/det,d=((d2y-dy)*u-(d1y-dy)*w)/det;
  return [a,b,c,d,dx-a*sx-c*sy,dy-b*sx-d*sy];
}

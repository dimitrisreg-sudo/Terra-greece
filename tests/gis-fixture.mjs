const prj = 'PROJCS["GGRS_1987_Greek_Grid",GEOGCS["GCS_GGRS_1987",DATUM["D_GGRS_1987",SPHEROID["GRS_1980",6378137,298.257222101]],PRIMEM["Greenwich",0],UNIT["Degree",0.0174532925199433]],PROJECTION["Transverse_Mercator"],PARAMETER["False_Easting",500000],PARAMETER["False_Northing",0],PARAMETER["Central_Meridian",24],PARAMETER["Scale_Factor",0.9996],PARAMETER["Latitude_Of_Origin",0],UNIT["Meter",1]]';
export function shapeFixture() {
  const shape = new Uint8Array(128), index = new Uint8Array(108);
  for (const bytes of [shape, index]) {
    const header = new DataView(bytes.buffer);
    header.setInt32(0, 9994);
    header.setInt32(24, bytes.length / 2);
    header.setInt32(28, 1000, true);
    header.setInt32(32, 1, true);
    for (const [at, n] of [[36, 500000], [44, 4200000], [52, 500000], [60, 4200000]]) header.setFloat64(at, n, true);
  }
  const main = new DataView(shape.buffer);
  main.setInt32(100, 1);
  main.setInt32(104, 10);
  main.setInt32(108, 1, true);
  main.setFloat64(112, 500000, true);
  main.setFloat64(120, 4200000, true);
  const offsets = new DataView(index.buffer);
  offsets.setInt32(100, 50);
  offsets.setInt32(104, 10);
  const dbf = new Uint8Array(71);
  dbf[0] = 3;
  const attributes = new DataView(dbf.buffer);
  attributes.setUint32(4, 1, true);
  attributes.setUint16(8, 65, true);
  attributes.setUint16(10, 5, true);
  dbf.set(new TextEncoder().encode('NAME'), 32);
  dbf[43] = 67;
  dbf[48] = 4;
  dbf[64] = 13;
  dbf.set(new TextEncoder().encode(' Test'), 65);
  dbf[70] = 26;
  return { 'gis.shp': shape, 'gis.shx': index, 'gis.dbf': dbf, 'gis.prj': new TextEncoder().encode(prj) };
}

export { prj };

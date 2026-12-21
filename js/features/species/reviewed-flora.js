// Do not edit the immutable source shard. Runtime corrections apply to catalogue and search.
// WCVP v16 (2026-06-04), Greece, Kriti and East Aegean Islands; extant native occurrences.
import { broadleafProfiles } from './broadleaf-profiles.js';
import { excludedBryophyteTaxonKeys } from './category-catalog.js';
export const excludedConiferKeys = Object.freeze(['5284702','5284698','5285053','2685796']);
const excluded = new Set(excludedConiferKeys);
const excludedPlantDivisions = new Set(excludedBryophyteTaxonKeys);
const nativeBroadleaf = new Set(Object.values(broadleafProfiles).map(p=>p.speciesKey));
export function reviewedFloraRows(rows) {
  return rows.filter(row=>!excluded.has(String(row[0]))
    && !row[4]?.some(key => excludedPlantDivisions.has(Number(key)))).map(row=>{
    if (!row[6]?.includes('broadleaf-trees') || nativeBroadleaf.has(String(row[0]))) return row;
    const updated=[...row];
    updated[6]=row[6].filter(form=>form!=='broadleaf-trees');
    return updated;
  });
}

// Single source for the /methodology page and docs/METHODOLOGY.md (scripts/build_methodology_md.mjs).
export const METHODOLOGY_SECTIONS=[
  {heading:'What CultiSync observes',paragraphs:[
    'CultiSync combines public satellite, weather and soil data for one field boundary at a time. Every value carries its source and the time it was retrieved. It describes what the data shows; it does not recommend irrigation, spraying or harvest timing.',
  ]},
  {heading:'Clear satellite observations',paragraphs:[
    'NDVI statistics come from Copernicus Sentinel-2 Level-2A data through the Copernicus Data Space Ecosystem Statistical API, aggregated per day over the field polygon on a 0.0002° grid (about 18 × 22 m at 38° N).',
    'A pixel counts only when its scene classification is 4 to 7 (vegetation, not vegetated, water or unclassified) and its red and near-infrared bands are not both zero. Cloud, cloud shadow, cirrus, snow, topographic shadow, saturated and no-data pixels are excluded.',
    'A day counts as a clear observation only when at least 15 pixels are valid and at least 60% of the parcel\'s pixels that were imaged that day are valid. Other days are not shown.',
  ]},
  {heading:'Image views',paragraphs:[
    'NDVI, true-color and false-color images are rendered from one clear day, clipped to the field boundary, at no more than 256 pixels per side and no finer than 10 m per pixel, with nearest-neighbour resampling so pixels stay square. Excluded pixels are transparent.',
  ]},
  {heading:'Before and after comparison',paragraphs:[
    'The two most recent clear days are compared pixel by pixel inside the boundary, using pixel centres. The comparison is refused unless at least 15 pixels are clear on both days and they cover at least 60% of the parcel.',
    'Each paired pixel is classed as lower, similar or higher using a threshold of ±0.05 NDVI, and the mean change is reported. A change is not a diagnosis: vine rows and inter-row cover are mixed in every 10 m pixel.',
  ]},
  {heading:'Weather and water',paragraphs:[
    'Forecasts and active alerts come from the NOAA National Weather Service API (about 2.5 km grid). Reference evapotranspiration (ET₀) comes from California DWR Spatial CIMIS (2 km grid, daily, California only); it describes atmospheric demand over reference grass, not vineyard water use. Rainfall comes from NASA POWER, a regional model with some delay, not a rain gauge.',
    'Weekly rainfall and ET₀ totals use the latest seven consecutive days on which both sources report a value.',
  ]},
  {heading:'Soil',paragraphs:[
    'Soil properties come from USDA NRCS SSURGO through Soil Data Access, for the dominant mapped soil component at one representative point of the field. Water storage capacity adds layer thickness × available-water capacity down to the root depth the user assumes, or a mapped restrictive layer if shallower. Layers that are not reported are not extrapolated. It is the most water the mapped soil can hold for plants, not how much it holds now.',
  ]},
  {heading:'Terrain and aerial imagery',paragraphs:[
    'Terrain shading and the low and high ground tint use Mapterhorn elevation tiles, built from 1 m lidar where it exists and coarser models elsewhere. The aerial basemap is USDA NAIP at 0.6 m, flown every few years; it is historical context, not a current observation.',
  ]},
  {heading:'Missing data',paragraphs:[
    'When a source fails, the previous value stays with its original timestamp and the failure is shown. Missing observations are gaps; they are never shown as zero.',
  ]},
  {heading:'Validation',paragraphs:[
    'How often clear observations occur through the year, for evaluation fields in coastal and inland California, is published in docs/VALIDATION_CLEAR_PASS.md in the source repository, with the underlying data as an open dataset.',
  ]},
];
export function methodologyMarkdown(sections) {
  const body=sections.map(s=>`## ${s.heading}\n\n${s.paragraphs.join('\n\n')}\n`).join('\n');
  return `# CultiSync methodology\n\n_Generated from \`src/website/methodology.js\` by \`node scripts/build_methodology_md.mjs\`; edit the source, not this file._\n\n${body}`;
}

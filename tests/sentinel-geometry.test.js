import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,readdirSync } from 'node:fs';
import { sentinelGeometry,imageRequest,statisticsRequest } from '../supabase/functions/field-data/imagery.js';
import { evalscript } from '../supabase/functions/field-data/parsers.js';
import { comparisonRequest } from '../supabase/functions/field-data/comparison.js';
// A saved DWR boundary carries CultiSync's own provenance marker, which Sentinel Hub has no use for.
const ring=[[-122.351,38.419],[-122.349,38.419],[-122.349,38.421],[-122.351,38.421],[-122.351,38.419]];
const boundary={type:'Polygon',coordinates:[ring],cultisyncSource:{provider:'DWR / Land IQ',year:2023,id:'2802295',county:'Napa',crop:'Vineyard (grape type unverified)',edited:true}};
const plain={type:'Polygon',coordinates:[ring]};
test('the geometry sent to Sentinel Hub is the bare polygon, without the provenance marker',()=>{
  assert.deepEqual(sentinelGeometry(boundary),plain);
  assert.deepEqual(boundary.cultisyncSource.id,'2802295','the saved boundary itself is left untouched');
});
test('image and comparison requests carry the bare polygon only',()=>{
  assert.deepEqual(imageRequest({boundary},'2026-09-15T00:00:00Z','rgb').input.bounds.geometry,plain);
  assert.deepEqual(comparisonRequest({boundary},'2026-08-01T00:00:00Z','2026-09-15T00:00:00Z','difference').input.bounds.geometry,plain);
});
test('the statistics request carries the bare polygon and keeps the daily aggregation',()=>{
  const r=statisticsRequest({boundary},'2026-08-01T00:00:00Z','2026-09-01T00:00:00Z');
  assert.deepEqual(r.input,{bounds:{geometry:plain},data:[{type:'sentinel-2-l2a'}]});
  assert.deepEqual(r.aggregation,{timeRange:{from:'2026-08-01T00:00:00Z',to:'2026-09-01T00:00:00Z'},aggregationInterval:{of:'P1D'},resx:0.0002,resy:0.0002,evalscript});
  assert.deepEqual(r.calculations,{});
});
test('no request in the field-data function sends the saved boundary as its geometry',()=>{
  const dir=new URL('../supabase/functions/field-data/',import.meta.url);
  for(const file of readdirSync(dir).filter(f=>/\.(js|ts)$/.test(f))){
    assert.doesNotMatch(readFileSync(new URL(file,dir),'utf8'),/geometry:\s*field\.boundary/,file);
  }
});

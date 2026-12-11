// Usage: node scripts/build_evaluation_outputs.mjs <export.json> [more exports...]
// CIMIS ET₀ is never written to the open dataset (its terms do not clearly allow redistribution).
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { mergeExports,clearPassNote,observationRows,rainfallRows,fieldRows,toCsv,demoRecord } from './lib/evaluation.mjs';

const files=process.argv.slice(2);
const option=files.find(a=>a.startsWith('--'));
if(option){console.error(`Unknown option ${option}`);process.exit(2);}
if(!files.length)throw Error('Usage: node scripts/build_evaluation_outputs.mjs <export.json>...');
const meta=JSON.parse(readFileSync('hf/evaluation-fields.json','utf8'));
const {fields,snapshots,history}=mergeExports(files.map(f=>JSON.parse(readFileSync(f,'utf8'))));
const missing=meta.filter(m=>!fields.some(f=>f.id===m.field_id));
if(missing.length)throw Error(`Exports lack fields: ${missing.map(m=>m.label).join(', ')}`);
// Build every output first, so an export the generator rejects leaves all files as they were.
const outputs={
  'docs/VALIDATION_CLEAR_PASS.md':clearPassNote(meta,history),
  'hf/dataset/observations.csv':toCsv(observationRows(meta,snapshots,history),['field','region','county','date','ndvi_mean','valid_fraction','valid_pixels']),
  'hf/dataset/rainfall.csv':toCsv(rainfallRows(meta,snapshots,history),['field','date','rain_mm','model']),
  'hf/dataset/fields.csv':toCsv(fieldRows(meta,fields),['field','region','county','area_ha','latitude','longitude']),
};
for(const m of meta){
  const field=fields.find(f=>f.id===m.field_id),snapshot=snapshots.find(s=>s.field_id===m.field_id)?.payload;
  outputs[`hf/demo-data/${m.label}.json`]=JSON.stringify(demoRecord(m,field,snapshot,history.filter(h=>h.field_id===m.field_id)));
}
mkdirSync('hf/dataset',{recursive:true});mkdirSync('hf/demo-data',{recursive:true});
for(const [path,text] of Object.entries(outputs))writeFileSync(path,text);
console.log(`Wrote the note, dataset and ${meta.length} demo records`);

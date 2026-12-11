import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname,join } from 'node:path';
import { mergeExports,clearPassNote,observationRows,rainfallRows,fieldRows,toCsv,demoRecord } from '../scripts/lib/evaluation.mjs';
const meta=[{field_id:'a',label:'sonoma-1',region:'coastal',county:'Sonoma'},{field_id:'b',label:'madera-1',region:'inland',county:'Madera'}];
const pass=(date,ndvi=.4)=>({date:`${date}T00:00:00Z`,ndvi,validFraction:.9,validPixels:200,clear:true});
const history=[
  {field_id:'a',month:'2024-09',payload:{satellite:{passes:[pass('2024-09-20')]},precipitation:{models:['MERRA2'],records:[{date:'2024-09-20',rainMm:0},{date:'2024-09-21',rainMm:null}]}}},
  {field_id:'a',month:'2024-10',payload:{satellite:{passes:[]}}},
  {field_id:'b',month:'2024-09',payload:{satellite:null}},
  {field_id:'b',month:'2024-10',payload:{satellite:{passes:[pass('2024-10-02'),pass('2024-10-07')]}}},
  {field_id:'zzz',month:'2024-10',payload:{satellite:{passes:[pass('2024-10-02')]}}},
];
test('exports are merged across accounts',()=>{
  const merged=mergeExports([{fields:[{id:'a'}],field_snapshots:[],field_history_months:[history[0]]},{fields:[{id:'b'}],field_snapshots:[{field_id:'b'}],field_history_months:[]}]);
  assert.deepEqual(merged.fields.map(f=>f.id),['a','b']);assert.equal(merged.snapshots.length,1);assert.equal(merged.history.length,1);
});
test('exports that overlap keep one field, the newest snapshot and the month fetched last',()=>{
  const snap=(at,ndvi)=>({field_id:'a',payload:{checkedAt:at,ndvi}});
  const month=(at,passes)=>({field_id:'a',month:'2024-09',fetched_at:at,payload:{satellite:{passes}}});
  const older={fields:[{id:'a',name:'old'}],field_snapshots:[snap('2026-10-01T00:00:00Z',1)],field_history_months:[month('2026-10-01T00:00:00Z',[])]};
  const newer={fields:[{id:'a',name:'new'}],field_snapshots:[snap('2026-11-01T00:00:00Z',2)],field_history_months:[month('2026-11-01T00:00:00Z',[pass('2024-09-20')])]};
  for(const order of [[older,newer],[newer,older]]){
    const merged=mergeExports(order);
    assert.equal(merged.snapshots.length,1);assert.equal(merged.snapshots[0].payload.ndvi,2,'the newest snapshot wins in either order');
    assert.equal(merged.history.length,1);assert.equal(merged.history[0].payload.satellite.passes.length,1,'the month fetched last wins in either order');
  }
  assert.deepEqual(mergeExports([older,newer]).fields.map(f=>f.name),['new']);
});
test('the note refuses to describe an empty archive',()=>{
  assert.throws(()=>clearPassNote(meta,[]),/no history months/);
});
test('demo records ignore history rows that do not name their field',()=>{
  const record=demoRecord(meta[0],{id:'a',area_ha:5,boundary:{type:'Polygon',coordinates:[]}},null,[{month:'2024-09',payload:{}},history[0]]);
  assert.equal(record.history.length,1);
});
test('the note shows counts, dashes for failed sources, empty months and partial edges',()=>{
  const note=clearPassNote(meta,history);
  assert.match(note,/\| Month \| sonoma-1 \(coastal\) \| madera-1 \(inland\) \|/);
  assert.match(note,/\| 2024-09 \| 1 \| — \|/);
  assert.match(note,/\| 2024-10 \| 0 \| 2 \|/);
  assert.match(note,/- sonoma-1: 2024-10/);
  assert.match(note,/- madera-1: none/);
  assert.match(note,/first and last months are partial/);
  assert.match(note,/latest 30-day snapshots are not counted/,'the note says why the dataset has later dates than the table');
  assert.doesNotMatch(note,/zzz/);
});
test('observation rows keep one row per date and prefer the current snapshot',()=>{
  const snapshots=[{field_id:'a',payload:{satellite:{passes:[pass('2024-09-20',.5)]}}}];
  const rows=observationRows(meta,snapshots,history).filter(r=>r.field==='sonoma-1');
  assert.deepEqual(rows,[{field:'sonoma-1',region:'coastal',county:'Sonoma',date:'2024-09-20',ndvi_mean:.5,valid_fraction:.9,valid_pixels:200}]);
});
test('rainfall keeps missing days as empty values',()=>{
  const rows=rainfallRows(meta,[],history);
  assert.deepEqual(rows,[{field:'sonoma-1',date:'2024-09-20',rain_mm:0,model:'MERRA2'},{field:'sonoma-1',date:'2024-09-21',rain_mm:null,model:'MERRA2'}]);
  assert.equal(toCsv(rows,['field','date','rain_mm']),'field,date,rain_mm\nsonoma-1,2024-09-20,0\nsonoma-1,2024-09-21,\n');
});
test('CSV escapes commas, quotes and line breaks',()=>{
  assert.equal(toCsv([{a:'x, "y"'}],['a']),'a\n"x, ""y"""\n');
  assert.equal(toCsv([{a:'x\ny'},{a:'x\ry'}],['a']),'a\n"x\ny"\n"x\ry"\n');
});
// NASA POWER fills recent weeks from GEOS-IT until MERRA-2 is published, so each row keeps the model(s)
// POWER reported for the request that returned it.
test('rainfall rows name the model POWER reported for the request that returned them',()=>{
  const h=[{field_id:'a',month:'2026-08',payload:{precipitation:{models:['MERRA2'],records:[{date:'2026-08-30',rainMm:0},{date:'2026-08-31',rainMm:1}]}}}];
  const snapshots=[{field_id:'a',payload:{precipitation:{models:['GEOSIT'],records:[{date:'2026-08-31',rainMm:2},{date:'2026-09-01',rainMm:0}]}}}];
  assert.deepEqual(rainfallRows(meta,snapshots,h).map(r=>[r.date,r.rain_mm,r.model]),[['2026-08-30',0,'MERRA2'],['2026-08-31',2,'GEOSIT'],['2026-09-01',0,'GEOSIT']]);
  const both=[{field_id:'a',month:'2026-08',payload:{precipitation:{models:['MERRA2','GEOSIT'],records:[{date:'2026-08-30',rainMm:0}]}}}];
  assert.equal(rainfallRows(meta,[],both)[0].model,'MERRA2+GEOSIT');
  const one=[{field_id:'a',month:'2026-08',payload:{precipitation:{models:'GEOSIT',records:[{date:'2026-08-30',rainMm:0}]}}}];
  assert.equal(rainfallRows(meta,[],one)[0].model,'GEOSIT','a single model given as a string');
});
// Every published row names its model, so an export that lacks one stops the build and says where.
test('a rainfall payload without a model stops the build and names the field and month',()=>{
  const records=[{date:'2026-08-30',rainMm:0}];
  assert.throws(()=>rainfallRows(meta,[],[{field_id:'a',month:'2026-08',payload:{precipitation:{records}}}]),/sonoma-1 2026-08: the rainfall payload names no model/);
  assert.throws(()=>rainfallRows(meta,[{field_id:'a',payload:{precipitation:{models:[],records}}}],[]),/sonoma-1 latest snapshot: the rainfall payload names no model/);
  assert.deepEqual(rainfallRows(meta,[],[{field_id:'a',month:'2026-08',payload:{precipitation:{records:[]}}}]),[],'no rows, nothing to name');
});
test('the note counts clear days, so a day with two passes counts once, as in observations.csv',()=>{
  const h=[{field_id:'a',month:'2024-09',payload:{satellite:{passes:[pass('2024-09-20'),pass('2024-09-20'),pass('2024-09-25')]}}}];
  assert.match(clearPassNote(meta,h),/\| 2024-09 \| 2 \| — \|/);
});
const days=(start,n)=>Array.from({length:n},(_,i)=>new Date(Date.parse(start)+i*5*86400000).toISOString().slice(0,10));
const months=(id,dates)=>[{field_id:id,month:'2025-06',payload:{satellite:{passes:dates.map(d=>pass(d))}}}];
test('the note names fields imaged on two five-day cycles, with their counts, whose higher counts are not clearer skies',()=>{
  const note=clearPassNote(meta,[...months('a',[...days('2025-01-01',32),...days('2025-01-03',28),'2025-01-04']),...months('b',[...days('2025-01-01',60),'2025-01-04'])]);
  assert.match(note,/Most clear days for sonoma-1 \(32 and 28 of 61 days\) fall on two interleaved five-day cycles rather than one/);
  assert.match(note,/do not mean clearer skies/);
  assert.doesNotMatch(note,/madera-1 \(\d/);
});
test('the note makes no orbit claim from short or evenly spread records',()=>{
  assert.doesNotMatch(clearPassNote(meta,months('a',[...days('2025-01-01',20),...days('2025-01-03',20)])),/five-day cycles/,'fewer than 50 clear days');
  const spread=[[1,18],[2,16],[3,13],[4,13]].flatMap(([day,n])=>days(`2025-01-0${day}`,n));
  assert.doesNotMatch(clearPassNote(meta,months('a',spread)),/five-day cycles/,'two phases above a quarter, but not three quarters together');
  const switched=[...days('2024-01-01',60),...days('2025-01-03',60)];
  assert.doesNotMatch(clearPassNote(meta,months('a',switched)),/five-day cycles/,'one phase, then another: a schedule change, not two orbits');
});
test('a satellite pass without a date does not break the note',()=>{
  const h=months('a',[...days('2025-01-01',32),...days('2025-01-03',28)]);
  h[0].payload.satellite.passes.push({ndvi:.4});
  assert.match(clearPassNote(meta,h),/sonoma-1 \(32 and 28 of 60 days\)/);
});
test('field rows round centroids and drop names and identifiers',()=>{
  const rows=fieldRows(meta,[{id:'a',name:'Smith Ranch',area_ha:4.991,latitude:38.6123,longitude:-122.8777,boundary:{cultisyncSource:{id:'2802295'}}}]);
  assert.deepEqual(rows,[{field:'sonoma-1',region:'coastal',county:'Sonoma',area_ha:4.99,latitude:38.61,longitude:-122.88}]);
});
test('demo records strip the boundary source and keep history in month order',()=>{
  const field={id:'a',name:'Smith Ranch',area_ha:4.991,owner_id:'u',boundary:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,0]]],cultisyncSource:{id:'2802295'}}};
  const record=demoRecord(meta[0],field,{checkedAt:'2026-09-18T00:00:00Z'},[history[1],history[0]]);
  assert.deepEqual(record.boundary,{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,0]]]});
  assert.deepEqual(record.history.map(h=>h.month),['2024-09','2024-10']);
  assert.equal(record.recordedAt,'2026-09-18T00:00:00Z');
  assert.equal(JSON.stringify(record).includes('Smith'),false);
});
test('demo records keep CIMIS ET0 only in the current 30-day snapshot, not in the two-year history',()=>{
  const eto={source:'CIMIS',records:[{date:'2024-09-20',etoMm:4.1}]};
  const month={field_id:'a',month:'2024-09',payload:{...history[0].payload,eto}};
  const snapshot={checkedAt:'2026-09-18T00:00:00Z',eto:{source:'CIMIS',records:[{date:'2026-09-17',etoMm:5.2}]}};
  const record=demoRecord(meta[0],{id:'a',area_ha:5,boundary:{type:'Polygon',coordinates:[]}},snapshot,[month]);
  assert.equal(record.history[0].payload.eto,undefined);
  assert.deepEqual(record.history[0].payload.precipitation,history[0].payload.precipitation);
  assert.deepEqual(record.snapshot.eto.records,[{date:'2026-09-17',etoMm:5.2}]);
  assert.deepEqual(month.payload.eto,eto,'the export itself is not modified');
});
// A bad export must not leave some outputs regenerated and others stale.
test('the generator checks the whole export before it writes any file',()=>{
  const dir=mkdtempSync(join(tmpdir(),'cultisync-gen-'));
  try {
    for(const f of ['scripts/build_evaluation_outputs.mjs','scripts/lib/evaluation.mjs','hf/evaluation-fields.json']){mkdirSync(dirname(join(dir,f)),{recursive:true});copyFileSync(f,join(dir,f));}
    const ids=JSON.parse(readFileSync('hf/evaluation-fields.json','utf8')).map(m=>m.field_id);
    const exp={fields:ids.map(id=>({id,area_ha:5,latitude:38,longitude:-122})),field_snapshots:[],
      field_history_months:ids.map(id=>({field_id:id,month:'2025-06',fetched_at:'2026-01-01T00:00:00Z',payload:{satellite:{passes:[pass('2025-06-02')]},precipitation:{records:[{date:'2025-06-02',rainMm:0}]}}}))};
    writeFileSync(join(dir,'export.json'),JSON.stringify(exp));
    const outputs=['docs/VALIDATION_CLEAR_PASS.md','hf/dataset/observations.csv'];
    for(const f of outputs){mkdirSync(dirname(join(dir,f)),{recursive:true});writeFileSync(join(dir,f),'previous');}
    const run=spawnSync(process.execPath,['scripts/build_evaluation_outputs.mjs','export.json'],{cwd:dir,encoding:'utf8'});
    assert.notEqual(run.status,0);assert.match(run.stderr,/names no model/);
    for(const f of outputs)assert.equal(readFileSync(join(dir,f),'utf8'),'previous',`${f} was left as it was`);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
test('the generator has no option to publish CIMIS ET0, and the dataset folder holds only the documented files',()=>{
  const run=spawnSync(process.execPath,['scripts/build_evaluation_outputs.mjs','--include-eto','missing.json'],{encoding:'utf8'});
  assert.notEqual(run.status,0);assert.match(run.stderr,/Unknown option --include-eto/);
  assert.deepEqual(readdirSync('hf/dataset').sort(),['README.md','fields.csv','observations.csv','rainfall.csv']);
});

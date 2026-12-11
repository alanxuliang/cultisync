import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync,readFileSync } from 'node:fs';
const note=readFileSync('docs/VALIDATION_CLEAR_PASS.md','utf8');
const lines=note.split('\n').filter(l=>l.startsWith('| '));
const fields=lines[0].split('|').slice(2,-1).map(c=>c.trim().split(' ')[0]);
const table=lines.slice(1).filter(l=>/^\| \d{4}-\d{2} \|/.test(l)).map(l=>l.split('|').slice(1,-1).map(c=>c.trim()));
const observations=readFileSync('hf/dataset/observations.csv','utf8').trim().split('\n').slice(1).map(l=>l.split(',')).map(([field,,,date])=>({field,date,month:date.slice(0,7)}));
const rowsIn=(field,month)=>observations.filter(o=>o.field===field&&o.month===month).length;
const nextMonth=m=>{const [y,n]=m.split('-').map(Number);return n===12?`${y+1}-01`:`${y}-${String(n+1).padStart(2,'0')}`;};
// The note counts clear days in the two-year archive only; observations.csv also holds each field's latest
// 30-day snapshot. Inside the note's months the two agree cell by cell. A dash (the source could not be
// loaded) has no rows either, but it is not a zero, so it is not listed as a month with no clear observation.
test('the validation note matches the per-month clear-day counts in observations.csv',()=>{
  assert.equal(fields.length,5);assert.ok(table.length>0,'the note has month rows');
  for(const [month,...cells] of table)fields.forEach((field,i)=>{
    const rows=rowsIn(field,month);
    assert.equal(cells[i]==='—'?0:Number(cells[i]),rows,`${field} ${month}: note says ${cells[i]}, observations.csv has ${rows}`);
  });
  for(const field of fields){
    const zero=table.filter(([month,...cells])=>cells[fields.indexOf(field)]==='0').map(([month])=>month);
    assert.ok(note.includes(`- ${field}: ${zero.length?zero.join(', '):'none'}\n`),`${field}: the list of months with no clear observation should be ${zero.join(', ')||'none'}`);
  }
});
// Each demo record holds the same latest snapshot the generator merged into observations.csv.
const snapshotDates=Object.fromEntries(readdirSync('hf/demo-data').filter(f=>f.endsWith('.json')).map(f=>JSON.parse(readFileSync(`hf/demo-data/${f}`,'utf8')))
  .map(r=>[r.label,new Set((r.snapshot.satellite?.passes||[]).map(p=>p.date.slice(0,10)))]));
test('the note covers its whole archive window, and only the latest 30-day snapshot lies outside it',()=>{
  const window=note.match(/Archive window (\d{4}-\d{2}) to (\d{4}-\d{2})/);
  assert.ok(window,'the note states its archive window as "Archive window YYYY-MM to YYYY-MM"');
  const [,first,last]=window,months=[first];
  while(months.at(-1)<last)months.push(nextMonth(months.at(-1)));
  assert.deepEqual(table.map(([month])=>month),months,'one row for every month of the archive window');
  for(const o of observations.filter(o=>!months.includes(o.month)))
    assert.ok(o.month>last&&snapshotDates[o.field]?.has(o.date),`${o.field} ${o.date}: outside the note's months but not a pass in the field's latest snapshot`);
});
test('each count of days in the orbit sentence is out of the field total in the table',()=>{
  for(const [,field,total] of note.matchAll(/([\w-]+) \(\d+ and \d+ of (\d+) days\)/g)){
    const i=fields.indexOf(field);
    assert.equal(Number(total),table.reduce((sum,[,...cells])=>sum+(cells[i]==='—'?0:Number(cells[i])),0),`${field}: the sentence total matches the table`);
  }
});

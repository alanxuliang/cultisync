import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const card=readFileSync('hf/dataset/README.md','utf8');
const day=86400000,iso=t=>new Date(t).toISOString().slice(0,10);
// Every run of missing dates inside a field's daily rainfall series must be stated in the dataset card.
test('the dataset card states every gap in the daily rainfall series',()=>{
  const rows=readFileSync('hf/dataset/rainfall.csv','utf8').trim().split('\n').slice(1).map(l=>l.split(','));
  const gaps=new Set();
  for(const field of new Set(rows.map(r=>r[0]))){
    const dates=rows.filter(r=>r[0]===field).map(r=>Date.parse(r[1])).sort((a,b)=>a-b);
    for(let i=1;i<dates.length;i++)if(dates[i]-dates[i-1]>day)gaps.add(`${iso(dates[i-1]+day)} to ${iso(dates[i]-day)}`);
  }
  for(const gap of gaps)assert.ok(card.includes(gap),`dataset card should state the gap ${gap}`);
});
test('the dataset card states the first and last dates in the data',()=>{
  const dates=readFileSync('hf/dataset/rainfall.csv','utf8').trim().split('\n').slice(1).map(l=>l.split(',')[1]).sort();
  assert.ok(card.includes(dates[0]),`card should state the first date ${dates[0]}`);
  assert.ok(card.includes(dates.at(-1)),`card should state the last date ${dates.at(-1)}`);
});
test('every rainfall row names its model, and the card explains each one',()=>{
  const [header,...lines]=readFileSync('hf/dataset/rainfall.csv','utf8').trim().split('\n');
  assert.equal(header,'field,date,rain_mm,model');
  const missing=lines.filter(l=>!l.split(',')[3]);
  assert.deepEqual(missing.slice(0,3),[],'every row names its model');
  const models=new Set(lines.map(l=>l.split(',')[3]));
  for(const m of models)for(const part of m.split('+'))assert.ok(card.includes(`\`${part}\``),`card should explain ${part}`);
});
test('the dataset card warns that fields can differ in rainfall model over the same dates',()=>{
  assert.match(card.replace(/\s+/g,' '),/same dates can come from different models for different fields/);
});
test('the dataset card says what a combined model value means',()=>{
  assert.match(card,/`MERRA2\+GEOSIT`[^.]*cannot be told/);
});
test('the card says which rainfall column can be empty and that model never is',()=>{
  const text=card.replace(/\s+/g,' ');
  assert.match(text,/An empty `rain_mm` means the source reported no value; it is not zero\./);
  assert.match(text,/`model` is present on every row/);
});

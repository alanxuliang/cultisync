import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync,readFileSync } from 'node:fs';
import { historicalSeries } from '../src/lib/history.js';
import { weeklyEto,seasonalNdvi } from '../src/lib/overview.js';
import { demoClock,demoField } from '../src/demo/demoData.js';
const records=readdirSync('hf/demo-data').filter(f=>f.endsWith('.json')).map(f=>JSON.parse(readFileSync(`hf/demo-data/${f}`,'utf8')));
const MONTH=30*86400000;
test('the demo cards are read at the recording time, so they do not decay with the real clock',()=>{
  assert.equal(records.length,5);
  const realNow=Date.now;
  try {
    for(const r of records){
      // Someone opens the demo a month after it was recorded.
      Date.now=()=>Date.parse(r.recordedAt)+MONTH;
      const eto=historicalSeries(r.snapshot,r.history).eto,ndvi=historicalSeries(r.snapshot,r.history).ndvi;
      assert.equal(weeklyEto(eto).total,null,`${r.label}: on the real clock the week is stale`);
      assert.ok(Number.isFinite(weeklyEto(eto,demoClock(r)).total),`${r.label}: week at the recording time`);
      assert.ok(seasonalNdvi(ndvi,demoClock(r))[0].points.length>0,`${r.label}: this season has observations`);
    }
  } finally { Date.now=realNow; }
  assert.ok(Math.abs(demoClock({recordedAt:null})-Date.now())<1000);
});
// Ray casting: is [x,y] inside the ring?
const inside=([x,y],ring)=>ring.reduce((into,[xi,yi],i)=>{const [xj,yj]=ring[(i||ring.length)-1];
  return (yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi?!into:into;},false);
test('the inside test tells a concave field from its bounding box',()=>{
  const u=[[0,0],[3,0],[3,3],[2,3],[2,1],[1,1],[1,3],[0,3],[0,0]];
  assert.equal(inside([1.5,2],u),false);assert.equal(inside([0.5,2],u),true);
});
test('the demo field has a point inside its boundary for the point-based map layers',()=>{
  for(const r of records){
    const f=demoField(r),ring=r.boundary.coordinates[0];
    assert.ok(inside([f.longitude,f.latitude],ring),`${r.label}: the point lies inside the field polygon`);
    assert.deepEqual(Object.keys(f).sort(),['area_ha','boundary','id','latitude','longitude','name']);
    assert.equal(f.name,`${r.county} County evaluation block`);
  }
});
// field-data has kept NWS `ends` since v16, as null when NWS gives none (the app then falls back to the
// message expiry). A record whose alerts lack the key was captured by an older field-data.
test('the demo was recorded by a field-data that keeps each NWS alert end time',()=>{
  for(const r of records)for(const a of r.snapshot.weather?.alerts||[])
    assert.ok(Object.hasOwn(a,'ends'),`${r.label}: ${a.event} was recorded before field-data kept NWS ends; re-record the demo`);
});

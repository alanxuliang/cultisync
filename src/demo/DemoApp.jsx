import React from 'react';
import { FieldOverview } from '../app/FieldOverview.jsx';
import { LiveWater } from '../app/LiveWater.jsx';
import '../app/beta.css';
import { demoClock,demoField } from './demoData.js';
const FieldExplorer=React.lazy(()=>import('../app/FieldExplorer.jsx'));
const records=Object.values(import.meta.glob('../../hf/demo-data/*.json',{eager:true,import:'default'})).sort((a,b)=>a.label.localeCompare(b.label));

export function DemoApp() {
  const [label,setLabel]=React.useState(records[0]?.label),[tab,setTab]=React.useState('today'),[variable,setVariable]=React.useState('ndvi');
  const demo=records.find(r=>r.label===label);
  if(!demo)return <main className="beta-shell"><p>No demo data is bundled.</p></main>;
  const field=demoField(demo);
  const explore=v=>{setVariable(v);setTab('explore');};
  return <main className="beta-shell">
    <p className="notice">Demo with public data recorded on {demo.recordedAt?.slice(0,10)||'an earlier date'}. Nothing here is live and there is no sign-in. The working tool is at <a href="https://cultisync.com/">cultisync.com</a>.</p>
    <p className="eyebrow">California wine-grape observation demo</p><h1>CultiSync demo</h1>
    <label>Evaluation block<select value={label} onChange={e=>{setLabel(e.target.value);setTab('today');}}>{records.map(r=><option key={r.label} value={r.label}>{r.county} County · {r.region}</option>)}</select></label>
    <div className="tabs" role="tablist" aria-label="Demo">{['today','explore','water'].map(t=><button role="tab" aria-selected={tab===t} key={t} onClick={()=>{if(t==='explore')setVariable('ndvi');setTab(t);}}>{t[0].toUpperCase()+t.slice(1)}</button>)}</div>
    {tab==='today'&&<FieldOverview key={field.id} field={field} data={demo.snapshot} history={demo.history} now={demoClock(demo)} onExplore={()=>explore('ndvi')} onWater={()=>setTab('water')}/>}
    {tab==='explore'&&<React.Suspense fallback={<p>Loading explorer…</p>}><FieldExplorer key={field.id} field={field} data={demo.snapshot} history={demo.history} initialVariable={variable} onLoadHistory={null}/></React.Suspense>}
    {tab==='water'&&<LiveWater key={field.id} data={demo.snapshot} field={field} onExploreHistory={explore}/>}
  </main>;
}

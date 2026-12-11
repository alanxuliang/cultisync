import React from 'react';
import { Link } from 'react-router-dom';
import { METHODOLOGY_SECTIONS } from './methodology.js';
import '../app/beta.css';

export default function MethodologyPage() {
  return <main className="beta-shell" style={{maxWidth:760}}><Link to="/">← CultiSync</Link><h1>Methodology</h1>
    <p className="muted">How CultiSync decides what counts as an observation, and what each number can and cannot tell you.</p>
    {METHODOLOGY_SECTIONS.map(s=><section className="panel" key={s.heading}><h2>{s.heading}</h2>{s.paragraphs.map(p=><p key={p.slice(0,40)}>{p}</p>)}</section>)}
  </main>;
}

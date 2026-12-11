import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { METHODOLOGY_SECTIONS,methodologyMarkdown } from '../src/website/methodology.js';
test('docs/METHODOLOGY.md is generated from the page content',()=>{
  assert.equal(readFileSync('docs/METHODOLOGY.md','utf8'),methodologyMarkdown(METHODOLOGY_SECTIONS));
});
test('the clear-observation rule is stated with its numbers',()=>{
  const text=METHODOLOGY_SECTIONS.flatMap(s=>s.paragraphs).join(' ');
  for(const fact of ['4 to 7','at least 15','at least 60%','±0.05','never shown as zero'])assert.ok(text.includes(fact),fact);
});
test('the clear-day rule names its real denominator and the current SCL class names',()=>{
  const text=METHODOLOGY_SECTIONS.flatMap(s=>s.paragraphs).join(' ');
  assert.ok(text.includes('at least 60% of the parcel\'s pixels that were imaged that day'));
  assert.ok(text.includes('topographic shadow'));
  assert.doesNotMatch(text,/dark-area/);
});

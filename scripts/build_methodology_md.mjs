import { writeFileSync } from 'node:fs';
import { METHODOLOGY_SECTIONS,methodologyMarkdown } from '../src/website/methodology.js';
writeFileSync('docs/METHODOLOGY.md',methodologyMarkdown(METHODOLOGY_SECTIONS));
console.log('Wrote docs/METHODOLOGY.md');

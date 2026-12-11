import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync,readdirSync,readFileSync } from 'node:fs';
import { dirname,join,normalize } from 'node:path';

// Published docs must not cite repository files that no longer exist.
const DOCS=['README.md','docs/README.md','docs/ROADMAP.md','docs/OPERATIONS.md','docs/DESIGN_SYSTEM.md'];
const ROOTS=/^(src|public|scripts|supabase|tests|docs)\//;
const linkedPaths=(doc,text)=>[...text.matchAll(/\]\((\.{0,2}\/?[^)\s#?]+)(?:[#?][^)\s]*)?(?:\s+"[^"]*")?\)/g)]
  .filter(m=>!/^[a-z][a-z0-9+.-]*:/i.test(m[1]))
  .map(m=>normalize(join(dirname(doc),m[1])).replaceAll('\\','/'));
test('a link to another site is not a repository path',()=>{
  // Joined to docs/, "https://example.com/x" became "docs/https:/example.com/x" on Linux, a missing
  // path that failed CI. On Windows it became "./docs/https:/…", which the root filter skipped.
  assert.deepEqual(linkedPaths('docs/X.md','[guide](https://example.com/docs/x), [mail](mailto:a@example.com), [code](../src/main.jsx), [plain](OPERATIONS.md?plain=1), [titled](ROADMAP.md "the roadmap")'),['src/main.jsx','docs/OPERATIONS.md','docs/ROADMAP.md']);
});
test('every repository path cited in the published docs exists',()=>{
  const missing=[];
  for(const doc of DOCS){
    const text=readFileSync(doc,'utf8');
    const cited=[...text.matchAll(/`([^`\s]+)`/g)].map(m=>m[1]);
    const linked=linkedPaths(doc,text);
    for(const path of [...cited,...linked]){
      if(!ROOTS.test(path)||/[*<>{}]/.test(path))continue;
      if(!existsSync(path))missing.push(`${doc}: ${path}`);
    }
  }
  assert.deepEqual(missing,[]);
});
test('docs/README.md lists every top-level doc',()=>{
  const index=readFileSync('docs/README.md','utf8');
  for(const f of readdirSync('docs').filter(f=>f.endsWith('.md')&&f!=='README.md'))
    assert.match(index,new RegExp(`\\]\\(${f.replaceAll('.','\\.')}[)#]`),`docs/README.md should list ${f}`);
});

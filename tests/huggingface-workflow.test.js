import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync,readFileSync } from 'node:fs';
import { parse } from 'yaml';
const text=readFileSync('.forgejo/workflows/huggingface.yml','utf8').replace(/\r\n/g,'\n');
const [head,body]=text.split('\n    steps:\n');
const steps=body.split(/\n(?=      - )/);
test('the Hugging Face token reaches only the settings check and the two uploads',()=>{
  assert.doesNotMatch(head,/HF_TOKEN/,'no job-level token: npm ci, the tests and the build never see it');
  const withToken=steps.filter(s=>s.includes('secrets.HF_TOKEN'));
  assert.equal(withToken.length,3);
  for(const s of withToken)assert.match(s,/test -n "\$HF_TOKEN"|hf upload/);
});
test('dependency changes trigger a sync, the uploader is pinned and stale files are removed',()=>{
  assert.match(head,/paths:.*'package\.json'.*'package-lock\.json'/);
  // --delete '*' is safe only because huggingface_hub 2.4.0 never deletes .gitattributes or a file being
  // uploaded (upload_folder in hf_api.py). Re-check that before changing the pinned version.
  assert.match(text,/pip install --quiet huggingface_hub==2\.4\.0\b/);
  for(const type of ['space','dataset'])assert.match(steps.find(s=>s.includes(`--repo-type ${type}`)),/ --delete '\*' /);
});
test('each upload refuses to run without the card that configures its repository',()=>{
  // Mirroring would otherwise delete the Space's configuration or the dataset card.
  // A failed check names the card in the log instead of failing silently.
  assert.match(steps.find(s=>s.includes('--repo-type space')),/grep -q '\^sdk: static' dist-demo\/README\.md \|\| \{ echo "[^"]*dist-demo\/README\.md[^"]*"; exit 1; \}/);
  assert.match(steps.find(s=>s.includes('--repo-type dataset')),/grep -q '\^license: cc-by-4\.0' hf\/dataset\/README\.md \|\| \{ echo "[^"]*hf\/dataset\/README\.md[^"]*"; exit 1; \}/);
});
test('the workflow stops before installing or building when the repository settings are missing',()=>{
  assert.match(steps[0],/Refuse to upload without the repository settings/);
  assert.match(steps[0],/test -n "\$HF_TOKEN" && test -n "\$HF_SPACE_REPO" && test -n "\$HF_DATASET_REPO"/);
});
test('a newer push cancels an older sync, so the newest commit is what ends up published',()=>{
  assert.match(head,/concurrency:\n  group: huggingface-sync\n  cancel-in-progress: true/);
});
// The text checks above never parse YAML, so a run line that is not valid YAML would slip past them.
test('every Forgejo workflow is valid YAML, and the parsed uploads keep their card checks',()=>{
  for(const f of readdirSync('.forgejo/workflows').filter(f=>/\.ya?ml$/.test(f)))
    assert.doesNotThrow(()=>parse(readFileSync(`.forgejo/workflows/${f}`,'utf8'),{prettyErrors:true}),f);
  const runs=Object.values(parse(text).jobs).flatMap(j=>j.steps).map(s=>s.run||'');
  assert.match(runs.find(r=>r.includes('--repo-type space')),/^grep -q '\^sdk: static' dist-demo\/README\.md \|\| \{[^}]*exit 1; \}\n\/tmp\/hf\/bin\/hf upload/);
  assert.match(runs.find(r=>r.includes('--repo-type dataset')),/^grep -q '\^license: cc-by-4\.0' hf\/dataset\/README\.md \|\| \{[^}]*exit 1; \}\n\/tmp\/hf\/bin\/hf upload/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAPACITY_HOUR_UTC } from '../worker/keepalive.js';

const config=JSON.parse(readFileSync('wrangler.jsonc','utf8'));
test('keepalive cron runs four times a day, every day',()=>{
  // Supabase pauses a free project on low activity, not only on none: three pings a week did not
  // prevent a pause on 2026-11-16. Its guide asks for a few database requests each day:
  // https://supabase.com/docs/guides/platform/free-project-pausing
  assert.deepEqual(config.triggers.crons,['17 4,10,16,22 * * *']);
});
test('one of the daily runs is the capacity run',()=>{
  const [,hours]=config.triggers.crons[0].split(' ');
  assert.ok(hours.split(',').map(Number).includes(CAPACITY_HOUR_UTC));
});
test('OPERATIONS names the same run times as the cron',()=>{
  const [minute,hours]=config.triggers.crons[0].split(' ');
  const times=hours.split(',').map(hour=>`${hour.padStart(2,'0')}:${minute}`);
  assert.equal(times.length,4);
  const operations=readFileSync('docs/OPERATIONS.md','utf8').replace(/\s+/g,' ');
  assert.ok(operations.includes(`${times.slice(0,-1).join(', ')} and ${times.at(-1)} UTC`),`OPERATIONS should list ${times.join(', ')}`);
  assert.ok(operations.includes(`its ${String(CAPACITY_HOUR_UTC).padStart(2,'0')}:${minute} UTC run`));
});
test('the Worker serves assets first and keeps run logs',()=>{
  assert.equal(config.main,'worker/index.js');
  assert.equal(config.assets.binding,'ASSETS');
  assert.equal(config.assets.not_found_handling,'single-page-application');
  assert.deepEqual(config.observability,{enabled:true});
});
test('the account and its workers.dev subdomain stay out of the configuration and off the internet',()=>{
  assert.equal(config.account_id,undefined,'the account comes from CLOUDFLARE_ACCOUNT_ID');
  assert.equal(config.workers_dev,false);
  assert.equal(config.preview_urls,false,'version preview URLs would also live on the account subdomain');
});

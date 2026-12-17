import test from 'node:test';
import assert from 'node:assert/strict';
import {execSync} from 'node:child_process';
import fs from 'node:fs';

test('built worker serves pages with security headers, clean URLs and a real 404', async () => {
  if (!fs.existsSync('dist/server/index.js')) execSync('node scripts/build.mjs');
  const {default: worker} = await import('../dist/server/index.js?' + Date.now());
  const env = {DB: null};
  const home = await worker.fetch(new Request('https://shop.test/'), env);
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-security-policy'), /script-src 'self'/);
  assert.equal(home.headers.get('x-frame-options'), 'DENY');
  const clean = await worker.fetch(new Request('https://shop.test/earrings'), env);
  assert.equal(clean.status, 200); assert.match(await clean.text(), /Earrings, <em>considered/);
  const missing = await worker.fetch(new Request('https://shop.test/not-a-page'), env);
  assert.equal(missing.status, 404); assert.match(await missing.text(), /slipped away/);
  const img = await worker.fetch(new Request('https://shop.test/assets/nv-petal.jpg'), env);
  assert.match(img.headers.get('cache-control'), /max-age=604800/);
  assert.equal((await worker.fetch(new Request('https://shop.test/sitemap.xml'), env)).headers.get('content-type'), 'application/xml; charset=utf-8');
});

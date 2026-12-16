// Cloudflare Pages build. Build command: node scripts/cloudflare-build.mjs · Output: public
// 1. Stage the checksum-verified Mirror Studio runtime (same as the Netlify build).
// 2. Drop the Netlify-only absolute-URL proxy from _redirects in the build workspace:
//    Pages cannot proxy to another host from _redirects; functions/api/[[path]].js does it.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

execFileSync(process.execPath, ['scripts/mirror-assets.mjs'], { stdio: 'inherit' });
const file = 'public/_redirects';
const kept = readFileSync(file, 'utf8')
  .split('\n')
  .filter((line) => !/^\s*\/api\/\*\s+https?:\/\//.test(line));
writeFileSync(file, kept.join('\n'));
console.log('Cloudflare build ready: /api is served by functions/api/[[path]].js');

import {cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import './mirror-assets.mjs';
import './social.mjs';

const out = 'dist-pages';
rmSync(out, {recursive:true, force:true});
mkdirSync(out);
for (const file of readdirSync('public')) {
  if (file === '_redirects') continue; // Netlify external proxy lives in functions/api on Pages
  cpSync(join('public', file), join(out, file), {recursive:true});
}
writeFileSync(join(out, '_routes.json'), JSON.stringify({
  version:1, include:['/api/*'], exclude:[]
}));
const files = readdirSync(out,{recursive:true}).filter(file => statSync(join(out,file)).isFile());
for (const file of files) {
  if (statSync(join(out,file)).size > 25*1024*1024) throw Error('Oversized Pages file: '+file);
}
console.log('Cloudflare Pages output:', files.length, 'files');

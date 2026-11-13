import {readdirSync, readFileSync, mkdirSync, writeFileSync, cpSync, rmSync} from 'node:fs';
import path from 'node:path';
const assets = {};
function walk(dir) { for (const entry of readdirSync(dir, {withFileTypes:true})) { const full=path.join(dir,entry.name); if(entry.isDirectory()) walk(full); else assets['/'+path.relative('public',full).replaceAll('\\','/')]=readFileSync(full).toString('base64'); } }
walk('public');
const code = readFileSync('worker/api.js','utf8').replace("import { catalogue } from './catalogue.js';",readFileSync('worker/catalogue.js','utf8').replace('export const','const')).replace("import { pushConfig, checkSubscription, sendPush } from './push.js';",readFileSync('worker/push.js','utf8').replace(/^export /gm,''));
rmSync('dist',{recursive:true,force:true});mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});
writeFileSync('dist/server/index.js',`const ASSETS=${JSON.stringify(assets)};\n`+code);
cpSync('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Built Worker with '+Object.keys(assets).length+' embedded assets');

// Generate crawler-readable tags without changing product SEO, JSON-LD or page bodies.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { catalogue } from '../worker/catalogue.js';
import config from '../site.config.mjs';

const origin = new URL(config.siteUrl);
if (origin.protocol !== 'https:') throw Error('Social cards require HTTPS');
const title = 'NEVIQUE — Luxury You Can Try On';
const description = 'Discover premium jewellery and experience our virtual Mirror Studio before you buy.';
const absolute = path => new URL(path, origin).href;
const escape = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const version = 'v1'; // Publish new filenames when changing art. Keep earlier URLs usable.

function metadata(path, key, label, type = 'website') {
  const v2 = 'assets/social/' + key + '-v2.jpg';
  const relative = existsSync('public/' + v2) ? v2 : 'assets/social/' + key + '-' + version + '.jpg';
  if (!existsSync('public/' + relative)) throw Error('Missing preview: ' + relative);
  const image = absolute(relative);
  const alt = label + " — NEVIQUE. Don't imagine it. Wear it.";
  const fields = {
    'og:site_name': config.brand, 'og:locale': config.locale, 'og:type': type,
    'og:url': absolute(path), 'og:title': title, 'og:description': description,
    'og:image': image, 'og:image:secure_url': image, 'og:image:type': 'image/jpeg',
    'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': alt,
    'twitter:card': 'summary_large_image', 'twitter:title': title,
    'twitter:description': description, 'twitter:image': image, 'twitter:image:alt': alt,
  };
  return Object.entries(fields).map(([name, value]) =>
    '<meta ' + (name.startsWith('og:') ? 'property' : 'name') + '="' + name + '" content="' + escape(value) + '">'
  ).join('');
}
function patch(file,tags) {
  const path = 'public/' + file;
  const html = readFileSync(path,'utf8');
  if (!html.includes('</head>')) throw Error('Missing head: ' + file);
  const next = html.replace(/<head>[\s\S]*?<\/head>/, head =>
    head.replace(/<meta (?:name|property)="(?:og|twitter):[^"]+"[^>]*>/g,'')
      .replace('</head>', () => tags + '</head>'));
  if (next !== html) writeFileSync(path,next);
}
patch('index.html',metadata('/','home','Doorknocker Drops on burgundy silk'));
for (const product of catalogue) {
  const file = product.slug + '.html';
  const key = ['v2', version].some(v => existsSync('public/assets/social/' + product.slug + '-' + v + '.jpg')) ? product.slug : 'home';
  patch(file,metadata(file,key,key === 'home' ? 'Nevique jewellery' : product.name,'product'));
}

// A fragment is never sent to a crawler. Give the Studio a real document.
const studio = 'mirror-studio.html';
const tags = metadata(studio,'mirror-studio','Mirror Studio with Petal Bloom Studs');
writeFileSync('public/' + studio, `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${description}">
<link rel="canonical" href="${absolute(studio)}">${tags}
<script src="mirror/share.js" defer></script></head>
<body><h1>NEVIQUE Mirror Studio</h1><a href="doorknocker-drops.html?mirror=2#tryon">Open NEVIQUE Mirror Studio</a></body></html>\n`);

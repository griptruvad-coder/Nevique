import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {catalogue} from '../worker/catalogue.js';

import config from '../site.config.mjs';
const pages = fs.readdirSync('public').filter(f => f.endsWith('.html'));
const read = f => fs.readFileSync('public/' + f, 'utf8');
const ld = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));

test('every page has a unique title, a description and exactly one h1', () => {
  const titles = new Set();
  for (const f of pages) {
    const html = read(f);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title, f + ' missing title'); assert.ok(!titles.has(title), 'duplicate title ' + title); titles.add(title);
    assert.match(html, /<meta name="description" content="[^"]{30,}"/, f + ' missing description');
    if (!['account.html', 'checkout.html', 'signin.html', 'admin.html', '404.html'].includes(f)) assert.match(html, /<link rel="canonical" href="https:\/\//, f + ' missing canonical');
    if (f !== 'index.html') assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, f + ' should have one h1');
  }
});

test('product pages are pre-rendered with Product and Breadcrumb structured data', () => {
  for (const p of catalogue) {
    const html = read(p.slug + '.html');
    assert.ok(html.includes(`<h1>${p.name}</h1>`), p.slug + ' h1 not pre-rendered');
    const data = ld(html);
    const product = data.find(d => d['@type'] === 'Product');
    assert.equal(product.offers.price, (p.price / 100).toFixed(2));
    assert.equal(product.offers.priceCurrency, 'INR');
    assert.equal(product.sku, p.sku);
    assert.ok(data.some(d => d['@type'] === 'BreadcrumbList'));
    assert.match(html, /<meta property="og:type" content="product">/);
  }
});

test('home has Organization, WebSite search and FAQ schema; categories have ItemList', () => {
  const types = ld(read('index.html')).map(d => d['@type']);
  for (const t of ['Organization', 'WebSite', 'FAQPage']) assert.ok(types.includes(t), t);
  for (const f of ['earrings.html', 'necklaces.html', 'rings.html', 'bracelets.html']) assert.ok(ld(read(f)).some(d => d['@type'] === 'ItemList'), f);
});

test('sitemap lists every indexable page and robots points to it', () => {
  const sitemap = read('sitemap.xml');
  for (const p of catalogue) assert.ok(sitemap.includes(`${config.siteUrl}/${p.slug}.html`));
  for (const f of ['account.html', 'checkout.html', 'signin.html', 'admin.html']) assert.ok(!sitemap.includes('/' + f), f + ' should not be in sitemap');
  assert.match(read('robots.txt'), new RegExp('Sitemap: ' + config.siteUrl.replace(/[.]/g, '\\.') + '/sitemap.xml'));
});

test('no inline event handlers or inline scripts (CSP script-src self)', () => {
  for (const f of pages) {
    const html = read(f);
    assert.ok(!/\son[a-z]+="/i.test(html), f + ' has inline handler');
    assert.ok(!/<script>(?!\s*$)/.test(html), f + ' has inline script');
  }
});

test('virtual try-on is wired only into earring and necklace pages, with camera allowed for this site only', async () => {
  const {catalogue} = await import('../worker/catalogue.js');
  const {readFileSync, existsSync} = await import('node:fs');
  const tryOn = readFileSync('public/tryon.js', 'utf8');
  for (const p of catalogue) {
    const html = readFileSync(`public/${p.slug}.html`, 'utf8');
    const expected = ['Earrings', 'Necklaces'].includes(p.category);
    assert.equal(html.includes('<script src="tryon.js" defer></script>'), expected, p.slug);
    assert.equal(tryOn.includes(`'${p.slug}':`), expected, `${p.slug} try-on config`);
  }
  for (const f of ['public/_headers', 'worker/api.js']) {
    const s = readFileSync(f, 'utf8');
    assert.match(s, /camera=\(self\)/, f);
    // Self-hosted code (face tracking included); the only third-party scripts allowed are GA4 and the Meta Pixel.
    assert.match(s, /script-src 'self' https:\/\/www\.googletagmanager\.com https:\/\/connect\.facebook\.net;/, f);
    assert.match(s, /connect-src 'self'[^;]*;/, f);
    assert.doesNotMatch(s, /unsafe-inline'?[^;]*script|script-src[^;]*unsafe/, f);
  }
  for (const f of ['face-api.js', 'models/tiny_face_detector_model.bin', 'models/tiny_face_detector_model-weights_manifest.json', 'models/face_landmark_68_model.bin', 'models/face_landmark_68_model-weights_manifest.json']) assert.ok(existsSync('public/vendor/' + f), f);
});

test('launch audit: no pre-launch wording, one returns and shipping claim, no gmail address', () => {
  const sources = [...pages.map(f => ['public/' + f, read(f)]), ...fs.readdirSync('public').filter(f => f.endsWith('.js')).map(f => ['public/' + f, read(f)]), ['worker/api.js', fs.readFileSync('worker/api.js', 'utf8')]];
  for (const [file, text] of sources) {
    assert.doesNotMatch(text, /test orders?|Preview collection|Planned for launch|Illustrative imagery|concept storefront|7-day returns|easy returns|Complimentary shipping/i, file);
    assert.doesNotMatch(text, /@gmail\.com/i, file);
  }
  const home = read('index.html');
  assert.match(home, /7-day exchange/);
  for (const f of ['index.html', 'shipping.html']) assert.ok(read(f).includes('Free shipping on prepaid orders') || read(f).includes('Shipping is free on every prepaid order'), f);
  assert.ok(read('data.js').includes('const FREE_SHIPPING_THRESHOLD'));
  assert.ok(read('data.js').includes(`const CONTACT_EMAIL`));
});

test('every product page states the material, the not-solid-gold note and Product JSON-LD with material', () => {
  for (const p of catalogue) {
    const html = read(p.slug + '.html');
    assert.match(html, /<th scope="row">Material<\/th><td>Brass base, anti-tarnish gold-tone finish<\/td>/, p.slug);
    assert.match(html, /not solid gold/, p.slug);
    if (!config.nickelFree) assert.doesNotMatch(html, /Nickel-free/i, p.slug);
    const product = ld(html).find(x => x['@type'] === 'Product');
    assert.equal(product.material, 'Brass base, anti-tarnish gold-tone finish');
    assert.equal(product.offers.priceCurrency, 'INR'); assert.equal(product.brand.name, 'NEVIQUE'); assert.ok(product.sku && product.image.length && product.offers.availability);
  }
});

test('content images have alt text and pages carry no executable inline script', () => {
  for (const f of pages) {
    const html = read(f);
    for (const img of html.match(/<img\b[^>]*>/g) || []) assert.match(img, /\balt=/, f + ': ' + img.slice(0, 80));
    for (const tag of html.match(/<script\b[^>]*>/g) || []) assert.ok(/\bsrc=|type="application\/ld\+json"/.test(tag), f + ': ' + tag);
  }
  const home = read('index.html');
  // Only the film poster (inside an aria-hidden block) is decorative; every other homepage image needs a description.
  assert.equal((home.match(/<img\b(?![^>]*film-poster)[^>]*alt=""/g) || []).length, 0, 'homepage images need descriptive alt text');
});

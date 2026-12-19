// First-time shopper review (Dec 2026): guard the fixes against regressions.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalogue} from '../worker/catalogue.js';

const read = f => readFileSync('public/' + f, 'utf8');

test('collection count is never hard-coded; it starts as a loading state', () => {
  const html = read('collection.html');
  assert.doesNotMatch(html, /\b\d+ PIECES\b|>\d+ pieces</i);
  assert.match(html, /data-live-count[^>]*>Loading pieces…</);
  assert.match(html, /id="products" aria-busy="true"/);
});

test('no weight claim without a verified weight', () => {
  for (const f of ['app.js', 'index.html', ...catalogue.map(p => p.slug + '.html')]) assert.doesNotMatch(read(f), /lightweight|light enough/i, f);
});

test('fit facts shown only from the catalogue, never invented', () => {
  const app = read('app.js');
  assert.match(app, /const fit = p\.fit \|\| \{\}/);
  for (const p of catalogue) if (p.fit) for (const v of Object.values(p.fit)) assert.equal(typeof v, 'string', p.slug);
});

test('checkout says "Request order" and that nothing is charged now', () => {
  const html = read('checkout.html'), app = read('app.js');
  assert.match(html, />Request order</);
  assert.doesNotMatch(html + app, /Place (COD )?order/);
  assert.match(app, /nothing is charged now/);
  assert.match(app, /Sign in to continue/);
});

test('exchange summary sits next to Buy now and links to the policy', () => {
  assert.match(read('app.js'), /id="buyNow">Buy now<\/button><\/form>\s*<div class="purchase-info"[^]*7-day exchange; no change-of-mind refund\. <a href="refund\.html">/);
});

test('welcome offer is placed in the page flow, not over the header', () => {
  const js = read('offer.js'), css = read('style.css');
  assert.doesNotMatch(js, /document\.body\.append\((bar|chip)\)/);
  assert.match(css, /\.offer-bar\{position:relative;top:auto/);
});

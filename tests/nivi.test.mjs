// Nivi stylist: the rules engine (public/nivi-stylist.js) against the real catalogue.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {reply, createSession, parseBudget, detectLang} from '../public/nivi-stylist.js';

const facets = JSON.parse(fs.readFileSync('public/catalogue.json', 'utf8'));
const catalog = facets.pieces.map(p => ({...p, inStock: true}));
const policy = {material: 'Stainless steel, anti-tarnish polished finish', materialNote: 'not precious metal', hypoallergenic: true,
  shippingLong: 'Shipping is free on every prepaid order across India.', dispatchNote: 'Orders are dispatched in 1–2 business days and usually arrive 3–5 business days later.', exchangeShort: '7-day exchange', whatsapp: '919958177554'};
const byId = id => catalog.find(p => p.id === id);
const picksOf = r => (r.messages.find(m => m.type === 'picks') || {items: []}).items.map(i => ({...byId(i.id), reason: i.reason}));
const texts = r => r.messages.filter(m => m.type === 'text').map(m => m.text).join(' ');
const chat = (lines, cat = catalog) => { let s = createSession(); const out = []; for (const l of lines) { const r = reply(s, typeof l === 'string' ? {text: l} : l, cat, policy); s = r.state; out.push(r); } return out; };

test('(1) "Black saree, subtle earrings, under ₹1,500" recommends straight away, in budget, in stock', () => {
  const [r] = chat(['Black saree, subtle earrings, under ₹1,500']);
  const picks = picksOf(r);
  assert.ok(picks.length >= 1 && picks.length <= 3, 'one to three picks');
  for (const p of picks) {
    assert.equal(p.category, 'Earrings'); assert.ok(p.price <= 150000, p.name); assert.ok(p.inStock);
    assert.ok(p.reason && p.reason.length > 20, 'each pick has a specific reason');
  }
  assert.ok(picks.filter(p => p.look === 'subtle').length >= 2, 'mostly subtle pieces');
  assert.doesNotMatch(texts(r), /\?/, 'no question asked when the request is complete');
});

test('(2) changing the budget updates the picks without re-asking', () => {
  const [, r] = chat(['Black saree, subtle earrings, under ₹1,500', 'under ₹1,000 instead']);
  const picks = picksOf(r);
  assert.ok(picks.length >= 1);
  assert.ok(picks.every(p => p.price <= 100000 && p.category === 'Earrings'), 'new budget applied, category kept');
  assert.match(texts(r), /₹1,000/);
  assert.equal(r.state.look, 'subtle'); assert.deepEqual(r.state.colours, ['black']);
  assert.doesNotMatch(texts(r), /what are you wearing/i);
});

test('follow-ups refine the same chat: "something more subtle", "more options"', () => {
  const [a, b, c] = chat(['green lehenga for a wedding, under ₹1,800', 'something more subtle', 'more options']);
  assert.equal(b.state.look, 'subtle'); assert.deepEqual(b.state.colours, ['green']); assert.equal(b.state.occasion, 'wedding');
  assert.ok(picksOf(b).some(p => p.look === 'subtle'));
  const seen = new Set(picksOf(b).map(p => p.id));
  assert.ok(picksOf(c).every(p => !seen.has(p.id)), '"more options" shows new pieces');
  void a;
});

test('(3) weight and size are never guessed', () => {
  for (const q of ['how much does the Blossom Vine weigh?', 'what is the length of the chandelier?', 'kitna wajan hai?', 'इसका वज़न कितना है?']) {
    const [r] = chat([q]);
    const t = texts(r);
    assert.doesNotMatch(t, /\d+(\.\d+)?\s*(g|gm|grams?|mm|cm)\b/i, q);
    assert.match(t, /not listed|won't guess|listed nahi|andaaza nahi|लिस्टेड नहीं|अंदाज़ा नहीं/, q);
    assert.equal(picksOf(r).length, 0);
  }
});

test('(4) a budget nothing fits is handled honestly, never by going over it', () => {
  const [r] = chat(['subtle earrings under ₹800']);
  assert.equal(picksOf(r).length, 0, 'no picks over budget');
  const t = texts(r);
  assert.match(t, /Nothing in stock under ₹800/);
  assert.match(t, /closest is .* at ₹/i);
  assert.match(t, /budget or the style/);
  assert.ok(r.chips.some(c => /₹999/.test(c.label)), 'offers to flex the budget');
});

test('only in-stock pieces are recommended and the live price is what is shown', () => {
  const cat = catalog.map(p => p.id === 23 ? {...p, inStock: false} : p.id === 16 ? {...p, price: 89900} : p);
  const [r] = chat(['Black saree, subtle earrings, under ₹1,500'], cat);
  const ids = (r.messages.find(m => m.type === 'picks')).items.map(i => i.id);
  assert.ok(!ids.includes(23), 'out-of-stock Blossom Vine is skipped');
  assert.ok(ids.includes(16));
});

test('replies in the shopper\'s language', () => {
  assert.equal(detectLang('mujhe shaadi ke liye earrings chahiye'), 'hl');
  assert.equal(detectLang('मुझे ईयररिंग्स चाहिए'), 'hi');
  assert.equal(detectLang('Black saree, subtle earrings'), 'en');
  const [hl] = chat(['mujhe shaadi ke liye green lehenga pe earrings chahiye, 1500 tak']);
  assert.match(texts(hl), /ke liye mere picks/); assert.ok(picksOf(hl).every(p => p.price <= 150000));
  const [hi] = chat(['मुझे ऑफिस के लिए हल्के ईयररिंग्स चाहिए, ₹1200 तक']);
  assert.match(texts(hi), /सुझाव/); assert.ok(picksOf(hi).every(p => p.price <= 120000 && p.category === 'Earrings'));
});

test('gift flow asks for the budget once, then recommends', () => {
  const [a, b, c] = chat([{action: 'start', value: 'gift'}, 'for my mom', 'under 1500']);
  assert.match(texts(a), /budget/i);
  assert.ok(picksOf(b).length >= 1, 'recommends even without a budget once asked');
  assert.doesNotMatch(texts(b), /budget should I/);
  assert.ok(picksOf(c).every(p => p.price <= 150000));
});

test('comparison explains the trade-off with the right price difference', () => {
  const [r] = chat(['compare Blossom Vine and Doorknocker']);
  const cmp = r.messages.find(m => m.type === 'compare');
  assert.ok(cmp); assert.deepEqual([cmp.a, cmp.b].sort(), [15, 23]);
  assert.match(cmp.text, /Blossom Vine Drops costs ₹400 less/);
  assert.match(cmp.text, /quieter|statement/);
  const [picked] = chat([{action: 'compare-pick', value: '13'}]);
  assert.match(texts(picked), /second/);
});

test('policy answers use only the published policy text', () => {
  const [r] = chat(['when will it arrive? is it hypoallergenic?']);
  const t = texts(r);
  assert.match(t, /1–2 business days/); assert.match(t, /can't promise a specific date/);
  assert.match(t, /listed as hypoallergenic/);
  const [noHypo] = (() => { let s = createSession(); return [reply(s, {text: 'is it hypoallergenic?'}, catalog, {...policy, hypoallergenic: false})]; })();
  assert.doesNotMatch(texts(noHypo), /hypoallergenic/i, 'no skin claim unless the shop publishes it');
});

test('budget phrases', () => {
  assert.deepEqual(parseBudget('under ₹1,500'), {max: 150000});
  assert.deepEqual(parseBudget('1500 tak'), {max: 150000});
  assert.deepEqual(parseBudget('₹1-2k'), {min: 100000, max: 200000});
  assert.deepEqual(parseBudget('1500 से कम'), {max: 150000});
  assert.equal(parseBudget('dispatch in 1-2 days'), null);
});

test('(5) every piece has a product page, and Try It On only where tryon.js has a real cut-out', () => {
  const tryon = fs.readFileSync('public/tryon.js', 'utf8');
  for (const p of facets.pieces) {
    assert.ok(fs.existsSync(`public/${p.slug}.html`), p.slug);
    const line = tryon.split('\n').find(l => l.includes(`'${p.slug}':`)) || '';
    assert.equal(p.tryOn, /\bart: 'assets\/tryon\//.test(line), p.slug);
    if (p.tryOn) assert.ok(fs.existsSync('public/' + line.match(/art: '([^']+)'/)[1]), p.slug + ' cut-out exists');
  }
  assert.equal(facets.pieces.find(p => p.slug === 'filigree-bloom-drops').tryOn, true);
  assert.deepEqual(facets.chapters.map(c => c.name), ['Earrings', 'Necklaces'], 'no empty chapters');
});

test('Nivi analytics carry only an event name and a SKU', () => {
  const nivi = fs.readFileSync('public/nivi.js', 'utf8');
  const calls = [...nivi.matchAll(/track\(([^)]*)\)/g)].map(m => m[1]).filter(a => !a.startsWith('event'));
  assert.ok(calls.length >= 2);
  for (const a of calls) assert.match(a, /^(a\.dataset\.ev, a\.dataset\.sku|'nivi_add_to_bag', p\.sku)$/);
  assert.match(nivi, /detail: \{event, sku\}/);
  const an = fs.readFileSync('public/analytics.js', 'utf8');
  assert.match(an, /gtag\('event', detail\.event, \{item_id: detail\.sku\}\)/);
});

test('a stone asked for on the piece is not mistaken for the outfit colour', () => {
  const [r] = chat(['pearl statement earrings for a wedding, under ₹1,800']);
  assert.ok(picksOf(r).slice(0, 2).every(p => p.tones.includes('pearl')), 'pearl pieces first');
  const [g] = chat(['green earrings for my black saree']);
  assert.equal(picksOf(g)[0].id, 20, 'Emerald Heart Drops first'); assert.deepEqual(g.state.colours, ['black']);
  const [plain] = chat(['plain gold studs for office']);
  assert.ok(picksOf(plain).every(p => p.tones.length === 0 && p.form === 'stud'));
});

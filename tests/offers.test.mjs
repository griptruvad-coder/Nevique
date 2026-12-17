import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import worker from '../worker/api.js';
import {adapter} from '../scripts/sqlite-adapter.mjs';

const SHIP = {name: 'Meera Kapoor', phone: '9876543210', email: 'meera@example.com', line1: '21 Prithviraj Road', city: 'New Delhi', state: 'Delhi', pincode: '110011'};
function setup(extraEnv = {}) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(fs.readFileSync('drizzle/0000_store.sql', 'utf8').replaceAll('--> statement-breakpoint', ''));
  const env = {DB: adapter(sql), PLATFORM_IDENTITY: false, ADMIN_EMAILS: 'owner@nevique.test', ...extraEnv};
  let n = 0;
  const call = async (path, body, cookie) => {
    const res = await worker.fetch(new Request('https://shop.test/api/' + path, {method: body === undefined ? 'GET' : 'POST', headers: {'Origin': 'https://shop.test', 'Content-Type': 'application/json', 'X-Forwarded-For': '10.2.0.' + (++n % 250), ...(cookie ? {Cookie: cookie} : {})}, ...(body !== undefined ? {body: JSON.stringify(body)} : {})}), env);
    const set = res.headers.get('set-cookie');
    return {status: res.status, data: await res.json(), cookie: set ? set.split(';')[0] : null};
  };
  const user = async (email, name = 'Meera Kapoor') => (await call('auth/signup', {name, email, password: 'golden-hour-26'})).cookie;
  return {call, user, sql};
}

test('public offer list exposes the popup coupon and hides private codes', async () => {
  const {call} = setup();
  const {data} = await call('coupons');
  const codes = data.coupons.map(c => c.code);
  assert.ok(codes.includes('WELCOME10'));
  assert.ok(!codes.includes('GOLDEN'), 'private legacy code must not be listed');
  assert.equal(data.coupons.find(c => c.popup).code, 'WELCOME10');
  assert.equal(data.signedIn, false);
  assert.equal(data.cod.fee, 4900);
});

test('claiming a coupon needs sign-in and is saved to the account', async () => {
  const {call, user} = setup();
  assert.equal((await call('coupons/claim', {code: 'WELCOME10'})).status, 401);
  const c = await user('claim@example.com');
  assert.equal((await call('coupons/claim', {code: 'NOPE99'}, c)).status, 404);
  assert.equal((await call('coupons/claim', {code: 'GOLDEN'}, c)).status, 404, 'private codes cannot be claimed from the popup');
  const ok = await call('coupons/claim', {code: 'welcome10'}, c);
  assert.equal(ok.status, 200);
  assert.equal(ok.data.coupons.find(x => x.code === 'WELCOME10').claimed, true);
});

test('percent coupon is capped, flat coupon needs a minimum, codes are case-insensitive', async () => {
  const {call, user} = setup();
  const c = await user('caps@example.com');
  await call('cart', {id: 16, qty: 10, size: 'One size'}, c); // 10 × ₹999 = ₹9,990
  const q = (await call('quote', {promo: ' welcome10 '}, c)).data;
  assert.equal(q.subtotal, 999000);
  assert.equal(q.discount, 50000, '10% would be ₹999 but WELCOME10 caps at ₹500');
  assert.equal(q.promo, 'WELCOME10');
  const flat = (await call('quote', {promo: 'NEVIQUE200'}, c)).data;
  assert.equal(flat.discount, 20000);
  await call('cart', {id: 16, qty: 1, size: 'One size'}, c); // ₹999
  const short = await call('quote', {promo: 'NEVIQUE200'}, c);
  assert.equal(short.status, 400); assert.equal(short.data.field, 'promo');
  assert.match(short.data.error, /Add ₹1,000 more/);
  const bad = await call('quote', {promo: 'FREE100'}, c);
  assert.equal(bad.status, 400); assert.equal(bad.data.field, 'promo');
});

test('cash on delivery adds the fee, is stored with the order and respects the limit', async () => {
  const {call, user} = setup();
  const c = await user('cod@example.com');
  await call('cart', {id: 16, qty: 1, size: 'One size'}, c);
  const q = (await call('quote', {payment: 'cod'}, c)).data;
  assert.equal(q.codFee, 4900); assert.equal(q.total, 99900 + 4900); assert.equal(q.cod.available, true);
  const order = await call('orders', {requestId: crypto.randomUUID(), shipping: SHIP, payment: 'cod', promo: 'WELCOME10', total: 1}, c);
  assert.equal(order.status, 201);
  assert.equal(order.data.order.total, 99900 - 9990 + 4900, 'server price: subtotal − coupon + COD fee');
  assert.equal(order.data.order.payment_method, 'cod');
  const mine = (await call('orders', undefined, c)).data.orders[0];
  assert.equal(mine.payment_method, 'cod'); assert.equal(mine.cod_fee, 4900); assert.equal(mine.promo, 'WELCOME10');
  // Welcome code is now used, and the coupon list says so.
  await call('cart', {id: 16, qty: 1, size: 'One size'}, c);
  assert.equal((await call('quote', {promo: 'WELCOME10'}, c)).status, 400);
  assert.equal((await call('coupons', undefined, c)).data.coupons.find(x => x.code === 'WELCOME10').eligible, false);
  // Over the COD ceiling → pay online only.
  await call('cart', {id: 16, qty: 10, size: 'One size'}, c);
  const {call: call2, user: user2} = setup({COD_MAX_PAISE: '500000'});
  const c2 = await user2('big@example.com');
  await call2('cart', {id: 16, qty: 10, size: 'One size'}, c2);
  const big = await call2('quote', {payment: 'cod'}, c2);
  assert.equal(big.status, 400); assert.equal(big.data.field, 'payment');
  assert.equal((await call2('quote', {}, c2)).data.cod.available, false);
});

test('COD can be blocked by PIN prefix and limited to two open COD orders', async () => {
  const {call, user} = setup({COD_BLOCKED_PIN_PREFIXES: '79'});
  const c = await user('pins@example.com');
  await call('cart', {id: 16, qty: 1, size: 'One size'}, c);
  assert.equal((await call('quote', {payment: 'cod', pincode: '791001'}, c)).status, 400);
  assert.equal((await call('orders', {requestId: crypto.randomUUID(), shipping: {...SHIP, pincode: '791001'}, payment: 'cod'}, c)).status, 400);
  for (let i = 0; i < 2; i++) {
    await call('cart', {id: 16, qty: 1, size: 'One size'}, c);
    assert.equal((await call('orders', {requestId: crypto.randomUUID(), shipping: SHIP, payment: 'cod'}, c)).status, 201);
  }
  await call('cart', {id: 16, qty: 1, size: 'One size'}, c);
  const third = await call('quote', {payment: 'cod'}, c);
  assert.equal(third.status, 400); assert.match(third.data.error, /awaiting confirmation/);
  assert.equal((await call('orders', {requestId: crypto.randomUUID(), shipping: SHIP, payment: 'prepaid'}, c)).status, 201, 'pay online still works');
});

test('admin can create, update and switch off coupons and mark payments', async () => {
  const {call, user} = setup();
  const owner = await user('owner@nevique.test', 'Owner');
  const shopper = await user('shop@example.com');
  const draft = {code: 'DIWALI15', title: 'Diwali 15% off', kind: 'percent', value: 15, minSubtotal: 100000, maxDiscount: 75000, perUserLimit: 1, popup: true};
  assert.equal((await call('admin/coupons', draft, shopper)).status, 403);
  assert.equal((await call('admin/coupons', {...draft, value: 95}, owner)).status, 400);
  assert.equal((await call('admin/coupons', draft, owner)).status, 200);
  const list = (await call('coupons')).data.coupons;
  assert.equal(list.filter(c => c.popup).length, 1, 'only one popup offer at a time');
  assert.equal(list.find(c => c.popup).code, 'DIWALI15');
  await call('cart', {id: 16, qty: 2, size: 'One size'}, shopper);
  assert.equal((await call('quote', {promo: 'DIWALI15'}, shopper)).data.discount, 29970);
  assert.equal((await call('admin/coupon-active', {code: 'DIWALI15', active: false}, owner)).status, 200);
  assert.equal((await call('quote', {promo: 'DIWALI15'}, shopper)).status, 400);
  const {data: {order}} = await call('orders', {requestId: crypto.randomUUID(), shipping: SHIP, payment: 'cod'}, shopper);
  assert.equal((await call('admin/payment-status', {id: order.id, status: 'paid'}, owner)).status, 200);
  const summary = (await call('admin/summary', undefined, owner)).data;
  assert.equal(summary.orders[0].payment_method, 'cod'); assert.equal(summary.orders[0].payment_status, 'paid');
  assert.ok(summary.coupons.some(c => c.code === 'DIWALI15' && c.active === 0));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import worker from '../worker/api.js';
import {adapter} from '../scripts/sqlite-adapter.mjs';

const SHIP = {name: 'Meera Kapoor', phone: '9876543210', email: 'meera@example.com', line1: '21 Prithviraj Road', line2: 'Near Khan Market', city: 'New Delhi', state: 'Delhi', pincode: '110011'};
function setup() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(fs.readFileSync('drizzle/0000_store.sql', 'utf8').replaceAll('--> statement-breakpoint', ''));
  const env = {DB: adapter(sql), PLATFORM_IDENTITY: false, ADMIN_EMAILS: 'owner@nevique.test'};
  let n = 0;
  const call = async (path, body, cookie) => {
    const res = await worker.fetch(new Request('https://shop.test/api/' + path, {method: body === undefined ? 'GET' : 'POST', headers: {'Origin': 'https://shop.test', 'Content-Type': 'application/json', 'X-Forwarded-For': '10.1.0.' + (++n % 250), ...(cookie ? {Cookie: cookie} : {})}, ...(body !== undefined ? {body: JSON.stringify(body)} : {})}), env);
    const set = res.headers.get('set-cookie');
    return {status: res.status, data: await res.json(), cookie: set ? set.split(';')[0] : null};
  };
  const user = async (email, name = 'Meera Kapoor') => (await call('auth/signup', {name, email, password: 'golden-hour-26'})).cookie;
  return {call, user, sql};
}

test('order request needs valid delivery details and stores them', async () => {
  const {call, user} = setup();
  const c = await user('meera@example.com');
  await call('cart', {id: 13, qty: 1, size: 'One size'}, c);
  for (const bad of [{...SHIP, pincode: '012345'}, {...SHIP, phone: '12345'}, {...SHIP, state: 'Atlantis'}, {...SHIP, line1: ''}]) {
    assert.equal((await call('orders', {requestId: crypto.randomUUID(), shipping: bad}, c)).status, 400);
  }
  const ok = await call('orders', {requestId: crypto.randomUUID(), shipping: SHIP, giftWrap: true, giftNote: 'Happy birthday, didi!'}, c);
  assert.equal(ok.status, 201);
  assert.equal(ok.data.order.status, 'requested');
  const mine = (await call('orders', undefined, c)).data.orders[0];
  assert.equal(mine.ship_city, 'New Delhi'); assert.equal(mine.gift_wrap, 1); assert.equal(mine.gift_note, 'Happy birthday, didi!');
  assert.equal((await call('state', undefined, c)).data.cart.length, 0);
});

test('only verified buyers can review, once per piece', async () => {
  const {call, user} = setup();
  const buyer = await user('buyer@example.com', 'Riya Malhotra');
  const stranger = await user('stranger@example.com');
  const review = {product: 13, rating: 5, title: 'Wear them daily', body: 'Light, polished and they go with everything I own.'};
  assert.equal((await call('reviews', review, buyer)).status, 403);
  await call('cart', {id: 13, qty: 1, size: 'One size'}, buyer);
  await call('orders', {requestId: crypto.randomUUID(), shipping: SHIP}, buyer);
  const before = (await call('reviews?product=13', undefined, buyer)).data;
  assert.equal(before.canReview, true); assert.equal(before.count, 0);
  assert.equal((await call('reviews', {...review, rating: 9}, buyer)).status, 400);
  assert.equal((await call('reviews', review, buyer)).status, 201);
  assert.equal((await call('reviews', review, buyer)).status, 409);
  assert.equal((await call('reviews', review, stranger)).status, 403);
  const after = (await call('reviews?product=13')).data;
  assert.equal(after.count, 1); assert.equal(after.average, 5); assert.equal(after.reviews[0].author, 'Riya M.');
  assert.equal(after.reason, 'signin');
  assert.equal((await call('reviews?product=13', undefined, buyer)).data.reason, 'reviewed');
});

test('newsletter needs consent and de-duplicates', async () => {
  const {call, sql} = setup();
  assert.equal((await call('newsletter', {email: 'a@b.co'})).status, 400);
  assert.equal((await call('newsletter', {email: 'nope', consent: true})).status, 400);
  assert.equal((await call('newsletter', {email: 'Fan@Example.com', consent: true})).status, 200);
  assert.equal((await call('newsletter', {email: 'fan@example.com', consent: true})).status, 200);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM subscribers').get().n, 1);
});

test('admin sees orders and subscribers and can update status; others cannot', async () => {
  const {call, user} = setup();
  const shopper = await user('shopper@example.com');
  const owner = await user('owner@nevique.test', 'Owner');
  await call('cart', {id: 16, qty: 2, size: 'One size'}, shopper);
  const {data: {order}} = await call('orders', {requestId: crypto.randomUUID(), shipping: SHIP}, shopper);
  await call('newsletter', {email: 'fan@example.com', consent: true});
  assert.equal((await call('admin/summary', undefined, shopper)).status, 403);
  assert.equal((await call('me', undefined, shopper)).data.user.admin, false);
  assert.equal((await call('me', undefined, owner)).data.user.admin, true);
  const summary = (await call('admin/summary', undefined, owner)).data;
  assert.equal(summary.orders.length, 1); assert.equal(summary.orders[0].phone, '9876543210'); assert.equal(summary.subscribers.length, 1);
  assert.equal((await call('admin/order-status', {id: order.id, status: 'teleported'}, owner)).status, 400);
  assert.equal((await call('admin/order-status', {id: order.id, status: 'shipped'}, shopper)).status, 403);
  assert.equal((await call('admin/order-status', {id: order.id, status: 'shipped'}, owner)).status, 200);
  assert.equal((await call('orders', undefined, shopper)).data.orders[0].status, 'shipped');
});

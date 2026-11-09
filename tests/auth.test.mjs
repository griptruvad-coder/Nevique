import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import worker from '../worker/api.js';
import {adapter} from '../scripts/sqlite-adapter.mjs';

function setup(extraEnv = {}) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(fs.readFileSync('drizzle/0000_store.sql', 'utf8').replaceAll('--> statement-breakpoint', ''));
  const env = {DB: adapter(sql), PLATFORM_IDENTITY: false, ...extraEnv};
  let ip = 0;
  return async (path, body, {cookie, origin = 'https://shop.test', headers = {}} = {}) => {
    const res = await worker.fetch(new Request('https://shop.test/api/' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {'Origin': origin, 'Content-Type': 'application/json', 'X-Forwarded-For': '10.0.0.' + (++ip % 250), ...(cookie ? {Cookie: cookie} : {}), ...headers},
      ...(body !== undefined ? {body: JSON.stringify(body)} : {})
    }), env);
    const set = res.headers.get('set-cookie');
    return {status: res.status, data: await res.json(), cookie: set ? set.split(';')[0] : null, setCookie: set};
  };
}

test('sign up, sign in, wrong password and sign out', async () => {
  const call = setup();
  const up = await call('auth/signup', {name: 'Asha', email: 'Asha@Example.com', password: 'gold-is-forever'});
  assert.equal(up.status, 200);
  assert.match(up.setCookie, /HttpOnly/); assert.match(up.setCookie, /SameSite=Lax/); assert.match(up.setCookie, /Secure/);
  assert.equal((await call('me', undefined, {cookie: up.cookie})).data.user.email, 'asha@example.com');
  assert.equal((await call('auth/signup', {name: 'Asha', email: 'asha@example.com', password: 'another-pass'})).status, 409);
  assert.equal((await call('auth/login', {email: 'asha@example.com', password: 'wrong-password'})).status, 401);
  const login = await call('auth/login', {email: 'ASHA@example.com', password: 'gold-is-forever'});
  assert.equal(login.status, 200);
  const out = await call('auth/logout', {}, {cookie: login.cookie});
  assert.match(out.setCookie, /Max-Age=0/);
  assert.equal((await call('me', undefined, {cookie: login.cookie})).data.user, null);
  assert.equal((await call('me', undefined, {cookie: up.cookie})).data.user.name, 'Asha');
});

test('validation and short passwords are rejected', async () => {
  const call = setup();
  assert.equal((await call('auth/signup', {name: 'A', email: 'not-an-email', password: 'longenough'})).status, 400);
  assert.equal((await call('auth/signup', {name: 'A', email: 'a@b.co', password: 'short'})).status, 400);
  assert.equal((await call('auth/signup', {name: '', email: 'a@b.co', password: 'longenough'})).status, 400);
});

test('each account has its own bag; spoofed platform headers are ignored', async () => {
  const call = setup();
  const a = (await call('auth/signup', {name: 'A', email: 'a@shop.test', password: 'password-a'})).cookie;
  const b = (await call('auth/signup', {name: 'B', email: 'b@shop.test', password: 'password-b'})).cookie;
  assert.equal((await call('cart', {id: 4, qty: 1, size: 'One size'}, {cookie: a})).status, 200);
  assert.equal((await call('state', undefined, {cookie: a})).data.cart.length, 1);
  assert.equal((await call('state', undefined, {cookie: b})).data.cart.length, 0);
  assert.equal((await call('state', undefined, {headers: {'oai-authenticated-user-id': 'anyone'}})).status, 401);
  assert.equal((await call('state')).status, 401);
});

test('cross-origin writes are blocked unless the front-end origin is allowed', async () => {
  const blocked = setup();
  assert.equal((await blocked('auth/login', {email: 'a@b.co', password: 'whatever1'}, {origin: 'https://nevique.netlify.app'})).status, 403);
  const allowed = setup({ALLOWED_ORIGINS: 'https://nevique.netlify.app/'});
  assert.equal((await allowed('auth/signup', {name: 'N', email: 'n@b.co', password: 'whatever1'}, {origin: 'https://nevique.netlify.app'})).status, 200);
  assert.equal((await allowed('auth/login', {email: 'n@b.co', password: 'whatever1'}, {origin: 'https://evil.test'})).status, 403);
});

test('login attempts are rate limited per client', async () => {
  const call = setup();
  let last;
  for (let i = 0; i < 12; i++) last = await call('auth/login', {email: 'x@y.co', password: 'wrongpass'}, {headers: {'X-Forwarded-For': '9.9.9.9'}});
  assert.equal(last.status, 429);
});

test('catalogue now has 12 pieces across all categories', async () => {
  const call = setup();
  const {products} = (await call('products')).data;
  assert.equal(products.length, 12);
  for (const c of ['Earrings', 'Necklaces', 'Rings', 'Bracelets']) assert.equal(products.filter(p => p.category === c).length, 3);
});

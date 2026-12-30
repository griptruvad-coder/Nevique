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
  assert.equal((await call('cart', {id: 13, qty: 1, size: 'One size'}, {cookie: a})).status, 200);
  assert.equal((await call('state', undefined, {cookie: a})).data.cart.length, 1);
  assert.equal((await call('state', undefined, {cookie: b})).data.cart.length, 0);
  assert.equal((await call('state', undefined, {headers: {'oai-authenticated-user-id': 'anyone'}})).status, 401);
  assert.equal((await call('state')).status, 401);
});

test('cross-origin writes are blocked unless the front-end origin is allowed', async () => {
  const blocked = setup();
  assert.equal((await blocked('auth/login', {email: 'a@b.co', password: 'whatever1'}, {origin: 'https://other-shop.netlify.app'})).status, 403);
  const allowed = setup({ALLOWED_ORIGINS: 'https://other-shop.netlify.app/'});
  assert.equal((await allowed('auth/signup', {name: 'N', email: 'n@b.co', password: 'whatever1'}, {origin: 'https://other-shop.netlify.app'})).status, 200);
  assert.equal((await allowed('auth/login', {email: 'n@b.co', password: 'whatever1'}, {origin: 'https://evil.test'})).status, 403);
});

test('login attempts are rate limited per client', async () => {
  const call = setup();
  let last;
  for (let i = 0; i < 12; i++) last = await call('auth/login', {email: 'x@y.co', password: 'wrongpass'}, {headers: {'X-Forwarded-For': '9.9.9.9'}});
  assert.equal(last.status, 429);
});

test('catalogue lists only NEVIQUE\'s own photographed pieces', async () => {
  const call = setup();
  const {products} = (await call('products')).data;
  assert.equal(products.length, 33);
  assert.equal(products.filter(p => p.category === 'Earrings').length, 17);
  assert.equal(products.filter(p => p.category === 'Necklaces').length, 16);
  assert.ok(products.every(p => p.id >= 12 && !/unsplash/.test(p.image)));
});

// ---- Sign in with Google ----
const GOOGLE = {GOOGLE_CLIENT_ID: 'cid.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'secret', ALLOWED_ORIGINS: 'https://nevique.netlify.app'};
const idToken = claims => 'x.' + Buffer.from(JSON.stringify({iss: 'https://accounts.google.com', aud: GOOGLE.GOOGLE_CLIENT_ID, exp: Math.floor(Date.now() / 1000) + 600, email_verified: true, ...claims})).toString('base64url') + '.sig';
function googleSetup() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(fs.readFileSync('drizzle/0000_store.sql', 'utf8').replaceAll('--> statement-breakpoint', ''));
  const env = {DB: adapter(sql), PLATFORM_IDENTITY: false, ...GOOGLE};
  const get = (path, headers = {}) => worker.fetch(new Request('https://shop.test/api/' + path, {headers}), env);
  const post = (path, body, cookie) => worker.fetch(new Request('https://shop.test/api/' + path, {method: 'POST', headers: {Origin: 'https://shop.test', 'Content-Type': 'application/json', ...(cookie ? {Cookie: cookie} : {})}, body: JSON.stringify(body)}), env);
  return {get, post, env};
}
async function googleLogin(g, claims, {query = '', referer} = {}) {
  const start = await g.get('auth/google/start' + query, referer ? {Referer: referer} : {});
  assert.equal(start.status, 302);
  const to = new URL(start.headers.get('location'));
  assert.equal(to.origin, 'https://accounts.google.com');
  const pending = start.headers.getSetCookie()[0].split(';')[0];
  const real = globalThis.fetch; let sent;
  globalThis.fetch = async (u, init) => { sent = init.body.toString(); return new Response(JSON.stringify({id_token: idToken(claims)})); };
  try {
    const cb = await g.get(`auth/google/callback?code=abc&state=${to.searchParams.get('state')}`, {Cookie: pending});
    return {cb, to, sent, session: (cb.headers.getSetCookie().find(c => c.startsWith('nv_session=')) || '').split(';')[0]};
  } finally { globalThis.fetch = real; }
}

test('Google sign-in creates an account, signs in and comes back to the same account', async () => {
  const g = googleSetup();
  assert.equal((await (await g.get('me')).json()).googleReady, true);
  const first = await googleLogin(g, {sub: 'g-1', email: 'Meera@Example.com', name: 'Meera Kapoor'}, {query: '?return_to=/checkout.html'});
  assert.equal(first.to.searchParams.get('redirect_uri'), 'https://shop.test/api/auth/google/callback');
  assert.match(first.sent, /client_secret=secret/);
  assert.equal(first.cb.headers.get('location'), '/checkout.html');
  const me = await (await g.get('me', {Cookie: first.session})).json();
  assert.equal(me.user.email, 'meera@example.com'); assert.equal(me.user.name, 'Meera Kapoor');
  const again = await googleLogin(g, {sub: 'g-1', email: 'meera@example.com', name: 'Meera Kapoor'});
  assert.equal((await (await g.get('me', {Cookie: again.session})).json()).user.id, me.user.id);
  const pw = await g.post('auth/login', {email: 'meera@example.com', password: 'anything-at-all'});
  assert.equal(pw.status, 401); assert.match((await pw.json()).error, /Google/);
});

test('Google sign-in uses the Netlify front-end as redirect URI and keeps offer codes', async () => {
  const g = googleSetup();
  const r = await googleLogin(g, {sub: 'g-2', email: 'a@example.com'}, {query: '?offer=golden&return_to=/checkout.html', referer: 'https://nevique.netlify.app/signin.html'});
  assert.equal(r.to.searchParams.get('redirect_uri'), 'https://nevique.netlify.app/api/auth/google/callback');
  assert.match(r.sent, /redirect_uri=https%3A%2F%2Fnevique.netlify.app/);
  assert.equal(r.cb.headers.get('location'), '/signin.html?offer=GOLDEN&return_to=%2Fcheckout.html');
  const evil = await googleLogin(g, {sub: 'g-3', email: 'b@example.com'}, {referer: 'https://evil.test/x', query: '?return_to=//evil.test'});
  assert.equal(evil.to.searchParams.get('redirect_uri'), 'https://shop.test/api/auth/google/callback');
  assert.equal(evil.cb.headers.get('location'), '/account.html');
});

test('Google sign-in takes over a squatted email account and rejects bad state or tokens', async () => {
  const g = googleSetup();
  const squat = await g.post('auth/signup', {name: 'Squatter', email: 'owner@example.com', password: 'squatter-pass'});
  const squatCookie = squat.headers.get('set-cookie').split(';')[0];
  const owner = await googleLogin(g, {sub: 'g-owner', email: 'owner@example.com'});
  assert.ok(owner.session);
  assert.equal((await (await g.get('me', {Cookie: squatCookie})).json()).user, null);
  assert.equal((await g.post('auth/login', {email: 'owner@example.com', password: 'squatter-pass'})).status, 401);
  const bad = await g.get('auth/google/callback?code=abc&state=' + 'a'.repeat(32));
  assert.equal(bad.headers.get('location'), '/signin.html?google=expired');
  assert.equal((await googleLogin(g, {sub: 'g-x', email: 'x@example.com', aud: 'someone-else'})).cb.headers.get('location'), '/signin.html?google=failed');
  assert.equal((await googleLogin(g, {sub: 'g-y', email: 'y@example.com', email_verified: false})).cb.headers.get('location'), '/signin.html?google=unverified');
  assert.equal((await g.get('auth/google/callback?error=access_denied')).headers.get('location'), '/signin.html?google=cancelled');
});

test('Google button is off until keys are set', async () => {
  const call = setup();
  assert.equal((await call('me')).data.googleReady, false);
});

test('same-origin check: shop domains, previews, Referer and Sec-Fetch-Site pass; other sites are refused', async () => {
  const sql = new DatabaseSync(':memory:');
  sql.exec(fs.readFileSync('drizzle/0000_store.sql', 'utf8').replaceAll('--> statement-breakpoint', ''));
  const env = {DB: adapter(sql), PLATFORM_IDENTITY: false};
  // Render sees its own URL; the browser's Origin is the shop domain that Netlify proxies from.
  const status = async (headers) => (await worker.fetch(new Request('https://nevique.onrender.com/api/auth/login', {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Forwarded-For': '10.1.' + Math.floor(Math.random() * 250) + '.' + Math.floor(Math.random() * 250), ...headers}, body: JSON.stringify({email: 'nobody@shop.test', password: 'whatever1'})}), env)).status;
  // 401 = passed the CSRF check and reached the login handler; 403 = refused by it.
  for (const origin of ['https://nevique.com', 'https://www.nevique.com', 'https://nevique.netlify.app', 'https://deploy-preview-12--nevique.netlify.app', 'https://main--nevique.netlify.app', 'https://NEVIQUE.com/'])
    assert.equal(await status({Origin: origin}), 401, origin);
  assert.equal(await status({Referer: 'https://nevique.com/twist-hoops'}), 401);
  assert.equal(await status({'Sec-Fetch-Site': 'same-origin'}), 401);
  for (const origin of ['https://evil.example', 'https://nevique.com.evil.example', 'https://evil--other.netlify.app', 'http://nevique.com', 'null'])
    assert.equal(await status({Origin: origin}), 403, origin);
  assert.equal(await status({Referer: 'https://evil.example/page'}), 403);
  assert.equal(await status({}), 403);
  assert.equal(await status({Origin: 'https://evil.example', Referer: 'https://nevique.com/'}), 403);
  assert.equal(await status({Origin: 'https://evil.example', 'Sec-Fetch-Site': 'cross-site'}), 403);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import nodeCrypto from 'node:crypto';
import worker from '../worker/api.js';
import {adapter} from '../scripts/sqlite-adapter.mjs';
import {generateVapidKeys, checkSubscription} from '../worker/push.js';

const VAPID = await generateVapidKeys();
const b64u = buf => Buffer.from(buf).toString('base64url');

function setup(extraEnv = {}) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(fs.readFileSync('drizzle/0000_store.sql', 'utf8').replaceAll('--> statement-breakpoint', ''));
  const env = {DB: adapter(sql), PLATFORM_IDENTITY: false, ADMIN_EMAILS: 'owner@nevique.test', ...extraEnv};
  let n = 0;
  const call = async (path, body, cookie) => {
    const res = await worker.fetch(new Request('https://shop.test/api/' + path, {method: body === undefined ? 'GET' : 'POST', headers: {'Origin': 'https://shop.test', 'Content-Type': 'application/json', 'X-Forwarded-For': '10.9.0.' + (++n % 250), ...(cookie ? {Cookie: cookie} : {})}, ...(body !== undefined ? {body: JSON.stringify(body)} : {})}), env);
    const set = res.headers.get('set-cookie');
    return {status: res.status, data: await res.json(), cookie: set ? set.split(';')[0] : null};
  };
  const user = async email => (await call('auth/signup', {name: 'Test Person', email, password: 'golden-hour-26'})).cookie;
  return {call, user, sql};
}
const withKeys = () => setup({VAPID_PUBLIC_KEY: VAPID.publicKey, VAPID_PRIVATE_KEY: VAPID.privateKey, VAPID_SUBJECT: 'mailto:owner@nevique.test'});

// A fake browser: its own P-256 key + auth secret, exactly like PushSubscription.toJSON().
function browser(endpoint = 'https://fcm.googleapis.com/fcm/send/abc123') {
  const ecdh = nodeCrypto.createECDH('prime256v1'); ecdh.generateKeys();
  const auth = nodeCrypto.randomBytes(16);
  return {ecdh, auth, sub: {endpoint, expirationTime: null, keys: {p256dh: b64u(ecdh.getPublicKey()), auth: b64u(auth)}}};
}
// RFC 8291 receiver side, written independently of worker/push.js so the test really checks the encryption.
function decrypt(body, b) {
  const salt = body.subarray(0, 16), idlen = body[20], asPublic = body.subarray(21, 21 + idlen), data = body.subarray(21 + idlen);
  const h = (k, m) => nodeCrypto.createHmac('sha256', k).update(m).digest();
  const ecdhSecret = b.ecdh.computeSecret(asPublic);
  const ikm = h(h(b.auth, ecdhSecret), Buffer.concat([Buffer.from('WebPush: info\0'), b.ecdh.getPublicKey(), asPublic, Buffer.from([1])]));
  const prk = h(salt, ikm);
  const cek = h(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16);
  const nonce = h(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12);
  const d = nodeCrypto.createDecipheriv('aes-128-gcm', cek, nonce);
  d.setAuthTag(data.subarray(-16));
  const plain = Buffer.concat([d.update(data.subarray(0, -16)), d.final()]);
  assert.equal(plain.at(-1), 2, 'last-record delimiter');
  return JSON.parse(plain.subarray(0, -1).toString());
}
function mockPush(status = 201) {
  const sent = [], real = globalThis.fetch;
  globalThis.fetch = async (url, init) => { sent.push({url: String(url), init}); return new Response(null, {status: typeof status === 'function' ? status(String(url)) : status}); };
  return {sent, restore: () => { globalThis.fetch = real; }};
}

test('push stays off (and the prompt hidden) until VAPID keys are configured', async () => {
  const {call} = setup();
  assert.deepEqual((await call('push/key')).data, {enabled: false, key: null});
  assert.equal((await call('push/subscribe', {subscription: browser().sub})).status, 503);
});

test('only real browser push services are accepted as endpoints', () => {
  const ok = browser().sub;
  assert.equal(checkSubscription(ok).endpoint, ok.endpoint);
  for (const endpoint of ['http://fcm.googleapis.com/x', 'https://evil.example/x', 'https://fcm.googleapis.com.evil.example/x', 'https://169.254.169.254/latest', 'https://fcm.googleapis.com:8443/x'])
    assert.throws(() => checkSubscription({...ok, endpoint}), /Unsupported push service|Invalid/);
  assert.throws(() => checkSubscription({...ok, keys: {p256dh: 'AAAA', auth: ok.keys.auth}}), /Invalid subscription keys/);
});

test('visitors subscribe without an account; re-subscribing updates instead of duplicating', async () => {
  const {call, sql} = withKeys();
  assert.equal((await call('push/key')).data.key, VAPID.publicKey);
  const b = browser();
  assert.equal((await call('push/subscribe', {subscription: b.sub, page: '/earrings'})).status, 200);
  assert.equal((await call('push/subscribe', {subscription: b.sub})).status, 200);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM push_subscriptions').get().n, 1);
  assert.equal((await call('push/subscribe', {subscription: {...b.sub, endpoint: 'https://evil.example/x'}})).status, 400);
  await call('push/unsubscribe', {endpoint: b.sub.endpoint});
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM push_subscriptions').get().n, 0);
});

test('admins send an encrypted, VAPID-signed notification; expired subscriptions are removed', async () => {
  const {call, user, sql} = withKeys();
  const a = browser('https://fcm.googleapis.com/fcm/send/alive'), gone = browser('https://updates.push.services.mozilla.com/wpush/v2/gone');
  await call('push/subscribe', {subscription: a.sub});
  await call('push/subscribe', {subscription: gone.sub});
  const msg = {title: 'The Rose Gold Edit', body: 'Six new pieces, first look for you.', url: '/collection'};

  const shopper = await user('shopper@example.com');
  assert.equal((await call('admin/push', msg, shopper)).status, 403);
  const owner = await user('owner@nevique.test');
  assert.equal((await call('admin/push', {...msg, url: 'https://evil.example'}, owner)).status, 400, 'links stay on this site');

  const mock = mockPush(url => url.includes('/gone') ? 410 : 201);
  let r;
  try { r = await call('admin/push', msg, owner); } finally { mock.restore(); }
  assert.equal(r.status, 200);
  assert.deepEqual([r.data.total, r.data.sent, r.data.removed, r.data.failed], [2, 1, 1, 0]);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM push_subscriptions').get().n, 1);
  assert.equal(r.data.push.campaigns[0].title, msg.title);

  const req = mock.sent.find(s => s.url === a.sub.endpoint);
  assert.equal(req.init.headers['Content-Encoding'], 'aes128gcm');
  const got = decrypt(Buffer.from(req.init.body), a);
  assert.equal(got.title, msg.title); assert.equal(got.body, msg.body); assert.equal(got.url, '/collection');

  // VAPID: JWT signed by our private key, audience = the push service origin, k = our public key.
  const [, t, k] = req.init.headers.Authorization.match(/^vapid t=([^,]+), k=(.+)$/);
  assert.equal(k, VAPID.publicKey);
  const [h, p, sig] = t.split('.');
  assert.equal(JSON.parse(Buffer.from(p, 'base64url')).aud, 'https://fcm.googleapis.com');
  const pub = Buffer.from(VAPID.publicKey, 'base64url');
  const key = nodeCrypto.createPublicKey({key: {kty: 'EC', crv: 'P-256', x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33))}, format: 'jwk'});
  assert.ok(nodeCrypto.verify('sha256', Buffer.from(h + '.' + p), {key, dsaEncoding: 'ieee-p1363'}, Buffer.from(sig, 'base64url')));
});

test('admin summary reports push status', async () => {
  const {call, user} = withKeys();
  await call('push/subscribe', {subscription: browser().sub});
  const owner = await user('owner@nevique.test');
  const {data} = await call('admin/summary', undefined, owner);
  assert.equal(data.push.enabled, true);
  assert.equal(data.push.subscribers, 1);
});

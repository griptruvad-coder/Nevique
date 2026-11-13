// Web Push without dependencies: VAPID (RFC 8292) + aes128gcm payload encryption (RFC 8291), WebCrypto only.
// Runs the same in Node 22+ and in Workers. Keys come from VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY (base64url),
// generated once with `node scripts/vapid-keys.mjs`. Never rotate them casually: every existing subscription is tied to the public key.
const te = new TextEncoder();
const b64u = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - String(s).length % 4) % 4)), c => c.charCodeAt(0));
const concat = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
async function hmac(key, data) { const k = await crypto.subtle.importKey('raw', key, {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, data)); }

// Only real browser push services. The server POSTs to the stored endpoint, so anything else would be an SSRF hole.
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^[a-z0-9-]+\.push\.services\.mozilla\.com$/, /^(web\.)?push\.apple\.com$/, /^[a-z0-9-]+\.push\.apple\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/, /^android\.googleapis\.com$/];

export function pushConfig(env = {}) {
  const pub = String(env.VAPID_PUBLIC_KEY || '').trim(), priv = String(env.VAPID_PRIVATE_KEY || '').trim();
  let ok = false;
  try { ok = unb64u(pub).length === 65 && unb64u(priv).length === 32; } catch {}
  return {enabled: ok, publicKey: ok ? pub : null, privateKey: ok ? priv : null, subject: String(env.VAPID_SUBJECT || 'mailto:hello@nevique.in')};
}

// Returns a clean {endpoint, p256dh, auth} or throws a message suitable for a 400.
export function checkSubscription(sub) {
  if (!sub || typeof sub !== 'object') throw new Error('Missing subscription');
  let url;
  try { url = new URL(String(sub.endpoint || '')); } catch { throw new Error('Invalid push endpoint'); }
  if (url.protocol !== 'https:' || url.port || url.username || !PUSH_HOSTS.some(r => r.test(url.hostname))) throw new Error('Unsupported push service');
  if (url.href.length > 800) throw new Error('Invalid push endpoint');
  const keys = sub.keys || {};
  let p256dh, auth;
  try { p256dh = unb64u(keys.p256dh); auth = unb64u(keys.auth); } catch { throw new Error('Invalid subscription keys'); }
  if (p256dh.length !== 65 || p256dh[0] !== 4 || auth.length !== 16) throw new Error('Invalid subscription keys');
  return {endpoint: url.href, p256dh: b64u(p256dh), auth: b64u(auth)};
}

async function vapidHeader(endpoint, cfg) {
  const pub = unb64u(cfg.publicKey);
  const key = await crypto.subtle.importKey('jwk', {kty: 'EC', crv: 'P-256', d: cfg.privateKey, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true}, {name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign']);
  const head = b64u(te.encode(JSON.stringify({typ: 'JWT', alg: 'ES256'})));
  const body = b64u(te.encode(JSON.stringify({aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: cfg.subject})));
  const sig = await crypto.subtle.sign({name: 'ECDSA', hash: 'SHA-256'}, key, te.encode(head + '.' + body));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${cfg.publicKey}`;
}

export async function encrypt(payload, sub) {
  const uaPublic = unb64u(sub.p256dh), authSecret = unb64u(sub.auth);
  const local = await crypto.subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const peer = await crypto.subtle.importKey('raw', uaPublic, {name: 'ECDH', namedCurve: 'P-256'}, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({name: 'ECDH', public: peer}, local.privateKey, 256));
  const ikm = await hmac(await hmac(authSecret, shared), concat(te.encode('WebPush: info\0'), uaPublic, asPublic, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, te.encode('Content-Encoding: aes128gcm\0\x01'))).slice(0, 16);
  const nonce = (await hmac(prk, te.encode('Content-Encoding: nonce\0\x01'))).slice(0, 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv: nonce}, aes, concat(te.encode(payload), new Uint8Array([2]))));
  const header = concat(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([asPublic.length]), asPublic); // record size 4096
  return concat(header, cipher);
}

// Sends one notification. Resolves to the push service's HTTP status (201 = queued; 404/410 = subscription is gone).
export async function sendPush(sub, data, env, {ttl = 86400, urgency = 'normal'} = {}) {
  const cfg = pushConfig(env);
  if (!cfg.enabled) throw new Error('Push is not configured');
  const payload = JSON.stringify(data);
  if (payload.length > 3000) throw new Error('Notification is too long');
  const res = await fetch(sub.endpoint, {method: 'POST', headers: {'Authorization': await vapidHeader(sub.endpoint, cfg), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', 'TTL': String(ttl), 'Urgency': urgency}, body: await encrypt(payload, sub)});
  return res.status;
}

export async function generateVapidKeys() {
  const k = await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, true, ['sign']);
  const jwk = await crypto.subtle.exportKey('jwk', k.privateKey);
  return {publicKey: b64u(concat(new Uint8Array([4]), unb64u(jwk.x), unb64u(jwk.y))), privateKey: jwk.d};
}

import { test } from 'node:test';
import assert from 'node:assert/strict';

test('Pages Function proxies /api to Render with method, body, query and forwarded headers', async () => {
  const { onRequest } = await import('../functions/api/[[path]].js');
  const seen = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => { seen.push({ url: String(url), init }); return new Response('ok', { status: 201 }); };
  try {
    const request = new Request('https://nevique.com/api/cart?x=1', {
      method: 'POST', body: '{"id":1}', headers: { cookie: 'sid=abc', origin: 'https://nevique.com', 'cf-connecting-ip': '1.2.3.4' },
    });
    const res = await onRequest({ request, env: {} });
    assert.equal(res.status, 201);
    assert.equal(seen[0].url, 'https://nevique.onrender.com/api/cart?x=1');
    assert.equal(seen[0].init.method, 'POST');
    assert.equal(seen[0].init.redirect, 'manual');
    assert.equal(seen[0].init.headers.get('cookie'), 'sid=abc');
    assert.equal(seen[0].init.headers.get('x-forwarded-host'), 'nevique.com');
    assert.equal(seen[0].init.headers.get('x-forwarded-proto'), 'https');
    assert.equal(seen[0].init.headers.get('x-forwarded-for'), '1.2.3.4');
    globalThis.fetch = async () => { throw new Error('down'); };
    assert.equal((await onRequest({ request: new Request('https://nevique.com/api/products'), env: {} })).status, 502);
  } finally { globalThis.fetch = real; }
});

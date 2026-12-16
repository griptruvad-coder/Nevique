// Cloudflare Pages Function: same-origin proxy for /api/* to the Render backend, so the
// shop's cookies, CSRF origin checks and API paths work exactly as they did behind
// Netlify's `/api/* https://nevique.onrender.com/api/:splat 200` rewrite.
const BACKEND = 'https://nevique.onrender.com';

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const target = new URL(url.pathname + url.search, env.BACKEND_ORIGIN || BACKEND);
  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.set('x-forwarded-host', url.host);
  headers.set('x-forwarded-proto', url.protocol.replace(':', ''));
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) headers.set('x-forwarded-for', ip);
  const init = { method: request.method, headers, redirect: 'manual' };
  if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body;
  try {
    return await fetch(target, init);
  } catch {
    return new Response(JSON.stringify({ error: 'The shop is waking up. Please try again in a moment.' }), {
      status: 502,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
    });
  }
}

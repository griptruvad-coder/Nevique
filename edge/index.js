// Cloudflare Worker for nevique.com: static files from public/ (served by the assets
// binding, which also applies _headers and _redirects), and /api/* proxied to Render.
// URLs are served exactly as written (product.html stays product.html, matching the
// canonical tags); an extensionless path like /twist-hoops falls back to twist-hoops.html.
import { onRequest } from '../functions/api/[[path]].js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return onRequest({ request, env, ctx });
    let res = await env.ASSETS.fetch(request);
    if (res.status !== 404 || !['GET', 'HEAD'].includes(request.method)) return res;
    const last = url.pathname.split('/').pop();
    if (!last || !last.includes('.')) {
      const html = new URL(url);
      // "/" and "/folder/" → index.html; "/twist-hoops" → twist-hoops.html
      html.pathname = last ? url.pathname + '.html' : url.pathname + 'index.html';
      res = await env.ASSETS.fetch(new Request(html, request));
      if (res.status !== 404) return res;
    }
    const page = await env.ASSETS.fetch(new Request(new URL('/404.html', url), request));
    return new Response(page.body, { status: 404, headers: page.headers });
  },
};

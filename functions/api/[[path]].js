// Pages-only equivalent of Netlify's /api/* rewrite. Keep the browser origin
// intact so Render can apply the same origin policy as the existing site.
export async function onRequest({request}) {
  const incoming = new URL(request.url);
  if (!incoming.pathname.startsWith('/api/')) return new Response(null, {status: 404});
  const target = new URL('https://nevique.onrender.com');
  target.pathname = incoming.pathname;
  target.search = incoming.search;
  const upstream = new Request(target.toString(), request);
  upstream.headers.delete('Host');
  // Leave redirects to the browser (including Google sign-in). Never cache
  // personalised API responses at the edge.
  const response = await fetch(upstream, {redirect: 'manual', cache: 'no-store'});
  const result = new Response(response.body, response);
  result.headers.set('Cache-Control', 'private, no-store');
  return result;
}

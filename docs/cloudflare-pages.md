# Hosting on Cloudflare (Workers, or Pages)

## Workers (in use)
`wrangler.jsonc` + `edge/index.js`: static files from `public/` through the assets binding (`_headers` and `_redirects` apply), `/api/*` proxied to Render, `.html` URLs served as written, `/slug` falls back to `/slug.html`, real 404 page.

| Setting | Value |
|---|---|
| Build command | `node scripts/cloudflare-build.mjs` |
| Deploy command | `npx wrangler deploy` |
| Build variable | `NODE_VERSION` = `22` |

Custom domain: Worker → Settings → Domains & Routes → add `nevique.com` and `www.nevique.com` (the domain's DNS must be on Cloudflare, same steps as below).

# Hosting on Cloudflare Pages (alternative)

Netlify stopped deploying (account credit limit). The storefront moves to Cloudflare Pages; the API stays on Render.

## What the repo provides
- `scripts/cloudflare-build.mjs`: stages the Mirror Studio runtime and removes Netlify's absolute-URL `/api` proxy line from `_redirects` in the build workspace.
- `functions/api/[[path]].js`: same-origin proxy for `/api/*` to `https://nevique.onrender.com` (override with env `BACKEND_ORIGIN`).
- `public/_headers`: used by Pages as-is (security headers, CSP, cache).
- `worker/api.js` accepts `https://nevique.pages.dev` and `https://<branch>.nevique.pages.dev` as trusted origins.

## Pages project settings
| Setting | Value |
|---|---|
| Production branch | `main` |
| Framework preset | None |
| Build command | `node scripts/cloudflare-build.mjs` |
| Build output directory | `public` |
| Root directory | (empty) |
| Environment variable | `NODE_VERSION` = `22` |

If the project name is not `nevique`, the pages.dev URL differs: add it to `ALLOWED_ORIGINS` on Render.

## Custom domain
An apex domain (nevique.com) on Pages needs the domain's DNS on Cloudflare:
1. Cloudflare dashboard → Add a domain → nevique.com → Free plan. Check every imported DNS record, especially MX/TXT for email (hello@nevique.com).
2. At the registrar, replace the nameservers with the two Cloudflare gives.
3. When the zone is Active: Pages project → Custom domains → add `nevique.com` and `www.nevique.com`.
4. Remove the old Netlify A record (75.2.60.5) once Pages is attached; Cloudflare creates the right records.

## Limits to know
- Static files: unlimited requests. Max 25 MiB per file (largest today: 9.6 MB WASM).
- Each `/api` call runs the Function: free plan 100,000 requests per day.

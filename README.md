# NEVIQUE — Full-stack edition

Jewellery storefront with 13 pages, expandable category navigation, persistent account data and a personal stylist.

## Run locally (Node 22.13+; Node 24 recommended)

No dependency installation required.

```sh
npm run build
npm run dev
```

Open http://localhost:4173. The local server uses a clearly labelled local preview identity and creates `.local/nevique.sqlite`. It does not implement production login. Never expose the local development server on the public internet.

```sh
npm test
```

## Architecture

- `public/`: HTML, CSS, browser logic, images. Static page shell with API-backed products/state.
- `worker/api.js`: Worker APIs, validation, request identity, server pricing, recommendations and optional AI explanation.
- `worker/catalogue.js`: sample catalogue seeds. Values are in integer paise. Seeds use INSERT OR IGNORE, so changes to existing products require an explicit data update.
- `drizzle/0000_store.sql`: schema-only migration for products, bags, wishlist, orders, stylist sessions and rate limits.
- `scripts/build.mjs`: embeds static assets into the Worker output under `dist/server/index.js`.
- `scripts/dev.mjs`: Node development server with SQLite, using the same Worker request handler.
- `tests/store.test.mjs`: budget correctness, authorization, CSRF, ownership isolation, server pricing, coupon eligibility, test-order idempotency and saved stylist history.

Hosted storage uses Cloudflare D1 as `DB`. Hosted identity comes from Sites' authenticated-user headers. Sign-in/out routes belong to the hosting platform. Production code never trusts a browser-provided account ID. The local demo identity is only set by the development server.

## APIs

GET /api/products — catalogue with category, finish, occasion, max and q filters
GET /api/me — identity and capability status
GET /api/state — current user's bag and wishlist
POST /api/cart — absolute quantity for a product/size, zero removes it
POST /api/wishlist — saved boolean for a product
POST /api/quote — server price and first-order GOLDEN validation
GET/POST /api/orders — read own orders / save an idempotent test order
POST /api/stylist — budget/occasion/finish/category recommendations
GET /api/stylist/history — own saved discoveries

Writes require same-origin requests and authenticated identity. No client-supplied price or total is used to place a test order. Orders snapshot current catalogue prices. GOLDEN applies only before the account's first saved test order. Test orders do not charge, ship or reserve inventory.

## Personal stylist

A functional deterministic catalogue matcher runs without an API key. It parses basic budget/finish/category/occasion preferences, checks availability, ranks pieces and builds combinations whose combined price stays within the budget. Natural-language parsing is intentionally limited and is not an LLM; structured inputs are available. It saves the most recent 20 sessions per account. Rate limited to 20 requests per user per minute.

Optional server-side generative explanations use OpenAI Chat Completions. Configure `OPENAI_API_KEY` and `AI_MODEL` as production secrets/environment values (never in public files). Without both, the interface explicitly reports catalogue mode / AI connection pending. Provider errors fall back to verified catalogue matches. AI receives customer preferences and matched products, not authentication headers or the rest of the account. Catalogue cards and combination totals always come from deterministic server selection.

For local testing, export these variables before `npm run dev`; `.env.example` documents names. The local script does not automatically load .env files.

## Navigation and commerce scope

All jewellery, gold-tone, crystal/stone, earrings, daily/office, festive, wedding guest, gifting, price and More sections lead to working filters/pages. Account includes saved test orders; wishlist and bag persist on the server. Four sample products are currently seeded; some narrow filters may have no results.

This is a full-stack **test store**, not a live merchant checkout. Payment gateway, customer email/password/OTP login, delivery, real stock operations, verified material claims, tax calculation, refunds and a merchant admin console are not configured. Hosted login currently uses ChatGPT. No real order or delivery can be purchased here. Connect the merchant's provider credentials and real catalogue/policies before commerce launch.

## Deployment

The connected Site uses `.openai/hosting.json`, Worker output and D1 migrations. The distributable ZIP omits Site identity, repository metadata, local database, credentials and generated deployment archive. For another Worker host, bind `DB`, apply the SQL migration, deploy `dist/server/index.js`, and adapt production identity to that host's verified authentication middleware. Never accept identity headers directly from arbitrary internet clients.

## Image sources

Unsplash sample photography; replace with owned, accurate catalogue photos before launch:
- hero.jpg: https://images.unsplash.com/photo-1617038220319-276d3cfab638
- necklace.jpg: https://images.unsplash.com/photo-1599643477877-530eb83abc8e
- rings.jpg: https://images.unsplash.com/photo-1605100804763-247f67b3557e
- bracelet.jpg: https://images.unsplash.com/photo-1611591437281-460bfbe1220a

Google Fonts: Marcellus and DM Sans, with system fallbacks.


## Edition 06: quiet luxury
Ivory / deep maroon / muted gold; doubled section spacing; checkout-only offer; reduced-motion support; compact stylist launcher. Product and packaging visuals are AI-generated illustrative concepts, not supplier evidence. Materials, plating microns and anti-tarnish testing are explicitly unverified.

Photography prompt direction (built-in image generation): preserve reference jewellery; warm ivory limestone seamless surface, soft upper-left studio daylight, restrained warm grade, 45-degree overhead composition, full product centered. Packaging: matching ivory box with muted gold NEVIQUE wordmark. Assets: public/assets/{hero,necklace,rings,bracelet,packaging}.jpg.

## Edition 07
- On-model close-up in the signature editorial; opaque ivory header.
- The sample halo ring is replaced by The Everyday Band (gold tone); seed upgrade is conditional on the old product name and preserves price, inventory and historical order snapshots.
- Unverified materials/craft panels removed from customer surfaces.
- Subtle planned free-shipping/COD/7-day-return strip; no live fulfilment implied.
- Contact, Privacy, Terms, Shipping and Returns pages added. These describe the current preview, not approved live-sales policies.
- Contact email, social links and legal details now come from `site.config.mjs` (see Edition 16).
- Before real sales: supply verified business identity/address, official contacts, approved delivery/return/refund timings, product specs, payment integration and legal review. Policy pages alone do not guarantee gateway approval.
- Added image prompts (built-in image generation): warm studio close-up of an adult model wearing the reference hoop; plain gold-tone stacking band on warm ivory limestone. Files: public/assets/on-model.jpg and public/assets/rings.jpg. Illustrative imagery.

## Edition 09: signature, not sale
Homepage hooks (public/hook.js, "Edition 08/09" blocks at the end of public/style.css):
- Gold ribbon: The Signature Collection · complimentary gift boxing · handwritten notes · private styling on WhatsApp.
- Hero "Gold that keeps up with you." with line reveal, 3-image crossfade (on-model → band → pendant), slow zoom, gold light sweep and a "Shop the look" tag.
- Shop by moment chips (Everyday / Office / Date night / Wedding guest).
- Private styling section (replaces the Drop/countdown): 3 steps + WhatsApp number request.
- 3-tap quiz: for me/gift → minimal/statement → when it will be worn (no price step).
- Gifting hook, gold shimmer on product hover, bag pulse on add. Motion respects prefers-reduced-motion.
Positioning: no "from ₹", "budget", "under ₹" or COD language on customer surfaces (stylist "Spend up to", gifting "Price", finish menu "Golden finish / Silver finish", footer "Shipping & delivery"). Policy pages still describe COD as a planned option.
Catalogue: Everyday Band description now reads "warm golden finish". Hosted D1 seeds use INSERT OR IGNORE, so update that row explicitly on an existing database.

Before launch:
- The private-styling form is a preview: it only remembers the request on that browser and sends the number nowhere. Wire it to WhatsApp Business / a real endpoint and add consent wording before collecting numbers.
- Never use the word "gold" in customer-facing copy (owner, 30 Dec 2026): say polished, warm-toned, or name the metal (stainless steel). Keep the "not precious metal" line.

## Edition 10: accounts + 12-piece sample catalogue
Accounts
- Email + password sign-up / sign-in at `signin.html` (tabs for both), account icon in every header (shows the initial when signed in), sign-out on `account.html`.
- API: `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`; `GET /api/me` returns name + email.
- Passwords: PBKDF2-SHA256, 100,000 iterations, 16-byte random salt per user. Sessions: random 32-byte token in an `nv_session` cookie (HttpOnly, SameSite=Lax, Secure on HTTPS, 30 days); only its SHA-256 is stored. Login/sign-up limited to 10 attempts per minute per client.
- Every account has its own bag, wishlist, orders and stylist history. The old shared "local preview" user is gone, and `scripts/dev.mjs` ignores platform identity headers so they cannot be spoofed.
- Tables `users` and `sessions` (drizzle/0001_auth.sql) are also created automatically on first request.

Deploying (Render backend + Netlify front-end)
- On Render add the environment variable `ALLOWED_ORIGINS=https://<your-site>.netlify.app` so sign-in and cart requests coming through the Netlify proxy pass the CSRF check.
- Render free tier keeps SQLite on temporary disk: accounts, bags and orders reset on every deploy/restart. Add a Render persistent disk (or move to a hosted database) before real customers sign up.
- Not yet included: password reset email, email verification, "sign in with Google".

Catalogue
- 8 new sample pieces (ids 4–11, three per category). Their photos are free Unsplash images loaded from images.unsplash.com (Unsplash License: free for commercial use). Replace them with NEVIQUE's own photography before launch; if an image fails to load, `assets/placeholder.svg` is shown.
- Photo credits: Diego Castañeda (Sculpted Drops, Heirloom Ring), Aniket Sharma (Morning Studs), Syed F Hashemi (Fine Chain), Mathilde Langevin (Layered Muse), Nataliya Melnychuk (The Signet), Zeralton Gallery (Wrist Chain), Zayed Ahmed Zadu (Heritage Bangles).
- Prices, names and descriptions are samples.

## Edition 11: production storefront (SEO, PDP, checkout, reviews, admin)

### Build
`npm run build` now runs `scripts/seo.mjs` first, then bundles the Worker. The generator:
- rewrites every page's `<head>` (title, description, canonical, Open Graph, Twitter card, manifest, icons) and footer;
- pre-renders the 12 product pages and 4 category landing pages (`earrings.html`, `necklaces.html`, `rings.html`, `bracelets.html`) from `worker/catalogue.js`, so search engines see the name, price and description without JavaScript;
- adds JSON-LD: Organization + WebSite search + FAQPage (home), Product + BreadcrumbList (products), ItemList + FAQPage (categories);
- writes `sitemap.xml` (with image entries), `robots.txt`, `site.webmanifest` and `404.html`.
Generated pages are committed, so Netlify can publish `public/` with no build step. **Edit `templates/shell.html`, `site.config.mjs` or the catalogue, then run `npm run build`; do not hand-edit generated product/category pages.**

### site.config.mjs
The one config file for owner-confirmed values (contact email, legal details, social links, shipping threshold, material, analytics IDs). Search it for `TODO(owner)`. Run `npm run build` after editing.

### Server environment variables (Render)
| Variable | Purpose |
|---|---|
| `NODE_VERSION` | `22.13.0` or newer |
| `ALLOWED_ORIGINS` | Netlify front-end origin(s), comma-separated |
| `ADMIN_EMAILS` | Accounts that can open `/admin.html` (orders, status updates, subscribers CSV, reviews) |
| `OPENAI_API_KEY`, `AI_MODEL` | Optional, for the AI stylist |

### What customers get
- Product page: size picker (rings), quantity stepper, trust row, PIN-code delivery estimate, spec table, care and delivery accordions, hover zoom, WhatsApp/copy share, sticky mobile add-to-bag, "Complete the look" with one-tap add, recently viewed, verified-buyer reviews.
- Collection/category pages: category links, occasion filter, "New in" sort, badges, SEO copy and FAQs.
- Checkout: delivery details with Indian mobile/PIN/state validation, handwritten gift note, order request → confirmation page → status tracking in "Your account" (requested → confirmed → shipped → delivered).
- Newsletter with explicit consent; home "Shop by category" tiles and FAQ.

### Hardening
CSP (`script-src 'self'`, images from self + images.unsplash.com), HSTS, X-Frame-Options, Permissions-Policy, cache headers (images 7 days, HTML no-cache), clean URLs (`/earrings`), a real 404, WCAG AA colour contrast, recompressed images. Netlify gets the same headers from `public/_headers`. 21 automated tests.

### Before taking real orders (owner decisions — not invented here)
1. **Payment**: orders are *requests*; the team confirms and sends a payment link. To take payment online, add a gateway (e.g. Razorpay) with the owner's account keys.
2. **Policies**: shipping fees/coverage, COD, return window and refund timeline are still marked as planned on `shipping.html` and `refund.html`. Publish the final terms.
3. **Legal details** required for Indian e-commerce: registered business name and address, GSTIN if applicable, and a grievance officer contact.
4. **Delivery estimate zones** in `public/enhance.js` (`ZONES`) are placeholders; align them with the courier.
5. **Persistent database**: Render free tier resets SQLite on every deploy. Add a persistent disk or hosted database before customers sign up.
6. **Product truth**: replace sample names, prices and Unsplash photos with NEVIQUE's own pieces and photography; add confirmed material/plating details to the catalogue and spec table.
7. **Email**: password reset and order emails are not built yet (needs an email provider).

## Edition 12: The Mirror (virtual try-on)

Live try-on for earrings and necklaces, on product pages (`Try it on` button and gallery pill), from the homepage band, or by opening any of those product pages with `#tryon`.

- `public/tryon.js`: the feature. Camera or uploaded photo, face tracking, drawing, photo capture with the NEVIQUE wordmark, save/share, add to bag, switching pieces without leaving the mirror.
- `public/vendor/face-api.js` and `public/vendor/models/`: face tracking (@vladmandic/face-api 1.7.15, MIT, licence alongside). About 1.9 MB, loaded only when a visitor opens the mirror. Self-hosted so the Content-Security-Policy stays `script-src 'self'; connect-src 'self'`.
- Privacy: frames and photos are processed in the browser and never sent anywhere. `Permissions-Policy` now allows the camera for this origin only (`camera=(self)`), in both `worker/api.js` and `public/_headers`. The camera needs HTTPS (or localhost).
- Adding a piece: add its slug to `PIECES` in `public/tryon.js`, and its category to `TRY_ON` in `scripts/seo.mjs` if new. `npm test` checks the two stay in step.

**The jewellery in the mirror is drawn, not photographed.** Each piece is a gold illustration of its shape (hoop, drop, stud, chain, pendant), sized against face width. It is not a faithful picture of the product. Once real pieces are photographed, export each as a transparent PNG cut-out and set `art: 'assets/tryon/<slug>.png'` (optional `artWidth`, a fraction of face width) on that piece: earrings hang from the image's top centre, necklaces use it as the pendant. The `art` path has not been exercised with a real cut-out yet.

Known limits: placement is estimated from 68 face landmarks, so hair over the ear is not detected, and necklaces assume an upright body under the chin (a strongly leaning pose shifts them). Rings and bracelets are not supported (that needs hand tracking). Tested in Chromium with a simulated camera, not yet on physical iOS/Android devices.

## Edition 13: The Signature Catalogue + Nivi
- `catalogue.html` — lookbook catalogue generated by `scripts/seo.mjs` from `worker/catalogue.js`: cover, contents, one chapter per category (numbered pieces, occasions, price), occasion filter and "Save as PDF" (print styles included). ItemList JSON-LD; listed in the sitemap and footer.
- **Nivi**, the pixel gem mascot (`scripts/nivi-art.mjs`), replaces the corner chat button on every page. Clicking opens a chat-style panel (`public/nivi.js`) that flips through the same catalogue, read from the generated `public/catalogue.json`. Without JavaScript the button simply opens `catalogue.html`.
- Change Nivi's pixels or colours in `scripts/nivi-art.mjs`, then `npm run build`. Styles: "Edition 13" block at the end of `public/style.css`.

## Edition 14: coupons, cash on delivery and the welcome popup
Customer flow
- **Landing popup** (`public/offer.js`, homepage only): shows the "homepage popup" coupon about 4 s after landing, on exit intent or at 35% scroll. The code is hidden on a ticket. Tapping it while signed out opens `signin.html?mode=signup&offer=CODE`; after sign-up or sign-in the code is saved to the account (`coupon_claims`) and applied automatically at checkout. Signed-in customers unlock it on the spot (code copied too). "Maybe later" snoozes it for 2 days and leaves a small "10% off" chip bottom-left. Not shown to accounts that cannot use it (e.g. already ordered).
- **Checkout**: coupon box (type a code or tap an offer), live "You save" line, unlocked coupons auto-applied, clear reasons when a code cannot be used ("Add ₹1,200 more…", "first order only"…). Payment choice: **Pay online** (secure link after confirmation, no fee) or **Cash on delivery** (+ COD fee). The button shows the final total.
- **Account**: "Your offers" wallet; each order shows COD/online, payment status and the coupon used.

Coupon rules (server-side, `worker/api.js`): percent or flat, max discount, minimum order, first order only, uses per customer, total uses, expiry, live/off, listed at checkout or hidden, one homepage-popup coupon at a time. Codes are re-validated on every quote and order; browser totals are never trusted. Starter coupons (seeded once, edit them in `/admin.html`): `WELCOME10` 10% off first order up to ₹500 (popup), `NEVIQUE200` ₹200 off above ₹1,999, `GOLDEN` (legacy, hidden).

Cash on delivery (environment variables on the server, values in paise)
| Variable | Default |
|---|---|
| `COD_ENABLED` | `true` |
| `COD_FEE_PAISE` | `4900` (₹49) |
| `COD_MAX_PAISE` | `1000000` (₹10,000 per order) |
| `COD_BLOCKED_PIN_PREFIXES` | empty, e.g. `79,18` |
| `COD_MAX_OPEN_ORDERS` | `2` unconfirmed COD orders per account |

Admin: Coupons table (uses, unlocks, live toggle, edit) + create/edit form; orders show COD/online and a payment status (pending/paid/refunded). New tables `coupons`, `coupon_claims`, `order_payments` are created automatically. These defaults are placeholders: confirm the fee, limit and offers with the owner. This edition intentionally reverses Edition 09's "no discount / no COD language" positioning.

## Edition 15: browser notifications ("Allow notifications?")
Customer flow (`public/notify.js`, `public/sw.js`, "Edition 15" block in `public/style.css`)
- Our own card asks first ("Hear about new pieces first." · Not now / Allow). The browser's permission dialog opens only after **Allow**, because a "Block" on the browser dialog can never be asked again.
- When it shows: returning visitors after ~6 s; first page view only after ~15 s **and** 40% scroll; right after add-to-bag / wishlist. Never on checkout, sign-in or admin, never while a dialog, Nivi's panel or the welcome offer is open, and never on the same page view as the welcome offer (one popup per page view).
- "Not now" snoozes for 14 days, 3 asks at most. A quiet "Prefer browser alerts?" link sits under the newsletter form for people who snoozed.
- iPhone/iPad: Apple allows web push only in the installed Home Screen app, so the card is hidden in a Safari tab.
- Hidden entirely until the server has VAPID keys, so customers are never asked for something we cannot send.
- Clicking a notification opens the linked page with `?utm_source=push`. GA4 events (if gtag is present): `push_prompt_shown`, `push_prompt_later`, `push_permission_granted|denied|default`.

Server (`worker/push.js`, no dependencies): VAPID (RFC 8292) + aes128gcm encryption (RFC 8291) with WebCrypto. `GET /api/push/key`, `POST /api/push/subscribe` (no account needed, 10/min per client), `POST /api/push/unsubscribe`, `POST /api/admin/push` (admins, 3/min). Only real browser push services are accepted as endpoints (FCM, Mozilla, Apple, Windows), so the server can never be made to call arbitrary URLs. Expired subscriptions (404/410) are deleted automatically; ones failing 5 times in a row are dropped. Tables `push_subscriptions` and `push_campaigns` are created automatically.

Admin: `/admin.html` → **Notifications**: subscriber count, a send form (title ≤ 60, message ≤ 160, link to a page on this site, optional image) and the last 10 sends with delivered / expired / failed counts.

Switching it on (once):
```sh
node scripts/vapid-keys.mjs
```
Set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (`mailto:` + the owner's email) on Render. **Never regenerate the keys later**: every existing subscriber is tied to the public key. Keep the private key out of the repo.

## Sign in with Google

`signin.html` shows a **Continue with Google** button once `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set on the server (Render). The OAuth code exchange happens server-side (`/api/auth/google/start` → Google → `/api/auth/google/callback`), then the normal `nv_session` cookie is issued. Google accounts are linked in `oauth_accounts`; a Google-verified email takes over an existing email/password account with the same address (password and old sessions are revoked, since email sign-ups are unverified).

Setup: Google Cloud console → APIs & Services → Credentials → OAuth client ID (Web application). Authorised redirect URIs — one per domain the shop is opened on, e.g. `https://nevique.netlify.app/api/auth/google/callback`, `https://nevique.onrender.com/api/auth/google/callback`, later `https://nevique.com/api/auth/google/callback`. Set `SITE_URL` to the main public URL. Front-ends that proxy `/api` must also be in `ALLOWED_ORIGINS`.

## Edition 16: launch-audit fixes
- **Add to bag 403 fixed.** The CSRF check (`sameOriginRequest` in `worker/api.js`) trusts nevique.com, www.nevique.com, nevique.netlify.app and its deploy-preview/branch URLs, plus `SITE_URL`/`ALLOWED_ORIGINS`. Origin first, then Referer, then `Sec-Fetch-Site: same-origin`. Applies to every POST.
- **One config file: `site.config.mjs`.** Contact email, legal details, GSTIN, social URLs, free-shipping threshold, material, nickel-free flag, export MOQ/catalogue and analytics IDs. The build copies them into page heads/footers/JSON-LD, into `data-cfg="…"` elements on hand-written pages, and into the `SITE_CONFIG` / `CONTACT_EMAIL` / `FREE_SHIPPING_THRESHOLD` constants at the top of `public/data.js`. Search it for `TODO(owner)`.
- Pre-launch wording removed; returns = "7-day exchange" everywhere (matches `/refund`); one shipping claim everywhere.
- Product pages: Material row, "not solid gold" note, `material` in Product JSON-LD. Nickel-free row stays hidden until `nickelFree: true`.
- `/export` rebuilt with the site's own header, footer and components (old template CSS/JS and unused images removed). The enquiry form opens WhatsApp or email with the message filled in.
- `public/analytics.js`: GA4 + Meta Pixel with a consent bar, loaded only when IDs are set and the visitor accepts. Events: page_view, view_item, add_to_cart, begin_checkout, purchase (INR). CSP allows only googletagmanager.com / connect.facebook.net as extra script hosts; no `unsafe-inline`.
- Verified-buyer reviews: links to review each ordered piece on the order confirmation and in Your account.
- The `/.netlify/scripts/hud?variant=public` script is Netlify's "Powered by Netlify" badge. Turn it off in Netlify: Project configuration → General → Powered by Netlify badge. It is also the source of the inline-script CSP console error.

## Edition — real product photography (Dec 2026)
- Six of NEVIQUE's own earrings (catalogue ids 12–17) photographed by the team; names and prices are placeholders marked TODO(owner) in `worker/catalogue.js`.
- Per piece: `assets/nv-<key>.jpg` (background removed, reflections and colour casts cleaned, placed on ivory studio stone), `nv-<key>-box.jpg` (in the NEVIQUE gift box), `nv-<key>-model.jpg` (the real piece composited onto the on-model photo). Optional `gallery` array in the catalogue shows thumbnails on the product page.
- `assets/on-model.jpg` now shows The Doorknocker Drops (hero "Shop the look" points to id 15); the homepage gifting image is the heart studs in the box.
- Virtual try-on uses transparent cutouts in `assets/tryon/`.
- On-model and box images are composites of the real photographed pieces, not shot on a person.

## Edition — real catalogue only (Dec 2026)
- Retired the 12 stock-photo sample pieces (ids 0–11: Twist Hoops, Emerald Muse, rings, bangles…). Their rows stay in the database (old orders reference them) but `seed()` sets `active=0` for any id not in `worker/catalogue.js`; old URLs 301 to their category in `public/_redirects`.
- Added ten more photographed pieces (ids 18–27: nine drop earrings and the Ruby Heart Pendant), each with a studio shot, a gift-box shot and, where the pair could be separated, an on-model shot. Names, prices and materials are TODO(owner) placeholders.
- Product ids are no longer contiguous: front-end code must use `byId(id)` (in `data.js`), never `products[id]`.
- Rings and Bracelets have no pieces yet: they are hidden from menus, the footer and the catalogue, and their pages show a "coming soon" note.

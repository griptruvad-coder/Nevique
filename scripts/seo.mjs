// Static SEO generator. Run before build: `node scripts/seo.mjs`.
// - Rewrites <head> (title, description, canonical, Open Graph, Twitter, JSON-LD) and <footer> on every page.
// - Pre-renders one page per product and per category from the catalogue, so crawlers see real content.
// - Writes sitemap.xml, robots.txt, site.webmanifest and 404.html.
import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
import {catalogue} from '../worker/catalogue.js';
import {niviSvg, NIVI_LAUNCHER} from './nivi-art.mjs';
import config from '../site.config.mjs';

const SITE = config.siteUrl.replace(/\/$/, '');
const BRAND = config.brand;
const shell = readFileSync('templates/shell.html', 'utf8');
const today = new Date().toISOString().slice(0, 10);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = p => /^https?:/.test(p) ? p : SITE + '/' + p.replace(/^\//, '');
const rupees = paise => '₹' + (paise / 100).toLocaleString('en-IN');
const PHOTO_V = '?v=5'; // keep in step with public/app.js
const imgOf = p => /^https:/.test(p.image) ? p.image : 'assets/' + p.image + '.jpg';
const CONTACT_EMAIL = config.contactEmail;
const GRIEVANCE_EMAIL = config.grievanceOfficer.email || CONTACT_EMAIL;
const SOCIAL = [['Instagram', config.instagramUrl], ['Facebook', config.facebookUrl], ['YouTube', config.youtubeUrl]].filter(([, url]) => url);
// One shipping claim, used on the homepage, bag, checkout and shipping page (see freeShippingThreshold in site.config.mjs).
export function shippingClaim(t = config.freeShippingThreshold) {
  if (t === null || t === undefined) return {short: 'Shipping shown at checkout', long: 'Any shipping charge for your order is shown at checkout before you pay.'};
  if (Number(t) > 0) { const r = '₹' + Number(t).toLocaleString('en-IN'); return {short: `Free shipping on prepaid orders over ${r}`, long: `Shipping is free on prepaid orders over ${r}. Any shipping charge for smaller orders is shown at checkout before you pay.`}; }
  return {short: 'Free shipping on prepaid orders', long: 'Shipping is free on every prepaid order across India.'};
}
const SHIP = shippingClaim();
const DISPATCH_NOTE = 'Orders are dispatched in 1–2 business days and usually arrive 3–5 business days later.';
const EXCHANGE_SHORT = '7-day exchange';
const legalLine = () => [esc(config.businessName), esc(config.ownerLine), config.gstin ? 'GSTIN ' + esc(config.gstin) : ''].filter(Boolean).join(' · ');
const ldScript = data => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

export const CATEGORIES = {
  Earrings: {file: 'earrings.html', singular: 'Earrings', title: 'Earrings for Women — Hoops, Studs & Drops', h1: 'Earrings, <em>considered.</em>',
    intro: 'Hoops for the commute, studs for the boardroom and drops for the evening. Every pair is chosen to be worn often and kept for years.',
    seo: ['Finding the right pair', 'Start with how you live. Studs and small hoops sit close to the ear and stay comfortable from the first meeting to the last call. Sculpted drops add movement and light for dinners and celebrations. If you are building a collection, begin with one everyday pair and one pair for occasions, then add texture.'],
    faq: [['Which earrings can I wear every day?', 'Smaller hoops and studs are the easiest to wear daily. They are light, sit close to the ear and work with both work and weekend outfits.'], ['How should I store my earrings?', 'Keep each pair separately in a dry pouch or lined box, away from perfume and moisture. This keeps the finish bright and stops pieces scratching each other.']]},
  Necklaces: {file: 'necklaces.html', singular: 'Necklace', title: 'Necklaces & Pendants for Women', h1: 'Necklaces, <em>luminous.</em>',
    intro: 'Fine chains to wear alone, pendants with a single flash of colour, and statement pieces for the moments that call for them.',
    seo: ['How to layer necklaces', 'Begin with a fine chain that sits just below the collarbone. Add a pendant a few centimetres lower, then finish with a longer or bolder piece. Keep the finishes consistent and let one piece lead.'],
    faq: [['What necklace length suits an open neckline?', 'Shorter chains and pendants that sit around the collarbone frame an open or V neckline best. Longer pieces work well over high necklines.'], ['Can I wear a pendant every day?', 'Yes. Choose a fine chain and a compact pendant, take it off before bathing or exercise, and wipe it with a soft cloth after wearing.']]},
  Rings: {file: 'rings.html', singular: 'Ring', title: 'Rings for Women — Bands, Signets & Statement Rings', h1: 'Rings, <em>your signature.</em>',
    intro: 'Clean bands to stack, a modern signet to make your own and detailed rings for the days worth remembering.',
    seo: ['Finding your ring size', 'Measure a ring that already fits the finger you plan to wear it on, then compare its inside diameter with our size guide. Fingers are slightly larger in the evening and in warm weather, so measure then for the most comfortable fit.'],
    faq: [['How do I find my ring size?', 'Use the size guide on our care page. Measure the inside diameter of a ring that already fits, or ask our stylist on WhatsApp for help.'], ['Can I stack different rings?', 'Yes. Pair a plain band with one textured or detailed ring, and keep the finish consistent for a polished stack.']]},
  Bracelets: {file: 'bracelets.html', singular: 'Bracelet', title: 'Bracelets & Bangles for Women', h1: 'Bracelets, <em>stacked.</em>',
    intro: 'Delicate chains that catch the light, sculpted links and festive bangles made for celebrations.',
    seo: ['Building a wrist stack', 'Pair one structured piece, such as a bangle or link bracelet, with a finer chain. Wear the stack on the wrist without a watch, or let a single bracelet sit beside your watch for an understated look.'],
    faq: [['Bracelet or bangle — which is right for me?', 'Bracelets with a clasp sit closer to the wrist and suit everyday wear. Bangles slide on and make more of a statement, especially in a stack for festive occasions.'], ['How do I keep bracelets looking new?', 'Take them off before washing your hands or applying lotion, and store them flat in a lined box.']]}
};

export const HOME_FAQ = [
  ['What is NEVIQUE jewellery made for?', 'Everyday wear. Each piece is designed to move with you from the morning meeting to the evening plan, and to be kept for years rather than a season.'],
  ['How do I care for my jewellery?', 'Put it on last and take it off first. Keep it away from perfume, lotion and water, wipe it with a soft cloth after wearing and store each piece separately in a dry pouch or lined box.'],
  ['Do you offer gift packaging?', 'Every piece is presented in the ivory NEVIQUE box. You can add a handwritten note when you place your order.'],
  ['Can someone help me choose?', 'Yes. Request private styling and a NEVIQUE stylist will suggest three pieces for your occasion, outfit or the person you are buying for.'],
  ['Will it irritate sensitive ears?', 'NEVIQUE pieces are hypoallergenic stainless steel with an anti-tarnish polished finish.'],
  ['What is your returns policy?', 'We offer a 7-day exchange: request it within 7 days of delivery for an unused piece in its original box, and swap it for another piece. We do not give refunds for a change of mind. If a piece arrives damaged, defective or wrong, we replace it free, or refund you in full if a replacement is out of stock.'],
  ['How much is shipping?', SHIP.long + ' ' + DISPATCH_NOTE],
  ['What is NEVIQUE jewellery made of?', `NEVIQUE pieces are fashion jewellery: ${config.material.charAt(0).toLowerCase() + config.material.slice(1)}. They are not made of, or sold as, precious metal.`]
];

const productTitle = p => `${p.name} — ${CATEGORIES[p.category].singular} for Women | ${BRAND}`;
const productDesc = p => `${p.description} ${rupees(p.price)}. Stainless steel with an anti-tarnish finish, presented in the ivory ${BRAND} gift box.`.slice(0, 300);

const PAGES = {
  'index.html': {title: `${BRAND} — ${config.tagline} | Earrings & Necklaces for Women`, desc: `${BRAND} designs earrings and necklaces to be worn every day and kept for years. Gift-boxed, with private styling on WhatsApp.`, path: '', priority: '1.0'},
  'collection.html': {title: `The Collection — Earrings & Necklaces | ${BRAND}`, desc: `Explore every ${BRAND} piece: earrings and necklaces for everyday wear, evenings and celebrations.`, priority: '0.9'},
  'gifting.html': {title: `Jewellery Gifts for Her — The Gift Edit | ${BRAND}`, desc: 'Thoughtful jewellery gifts, presented in the ivory NEVIQUE box with a handwritten note. Find a piece for birthdays, anniversaries and celebrations.', priority: '0.8'},
  'edit.html': {title: `The Sunset Edit | ${BRAND}`, desc: 'Warm light, considered shapes. A curated edit of NEVIQUE pieces for long evenings and slow weekends.', priority: '0.7'},
  'story.html': {title: `Our Story — Dr Neena Katoch & ${BRAND}`, desc: `How Dr Neena Katoch brought healing and creativity together to found ${BRAND}: stainless steel jewellery, designed in New Delhi and crafted with heart.`, priority: '0.6'},
  'catalogue.html': {title: `The Signature Catalogue — Every Piece, Every Chapter | ${BRAND}`, desc: `Browse the ${BRAND} catalogue: earrings and necklaces chapter by chapter, with prices and the moments each piece is made for.`, priority: '0.85', generated: true},
  'stylist.html': {title: `Personal Jewellery Stylist | ${BRAND}`, desc: 'Tell us the occasion and your style. The NEVIQUE stylist suggests pieces and complete pairings from the collection.', priority: '0.6'},
  'care.html': {title: `Jewellery Care & FAQs | ${BRAND}`, desc: 'How to care for your NEVIQUE jewellery and get answers before you shop.', priority: '0.5'},
  'export.html': {title: `Export & Wholesale — Handcrafted Brass Jewellery from India | ${BRAND}`, desc: `${BRAND} supplies handcrafted brass earrings, rings and bracelets with a polished finish to retailers, boutiques and brands. Send a wholesale or export enquiry.`, priority: '0.7'},
  'contact.html': {title: `Contact Us | ${BRAND}`, desc: `Get in touch with ${BRAND} for help with pieces, sizing, gifting and orders.`, priority: '0.4'},
  'shipping.html': {title: `Shipping & Delivery | ${BRAND}`, desc: `Dispatch in 1–2 business days, delivery in 3–5 days across India, cash on delivery and order tracking for ${BRAND} orders.`, priority: '0.3'},
  'refund.html': {title: `Returns, Exchange & Cancellation | ${BRAND}`, desc: `7-day exchange, free replacement for damaged or wrong items, cancellations and refunds for ${BRAND} orders.`, priority: '0.3'},
  'privacy.html': {title: `Privacy Policy | ${BRAND}`, desc: `What personal information ${BRAND} collects, how it is used and shared, and your rights.`, priority: '0.2'},
  'terms.html': {title: `Terms & Conditions | ${BRAND}`, desc: `Terms for using the ${BRAND} website and buying from ${BRAND}: prices, orders, payment, shipping and exchanges.`, priority: '0.2'},
  'account.html': {title: `Your Account | ${BRAND}`, desc: `Your ${BRAND} account: order status, saved pieces and stylist history.`, noindex: true},
  'checkout.html': {title: `Your Bag | ${BRAND}`, desc: `Review your ${BRAND} bag, add delivery details and a handwritten gift note.`, noindex: true},
  'signin.html': {title: `Sign In or Create an Account | ${BRAND}`, desc: `Sign in to ${BRAND} to keep your bag, wishlist and orders on every device.`, noindex: true},
  'admin.html': {title: `Store Admin | ${BRAND}`, desc: `Orders, subscribers and reviews for the ${BRAND} store team.`, noindex: true},
  '404.html': {title: `Page Not Found | ${BRAND}`, desc: `This page could not be found. Explore earrings and necklaces from ${BRAND}.`, noindex: true}
};

function head({title, desc, path, image = config.ogImage, type = 'website', noindex = false, ld = [], fonts = '', css = []}) {
  const url = SITE + '/' + path;
  return `<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#402327">` +
    `<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">` +
    (noindex ? '<meta name="robots" content="noindex, nofollow">' : `<link rel="canonical" href="${esc(url)}"><meta name="robots" content="index, follow, max-image-preview:large">`) +
    `<meta property="og:site_name" content="${BRAND}"><meta property="og:locale" content="${config.locale}"><meta property="og:type" content="${type}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(abs(image))}">` +
    `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(abs(image))}">` +
    `<link rel="icon" href="assets/monogram.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="assets/icon-192.png"><link rel="manifest" href="site.webmanifest">` +
    `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Marcellus${fonts}&display=swap" rel="stylesheet"><link rel="stylesheet" href="style.css">${css.map(c => `<link rel="stylesheet" href="${c}">`).join('')}` +
    ld.map(ldScript).join('') + '</head>';
}

const organization = {'@context': 'https://schema.org', '@type': 'Organization', name: BRAND, legalName: config.businessName, url: SITE + '/', logo: SITE + '/assets/icon-512.png', email: CONTACT_EMAIL, sameAs: SOCIAL.map(([, url]) => url), ...(config.gstin ? {taxID: config.gstin} : {}), address: {'@type': 'PostalAddress', addressLocality: 'New Delhi', addressCountry: 'IN'}};
const website = {'@context': 'https://schema.org', '@type': 'WebSite', name: BRAND, url: SITE + '/', potentialAction: {'@type': 'SearchAction', target: SITE + '/collection.html?q={search_term_string}', 'query-input': 'required name=search_term_string'}};
const faqLd = list => ({'@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a}}))});
const crumbsLd = items => ({'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({'@type': 'ListItem', position: i + 1, name, item: SITE + '/' + path}))});
const faqHtml = (list, heading = 'Questions, <em>answered.</em>') => `<section class="section faq-block"><div class="eyebrow">GOOD TO KNOW</div><h2>${heading}</h2><div class="faq-list">${list.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>`;

const SOCIAL_ICONS = {
  Instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/></svg>',
  Facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z"/></svg>',
  YouTube: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3V9Z"/></svg>'
};
// Categories with at least one live piece; empty ones keep their page ("coming soon") but leave the menus.
const liveCats = () => Object.entries(CATEGORIES).filter(([c]) => catalogue.some(p => p.category === c));
const footer = () => {
  const cats = liveCats();
  return `<footer><section class="newsletter" aria-labelledby="newsTitle"><div><div class="eyebrow">THE NEVIQUE LETTER</div><h2 id="newsTitle">New pieces, <em>first.</em></h2><p>Occasional letters about new pieces, styling notes and private previews. Never more than twice a month.</p></div><form class="news-form" id="newsForm" novalidate><label for="newsEmail" class="sr-only">Email address</label><div class="news-row"><input id="newsEmail" type="email" autocomplete="email" placeholder="Your email address" required maxlength="254"><button class="cta solid" type="submit">Subscribe</button></div><label class="news-consent"><input type="checkbox" id="newsConsent" required> I agree to receive emails from ${BRAND}. I can unsubscribe at any time.</label><p id="newsStatus" role="status"></p></form></section>` +
    `<div class="footer-grid"><div class="footer-brand"><a href="index.html" class="wordmark"><img src="assets/logo.svg" alt="${BRAND}" width="1147" height="473" loading="lazy"></a><p>Made to be worn. Every day.</p></div>` +
    `<div><h3>Shop</h3>${cats.map(([c, m]) => `<a href="${m.file}">${c}</a>`).join('')}<a href="collection.html">All jewellery</a><a href="catalogue.html">The catalogue</a><a href="gifting.html">Gifting</a></div>` +
    `<div><h3>Client care</h3><a href="contact.html">Contact us</a><a href="stylist.html">Personal styling</a><a href="care.html">Jewellery care</a><a href="shipping.html">Shipping & delivery</a><a href="refund.html">Returns & exchange</a><a href="account.html">Track your order</a></div>` +
    `<div><h3>${BRAND}</h3><a href="story.html">Our story</a><a href="export.html">Export & wholesale</a><a href="edit.html">The sunset edit</a><a href="privacy.html">Privacy policy</a><a href="terms.html">Terms & conditions</a>${config.ga4Id || config.metaPixelId ? '<a href="#" data-consent-open>Cookie preferences</a>' : ''}</div></div>` +
    `<nav class="popular" aria-label="Popular searches"><h3>Popular searches</h3><p>${catalogue.map(p => `<a href="${p.slug}.html">${esc(p.name.replace(/^The /, ''))}</a>`).join('')}<a href="earrings.html">Drop earrings</a><a href="necklaces.html">Pendant necklaces</a><a href="gifting.html">Jewellery gifts for her</a></p></nav>` +
    `<div class="footer-bar"><div class="social-links">${SOCIAL.map(([name, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${name}">${SOCIAL_ICONS[name]}</a>`).join('')}<a href="contact.html#whatsapp" aria-label="WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20l1.1-4.2A8.5 8.5 0 1 1 20 11.5Z"/><path d="m8 7 2 3-1 1c1 2 2 3 4 4l1-1 3 2c-1 3-4 2-7 0S5 9 8 7Z"/></svg></a><a href="mailto:${esc(CONTACT_EMAIL)}" aria-label="Email ${esc(CONTACT_EMAIL)}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 6 9 7 9-7"/></svg></a></div><div class="footer-bottom"><span>© ${new Date().getFullYear()} ${BRAND} · All rights reserved</span><span>INDIA · INR ₹</span></div><p class="footer-legal">${legalLine()}</p></div></footer>`;
};

const SCRIPTS = '<script src="data.js" defer></script><script src="app.js" defer></script><script src="enhance.js" defer></script><script src="nivi.js" defer></script><script src="notify.js" defer></script><script src="analytics.js" defer></script>';
const LAUNCH_RE = /<a class="stylist-launch[\s\S]*?<\/a>/;
// Categories with a live virtual try-on (public/tryon.js). Keep in step with PIECES in that file.
const TRY_ON = new Set(['Earrings', 'Necklaces']);
function page({headHtml, main, scripts = SCRIPTS}) {
  return shell.replace('<!--HEAD-->', headHtml).replace('<!--MAIN-->', main).replace('<!--FOOTER-->', footer()).replace('<!--SCRIPTS-->', scripts).replace('<!--LAUNCHER-->', NIVI_LAUNCHER);
}

// ---------- Product pages ----------
const DETAIL_ROWS = p => [['Material', p.material || config.material], ...(config.nickelFree ? [['Skin-friendly', 'Nickel-free']] : []), ...(config.hypoallergenic ? [['Skin-friendly', 'Hypoallergenic']] : []), ...(p.category === 'Rings' ? [['Fit', 'US sizes 6, 7 and 8']] : []), ['Wear it for', p.occasions.map(o => ({daily: 'Everyday', office: 'Office', party: 'Evenings', festive: 'Festive', wedding: 'Weddings'}[o] || o)).join(', ')]];
function productMain(p) {
  // Necklaces open on the worn photo, the same first slot as galleryShots() in public/app.js.
  const worn = p.category === 'Necklaces' && (p.gallery || []).find(g => /-(model|worn)$/.test(g));
  const cat = CATEGORIES[p.category];
  return `<main id="main"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> / <a href="${cat.file}">${p.category}</a> / <span aria-current="page">${esc(p.name)}</span></nav>` +
    `<section class="section product-page" id="productPage" data-id="${p.id}"><div class="product-gallery"><img id="detailPhoto" src="${esc((worn ? `assets/${worn}.jpg` : imgOf(p)) + PHOTO_V)}" alt="${esc(p.name)}${worn ? ' — worn' : `, ${p.category.toLowerCase()} in a polished finish`}" width="1000" height="1250"></div><div class="product-copy"><div class="eyebrow">${p.category.toUpperCase()}</div><h1>${esc(p.name)}</h1><div class="product-price">${p.mrp > p.price ? `<s class="mrp">${rupees(p.mrp)}</s>` : ''}<span class="now">${rupees(p.price)}</span>${p.mrp > p.price ? `<span class="off-badge">${Math.round((1 - p.price / p.mrp) * 100)}% OFF</span>` : ''}<small>Inclusive of all taxes</small></div><p class="material-note">${esc(config.materialNote)}</p>${p.tagline ? `<p class="product-tagline">${esc(p.tagline)}</p>` : ''}<p>${esc(p.description)}</p>${p.styleWith ? `<p class="style-with"><b>Style it with:</b> ${esc(p.styleWith)}</p>` : ''}<table class="spec-table">${DETAIL_ROWS(p).map(([k, v]) => `<tr><th scope="row">${k}</th><td>${esc(v)}</td></tr>`).join('')}</table></div></section>` +
    `<section class="section pdp-extra" id="completeLook" hidden></section><section class="section reviews" id="reviews" data-id="${p.id}"></section><section class="section related"><div class="section-heading"><div><div class="eyebrow">BETTER TOGETHER</div><h2>Complete <em>the look.</em></h2></div><a href="${cat.file}">More ${p.category.toLowerCase()} →</a></div><div class="products" id="relatedProducts"></div></section><section class="section recent" id="recentlyViewed" hidden></section></main>`;
}
for (const p of catalogue) {
  const cat = CATEGORIES[p.category];
  const url = SITE + '/' + p.slug + '.html';
  const productLd = {'@context': 'https://schema.org', '@type': 'Product', name: p.name, image: [abs(imgOf(p))], description: p.description, sku: p.sku, brand: {'@type': 'Brand', name: BRAND}, material: p.material || config.material, category: `Jewellery > ${p.category}`, offers: {'@type': 'Offer', url, priceCurrency: 'INR', price: (p.price / 100).toFixed(2), availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', itemCondition: 'https://schema.org/NewCondition', seller: {'@type': 'Organization', name: BRAND}}};
  const html = page({headHtml: head({title: productTitle(p), desc: productDesc(p), path: p.slug + '.html', image: imgOf(p), type: 'product', ld: [productLd, crumbsLd([['Home', ''], [p.category, cat.file], [p.name, p.slug + '.html']])]}), main: productMain(p), scripts: TRY_ON.has(p.category) ? SCRIPTS + '<script src="tryon.js" defer></script>' : SCRIPTS});
  writeFileSync(`public/${p.slug}.html`, html);
}

// ---------- Category pages (from the collection page layout) ----------
const collection = readFileSync('public/collection.html', 'utf8');
const collectionMain = collection.slice(collection.indexOf('<main id="main"'), collection.indexOf('</main>') + 7);
for (const [name, c] of Object.entries(CATEGORIES)) {
  const items = catalogue.filter(p => p.category === name).sort((a, b) => (b.gallery ? 1 : 0) - (a.gallery ? 1 : 0) || a.id - b.id);
  let main = collectionMain.replace(/<main id="main"[^>]*>/, `<main id="main" data-category="${name}">`);
  main = main.replace(/<div class="page-intro">[\s\S]*?<\/span><\/div>/, `<section class="page-intro category-hero"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> / <a href="collection.html">Collection</a> / <span aria-current="page">${name}</span></nav><h1>${c.h1}</h1><p>${esc(c.intro)}</p></section>`);
  main = main.replace(/<div class="eyebrow">THE COLLECTION \/ \d+ PIECES<\/div><h2>All the little <em>details.<\/em><\/h2>/, `<div class="eyebrow">THE ${name.toUpperCase()} EDIT / ${String(items.length).padStart(2, '0')} PIECES</div><h2>Every <em>${name.toLowerCase()}</em> piece.</h2>`);
  if (!items.length) main = main.replace(/(<[^>]*id="products"[^>]*>)/, `$1<p class="coming-soon">New ${esc(name.toLowerCase())} are being photographed and land here soon. Until then, explore our <a href="earrings.html">earrings</a> and <a href="necklaces.html">necklaces</a>, or <a href="https://wa.me/${config.whatsapp}">ask us on WhatsApp</a>.</p>`);
  main = main.replace('</main>', `<section class="section seo-copy"><h2>${esc(c.seo[0])}</h2><p>${esc(c.seo[1])}</p><noscript><ul>${items.map(p => `<li><a href="${p.slug}.html">${esc(p.name)}</a> — ${rupees(p.price)}</li>`).join('')}</ul></noscript></section>${faqHtml(c.faq)}</main>`);
  const itemList = {'@context': 'https://schema.org', '@type': 'ItemList', itemListElement: items.map((p, i) => ({'@type': 'ListItem', position: i + 1, url: SITE + '/' + p.slug + '.html', name: p.name}))};
  writeFileSync('public/' + c.file, page({headHtml: head({title: `${c.title} | ${BRAND}`, desc: `${c.intro} Presented in the ivory ${BRAND} gift box.`, path: c.file, ld: [crumbsLd([['Home', ''], ['Collection', 'collection.html'], [name, c.file]]), itemList, faqLd(c.faq)]}), main}));
  PAGES[c.file] = {priority: '0.9', generated: true};
}

// ---------- The Signature Catalogue (lookbook page + data for Nivi's chat panel) ----------
{
  const OCC = {daily: 'Everyday', office: 'Office', party: 'Evenings', festive: 'Festive', wedding: 'Weddings'};
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  const pad = n => String(n).padStart(2, '0');
  const chapters = Object.entries(CATEGORIES).map(([name, c], i) => ({name, id: name.toLowerCase(), c, roman: ROMAN[i], items: catalogue.filter(p => p.category === name).sort((a, b) => (b.gallery ? 1 : 0) - (a.gallery ? 1 : 0) || a.id - b.id)}));
  let n = 0;
  const pieceHtml = p => {
    n++;
    return `<article class="cat-piece" data-occasions="${p.occasions.join(' ')}"><a class="cat-photo" href="${p.slug}.html" tabindex="-1" aria-hidden="true"><img src="${esc(imgOf(p) + PHOTO_V)}" alt="" loading="lazy" width="1000" height="1250"><span class="cat-no">Nº ${pad(n)}</span>${p.badge ? `<span class="cat-badge">${esc(p.badge)}</span>` : ''}</a>` +
      `<div class="cat-copy"><div class="eyebrow">${esc(p.label)}</div><h3><a href="${p.slug}.html">${esc(p.name)}</a></h3><p>${esc(p.description)}</p><ul class="cat-tags" aria-label="Made for">${p.occasions.map(o => `<li>${OCC[o] || esc(o)}</li>`).join('')}</ul>` +
      `<div class="cat-foot"><span class="cat-price">${p.mrp > p.price ? `<s class="mrp">${rupees(p.mrp)}</s> ` : ''}${rupees(p.price)}</span><a class="cat-link" href="${p.slug}.html" aria-label="Discover ${esc(p.name)}">Discover →</a></div></div></article>`;
  };
  const chaptersHtml = chapters.filter(ch => ch.items.length).map(ch => `<section class="cat-chapter" id="${ch.id}" aria-labelledby="ch-${ch.id}"><div class="cat-chapter-head"><span class="cat-roman" aria-hidden="true">${ch.roman}</span><div><div class="eyebrow">CHAPTER ${ch.roman} · ${pad(ch.items.length)} PIECES</div><h2 id="ch-${ch.id}">${ch.c.h1}</h2><p>${esc(ch.c.intro)}</p></div>${niviSvg('nivi nivi-peek')}</div><div class="cat-grid">${ch.items.map(pieceHtml).join('')}</div></section>`).join('');
  const usedOcc = Object.keys(OCC).filter(o => catalogue.some(p => p.occasions.includes(o)));
  const main = `<main id="main" class="catalogue-page">` +
    `<section class="cat-cover"><div class="cat-cover-copy"><div class="eyebrow">THE ${BRAND} CATALOGUE · VOL. 01 · ${new Date().getFullYear()}</div><h1>The Signature <em>Catalogue.</em></h1><p>${catalogue.length} pieces, ${chapters.length} chapters. Polished finishes made to be worn every day and kept for years.</p><div class="cat-actions"><a class="cta light" href="#contents">Begin browsing <span>↓</span></a><button class="cat-print" type="button" id="catPrint">Save as PDF</button></div></div>` +
    `<div class="cat-cover-buddy"><p class="nivi-say">Hi, I'm Nivi! Let me show you around ✨</p>${niviSvg('nivi nivi-xl')}<span class="nivi-shadow" aria-hidden="true"></span></div></section>` +
    `<nav class="cat-contents" id="contents" aria-label="Catalogue chapters"><div class="eyebrow">CONTENTS</div><ol>${chapters.filter(ch => ch.items.length).map(ch => `<li><a href="#${ch.id}"><span class="cat-roman">${ch.roman}</span><span>${ch.name}</span><small>${pad(ch.items.length)} pieces</small><span aria-hidden="true">→</span></a></li>`).join('')}</ol></nav>` +
    `<div class="cat-filter" role="group" aria-label="Filter the catalogue by moment"><button type="button" class="active" data-occ="all" aria-pressed="true">All moments</button>${usedOcc.map(o => `<button type="button" data-occ="${o}" aria-pressed="false">${OCC[o]}</button>`).join('')}</div><p class="cat-count" id="catCount" role="status"></p>` +
    chaptersHtml +
    `<section class="cat-outro">${niviSvg('nivi nivi-md')}<div class="eyebrow">STILL DECIDING?</div><h2>Ask <em>Nivi.</em></h2><p>Tap Nivi in the corner of any page to flip through this catalogue in a chat, or tell our stylist the occasion and get three pieces picked for you.</p><div class="cat-actions"><button class="cta solid" type="button" data-nivi-open>Chat with Nivi <span>→</span></button><a class="cat-link" href="stylist.html">Personal stylist →</a></div></section></main>`;
  const itemList = {'@context': 'https://schema.org', '@type': 'ItemList', name: `The ${BRAND} Signature Catalogue`, itemListElement: catalogue.map((p, i) => ({'@type': 'ListItem', position: i + 1, url: SITE + '/' + p.slug + '.html', name: p.name}))};
  writeFileSync('public/catalogue.html', page({headHtml: head({...PAGES['catalogue.html'], path: 'catalogue.html', ld: [crumbsLd([['Home', ''], ['Catalogue', 'catalogue.html']]), itemList]}), main}));
  // Same catalogue, as data, for the chat panel (public/nivi.js).
  // Try-on is offered only where tryon.js has a real cut-out ("art") for the piece.
  const tryonSrc = readFileSync('public/tryon.js', 'utf8');
  const tryOnSlugs = new Set([...tryonSrc.matchAll(/'([a-z0-9-]+)': \{kind: '(?:earring|necklace)'[^\n]*\bart: '/g)].map(m => m[1]));
  writeFileSync('public/catalogue.json', JSON.stringify({
    chapters: chapters.filter(ch => ch.items.length).map(ch => ({name: ch.name, id: ch.id, roman: ch.roman, intro: ch.c.intro})),
    occasions: OCC,
    // Style facets for Nivi. Live price and stock always come from /api/products, never from this file.
    pieces: catalogue.map(p => ({id: p.id, slug: p.slug, sku: p.sku || null, name: p.name, category: p.category, price: p.price, image: imgOf(p), label: p.label, badge: p.badge || '', occasions: p.occasions,
      form: p.form || null, look: p.look || null, tones: p.tones || [], feature: p.feature || null, material: p.material, tryOn: tryOnSlugs.has(p.slug)}))
  }));
}
// Same shape as GET /api/products, used by app.js only when the API is down or too slow.
// Stock here is the seeded figure; checkout still goes through the API, so nothing can be sold from this copy.
writeFileSync('public/products-fallback.json', JSON.stringify({products: catalogue.filter(p => p.active !== false).map(p => ({
  id: p.id, name: p.name, category: p.category, image: p.image, slug: p.slug, description: p.description, finish: p.finish,
  stock: p.stock, active: 1, tagline: p.tagline || null, styleWith: p.styleWith || null, occasions: p.occasions,
  price: p.price / 100, pricePaise: p.price, sku: p.sku || null, badge: p.badge || null, material: p.material || null,
  gallery: p.gallery || null, fit: p.fit || null, mrp: p.mrp > p.price ? p.mrp / 100 : null}))}));
// ---------- 404 ----------
writeFileSync('public/404.html', page({headHtml: head({...PAGES['404.html'], path: '404.html'}), main: `<main id="main"><section class="section not-found"><div class="eyebrow">ERROR 404</div><h1>This piece has <em>slipped away.</em></h1><p>The page you are looking for has moved or no longer exists. Let us take you somewhere beautiful instead.</p><div class="nf-links"><a class="cta solid" href="collection.html">Explore the collection</a><a class="text-link" href="index.html">Back to home →</a></div><div class="products" id="relatedProducts"></div></section></main>`}));

// ---------- Config placeholders in hand-written pages ----------
// Mark an element with data-cfg="<name>" and the build fills it from site.config.mjs on every run.
const CFG_TEXT = {
  'shipping-short': () => esc(SHIP.short),
  'shipping-long': () => esc(SHIP.long),
  'exchange-short': () => EXCHANGE_SHORT,
  'business-name': () => esc(config.businessName),
  'owner-line': () => esc(config.ownerLine),
  'legal-line': legalLine,
  'grievance-name': () => esc(config.grievanceOfficer.name),
  'grievance-time': () => esc(config.grievanceOfficer.responseTime),
  'material': () => esc(config.material),
  'material-note': () => esc(config.materialNote),
  'export-moq': () => esc(config.exportMoq || 'Minimum quantities depend on the design and finish. Tell us what you need and we will confirm.')
};
const otherAttrs = attrs => attrs.replace(/\s*(href|data-cfg)="[^"]*"/g, '');
function applyConfig(html) {
  html = html.replace(/<a\b([^>]*?)data-cfg="(email|grievance-email)"([^>]*)>[\s\S]*?<\/a>/g, (m, a, kind, b) => {
    const mail = kind === 'email' ? CONTACT_EMAIL : GRIEVANCE_EMAIL;
    return `<a${otherAttrs(a + b)} href="mailto:${esc(mail)}" data-cfg="${kind}">${esc(mail)}</a>`;
  });
  html = html.replace(/<a\b([^>]*?)data-cfg="export-catalogue"([^>]*)>([\s\S]*?)<\/a>/g, (m, a, b, text) => `<a${otherAttrs(a + b)} href="${esc(config.exportCatalogueUrl || 'catalogue.html')}" data-cfg="export-catalogue">${text}</a>`);
  html = html.replace(/<(\w+)([^>]*?)data-cfg="(gstin)"([^>]*)>[\s\S]*?<\/\1>/g, (m, tag, a, k, b) => `<${tag}${a}data-cfg="gstin"${b.replace(/\s*hidden/, '')}${config.gstin ? '' : ' hidden'}>GSTIN: ${esc(config.gstin)}</${tag}>`);
  return html.replace(/<(\w+)([^>]*?)data-cfg="([a-z-]+)"([^>]*)>[^<]*<\/\1>/g, (m, tag, a, key, b) => CFG_TEXT[key] ? `<${tag}${a}data-cfg="${key}"${b}>${CFG_TEXT[key]()}</${tag}>` : m);
}

// ---------- Browser constants: top of public/data.js ----------
{
  const START = '/* ---- SITE CONFIG: generated from site.config.mjs by `npm run build`. Edit it there, not here. ---- */';
  const END = '/* ---- END SITE CONFIG ---- */';
  const block = [START,
    `const SITE_CONFIG = Object.freeze(${JSON.stringify({brand: BRAND, contactEmail: CONTACT_EMAIL, whatsapp: config.whatsapp, freeShippingThreshold: config.freeShippingThreshold, shippingShort: SHIP.short, shippingLong: SHIP.long, exchangeShort: EXCHANGE_SHORT, material: config.material, materialNote: config.materialNote, nickelFree: !!config.nickelFree, hypoallergenic: !!config.hypoallergenic, dispatchNote: DISPATCH_NOTE, ga4Id: config.ga4Id, metaPixelId: config.metaPixelId, currency: config.currency})});`,
    'const CONTACT_EMAIL = SITE_CONFIG.contactEmail;',
    'const FREE_SHIPPING_THRESHOLD = SITE_CONFIG.freeShippingThreshold;',
    END].join('\n');
  const data = readFileSync('public/data.js', 'utf8');
  const i = data.indexOf(START), j = data.indexOf(END);
  writeFileSync('public/data.js', block + '\n' + (i >= 0 && j > i ? data.slice(j + END.length).replace(/^\n/, '') : data));
}

// ---------- Rewrite head + footer of every hand-written page ----------
const skip = new Set(catalogue.map(p => p.slug + '.html').concat(Object.values(CATEGORIES).map(c => c.file), ['404.html', 'catalogue.html', 'mirror-studio.html']));
for (const file of readdirSync('public').filter(f => f.endsWith('.html') && !skip.has(f))) {
  const meta = PAGES[file];
  if (!meta) { console.warn('No SEO metadata for', file); continue; }
  let html = readFileSync('public/' + file, 'utf8');
  const ld = file === 'index.html' ? [organization, website, faqLd(HOME_FAQ)] : file === 'collection.html' ? [crumbsLd([['Home', ''], ['Collection', 'collection.html']])] : [];
  html = html.replace(/<head>[\s\S]*?<\/head>/, head({...meta, path: meta.path ?? file, ld}));
  html = html.replace(/<footer>[\s\S]*?<\/footer>/, footer());
  html = html.replace(/<script src="data\.js"[^>]*><\/script>/, '<script src="data.js" defer></script>').replace(/<script src="app\.js"[^>]*><\/script>/, '<script src="app.js" defer></script>').replace(/<script src="hook\.js"[^>]*><\/script>/, '<script src="hook.js" defer></script>');
  html = html.replace(LAUNCH_RE, NIVI_LAUNCHER);
  html = applyConfig(html);
  if (file === 'stylist.html') html = html.replace(/<span class="stylist-monogram[^"]*">[\s\S]*?<\/span>(<strong class="nivi-hello">[^<]*<\/strong>)?/, `<span class="stylist-monogram nivi-host">${niviSvg('nivi nivi-stylist')}</span><strong class="nivi-hello">Hi, I'm Nivi.</strong>`);
  if (!html.includes('nivi.js')) html = html.replace(/(<script src="enhance\.js" defer><\/script>)/, '$1<script src="nivi.js" defer></script>');
  if (!html.includes('enhance.js')) html = html.replace(/(<script src="app\.js" defer><\/script>)/, '$1<script src="enhance.js" defer></script>');
  if (!html.includes('notify.js')) html = html.replace(/(<script src="nivi\.js" defer><\/script>)/, '$1<script src="notify.js" defer></script>');
  if (!html.includes('analytics.js')) html = html.replace(/(<script src="notify\.js" defer><\/script>)/, '$1<script src="analytics.js" defer></script>');
  if (file === 'index.html' && !html.includes('id="homeFaq"')) html = html.replace('</main>', faqHtml(HOME_FAQ).replace('<section class="section faq-block">', '<section class="section faq-block" id="homeFaq">') + '</main>');
  writeFileSync('public/' + file, html);
}

// ---------- sitemap, robots, manifest ----------
const urls = [
  ...Object.entries(PAGES).filter(([, m]) => !m.noindex).map(([f, m]) => [SITE + '/' + (m.path ?? f), m.priority || '0.5']),
  ...catalogue.map(p => [SITE + '/' + p.slug + '.html', '0.8', abs(imgOf(p)), p.name])
];
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map(([loc, pr, img, cap]) => `  <url><loc>${esc(loc)}</loc><lastmod>${today}</lastmod><priority>${pr}</priority>${img ? `<image:image><image:loc>${esc(img)}</image:loc><image:title>${esc(cap)}</image:title></image:image>` : ''}</url>`).join('\n')}\n</urlset>\n`);
writeFileSync('public/robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /account.html\nDisallow: /checkout.html\nDisallow: /signin.html\nDisallow: /admin.html\n\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync('public/site.webmanifest', JSON.stringify({name: BRAND, short_name: BRAND, start_url: '/', display: 'standalone', background_color: '#f8f5ee', theme_color: '#402327', icons: [{src: 'assets/icon-192.png', sizes: '192x192', type: 'image/png'}, {src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png'}]}, null, 2));
console.log(`SEO: ${catalogue.length} product pages, ${Object.keys(CATEGORIES).length} category pages, ${urls.length} sitemap URLs`);

// Apply the same preview metadata as the static Netlify build.
await import('./social.mjs');
// ---------- Offer strip ----------
for (const f of readdirSync('public').filter(f => f.endsWith('.html') && f !== 'admin.html')) {
  const before = readFileSync('public/' + f, 'utf8');
  const strip = config.offerStrip?.text ? `<a class="offer-strip" href="${esc(config.offerStrip.href)}">${esc(config.offerStrip.text)}</a>` : '';
  const after = before.replace(/<a class="offer-strip"[^>]*>[^<]*<\/a>/g, '').replace('<header', strip + '<header');
  if (after !== before) writeFileSync('public/' + f, after);
}

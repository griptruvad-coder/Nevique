// NEVIQUE site configuration: the ONE place for values the owner must confirm.
//
// After changing anything here, run `npm run build` and commit the regenerated public/ folder
// (Netlify publishes public/ as-is). The build copies these values into:
//   - every page's head, JSON-LD and footer (scripts/seo.mjs),
//   - the SITE_CONFIG / CONTACT_EMAIL / FREE_SHIPPING_THRESHOLD constants at the top of public/data.js,
//     which the bag, checkout, analytics and consent banner read in the browser,
//   - the policy pages' email links, shipping line and legal details (elements marked data-cfg="…").
//
// Search this file for "TODO(owner)" to see what is still waiting for a decision.

export default {
  siteUrl: 'https://nevique.com',
  brand: 'NEVIQUE',
  tagline: 'Jewellery that keeps up with you',
  locale: 'en_IN',
  currency: 'INR',
  ogImage: 'assets/on-model.jpg',

  // ---- Contact ----
  // TODO(owner): create the hello@nevique.com mailbox on the nevique.com domain (Hostinger Email,
  // Zoho Mail or Google Workspace). Until it exists, mail sent to this address will bounce.
  contactEmail: 'hello@nevique.com',
  // WhatsApp number in international format without "+" (used for wa.me links). Unchanged.
  whatsapp: '919958177554',

  // ---- Legal details (footer + Terms) ----
  // TODO(owner): registered business name exactly as on the GST / Shop & Establishment certificate.
  businessName: 'NEVIQUE',
  ownerLine: 'Owned and operated by Dr Neena Katoch, New Delhi',
  // TODO(owner): GSTIN once registered. Empty string = the GSTIN line is hidden everywhere.
  gstin: '',
  grievanceOfficer: {
    name: 'Dr Neena Katoch',
    // Uses contactEmail unless a separate address is set here.
    email: '',
    // Consumer Protection (E-Commerce) Rules, 2020: acknowledge within 48 hours, resolve within one month.
    responseTime: 'We acknowledge every complaint within 48 hours and resolve it within one month of receipt.'
  },

  // ---- Social profiles (footer icons + Organization JSON-LD "sameAs") ----
  // TODO(owner): full profile URLs, e.g. 'https://www.instagram.com/<handle>/'. Empty = icon hidden.
  // Do not guess a handle: an icon pointing at someone else's account is worse than no icon.
  instagramUrl: '',
  facebookUrl: '',
  youtubeUrl: '',

  // ---- Shipping ----
  // Order value in rupees above which shipping is free on PREPAID orders.
  //   0    = free shipping on all prepaid orders (current setting)
  //   999  = free shipping on prepaid orders over ₹999
  //   null = no free-shipping claim; "shipping shown at checkout"
  // TODO(owner): confirm. NOTE: the server (worker/api.js) currently adds no shipping charge to any order,
  // so a non-zero value here also needs a shipping fee added to the server's quote() before it is true.
  freeShippingThreshold: 0,

  // ---- Offer strip (thin line above the header on every shop page) ----
  // Empty text = no strip.
  offerStrip: {text: 'New Year Special · 30% off all necklaces', href: 'necklaces.html'},

  // ---- Product truth ----
  material: 'Stainless steel, anti-tarnish polished finish',
  materialNote: 'Stainless steel · hypoallergenic · fashion jewellery, not precious metal',
  // Owner-stated 17 Dec 2026: pieces are stainless steel and hypoallergenic. Shown as a chip and a Details row.
  hypoallergenic: true,
  // Turned off 17 Dec 2026 at the owner's request: no nickel-free claim on the site.
  // While false, the "Skin-friendly: Nickel-free" row and chip are not shown anywhere.
  nickelFree: false,

  // ---- Export / wholesale page ----
  // TODO(owner): minimum order quantity text, e.g. '50 pieces per design'. Empty = "depends on the design".
  exportMoq: '',
  // TODO(owner): link to a downloadable export catalogue PDF (e.g. 'assets/nevique-export-catalogue.pdf').
  // Empty = the page links to the on-site catalogue, which has a "Save as PDF" button.
  exportCatalogueUrl: '',

  // ---- Analytics (loaded only after the visitor accepts cookies) ----
  // TODO(owner): GA4 Measurement ID, e.g. 'G-XXXXXXXXXX'. Empty = GA4 is not loaded.
  ga4Id: '',
  // TODO(owner): Meta Pixel ID (digits only). Empty = Meta Pixel is not loaded.
  metaPixelId: ''
};

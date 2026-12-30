/* ---- SITE CONFIG: generated from site.config.mjs by `npm run build`. Edit it there, not here. ---- */
const SITE_CONFIG = Object.freeze({"brand":"NEVIQUE","contactEmail":"hello@nevique.com","whatsapp":"919958177554","freeShippingThreshold":0,"shippingShort":"Free shipping on prepaid orders","shippingLong":"Shipping is free on every prepaid order across India.","exchangeShort":"7-day exchange","material":"Stainless steel, anti-tarnish polished finish","materialNote":"Stainless steel · hypoallergenic · fashion jewellery, not precious metal","nickelFree":false,"hypoallergenic":true,"dispatchNote":"Orders are dispatched in 1–2 business days and usually arrive 3–5 business days later.","ga4Id":"","metaPixelId":"","currency":"INR"});
const CONTACT_EMAIL = SITE_CONFIG.contactEmail;
const FREE_SHIPPING_THRESHOLD = SITE_CONFIG.freeShippingThreshold;
/* ---- END SITE CONFIG ---- */
let products = [];
const slugs = [];
// Product ids are not contiguous (retired ids are skipped), so always look pieces up by id, never by array index.
const byId = id => products.find(p => p && p.id === Number(id));

'use strict';
const $ = selector => document.querySelector(selector);
const money = value => '₹' + value.toLocaleString('en-IN', {minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2});
const arrow = '<svg class="arrow" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16 16 4M4 4h12v12"/></svg>';
const productUrl = id => slugs[id] + '.html';
// Product photos are either local assets ("hero") or full image URLs (sample stock photography).
// Raise PHOTO_V (and the one in scripts/seo.mjs) whenever product photos are replaced: browsers keep them for 7 days.
const PHOTO_V = '?v=5';
const imgSrc = p => /^https:\/\//.test(p.image) ? p.image : 'assets/' + p.image + '.jpg' + PHOTO_V;
const PLACEHOLDER = 'assets/placeholder.svg';
const imgFallback = '';
// Swap any broken product photo for the ivory monogram placeholder (no inline handlers, so CSP can stay strict).
document.addEventListener('error', event => { const img = event.target; if (img.tagName === 'IMG' && !img.dataset.fallback) { img.dataset.fallback = '1'; img.src = PLACEHOLDER; } }, true);
const statementIds = [1, 3, 7, 9, 11];
const signinUrl = () => 'signin.html?return_to=' + encodeURIComponent(location.pathname + location.search);
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function persist(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}
let cart = [], wishes = [], currentUser = null, catalogueReady = false;
const params = new URLSearchParams(location.search);
const pageCategory = document.querySelector('main[data-category]')?.dataset.category;
let category = pageCategory || (['Earrings', 'Necklaces', 'Rings', 'Bracelets'].includes(params.get('category')) ? params.get('category') : 'All');
let wishlist = params.get('wishlist') === '1';
let toastTimer;
// Offers: the applied coupon and chosen payment method live on this browser; the server re-validates both on every quote and order.
const COUPON_KEY = 'nevique-coupon', PAY_KEY = 'nevique-pay';
let appliedCoupon = String(read(COUPON_KEY, '') || '');
let payMethod = read(PAY_KEY, 'prepaid') === 'cod' ? 'cod' : 'prepaid';
let offers = null, autoApplied = false;
function setCoupon(code) { appliedCoupon = code || ''; if (appliedCoupon) persist(COUPON_KEY, appliedCoupon); else try { localStorage.removeItem(COUPON_KEY); } catch {} }
function setPayment(method) { payMethod = method === 'cod' ? 'cod' : 'prepaid'; persist(PAY_KEY, payMethod); }
async function loadOffers(force) { if (!offers || force) offers = await api('coupons'); return offers; }
function save() {
  const setCount = (el, n) => { if (!el) return; el.textContent = n; el.toggleAttribute('data-empty', !n); };
  setCount($('#bagCount'), cart.reduce((sum, item) => sum + item.qty, 0));
  setCount($('#wishCount'), wishes.length);
}
function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2600);
}
function card(p) {
  const saved = wishes.includes(p.id);
  return `<article><div class="product-image"><a class="product-photo" href="${productUrl(p.id)}" aria-label="View ${p.name}"><img src="${imgSrc(p)}" loading="lazy" alt="${p.name}" ${imgFallback}></a><span class="tag${p.badge === 'New in' ? ' new' : ''}">${p.badge ? p.badge.toUpperCase() : p.category.toUpperCase()}</span><button class="heart" data-wish="${p.id}" aria-label="${saved ? 'Remove' : 'Save'} ${p.name}" aria-pressed="${saved}"><svg viewBox="0 0 24 24" ${saved ? 'style="fill:currentColor"' : ''}><path d="M12 21 3 12C-3 4 7-2 12 6c5-8 15-2 9 6Z"/></svg></button><a class="quick-add" href="${productUrl(p.id)}">DISCOVER PIECE ${arrow}</a></div><a class="product-name" href="${productUrl(p.id)}">${p.name}</a><div class="product-meta"><span>${p.category}</span><span class="card-price">${priceHtml(p)}</span></div></article>`;
}
// Alternate categories across featured rows, keeping new SKUs discoverable.
const featuredOrder = [32,18,30,33,12,35,31,15,37,27,34,19,36,20,38,24,41,13,40,25,39,22,28,16,42,21,29,26,23,17,14];
const featuredRank = id => featuredOrder.includes(id) ? featuredOrder.indexOf(id) : featuredOrder.length;
function setCount(text) {
  if ($('#resultCount')) $('#resultCount').textContent = text;
  document.querySelectorAll('[data-live-count]').forEach(n => { n.textContent = text; });
}
function renderCatalogue() {
  if (!$('#products')) return;
  // Until the catalogue has loaded, show a loading state rather than a count or an empty result.
  if (!catalogueReady) { $('#products').setAttribute('aria-busy', 'true'); setCount('Loading pieces…'); return; }
  $('#products').removeAttribute('aria-busy');
  const query = ($('#query')?.value || '').toLowerCase().trim();
  const sort = $('#sort')?.value || 'featured';
  const occasion = $('#occasion')?.value || params.get('occasion') || '';
  const list = products.filter(p => (!params.get('finish') || p.finish === params.get('finish')) && (!occasion || p.occasions.includes(occasion)) && (!Number(params.get('max')) || p.price <= Number(params.get('max'))) && (category === 'All' || p.category === category) && (!wishlist || wishes.includes(p.id)) && `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(query));
  if (sort === 'new') list.sort((a, b) => (b.badge === 'New in') - (a.badge === 'New in') || b.id - a.id);
  else if (sort === 'featured') list.sort((a,b) => featuredRank(a.id) - featuredRank(b.id) || a.id - b.id);
  // A search that names a piece puts that piece first.
  if (query && sort === 'featured') list.sort((a, b) => b.name.toLowerCase().includes(query) - a.name.toLowerCase().includes(query));
  else if (sort === 'low' || sort === 'high') list.sort((a, b) => sort === 'low' ? a.price - b.price : b.price - a.price);
  const shown = document.querySelector('main.home8') && !query && !wishlist ? list.slice(0, 8) : list;
  if (!list.length && category !== 'All' && !products.some(p => p.category === category)) { setCount('0 pieces'); $('#products').innerHTML = `<div class="empty-state coming-soon"><h3>Coming soon.</h3><p>New ${category.toLowerCase()} are being photographed and land here soon. Until then, explore our <a href="earrings.html">earrings</a> and <a href="necklaces.html">necklaces</a>.</p></div>`; return; }
  $('#products').innerHTML = list.length ? shown.map(card).join('') + (shown.length < list.length ? `<a class="view-all" href="collection.html">View all ${list.length} pieces ${arrow}</a>` : '') : '<div class="empty-state"><h3>Nothing here just yet.</h3><p>Try another search, or save a piece with its heart button.</p><button class="text-link" data-reset>Explore all pieces →</button></div>';
  setCount((wishlist ? 'Your wishlist / ' : '') + `${list.length} ${list.length === 1 ? 'piece' : 'pieces'}`);
  document.querySelectorAll('[data-cat]').forEach(link => { const on = link.dataset.cat === category; link.classList.toggle('active', on); if (on) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current'); });
  document.querySelectorAll('[data-filter]').forEach(button => {
    const active = button.dataset.filter === category;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', active);
  });
}
function renderGift() {
  if (!$('#giftResults')) return;
  const style = $('#giftStyle').value;
  const budget = Number($('#giftBudget').value);
  const list = products.filter(p => p.price <= budget && (style === 'all' || (style === 'statement' ? statementIds.includes(p.id) : !statementIds.includes(p.id))));
  $('#giftResults').innerHTML = list.length ? list.map(card).join('') : '<div class="empty-state"><h3>A little more room?</h3><p>No pieces match this combination. Try another style or a higher budget.</p></div>';
}
function renderRelated() {
  const list = $('#relatedProducts');
  if (!list) return;
  const page = $('#productPage');
  if (!page) { list.innerHTML = products.slice(4, 8).map(card).join(''); return; }
  const me = byId(Number(page.dataset.id));
  // Complete the look: one piece from each other category that shares an occasion, then fill.
  const picks = [];
  for (const c of ['Earrings', 'Necklaces', 'Rings', 'Bracelets'].filter(c => c !== me.category)) {
    const match = products.find(p => p.category === c && p.occasions.some(o => me.occasions.includes(o)));
    if (match) picks.push(match);
  }
  for (const p of products) if (picks.length < 4 && p.id !== me.id && !picks.includes(p)) picks.push(p);
  list.innerHTML = picks.slice(0, 4).map(card).join('');
}
function refreshCards() { renderCatalogue(); renderGift(); renderRelated(); save(); }
const OCCASION_NAMES = {daily: 'Everyday', office: 'Office', party: 'Evenings', festive: 'Festive', wedding: 'Weddings'};
const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
function renderProduct() {
  const container = $('#productPage');
  if (!container) return;
  const p = byId(Number(container.dataset.id));
  const saved = wishes.includes(p.id);
  // Only what a shopper needs: what it is made of and when to wear it (ring size only for rings).
  const rows = [['Material', p.material || SITE_CONFIG.material], ...(SITE_CONFIG.nickelFree ? [['Skin-friendly', 'Nickel-free']] : []), ...(SITE_CONFIG.hypoallergenic ? [['Skin-friendly', 'Hypoallergenic']] : []), ...(p.category === 'Rings' ? [['Fit', 'US sizes 6, 7 and 8']] : []), ['Wear it for', p.occasions.map(o => OCCASION_NAMES[o] || o).join(', ')]];
  const sizePicker = p.category === 'Rings' ? `<fieldset class="size-pick"><legend>Ring size <a class="size-link" href="care.html#sizeGuide">Size guide →</a></legend>${['6', '7', '8'].map((n, i) => `<label><input type="radio" name="size" value="Size ${n}" ${i === 1 ? 'checked' : ''}><span>US ${n}</span></label>`).join('')}</fieldset>` : '';
  container.innerHTML = `${galleryHtml(p)}
  <div class="product-copy"><div class="eyebrow">${p.category.toUpperCase()}${p.badge ? ' · ' + p.badge.toUpperCase() : ''}</div><h1>${p.name}</h1><a class="rating-link" id="ratingSummary" href="#reviews" hidden></a><div class="product-price">${priceHtml(p)}<small>Inclusive of all taxes</small></div><p class="material-note">${SITE_CONFIG.materialNote}</p>${fitBlock(p)}<ul class="perk-chips" id="perkChips" aria-label="Why you'll love it">${perkChips().map(perkChip).join('')}</ul>${p.tagline?`<p class="product-tagline">${p.tagline}</p>`:''}<p class="product-desc">${p.description}</p>${p.styleWith?`<p class="style-with"><b>Style it with:</b> ${p.styleWith}</p>`:''}
  <form id="productForm">${sizePicker}<div class="buy-row"><div class="qty-step" role="group" aria-label="Quantity"><button type="button" data-step="-1" aria-label="Decrease quantity">−</button><input id="productQty" type="number" value="1" min="1" max="10" aria-label="Quantity" required><button type="button" data-step="1" aria-label="Increase quantity">+</button></div><button class="cta solid add-bag" type="submit">Add to bag</button><button type="button" class="wish-round" id="productWish" aria-pressed="${saved}" aria-label="${saved ? 'Remove from wishlist' : 'Save to wishlist'}"><svg viewBox="0 0 24 24" ${saved ? 'style="fill:currentColor"' : ''}><path d="M12 21 3 12C-3 4 7-2 12 6c5-8 15-2 9 6Z"/></svg></button></div><button type="button" class="cta buy-now" id="buyNow">Buy now</button></form>
  <div class="purchase-info" aria-label="Delivery and exchange"><div class="pin-check" id="pinCheck"></div><p class="exchange-line">${icon(PERK_ICONS.exchange)}<span>7-day exchange; no change-of-mind refund. <a href="refund.html">Exchange policy</a></span></p></div>
  <section class="pdp-offers" id="pdpOffers" hidden aria-labelledby="pdpOffersTitle"><h2 id="pdpOffersTitle"><span aria-hidden="true">%</span> Offers for you</h2><div class="offer-rail"></div></section>
  <ul class="trust-row"><li>${icon('<rect x="3" y="8" width="18" height="13" rx="1"/><path d="M3 12h18M12 8v13M12 8c-2-4-7-4-6-1s6 1 6 1c2-4 7-4 6-1s-6 1-6 1"/>')}Ivory gift box</li><li>${icon('<path d="M4 20h4L19 9l-4-4L4 16v4Z M13 7l4 4"/>')}Handwritten note</li><li>${icon('<path d="M20 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20l1.1-4.2A8.5 8.5 0 1 1 20 11.5Z"/>')}Private styling</li><li>${icon('<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3Z M9 12l2 2 4-4"/>')}Secure checkout</li></ul>
  <div class="accordions"><details open><summary>Details</summary><table class="spec-table">${rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('')}</table></details><details><summary>Care</summary><p>Put it on last and take it off first. Keep it away from perfume, lotion and water, wipe it gently with a soft cloth after wearing and store it on its own in the NEVIQUE pouch or box.</p><a class="text-link" href="care.html">Full care guide →</a></details><details><summary>Delivery & exchange</summary><p>${SITE_CONFIG.shippingLong} Dispatched in 1–2 business days; delivery usually takes 3–5 business days after that. ${SITE_CONFIG.exchangeShort[0].toUpperCase() + SITE_CONFIG.exchangeShort.slice(1)} on unused pieces in their original box; no refunds for a change of mind. Read our <a href="shipping.html">shipping</a> and <a href="refund.html">returns &amp; exchange</a> policies.</p></details></div>
  <div class="share-row" id="shareRow"></div></div>`;
  const addCurrent = () => {
    const qty = Number($('#productQty').value);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) return Promise.reject(new Error('Choose a quantity between 1 and 10.'));
    const size = container.querySelector('input[name=size]:checked')?.value || 'One size';
    return addToBag(p.id, size, qty);
  };
  $('#productForm').addEventListener('submit', event => { event.preventDefault(); addCurrent().catch(showError); });
  // Buy now sets this piece to the chosen quantity (it never stacks on repeat or double clicks), then goes to checkout.
  let buying = false;
  $('#buyNow').addEventListener('click', async () => {
    if (buying) return;
    const b = $('#buyNow'); const qty = Number($('#productQty').value);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) { showError(new Error('Choose a quantity between 1 and 10.')); return; }
    const size = container.querySelector('input[name=size]:checked')?.value || 'One size';
    buying = true; b.disabled = true;
    try {
      const had = cart.find(i => i.id === p.id && i.size === size)?.qty || 0;
      if (had !== qty) await changeCart(p.id, size, qty);
      if (qty > had) document.dispatchEvent(new CustomEvent('nevique:add_to_cart', {detail: {items: [{id: p.sku || String(p.id), name: p.name, category: p.category, price: p.price, quantity: qty - had}], value: p.price * (qty - had)}}));
      location.href = 'checkout.html';
    } catch (e) { buying = false; b.disabled = false; showError(e); }
  });
  const worn = $('#seeWorn');
  if (worn) worn.onclick = () => { const shot = container.querySelector(`.pdp-shot[data-role="worn"]`); if (!shot) return; const track = shot.parentElement; track.scrollTo({left: shot.offsetLeft - track.offsetLeft, behavior: 'smooth'}); shot.scrollIntoView({behavior: 'smooth', block: 'center', inline: 'nearest'}); };
  setupShots(container);
  container.querySelectorAll('[data-step]').forEach(b => b.onclick = () => { const q = $('#productQty'); q.value = Math.max(1, Math.min(10, Number(q.value || 1) + Number(b.dataset.step))); });
  $('#productWish').addEventListener('click', () => toggleWish(p.id).then(() => { const on = wishes.includes(p.id); const b = $('#productWish'); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Remove from wishlist' : 'Save to wishlist'); b.querySelector('svg').style.fill = on ? 'currentColor' : ''; toast(on ? 'Saved to your wishlist.' : 'Removed from your wishlist.'); }).catch(showError));
  renderPdpOffers();
  // Scripts loaded after this one (tryon.js) may register their listener late, so keep the product.
  window.neviqueProduct = p;
  document.dispatchEvent(new CustomEvent('nevique:product', {detail: p}));
}
// ---- Product page: size & fit ----
// Only measured values from the catalogue's `fit` field are shown. Anything not yet measured is named as missing,
// never estimated. Earrings: drop length and weight per earring. Necklaces: chain length and extender length.
const FIT_FIELDS = {
  Earrings: [['dropLength', 'Drop length'], ['weightEach', 'Weight per earring']],
  Necklaces: [['chainLength', 'Chain length'], ['extender', 'Extender'], ['pendantSize', 'Pendant size']]
};
// ---- Product page: four-photo gallery ----
// Slot order: product → worn close-up → full look → detail. Necklaces open on the worn close-up instead. Roles come from the asset name suffix
// (-model/-worn, -look, -detail/-close); empty slots fall back to the piece's other real photos (box, full chain).
const SHOT_ROLES = [['worn', /-(model|worn)$/], ['look', /-look$/], ['detail', /-(detail|close)$/]];
const SHOT_LABEL = {product: 'Product', worn: 'Worn', look: 'Full look', detail: 'Detail', box: 'In the gift box', more: 'Another view'};
function galleryShots(p) {
  const all = Array.isArray(p.gallery) && p.gallery.length ? p.gallery : [];
  const first = all[0];
  const shots = [{src: first ? `assets/${first}.jpg${PHOTO_V}` : imgSrc(p), role: 'product'}];
  const used = new Set([first]);
  for (const [role, re] of SHOT_ROLES) { const g = all.find(x => !used.has(x) && re.test(x)); if (g) { used.add(g); shots.push({src: `assets/${g}.jpg${PHOTO_V}`, role}); } }
  for (const g of all) { if (shots.length >= 4) break; if (!used.has(g)) { used.add(g); shots.push({src: `assets/${g}.jpg${PHOTO_V}`, role: /-box$/.test(g) ? 'box' : 'more'}); } }
  const top = shots.slice(0, 4);
  if (p.category === 'Necklaces') top.sort((a, b) => (b.role === 'worn') - (a.role === 'worn'));
  return top;
}
function galleryHtml(p) {
  const shots = galleryShots(p);
  const alt = s => s.role === 'product' ? `${p.name}, ${p.category.toLowerCase()} in a polished finish` : `${p.name} — ${SHOT_LABEL[s.role].toLowerCase()}`;
  const figs = shots.map((s, i) => `<figure class="pdp-shot${i ? '' : ' zoom-frame'}" ${i ? '' : 'id="zoomFrame"'} data-role="${s.role}"><img ${i ? '' : 'id="detailPhoto"'} src="${s.src}" alt="${alt(s)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} ${i ? '' : imgFallback}></figure>`).join('');
  const dots = shots.length > 1 ? `<div class="shot-dots" aria-hidden="true">${shots.map((_, i) => `<span class="${i ? '' : 'on'}"></span>`).join('')}</div>` : '';
  return `<div class="product-gallery"><div class="pdp-shots" data-count="${shots.length}" aria-label="${shots.length} photos of ${p.name}">${figs}</div>${dots}</div>`;
}
function setupShots(root) {
  const track = root.querySelector('.pdp-shots'), dots = root.querySelectorAll('.shot-dots span');
  if (!track || !dots.length) return;
  track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); dots.forEach((d, k) => d.classList.toggle('on', k === i)); }, {passive: true});
}
const wornShot = p => Array.isArray(p.gallery) ? p.gallery.findIndex(g => /-(model|worn)$/.test(g)) : -1;
function fitBlock(p) {
  const fields = FIT_FIELDS[p.category];
  if (!fields) return '';
  const fit = p.fit || {};
  const known = fields.filter(([k]) => fit[k]);
  const required = fields.filter(([k]) => k !== 'pendantSize');
  const missing = required.filter(([k]) => !fit[k]).map(([, label]) => label.toLowerCase());
  const shot = wornShot(p);
  const ask = `https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent(`Hi NEVIQUE, could you share the exact size of ${p.name}?`)}`;
  const list = known.length ? `<dl class="fit-list">${known.map(([k, label]) => `<div><dt>${label}</dt><dd>${escapeText(fit[k])}</dd></div>`).join('')}</dl>` : '';
  const gap = missing.length ? `<p class="fit-gap">${missing.join(' and ').replace(/^./, c => c.toUpperCase())} ${missing.length > 1 ? 'are' : 'is'} being measured. <a href="${ask}" target="_blank" rel="noopener">Ask us for the exact size</a></p>` : '';
  const worn = shot > 0 ? `<button type="button" class="fit-worn" id="seeWorn" data-worn-shot="${shot}">See it ${p.category === 'Earrings' ? 'on the ear' : 'worn'} →</button>` : '';
  return `<section class="fit-box" aria-labelledby="fitTitle"><h2 id="fitTitle">Size &amp; fit</h2>${list}${gap}${worn}</section>`;
}
// ---- Product page: MRP, perk chips and offers ----
function priceHtml(p) {
  const off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
  return (off ? `<s class="mrp" aria-label="Original price ${money(p.mrp)}">${money(p.mrp)}</s>` : '') + `<span class="now">${money(p.price)}</span>` + (off >= 1 ? `<span class="off-badge">${off}% OFF</span>` : '');
}
const PERK_ICONS = {
  tarnish: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><path d="M12 8l1.2 2.8L16 12l-2.8 1.2L12 16l-1.2-2.8L8 12l2.8-1.2Z"/>',
  skin: '<path d="M12 21c-4-2-7-5.5-7-10V6l7-3 7 3v5c0 4.5-3 8-7 10Z"/><path d="M9 12.5c1 1.5 2 2 3 2s2-.5 3-2"/>',
  exchange: '<path d="M4 9h13l-3-3M20 15H7l3 3"/>',
  ship: '<path d="M2 7h12v9H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/>',
  cod: '<rect x="2.5" y="6" width="19" height="12" rx="1.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9v.01M18 15v.01"/>',
  gift: '<rect x="3.5" y="9" width="17" height="4"/><path d="M5 13v8h14v-8M12 9v12M12 9C9 9 6.5 7.8 7.5 5.6 8.6 3.5 11 5 12 9Zm0 0c3 0 5.5-1.2 4.5-3.4C15.4 3.5 13 5 12 9Z"/>'
};
function perkChips() {
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  return [['tarnish', 'Anti-tarnish'],
    ...(SITE_CONFIG.nickelFree ? [['skin', 'Skin-safe · nickel-free']] : []),
    ...(SITE_CONFIG.hypoallergenic ? [['skin', 'Hypoallergenic']] : []),
    ...(SITE_CONFIG.freeShippingThreshold === 0 ? [['ship', 'Free shipping, prepaid']] : []),
    ['gift', 'Gift-ready box']];
}
const perkChip = ([icon, label]) => `<li><span class="perk-icon"><svg viewBox="0 0 24 24" aria-hidden="true">${PERK_ICONS[icon]}</svg></span>${escapeText(label)}</li>`;
async function renderPdpOffers() {
  const box = $('#pdpOffers');
  if (!box) return;
  let data;
  try { data = await loadOffers(); } catch { return; }
  const chips = $('#perkChips');
  if (data.cod?.enabled && chips && !chips.querySelector('[data-cod]')) chips.insertAdjacentHTML('beforeend', perkChip(['cod', 'Cash on delivery']).replace('<li>', '<li data-cod>'));
  const list = (data.coupons || []).filter(c => c.eligible || !data.signedIn);
  if (!list.length) { box.hidden = true; return; }
  box.hidden = false;
  box.querySelector('.offer-rail').innerHTML = list.map(c => {
    const have = c.claimed || c.code === appliedCoupon;
    const shown = c.popup && !have && !data.signedIn ? c.code.slice(0, 3) + '•'.repeat(Math.max(3, c.code.length - 3)) : c.code;
    return `<article class="pdp-offer"><div class="po-head"><span class="po-icon" aria-hidden="true">%</span><div><b>${escapeText(c.title || c.label || c.code)}</b><small>${escapeText((c.terms || []).join(' · '))}</small></div></div><div class="po-code"><span>${escapeText(shown)}</span><button type="button" data-collect="${escapeText(c.code)}" ${have ? 'disabled' : ''}>${have ? 'Collected ✓' : 'Collect'}</button></div></article>`;
  }).join('');
  box.querySelectorAll('[data-collect]').forEach(b => b.onclick = async () => {
    const code = b.dataset.collect;
    if (!currentUser) { location.href = `signin.html?mode=signup&offer=${encodeURIComponent(code)}&return_to=${encodeURIComponent(location.pathname + location.search)}`; return; }
    b.disabled = true;
    try { await api('coupons/claim', {code}); } catch (e) { if (e.status && e.status !== 409) { b.disabled = false; showError(e); return; } }
    setCoupon(code); b.textContent = 'Collected ✓';
    try { await navigator.clipboard.writeText(code); } catch {}
    toast(`${code} collected. It will be applied at checkout.`);
    loadOffers(true).catch(() => {});
  });
}
function bagLine(item, index) {
  const p = byId(item.id);
  return `<div class="bag-item"><a href="${productUrl(p.id)}"><img src="${imgSrc(p)}" alt="${p.name}" ${imgFallback}></a><div><a href="${productUrl(p.id)}"><strong>${p.name}</strong></a><p>${item.size}<br>${p.mrp > p.price ? `<s class="mrp">${money(p.mrp)}</s> ` : ''}${money(p.price)}</p><div class="quantity"><button data-quantity="${index}" data-delta="-1" aria-label="Decrease ${p.name} quantity">−</button><span>${item.qty}</span><button data-quantity="${index}" data-delta="1" aria-label="Increase ${p.name} quantity" ${item.qty >= 99 ? 'disabled' : ''}>+</button><button class="remove" data-remove="${index}">Remove</button></div></div><span class="line-total">${money(p.price * item.qty)}</span></div>`;
}
function subtotal() { return cart.reduce((sum, item) => sum + byId(item.id).price * item.qty, 0); }
function renderBag() {
  $('#bagItems').innerHTML = cart.length ? cart.map(bagLine).join('') : '<p>Your bag is empty.</p><a class="cta" href="collection.html">Explore the collection →</a>';
  $('#bagSummary').innerHTML = cart.length ? `<div class="total"><span>Subtotal</span><strong>${money(subtotal())}</strong></div><p class="demo-note">${SITE_CONFIG.shippingShort} · ${SITE_CONFIG.exchangeShort} · Every piece arrives in the ivory NEVIQUE box.</p><a class="cta solid" href="checkout.html">Checkout ${arrow}</a>` : '';
  renderCheckout();
  save();
}
function resetFilters() {
  category = pageCategory || 'All'; wishlist = false;
  if ($('#occasion')) $('#occasion').value = '';
  if ($('#query')) $('#query').value = '';
  if ($('#sort')) $('#sort').value = 'featured';
  renderCatalogue();
}
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.filter) { category = button.dataset.filter; renderCatalogue(); }
  if (button.hasAttribute('data-reset')) resetFilters();
  if (button.dataset.wish !== undefined) toggleWish(Number(button.dataset.wish)).catch(showError);
  if (button.dataset.quantity !== undefined) {
    const item = cart[Number(button.dataset.quantity)];
    changeCart(item.id, item.size, item.qty + Number(button.dataset.delta)).catch(showError);
    return;

    const index = Number(button.dataset.quantity);
    cart[index].qty = Math.min(99, cart[index].qty + Number(button.dataset.delta));
    if (cart[index].qty <= 0) cart.splice(index, 1);
    renderBag();
  }
  if (button.dataset.remove !== undefined) { const item=cart[Number(button.dataset.remove)]; changeCart(item.id,item.size,0).catch(showError); }
  if (button.classList.contains('close')) button.closest('dialog').close();
  if (button.dataset.shot !== undefined) { $('#detailPhoto').src = button.querySelector('img').src; document.querySelectorAll('[data-shot]').forEach(x => { const on = x === button; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); }
  if (button.dataset.view) {
    $('#detailPhoto').classList.toggle('zoomed', button.dataset.view === 'detail');
    document.querySelectorAll('[data-view]').forEach(control => {
      const active = control === button;
      control.classList.toggle('active', active);
      control.setAttribute('aria-pressed', active);
    });
  }
});
$('#bagBtn').onclick = () => { renderBag(); $('#bagDialog').showModal(); };
$('#searchBtn').onclick = () => { $('#searchDialog').showModal(); $('#globalQuery').focus(); };
$('#menuBtn').onclick = () => $('#menuDialog').showModal();
if ($('#query')) { $('#query').value = params.get('q') || ''; $('#query').oninput = renderCatalogue; }
if ($('#sort')) $('#sort').onchange = renderCatalogue;
if ($('#occasion')) { if (params.get('occasion')) $('#occasion').value = params.get('occasion'); $('#occasion').onchange = renderCatalogue; }
if ($('#resetFilters')) $('#resetFilters').onclick = resetFilters;
if ($('#giftStyle')) {
  $('#giftStyle').onchange = renderGift;
  $('#giftBudget').onchange = renderGift;
  const savedNote = read('nevique-note', '');
  $('#giftMessage').value = typeof savedNote === 'string' ? savedNote.slice(0, 180) : '';
  const updateNote = () => {
    const text = $('#giftMessage').value;
    $('#notePreview').textContent = text || 'For all the ordinary days you make extraordinary.';
    $('#noteCount').textContent = `${text.length} / 180`;
  };
  $('#giftMessage').oninput = updateNote;
  $('#saveNote').onclick = () => toast(persist('nevique-note', $('#giftMessage').value) ? 'Gift note saved on this browser.' : 'Browser storage is unavailable. Please copy your note.');
  updateNote();
}
document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
}));
if (params.get('edit') === 'bestsellers' && $('#resultCount')) {
  const heading = document.querySelector('#shop h2');
  if (heading) heading.innerHTML = 'Shop <em>bestsellers.</em>';
}
renderCatalogue();
boot();

// Server-backed commerce. Browser totals are display only; quotes/orders are priced in API.
async function api(path, data) {
  const response = await fetch('/api/' + path, data === undefined ? {credentials:'same-origin'} : {method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result = await response.json();
  if (!response.ok) { const error = new Error(result.error || 'Request failed'); error.status=response.status; error.field=result.field; throw error; }
  return result;
}
function showError(error) { toast(error.message); if(error.status===401)location.href=signinUrl(); }
function acceptState(state) { const known=i=>!products.length||byId(typeof i==='object'?i.id:i); cart=state.cart.filter(known); wishes=state.wishes.filter(known); refreshCards(); if($('#bagDialog').open)renderBag(); if($('#checkoutItems'))renderCheckout(); }
/* Guest bag: shoppers can add to bag and save pieces without an account. It lives on this device
   and moves into their account the moment they sign in (sign-in is only needed to place the order). */
const GUEST_KEY = 'nevique-guest-bag';
const guestRead = () => { try { const g = JSON.parse(localStorage.getItem(GUEST_KEY) || '{}'); return {cart: Array.isArray(g.cart) ? g.cart : [], wishes: Array.isArray(g.wishes) ? g.wishes : []}; } catch { return {cart: [], wishes: []}; } };
const guestWrite = g => { try { localStorage.setItem(GUEST_KEY, JSON.stringify(g)); } catch {} };
function guestState() {
  const g = guestRead();
  return {cart: g.cart.filter(i => byId(i.id)).map(i => { const p = byId(i.id); return {id: p.id, size: i.size, qty: i.qty, name: p.name, price: p.price, image: p.image, slug: p.slug, stock: p.stock, active: 1, available: p.stock >= i.qty}; }), wishes: g.wishes.filter(id => byId(id))};
}
async function mergeGuestBag() {
  const g = guestRead();
  if (!g.cart.length && !g.wishes.length) return;
  const left = {cart: [], wishes: []};
  for (const i of g.cart) { if (!byId(i.id)) continue; const have = cart.find(c => c.id === i.id && c.size === i.size); try { acceptState(await api('cart', {id: i.id, size: i.size, qty: Math.min(10, (have?.qty || 0) + i.qty)})); } catch { left.cart.push(i); } }
  for (const id of g.wishes) if (byId(id) && !wishes.includes(id)) { try { acceptState(await api('wishlist', {id, saved: true})); } catch { left.wishes.push(id); } }
  // Remove only what reached the account, so a failed request never drops a piece from the bag.
  if (left.cart.length || left.wishes.length) guestWrite(left); else try { localStorage.removeItem(GUEST_KEY); } catch {}
}
async function changeCart(id,size,qty) { if(!currentUser){ const g=guestRead(); const q=Math.max(0,Math.min(10,qty)); const i=g.cart.findIndex(x=>x.id===id&&x.size===size); if(i>=0){ if(q) g.cart[i].qty=q; else g.cart.splice(i,1); } else if(q) g.cart.push({id,size,qty:q}); guestWrite(g); acceptState(guestState()); return; } const state=await api('cart',{id,size,qty:Math.max(0,Math.min(10,qty))});acceptState(state); }
async function addToBag(id,size,qty) { const previous=cart.find(p=>p.id===id&&p.size===size);await changeCart(id,size,(previous?.qty||0)+qty);toast('Added to your bag.');const p=byId(id);if(p)document.dispatchEvent(new CustomEvent('nevique:add_to_cart',{detail:{items:[{id:p.sku||String(p.id),name:p.name,category:p.category,price:p.price,quantity:qty}],value:p.price*qty}})); }
async function toggleWish(id) { if(!currentUser){ const g=guestRead(); g.wishes=g.wishes.includes(id)?g.wishes.filter(x=>x!==id):[...g.wishes,id]; guestWrite(g); acceptState(guestState()); return; } acceptState(await api('wishlist',{id,saved:!wishes.includes(id)})); }
let quoteSequence=0;
const escapeText=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function checkoutPin(){const f=$('#shipForm');const pin=f?.elements.pincode?.value||'';return /^[1-9]\d{5}$/.test(pin)?pin:'';}
function couponStatus(text,kind){const s=$('#couponStatus');if(!s)return;s.textContent=text||'';s.className='coupon-status'+(kind?' '+kind:'');}
async function renderCouponList(){
 const root=$('#couponList');if(!root||!currentUser)return;
 let data;try{data=await loadOffers();}catch{root.innerHTML='';return;}
 root.innerHTML=data.coupons.map(c=>{const on=c.code===appliedCoupon;return `<article class="coupon-chip${on?' on':''}${c.eligible?'':' off'}"><div class="coupon-chip-top"><span class="coupon-code">${escapeText(c.code)}</span>${c.claimed?'<span class="coupon-saved">Saved</span>':''}${c.eligible?`<button type="button" class="coupon-apply" data-coupon="${escapeText(c.code)}" aria-pressed="${on}">${on?'Applied ✓':'Apply'}</button>`:''}</div><b>${escapeText(c.title)}</b><small>${escapeText((c.terms||[]).join(' · '))}</small>${c.eligible?'':`<small class="coupon-why">${escapeText(c.reason||'')}</small>`}</article>`;}).join('');
 root.querySelectorAll('[data-coupon]').forEach(b=>b.onclick=()=>{if(b.dataset.coupon===appliedCoupon){setCoupon('');couponStatus('Coupon removed.');renderCheckout();return;}applyCoupon(b.dataset.coupon);});
}
async function applyCoupon(code){code=String(code||'').trim().toUpperCase().replace(/\s+/g,'');if(!code){couponStatus('Enter a coupon code.','bad');return;}
 const prev=appliedCoupon;setCoupon(code);const ok=await renderCheckout({fromApply:true});
 if(!ok&&prev&&prev!==code){setCoupon(prev);renderCheckout();}}
async function renderCheckout(opts={}) {
 if(!$('#checkoutItems'))return;
 $('#checkoutItems').innerHTML=cart.length?cart.map(bagLine).join(''):'<div class="empty-state"><h2>Your bag is empty.</h2><a class="text-link" href="collection.html">Explore the collection →</a></div>';
 // Only one next step at a time: sign in (signed out), explore (empty bag), or the order request form.
 const step=!currentUser?(cart.length?'signin':'empty'):(cart.length?'order':'empty');
 const co=document.querySelector('.checkout-page');if(co)co.dataset.step=step;
 for(const s of ['#shipForm','#payNote','#placeRequest'])if($(s))$(s).hidden=step!=='order';
 if($('#couponBox'))$('#couponBox').hidden=step!=='order';
 if(step==='signin'){const n=cart.reduce((t,i)=>t+i.qty,0);$('#checkoutTotal').innerHTML=`<div class="total"><span>Subtotal · ${n} ${n===1?'piece':'pieces'}</span><strong>${money(subtotal())}</strong></div><a class="cta solid signin-next" href="signin.html?return_to=%2Fcheckout.html">Sign in to continue</a><p class="guest-note">Your bag stays saved on this device and moves into your account when you sign in. Next you add delivery details and send an order request; nothing is charged at checkout.</p>`;return;}
 if(step==='empty'){$('#checkoutTotal').innerHTML='<a class="text-link" href="collection.html">Explore the collection →</a>';return;}
 // Auto-apply a coupon the customer unlocked (e.g. from the welcome popup), once per page load.
 if(!appliedCoupon&&!autoApplied){autoApplied=true;try{const d=await loadOffers();const c=d.coupons.find(x=>x.claimed&&x.eligible);if(c){setCoupon(c.code);opts.auto=c.code;}}catch{}}
 const sequence=++quoteSequence;
 document.querySelectorAll('input[name=payment]').forEach(r=>r.checked=r.value===payMethod);
 try{
  let q;
  try{q=await api('quote',{promo:appliedCoupon,payment:payMethod,pincode:checkoutPin()});}
  catch(error){
   if(error.field==='promo'&&appliedCoupon){const bad=appliedCoupon;setCoupon('');couponStatus(opts.auto?`${bad} could not be applied: ${error.message}`:error.message,'bad');if($('#couponCode'))$('#couponCode').value=bad;q=await api('quote',{promo:'',payment:payMethod,pincode:checkoutPin()});if(sequence!==quoteSequence)return false;paintQuote(q);return false;}
   if(error.field==='payment'&&payMethod==='cod'){setPayment('prepaid');toast(error.message);return renderCheckout(opts);}
   throw error;}
  if(sequence!==quoteSequence)return true;
  paintQuote(q);
  if(q.coupon&&(opts.fromApply||opts.auto)){couponStatus(opts.auto?`${q.coupon.code} from your account is applied. You save ${money(q.discount/100)}.`:`${q.coupon.code} applied. You save ${money(q.discount/100)}.`,'ok');if($('#couponCode'))$('#couponCode').value='';}
  return true;
 }catch(error){$('#checkoutTotal').textContent=error.message;if($('#placeRequest'))$('#placeRequest').disabled=true;return false;}
}
function paintQuote(q){
 const codFeeText=money(q.cod.fee/100);
 $('#checkoutTotal').innerHTML=`<div class="total"><span>Subtotal</span><strong>${money(q.subtotal/100)}</strong></div>${q.discount?`<div class="discount-row"><span>${escapeText(q.coupon.code)} · ${escapeText(q.coupon.label)}<button type="button" class="coupon-remove" id="couponRemove" aria-label="Remove coupon ${escapeText(q.coupon.code)}">Remove</button></span><strong>−${money(q.discount/100)}</strong></div>`:''}${q.codFee?`<div class="discount-row fee-row"><span>Cash on delivery fee</span><strong>+${money(q.codFee/100)}</strong></div>`:''}<div class="total grand"><span>Total</span><strong>${money(q.total/100)}</strong></div>${q.discount?`<p class="you-save">You save ${money(q.discount/100)} on this order ✦</p>`:''}<p class="demo-note">Inclusive of all taxes · ${SITE_CONFIG.shippingShort} · ${SITE_CONFIG.exchangeShort}</p>`;
 if($('#couponRemove'))$('#couponRemove').onclick=()=>{setCoupon('');couponStatus('Coupon removed.');renderCheckout();};
 const cod=$('#payCod');if(cod){cod.disabled=!q.cod.available;cod.closest('.pay-card').classList.toggle('off',!q.cod.available);$('#codNote').textContent=q.cod.available?`Pay in cash or UPI to the courier when it arrives. ${codFeeText} cash handling fee.`:q.cod.reason;}
 const note=$('#payNote');if(note)note.innerHTML=payMethod==='cod'?`<strong>What happens next</strong><p>This sends a cash-on-delivery order request. NEVIQUE calls you to confirm availability and delivery before dispatch, then you pay ${money(q.total/100)} to the courier in cash or UPI. Pay online next time to skip the ${codFeeText} fee.</p>`:`<strong>What happens next</strong><p>This sends an order request; nothing is charged now. NEVIQUE confirms availability and delivery with you, then sends a secure UPI / card payment link. Your order is confirmed once you pay.</p>`;
 const btn=$('#placeRequest');if(btn&&!btn.dataset.busy){btn.disabled=!cart.length;btn.textContent=payMethod==='cod'?`Request COD order · ${money(q.total/100)}`:`Request order · ${money(q.total/100)}`;}
 renderCouponList();
}
function setupCheckoutOffers(){
 const form=$('#couponForm');if(form)form.onsubmit=e=>{e.preventDefault();applyCoupon($('#couponCode').value);};
 if($('#couponCode'))$('#couponCode').addEventListener('input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,20);});
 document.querySelectorAll('input[name=payment]').forEach(r=>r.addEventListener('change',()=>{if(r.checked){setPayment(r.value);renderCheckout();}}));
 const pin=$('#shipForm')?.elements.pincode;let t;if(pin)pin.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>{if(checkoutPin()||!pin.value)renderCheckout();},400);});
}
function el(tag,text,className){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;}
async function renderAccount(){if(!$('#accountInfo'))return;const root=$('#accountInfo');root.replaceChildren();if(!currentUser){root.innerHTML='<p>Sign in to keep your bag, wishlist and orders with you on every device.</p><a class="cta" href="signin.html?return_to=%2Faccount.html">Sign in or create an account →</a>';$('#orderHistory').textContent='Your orders appear here after sign-in.';return;}
 root.append(el('h3',currentUser.name),el('p',currentUser.email?'Signed in as '+currentUser.email+'. Your selections are saved to this account.':'Signed in. Your selections are saved securely to this account.'));if(currentUser.platform){const a=el('a','Sign out','text-link');a.href='/signout-with-chatgpt?return_to=%2F';a.target='_top';root.append(a);}else{const b=el('button','Sign out','text-link');b.onclick=signOut;root.append(b);}
 renderWallet();try{const {orders}=await api('orders');const list=$('#orderHistory');list.replaceChildren();if(!orders.length)list.append(el('p','No orders yet. When you place an order request it will appear here with its status.'));const STATUS={requested:'Order requested · we will confirm shortly',confirmed:'Confirmed',shipped:'On its way',delivered:'Delivered',cancelled:'Cancelled',test_saved:'Order saved'};const STEPS=['requested','confirmed','shipped','delivered'];for(const order of orders){const card=el('article',undefined,'order-card');const step=STEPS.indexOf(order.status);const track=el('ol',undefined,'order-track');STEPS.forEach((st,i)=>{const li=el('li',st[0].toUpperCase()+st.slice(1));if(step>=i)li.className='done';track.append(li);});card.append(el('span','ORDER · '+order.id.slice(0,8).toUpperCase(),'eyebrow'),el('h3',money(order.total/100)),el('p',STATUS[order.status]||order.status,'order-status s-'+order.status));if(order.status!=='cancelled'&&step>=0)card.append(track);card.append(el('p',new Date(order.created_at+'Z').toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})),el('p',order.items.map(p=>`${p.name} · ${p.size} × ${p.qty}`).join(' / ')));if(order.status!=='cancelled'){const rv=el('p',undefined,'order-review');rv.append(el('span','Verified-buyer reviews: '));order.items.forEach((it,i)=>{const prod=byId(it.id);if(!prod)return;const a=el('a',(i?' · ':'')+'Review '+prod.name,'text-link');a.href=productUrl(prod.id)+'#reviews';rv.append(a);});if(rv.children.length>1)card.append(rv);}const pay=order.payment_method==='cod'?(order.payment_status==='paid'?'Cash on delivery · paid':`Cash on delivery · ${money(order.total/100)} due on delivery`):(order.payment_status==='paid'?'Paid online':'Pay online · secure link after confirmation');card.append(el('p',pay+(order.promo?` · ${order.promo} applied (−${money(order.discount/100)})`:''),'order-pay'));if(order.ship_city)card.append(el('small',`Delivering to ${order.ship_name}, ${order.ship_city} ${order.ship_pincode}${order.gift_wrap?' · Gift note included':''}`));list.append(card);}}catch(e){$('#orderHistory').textContent=e.message;}
}
async function renderWallet(){const root=$('#accountOffers');if(!root)return;try{const d=await loadOffers(true);const list=d.coupons.filter(c=>c.claimed||c.eligible);root.innerHTML=list.length?`<div class="wallet">${list.map(c=>`<article class="coupon-chip${c.eligible?'':' off'}"><div class="coupon-chip-top"><span class="coupon-code">${escapeText(c.code)}</span>${c.claimed?'<span class="coupon-saved">Unlocked</span>':''}</div><b>${escapeText(c.title)}</b><small>${escapeText((c.terms||[]).join(' · '))}</small>${c.eligible?'<small class="coupon-ok">Ready to use at checkout</small>':`<small class="coupon-why">${escapeText(c.reason||'')}</small>`}</article>`).join('')}</div>`:'<p>No offers right now. New ones appear here first.</p>';}catch{root.textContent='';}}
let lastResult=null;
function displayStylist(result){lastResult=result;const root=$('#stylistResult');root.replaceChildren();root.append(el('span',result.modeLabel,'eyebrow'),el('p',result.text,'stylist-response'));if(result.notice)root.append(el('small',result.notice));
 for(const set of result.sets){const box=el('section',undefined,'style-set');box.append(el('h3',set.name),el('p',`${money(set.total)} total · curated pairing`));const row=el('div',undefined,'set-pieces');for(const p of set.items){const a=el('a');a.href=productUrl(p.id);const img=el('img');img.src=imgSrc(p);img.onerror=()=>{img.onerror=null;img.src=PLACEHOLDER};img.alt=p.name;a.append(img,el('span',p.name),el('small',money(p.price)));row.append(a);}box.append(row);if(set.items.some(p=>p.category==='Rings'))box.append(el('p','Ring in this pairing defaults to US 7. Change the size on its product page if needed.','demo-note'));const add=el('button','Add this pairing to my bag →','text-link');add.onclick=async()=>{add.disabled=true;try{for(const p of set.items)await addToBag(p.id,p.category==='Rings'?'Size 7':'One size',1);toast('Pairing saved to your bag.');}catch(e){showError(e);}finally{add.disabled=false}};box.append(add);root.append(box);}
 if(result.picks.length){root.append(el('h3','Explore each piece'));const list=el('div',undefined,'products stylist-products');list.innerHTML=result.picks.map(card).join('');root.append(list);}
}
async function loadHistory(){if(!$('#stylistHistory')||!currentUser)return;try{const {sessions}=await api('stylist/history');const root=$('#stylistHistory');root.replaceChildren();if(!sessions.length)root.append(el('p','Your discoveries will be saved here.'));for(const session of sessions){const b=el('button',`${session.result.preferences.occasion} · ${money(session.result.preferences.budget)} · ${session.result.picks.length} picks`,'history-chip');b.onclick=()=>displayStylist(session.result);root.append(b);}}catch(e){$('#stylistHistory').textContent=e.message;}}
// ---- Accounts ----
function markAccount(){const a=$('#accountBtn');if(!a)return;a.classList.toggle('signed-in',!!currentUser);a.setAttribute('aria-label',currentUser?'Your account ('+currentUser.name+')':'Sign in');a.href=currentUser?'account.html':signinUrl();const i=a.querySelector('.initial');if(i)i.textContent=currentUser?currentUser.name.trim().charAt(0).toUpperCase():'';}
async function signOut(){try{await api('auth/logout',{});}catch{}location.href='index.html';}
function safeReturn(){const r=params.get('return_to')||'';return /^\/(?!\/)[^\s]*$/.test(r)&&!r.startsWith('/signin')?(r.replace(/^\//,'')||'index.html'):'account.html';}
function setupSignin(){const page=$('#authPage');if(!page)return;
 const show=mode=>{page.dataset.mode=mode;document.querySelectorAll('[data-auth-tab]').forEach(t=>{const on=t.dataset.authTab===mode;t.classList.toggle('on',on);t.setAttribute('aria-selected',on);});$('#authName').closest('label').hidden=mode!=='signup';$('#authName').required=mode==='signup';$('#authPassword').autocomplete=mode==='signup'?'new-password':'current-password';$('#authSubmit').textContent=mode==='signup'?'Create my account':'Sign in';$('#authTitle').innerHTML=mode==='signup'?'Join <em>NEVIQUE.</em>':'Welcome <em>back.</em>';$('#authStatus').textContent='';};
 document.querySelectorAll('[data-auth-tab]').forEach(t=>t.onclick=()=>show(t.dataset.authTab));
 const offerCode=String(params.get('offer')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,20);
 if(offerCode){const banner=document.createElement('div');banner.className='unlock-banner';banner.innerHTML=`<span class="unlock-ticket">${offerCode}</span><p><b>One step to unlock your offer.</b> Create an account or sign in, and ${offerCode} is saved to it and applied automatically at checkout.</p>`;$('#authForm').before(banner);}
 show(params.get('mode')==='signup'||(offerCode&&params.get('mode')!=='login')?'signup':'login');
 const gBtn=$('#googleBtn');if(gBtn){const q=new URLSearchParams();if(params.get('return_to'))q.set('return_to',params.get('return_to'));if(offerCode)q.set('offer',offerCode);gBtn.href='/api/auth/google/start'+(q.toString()?'?'+q:'');gBtn.onclick=()=>{gBtn.setAttribute('aria-disabled','true');gBtn.querySelector('span').textContent='Opening Google…';};
  if(window.googleReady!==false){gBtn.hidden=false;$('#authOr').hidden=false;}}
 const gMsg={unavailable:'Google sign-in is not switched on yet. Please use your email for now.',cancelled:'Google sign-in was cancelled.',expired:'That sign-in link expired. Please try again.',unverified:'Your Google email is not verified, so we could not sign you in.',busy:'Too many attempts. Please wait a minute and try again.',failed:'We could not sign you in with Google. Please try again.'}[params.get('google')];
 if(gMsg)$('#authStatus').textContent=gMsg;
 if(currentUser){$('#authStatus').textContent='You are already signed in as '+currentUser.email+'.';if(offerCode)claimOffer(offerCode).then(()=>location.href=safeReturn());}
 $('#authForm').onsubmit=async e=>{e.preventDefault();const mode=page.dataset.mode;const b=$('#authSubmit');b.disabled=true;$('#authStatus').textContent='';
  try{await api('auth/'+(mode==='signup'?'signup':'login'),{name:$('#authName').value,email:$('#authEmail').value,password:$('#authPassword').value});if(offerCode)await claimOffer(offerCode);location.href=safeReturn();}
  catch(error){$('#authStatus').textContent=error.message;b.disabled=false;}};}
// Save an unlocked offer to the account; if the account cannot use it (e.g. not a first order) say so on the next page.
async function claimOffer(code){try{await api('coupons/claim',{code});setCoupon(code);try{sessionStorage.setItem('nevique-unlocked',code);}catch{}}catch(e){try{sessionStorage.setItem('nevique-offer-note',e.message);}catch{}}}
async function boot(){
 try{const slow=(p,ms)=>Promise.race([api(p),new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),ms))]);const [catalog,profile]=await Promise.all([slow('products',8000).catch(()=>fetch('products-fallback.json').then(r=>{if(!r.ok)throw new Error('Catalogue unavailable');window.neviqueOffline=true;return r.json();})),slow('me',8000).catch(()=>({user:null}))]);products=catalog.products;products.forEach(p=>{slugs[p.id]=p.slug;p.label=p.category.toUpperCase();});catalogueReady=true;currentUser=profile.user;window.googleReady=!!profile.googleReady;markAccount();if(currentUser){const state=await api('state');cart=state.cart;wishes=state.wishes;$('#menuAccountLabel').textContent='MY ACCOUNT & ORDERS →';await mergeGuestBag();}else{const g=guestState();cart=g.cart;wishes=g.wishes;}
 setupCheckoutOffers();renderProduct();refreshCards();renderCheckout();renderAccount();setupSignin();
 try{const n=sessionStorage.getItem('nevique-offer-note');if(n){sessionStorage.removeItem('nevique-offer-note');setTimeout(()=>toast(n),400);}}catch{}
 try{const u=sessionStorage.getItem('nevique-unlocked');if(u){sessionStorage.removeItem('nevique-unlocked');setTimeout(()=>toast(`${u} unlocked ✦ It applies automatically at checkout.`),400);}}catch{}
 document.dispatchEvent(new CustomEvent('nevique:ready'));
 if($('#stylistMode'))$('#stylistMode').textContent=profile.aiReady?'Your AI stylist, picking only from our catalogue.':'Your stylist, picking only from our catalogue.';
 if($('#stylistForm')){$('#stylistForm').onsubmit=async event=>{event.preventDefault();const button=$('#askStylist');button.disabled=true;button.textContent='Finding your pieces…';try{const result=await api('stylist',{message:$('#styleMessage').value,budget:Number($('#styleBudget').value),occasion:$('#styleOccasion').value,finish:$('#styleFinish').value,category:$('#styleCategory').value});displayStylist(result);loadHistory();}catch(error){$('#stylistResult').textContent=error.message;if(error.status===401)showError(error);}finally{button.disabled=false;button.textContent='Find my pieces →';}};loadHistory();}
 if($('#accountBag'))$('#accountBag').onclick=()=>{renderBag();$('#bagDialog').showModal();};
 }catch(error){toast('Unable to load the store: '+error.message);if($('#products')){$('#products').removeAttribute('aria-busy');$('#products').innerHTML='<p>We could not load the catalogue. Please reload to try again.</p>';setCount('');}}
}

// Progressive enhancement: content stays visible when motion is disabled.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
 const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) {entry.target.classList.add('is-visible');observer.unobserve(entry.target);}
 }), {threshold:0.06});
 document.querySelectorAll('.editorial, .craft-section, .look-story').forEach(el => {el.classList.add('reveal-ready');observer.observe(el);});
}

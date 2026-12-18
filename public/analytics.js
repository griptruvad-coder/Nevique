/* Analytics + cookie consent.
   GA4 and the Meta Pixel load only when
     1. their IDs are set in site.config.mjs (ga4Id, metaPixelId; copied into SITE_CONFIG in data.js), and
     2. the visitor taps "Accept" on the consent bar. "Decline" means nothing non-essential is ever loaded.
   With no IDs configured this file does nothing and no consent bar is shown.
   The shop dispatches DOM events that this file maps to standard e-commerce events:
     nevique:product      → GA4 view_item      / Pixel ViewContent   (app.js, product page)
     nevique:add_to_cart  → GA4 add_to_cart    / Pixel AddToCart     (app.js, addToBag)
     checkout page + bag  → GA4 begin_checkout / Pixel InitiateCheckout
     nevique:purchase     → GA4 purchase       / Pixel Purchase      (enhance.js, order confirmation) */
(() => {
  const C = typeof SITE_CONFIG === 'object' ? SITE_CONFIG : {};
  const GA = /^G-[A-Z0-9]{4,}$/i.test(C.ga4Id || '') ? C.ga4Id : '';
  const PX = /^\d{6,20}$/.test(C.metaPixelId || '') ? C.metaPixelId : '';
  if (!GA && !PX) return;
  const CURRENCY = C.currency || 'INR';
  const KEY = 'nevique-consent';
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const write = v => { try { localStorage.setItem(KEY, v); } catch {} };
  const queue = [];
  let loaded = false;

  function addScript(src) { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); }
  function load() {
    if (loaded) return;
    loaded = true;
    if (GA) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', GA); // sends page_view
      addScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA));
    }
    if (PX) {
      const f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
      if (!window._fbq) window._fbq = f;
      f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
      addScript('https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', PX);
      window.fbq('track', 'PageView');
    }
    queue.splice(0).forEach(fn => fn());
  }
  // Events raised before consent wait in memory; they are dropped if the visitor declines or leaves.
  const send = fn => (loaded ? fn() : read() === 'denied' ? null : queue.push(fn));
  const gaItems = items => items.map(i => ({item_id: i.id, item_name: i.name, item_category: i.category, price: Number(i.price) || 0, quantity: i.quantity || 1}));
  function track(gaEvent, pxEvent, {value = 0, items = [], transactionId} = {}) {
    send(() => {
      if (GA && window.gtag) window.gtag('event', gaEvent, {currency: CURRENCY, value: Number(value) || 0, items: gaItems(items), ...(transactionId ? {transaction_id: transactionId} : {})});
      if (PX && window.fbq) window.fbq('track', pxEvent, {currency: CURRENCY, value: Number(value) || 0, content_type: 'product', content_ids: items.map(i => i.id), num_items: items.reduce((n, i) => n + (i.quantity || 1), 0)}, transactionId ? {eventID: transactionId} : undefined);
    });
  }

  // Nivi stylist: the event name and the SKU, nothing else (no chat text, no contact details).
  const niviEvents = new Set(['nivi_reco_click', 'nivi_tryon_open', 'nivi_add_to_bag']);
  document.addEventListener('nevique:nivi', ({detail}) => {
    if (!detail || !niviEvents.has(detail.event) || !/^[A-Z0-9-]{3,24}$/.test(detail.sku || '')) return;
    send(() => { if (GA && window.gtag) window.gtag('event', detail.event, {item_id: detail.sku}); });
  });

  // Studio sends only consented product events. No frames, pose or arbitrary query strings.
  const actions = new Set(['open','select','camera','tracked','capture','compare','link','share','bag']);
  const mirrorQuery = new URLSearchParams(location.search);
  document.addEventListener('nevique:mirror', ({detail}) => {
    if (!loaded || !GA || !window.gtag || read() !== 'granted' ||
        !actions.has(detail?.action) || !Number.isSafeInteger(detail.id)) return;
    const ref = mirrorQuery.get('ref');
    const campaign = /^[a-z0-9_-]{1,32}$/i.test(ref || '') ? ref : undefined;
    window.gtag('event', 'mirror_' + detail.action, {item_id: String(detail.id), campaign_id: campaign});
    if (detail.action === 'bag') {
      try { sessionStorage.setItem('nv-mirror-bag-' + detail.id, JSON.stringify({campaign, at: Date.now()})); } catch {}
    }
  });
  document.addEventListener('nevique:purchase', ({detail}) => {
    if (!loaded || !GA || !window.gtag || read() !== 'granted') return;
    for (const item of detail?.items || []) {
      const product = products.find(p => String(p.sku || p.id) === String(item.id));
      if (!product) continue;
      const key = 'nv-mirror-bag-' + product.id;
      try {
        const saved = JSON.parse(sessionStorage.getItem(key));
        sessionStorage.removeItem(key);
        if (saved && Date.now() - saved.at < 86400000)
          window.gtag('event', 'mirror_order_item', {item_id: String(product.id), campaign_id: saved.campaign});
      } catch {}
    }
  });

  const seen = new Set();
  document.addEventListener('nevique:product', e => {
    const p = e.detail; if (!p || seen.has(p.id)) return; seen.add(p.id);
    track('view_item', 'ViewContent', {value: p.price, items: [{id: p.sku || String(p.id), name: p.name, category: p.category, price: p.price, quantity: 1}]});
  });
  document.addEventListener('nevique:add_to_cart', e => track('add_to_cart', 'AddToCart', e.detail || {}));
  document.addEventListener('nevique:purchase', e => track('purchase', 'Purchase', e.detail || {}));
  document.addEventListener('nevique:ready', () => {
    if (!document.querySelector('#checkoutItems') || typeof cart === 'undefined' || !cart.length || typeof products === 'undefined') return;
    const items = cart.filter(i => products[i.id]).map(i => ({id: products[i.id].sku || String(i.id), name: products[i.id].name, category: products[i.id].category, price: products[i.id].price, quantity: i.qty}));
    track('begin_checkout', 'InitiateCheckout', {value: items.reduce((t, i) => t + i.price * i.quantity, 0), items});
  });

  // ---------- Consent bar ----------
  function bar() {
    if (document.querySelector('.consent-bar')) return;
    const el = document.createElement('aside');
    el.className = 'consent-bar';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Cookie consent');
    el.innerHTML = '<p>We use cookies to measure visits and the success of our ads (Google Analytics, Meta). Essential cookies for your bag and sign-in are always on. <a href="privacy.html">Privacy policy</a></p><div class="consent-actions"><button type="button" class="cta" data-consent="denied">Decline</button><button type="button" class="cta solid" data-consent="granted">Accept</button></div>';
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-consent]'); if (!b) return;
      write(b.dataset.consent);
      el.remove();
      if (b.dataset.consent === 'granted') load(); else queue.length = 0;
    });
    document.body.append(el);
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-consent-open]')) { e.preventDefault(); bar(); } });
  const choice = read();
  if (choice === 'granted') load();
  else if (choice !== 'denied') (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', bar) : bar());
})();

'use strict';
/* NEVIQUE enhancements: recently viewed, PIN-code delivery estimate, share, sticky mobile bag bar,
   verified reviews, newsletter, checkout (delivery + gift note + order request) and the admin page.
   Relies on globals from app.js (api, products, currentUser, money, card, toast, addToBag, showError). */
(() => {
  const q = s => document.querySelector(s);
  const store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  };
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  /* ---------- Delivery estimate by PIN code ----------
     Business-day ranges after dispatch, by the first two digits of the PIN.
     Placeholder zones: confirm them with your courier partner before launch. */
  const ZONES = [
    {name: 'Delhi NCR', prefixes: ['11', '12', '20'], days: [2, 3]},
    {name: 'metro', prefixes: ['40', '41', '56', '60', '70', '50', '38', '30', '22', '14', '16'], days: [3, 5]},
    {name: 'remote', prefixes: ['18', '19', '78', '79', '74', '73'], days: [6, 9]}
  ];
  function estimate(pin) {
    const zone = ZONES.find(z => z.prefixes.includes(pin.slice(0, 2)));
    const [lo, hi] = zone ? zone.days : [4, 7];
    const add = n => { const d = new Date(); let left = n; while (left > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) left--; } return d; };
    const fmt = d => d.toLocaleDateString('en-IN', {weekday: 'short', day: 'numeric', month: 'short'});
    return `Estimated delivery ${fmt(add(lo + 1))} – ${fmt(add(hi + 1))}`;
  }
  function pinWidget(root) {
    const saved = store.get('nevique-pin', '');
    root.innerHTML = `<form class="pin-form" novalidate><label for="pinInput">Check delivery to your PIN code</label><div class="pin-row"><input id="pinInput" inputmode="numeric" maxlength="6" autocomplete="postal-code" placeholder="e.g. 110001" value="${escapeHtml(saved)}"><button type="submit">Check</button></div><p class="pin-result" role="status"></p></form>`;
    const form = root.querySelector('form'), input = root.querySelector('input'), out = root.querySelector('.pin-result');
    const run = () => { const pin = input.value.trim(); if (!/^[1-9]\d{5}$/.test(pin)) { out.textContent = 'Please enter a valid 6-digit PIN code.'; out.className = 'pin-result bad'; return; } store.set('nevique-pin', pin); out.innerHTML = `<b>${estimate(pin)}</b><span>Gift-boxed and dispatched once your order is confirmed.</span>`; out.className = 'pin-result ok'; };
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 6); });
    form.addEventListener('submit', e => { e.preventDefault(); run(); });
    if (saved) run();
  }

  /* ---------- Recently viewed ---------- */
  function trackRecent(p) {
    const list = store.get('nevique-recent', []).filter(id => id !== p.id);
    list.unshift(p.id); store.set('nevique-recent', list.slice(0, 8));
  }
  function renderRecent(currentId) {
    const root = q('#recentlyViewed');
    if (!root) return;
    const ids = store.get('nevique-recent', []).filter(id => id !== currentId && byId(id)).slice(0, 4);
    if (!ids.length) { root.hidden = true; return; }
    root.hidden = false;
    root.innerHTML = `<div class="section-heading"><div><div class="eyebrow">RECENTLY VIEWED</div><h2>Still on <em>your mind?</em></h2></div></div><div class="products">${ids.map(id => card(byId(id))).join('')}</div>`;
  }

  /* ---------- Share ---------- */
  function shareRow(p) {
    const root = q('#shareRow');
    if (!root) return;
    const url = location.href.split('#')[0];
    const text = `${p.name} from NEVIQUE`;
    root.innerHTML = `<span>Share</span><a href="https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}" target="_blank" rel="noopener" aria-label="Share on WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20l1.1-4.2A8.5 8.5 0 1 1 20 11.5Z"/></svg>WhatsApp</a><button type="button" id="copyLink"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/></svg>Copy link</button>${navigator.share ? '<button type="button" id="nativeShare">More…</button>' : ''}`;
    q('#copyLink').onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Link copied.'); } catch { toast(url); } };
    if (q('#nativeShare')) q('#nativeShare').onclick = () => navigator.share({title: text, url}).catch(() => {});
  }

  /* ---------- Sticky add-to-bag on mobile ---------- */
  function stickyBar(p) {
    const bar = document.createElement('div');
    bar.className = 'sticky-buy'; bar.setAttribute('aria-hidden', 'true');
    const off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
    bar.innerHTML = `<div class="sb-price">${off ? `<s>${money(p.mrp)}</s>` : ''}<b>${money(p.price)}</b></div><button class="cta sb-buy" type="button" tabindex="-1">Buy now</button><button class="cta solid sb-add" type="button" tabindex="-1">Add to bag</button>`;
    document.body.append(bar);
    bar.querySelector('.sb-add').onclick = () => q('#productForm .add-bag').click();
    bar.querySelector('.sb-buy').onclick = () => q('#buyNow').click();
    const target = q('#productForm');
    if (!target || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(([e]) => {
      const show = !e.isIntersecting;
      bar.classList.toggle('up', show); bar.setAttribute('aria-hidden', !show);
      bar.querySelectorAll('button').forEach(b => b.tabIndex = show ? 0 : -1);
      document.body.classList.toggle('buy-up', show);
    }).observe(target);
  }

  /* ---------- Hover zoom on the product photo ---------- */
  function zoom() {
    const frame = q('#zoomFrame'), img = q('#detailPhoto');
    if (!frame || !matchMedia('(hover: hover)').matches) return;
    frame.addEventListener('mousemove', e => { const r = frame.getBoundingClientRect(); img.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; frame.classList.add('zooming'); });
    frame.addEventListener('mouseleave', () => frame.classList.remove('zooming'));
  }

  /* ---------- Verified reviews ---------- */
  const stars = n => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));
  async function reviews(p) {
    const root = q('#reviews');
    if (!root) return;
    let data;
    try { data = await api('reviews?product=' + p.id); } catch { root.hidden = true; return; }
    const summary = q('#ratingSummary');
    if (data.count && summary) { summary.hidden = false; summary.innerHTML = `<span class="stars" aria-hidden="true">${stars(data.average)}</span> ${data.average} · ${data.count} review${data.count > 1 ? 's' : ''}`; summary.setAttribute('aria-label', `Rated ${data.average} out of 5 from ${data.count} reviews`); }
    const why = {signin: '<a href="signin.html?return_to=' + encodeURIComponent(location.pathname) + '">Sign in</a> to review a piece you have ordered.', purchase: 'Reviews are open to customers who have ordered this piece, so every review here is from a real buyer.', reviewed: 'Thank you — you have reviewed this piece.'};
    root.innerHTML = `<div class="section-heading"><div><div class="eyebrow">VERIFIED REVIEWS</div><h2>In their <em>words.</em></h2></div>${data.count ? `<div class="review-score"><b>${data.average}</b><span class="stars" aria-hidden="true">${stars(data.average)}</span><small>${data.count} verified review${data.count > 1 ? 's' : ''}</small></div>` : ''}</div>
      <div class="review-list">${data.count ? data.reviews.map(r => `<article class="review"><span class="stars" aria-label="${r.rating} out of 5">${stars(r.rating)}</span><h3>${escapeHtml(r.title)}</h3><p>${escapeHtml(r.body)}</p><small>${escapeHtml(r.author)} · Verified buyer · ${new Date(r.created_at + 'Z').toLocaleDateString('en-IN', {month: 'short', year: 'numeric'})}</small></article>`).join('') : '<p class="review-empty">No reviews yet. Be the first to share how you wear it.</p>'}</div>
      ${data.canReview ? `<form class="review-form" id="reviewForm"><h3>Review ${escapeHtml(p.name)}</h3><fieldset class="star-pick"><legend>Your rating</legend>${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="rating" id="r${n}" value="${n}" ${n === 5 ? 'checked' : ''}><label for="r${n}" title="${n} star${n > 1 ? 's' : ''}">★</label>`).join('')}</fieldset><label>Title<input name="title" maxlength="80" required></label><label>Your review<textarea name="body" rows="4" maxlength="1000" required></textarea></label><button class="cta solid" type="submit">Post review</button><p class="form-status" role="status"></p></form>` : `<p class="review-note">${why[data.reason] || ''}</p>`}`;
    if (location.hash === '#reviews' && !root.dataset.scrolled) { root.dataset.scrolled = '1'; root.scrollIntoView({block: 'start'}); }
    const form = q('#reviewForm');
    if (form) form.onsubmit = async e => { e.preventDefault(); const f = new FormData(form); const btn = form.querySelector('button'); btn.disabled = true; try { await api('reviews', {product: p.id, rating: Number(f.get('rating')), title: f.get('title'), body: f.get('body')}); toast('Thank you for your review.'); reviews(p); } catch (err) { form.querySelector('.form-status').textContent = err.message; btn.disabled = false; } };
  }

  /* ---------- Add the whole look in one tap ---------- */
  function lookButton(p) {
    const head = q('.related .section-heading');
    if (!head || q('#addLook')) return;
    const ids = [...document.querySelectorAll('#relatedProducts [data-wish]')].map(b => Number(b.dataset.wish)).slice(0, 3);
    if (!ids.length) return;
    const pieces = [p, ...ids.map(id => byId(id))];
    const total = pieces.reduce((t, x) => t + x.price, 0);
    const box = document.createElement('div');
    box.className = 'look-buy';
    box.innerHTML = `<p>${pieces.map(x => escapeHtml(x.name.replace(/^The /, ''))).join(' + ')}<b>${money(total)}</b></p><button class="cta solid" id="addLook" type="button">Add the complete look</button>`;
    head.after(box);
    q('#addLook').onclick = async () => {
      const btn = q('#addLook'); btn.disabled = true; btn.textContent = 'Adding…';
      try { for (const x of pieces) if (!cart.some(c => c.id === x.id)) await addToBag(x.id, x.category === 'Rings' ? 'Size 7' : 'One size', 1); toast('The complete look is in your bag.' + (pieces.some(x => x.category === 'Rings') ? ' Rings default to US 7.' : '')); btn.textContent = 'Added to your bag'; }
      catch (err) { btn.disabled = false; btn.textContent = 'Add the complete look'; showError(err); }
    };
  }

  document.addEventListener('nevique:product', ({detail: p}) => {
    setTimeout(() => lookButton(p), 0);
    trackRecent(p); renderRecent(p.id);
    if (q('#pinCheck')) pinWidget(q('#pinCheck'));
    shareRow(p); zoom(); reviews(p);
    if (!q('.sticky-buy')) stickyBar(p);
  });

  /* ---------- Newsletter ---------- */
  const news = q('#newsForm');
  if (news) news.addEventListener('submit', async e => {
    e.preventDefault();
    const status = q('#newsStatus'), email = q('#newsEmail').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { status.textContent = 'Please enter a valid email address.'; return; }
    if (!q('#newsConsent').checked) { status.textContent = 'Please tick the box to agree to receive emails.'; return; }
    const btn = news.querySelector('button'); btn.disabled = true;
    try { await api('newsletter', {email, consent: true, source: location.pathname.replace(/^\//, '') || 'home'}); news.classList.add('done'); status.textContent = 'Thank you. The next letter will find you.'; }
    catch (err) { status.textContent = err.message; btn.disabled = false; }
  });

  /* ---------- Checkout: delivery details, gift note and order request ---------- */
  const shipForm = q('#shipForm');
  if (shipForm) {
    const draft = store.get('nevique-ship', {});
    for (const [k, v] of Object.entries(draft)) { const field = shipForm.elements[k]; if (field && field.type !== 'checkbox' && typeof v === 'string') field.value = v; }
    const gift = q('#giftWrap'), wrap = q('#giftNoteWrap'), note = q('#giftNote');
    const syncGift = () => { wrap.hidden = !gift.checked; q('#giftCount').textContent = `${note.value.length} / 180`; };
    gift.onchange = syncGift; note.oninput = syncGift; syncGift();
    for (const name of ['phone', 'pincode']) shipForm.elements[name].addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, ''); });
    shipForm.addEventListener('input', () => { const d = {}; for (const k of ['name', 'phone', 'email', 'line1', 'line2', 'city', 'state', 'pincode']) d[k] = shipForm.elements[k].value; store.set('nevique-ship', d); });
    document.addEventListener('nevique:ready', () => { if (currentUser && !shipForm.elements.email.value) shipForm.elements.email.value = currentUser.email || ''; if (currentUser && !shipForm.elements.name.value) shipForm.elements.name.value = currentUser.name || ''; });
    let requestId = crypto.randomUUID();
    q('#placeRequest').addEventListener('click', async () => {
      const status = q('#orderStatus');
      if (!currentUser) { location.href = 'signin.html?return_to=%2Fcheckout.html'; return; }
      if (!cart.length) { status.textContent = 'Your bag is empty.'; return; }
      const invalid = [...shipForm.elements].find(f => f.willValidate && !f.checkValidity());
      if (invalid) { invalid.reportValidity(); invalid.focus(); status.textContent = 'Please complete your delivery details.'; return; }
      const f = shipForm.elements;
      const btn = q('#placeRequest'); const label = btn.textContent; btn.disabled = true; btn.dataset.busy = '1'; btn.textContent = 'Sending your request…'; status.textContent = '';
      try {
        const {order} = await api('orders', {requestId, shipping: {name: f.name.value, phone: f.phone.value, email: f.email.value, line1: f.line1.value, line2: f.line2.value, city: f.city.value, state: f.state.value, pincode: f.pincode.value}, giftWrap: gift.checked, giftNote: gift.checked ? note.value : '', promo: appliedCoupon, payment: payMethod});
        setCoupon(''); delete btn.dataset.busy; offers = null;
        requestId = crypto.randomUUID();
        acceptState(await api('state'));
        const confirm = q('#confirmPage');
        q('.checkout-page').hidden = true; confirm.hidden = false;
        const cod = order.payment_method === 'cod';
        confirm.innerHTML = `<div class="confirm-card"><div class="eyebrow">${cod ? 'CASH ON DELIVERY REQUEST' : 'ORDER REQUEST'} · ${order.id.slice(0, 8).toUpperCase()}</div><h1>Thank you, <em>${escapeHtml(f.name.value.split(' ')[0])}.</em></h1><p>${cod ? `We have your cash-on-delivery request for ${money(order.total / 100)}. NEVIQUE will call you on +91 ${escapeHtml(f.phone.value)} to confirm availability and delivery; you pay the courier in cash or UPI when it arrives.` : `We have your order request for ${money(order.total / 100)}. Nothing has been charged. NEVIQUE will contact you on +91 ${escapeHtml(f.phone.value)} to confirm availability and delivery, then share a secure payment link.`}${order.promo ? ` Your ${escapeHtml(order.promo)} saving of ${money(order.discount / 100)} is included in this request.` : ''}</p><ol class="order-track"><li class="done">Requested</li><li>Confirmed</li><li>Shipped</li><li>Delivered</li></ol><div class="nf-links"><a class="cta solid" href="account.html">Track your order</a><a class="text-link" href="collection.html">Continue exploring →</a></div>${order.items?.length ? `<div class="confirm-review"><div class="eyebrow">ONCE IT ARRIVES</div><p>Tell other customers how you wear it. Reviews are open only to verified buyers.</p><p>${order.items.filter(it => byId(it.id)).map(it => `<a class="text-link" href="${byId(it.id).slug}.html#reviews">Review ${escapeHtml(byId(it.id).name)} →</a>`).join(' ')}</p></div>` : ''}</div>`;
        document.dispatchEvent(new CustomEvent('nevique:purchase', {detail: {transactionId: order.id, value: order.total / 100, items: (order.items || []).map(it => ({id: byId(it.id)?.sku || String(it.id), name: it.name, price: it.price ?? byId(it.id)?.price, quantity: it.qty}))}}));
        scrollTo({top: 0, behavior: 'smooth'});
      } catch (err) { status.textContent = err.message; btn.disabled = false; delete btn.dataset.busy; btn.textContent = label; if (err.field) renderCheckout(); if (err.status === 401) showError(err); }
    });
  }

  /* ---------- Admin ---------- */
  const admin = q('#adminRoot');
  if (admin) document.addEventListener('nevique:ready', async () => {
    if (!currentUser) { admin.innerHTML = '<p>Please <a href="signin.html?return_to=%2Fadmin.html">sign in</a> with an admin account.</p>'; return; }
    if (!currentUser.admin) { admin.innerHTML = '<p>This account does not have admin access. Add its email to the <code>ADMIN_EMAILS</code> environment variable on the server.</p>'; return; }
    const load = async () => {
      const d = await api('admin/summary');
      const rupee = paise => money(paise / 100);
      const open = d.orders.filter(o => !['delivered', 'cancelled'].includes(o.status)).length;
      admin.innerHTML = `<div class="admin-stats"><div><b>${d.orders.length}</b><span>Orders</span></div><div><b>${open}</b><span>Open</span></div><div><b>${d.users}</b><span>Accounts</span></div><div><b>${d.subscribers.length}</b><span>Subscribers</span></div><div><b>${d.reviews.length}</b><span>Reviews</span></div></div>
      <h2>Orders</h2><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Deliver to</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>${d.orders.map(o => `<tr><td><b>${o.id.slice(0, 8).toUpperCase()}</b><br><small>${new Date(o.created_at + 'Z').toLocaleString('en-IN', {dateStyle: 'medium', timeStyle: 'short'})}</small></td><td>${escapeHtml(o.ship_name || '—')}<br><small>${o.phone ? `<a href="https://wa.me/91${o.phone}" target="_blank" rel="noopener">+91 ${o.phone}</a>` : ''}<br>${escapeHtml(o.ship_email || o.account_email || '')}</small></td><td><small>${escapeHtml([o.line1, o.line2, o.city, o.state, o.pincode].filter(Boolean).join(', '))}${o.gift_wrap ? `<br><b>Gift note:</b> ${escapeHtml(o.gift_note || '(blank)')}` : ''}</small></td><td><small>${o.items.map(i => `${escapeHtml(i.name)} · ${escapeHtml(i.size)} × ${i.qty}`).join('<br>')}</small></td><td>${rupee(o.total)}${o.promo ? `<br><small>${escapeHtml(o.promo)} −${rupee(o.discount)}</small>` : ''}</td><td><b class="pay-badge ${o.payment_method}">${o.payment_method === 'cod' ? 'COD' : 'Online'}</b>${o.cod_fee ? `<br><small>incl. ${rupee(o.cod_fee)} COD fee</small>` : ''}<br><select data-payment="${o.id}" aria-label="Payment status for ${o.id.slice(0, 8)}">${d.paymentStatuses.map(s => `<option ${s === o.payment_status ? 'selected' : ''}>${s}</option>`).join('')}</select></td><td><select data-order="${o.id}" aria-label="Status for ${o.id.slice(0, 8)}">${d.statuses.map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('') || '<tr><td colspan="7">No orders yet.</td></tr>'}</tbody></table></div>
      <h2>Coupons</h2><p class="admin-hint">Cash on delivery: ${d.cod.enabled ? `on · fee ${rupee(d.cod.fee)} · up to ${rupee(d.cod.max)} per order` : 'off'}${d.cod.blocked.length ? ` · not for PINs starting ${d.cod.blocked.join(', ')}` : ''}. Change with the <code>COD_*</code> environment variables.</p><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Code</th><th>Offer</th><th>Rules</th><th>Used</th><th>Live</th><th></th></tr></thead><tbody>${d.coupons.map(c => `<tr><td><b>${escapeHtml(c.code)}</b>${c.popup ? '<br><small class="pay-badge">Homepage popup</small>' : ''}${c.public ? '' : '<br><small>Hidden</small>'}</td><td>${escapeHtml(c.title)}<br><small>${c.kind === 'percent' ? c.value + '%' : rupee(c.value)} off${c.max_discount ? ' · max ' + rupee(c.max_discount) : ''}</small></td><td><small>${[c.min_subtotal ? 'Min ' + rupee(c.min_subtotal) : '', c.first_order_only ? 'First order' : '', c.per_user_limit + '× per customer', c.usage_limit ? c.usage_limit + ' total' : '', c.expires_at ? 'Ends ' + escapeHtml(c.expires_at.slice(0, 10)) : ''].filter(Boolean).join(' · ')}</small></td><td>${c.uses}<br><small>${c.claims} unlocked</small></td><td><input type="checkbox" data-coupon-active="${escapeHtml(c.code)}" ${c.active ? 'checked' : ''} aria-label="${escapeHtml(c.code)} live"></td><td><button class="text-link" data-coupon-edit="${escapeHtml(c.code)}">Edit</button></td></tr>`).join('')}</tbody></table></div>
      <form class="coupon-admin ship-form" id="couponAdmin" novalidate><h3>Create or edit a coupon</h3><div class="grid3"><label>Code<input name="code" maxlength="20" required placeholder="DIWALI15"></label><label>Type<select name="kind"><option value="percent">Percent off</option><option value="flat">Flat ₹ off</option></select></label><label>Value <small>(% or ₹)</small><input name="value" type="number" min="1" required></label></div><label>Title customers see<input name="title" maxlength="60" required placeholder="15% off for Diwali"></label><div class="grid3"><label>Min order ₹<input name="minSubtotal" type="number" min="0" value="0"></label><label>Max discount ₹ <small>(optional)</small><input name="maxDiscount" type="number" min="1"></label><label>Ends on <small>(optional)</small><input name="expiresAt" type="date"></label></div><div class="grid3"><label>Uses per customer<input name="perUserLimit" type="number" min="1" max="100" value="1"></label><label>Total uses <small>(optional)</small><input name="usageLimit" type="number" min="1"></label><span></span></div><label class="check"><input type="checkbox" name="firstOrderOnly"> First order only</label><label class="check"><input type="checkbox" name="public" checked> Show in the offers list at checkout</label><label class="check"><input type="checkbox" name="popup"> Use as the homepage welcome popup (replaces the current one)</label><label class="check"><input type="checkbox" name="active" checked> Live</label><button class="cta solid" type="submit">Save coupon</button><p class="form-status" role="status"></p></form>
      <h2>Notifications</h2><p class="admin-hint">${d.push.enabled ? `<b>${d.push.subscribers}</b> ${d.push.subscribers === 1 ? 'person has' : 'people have'} browser notifications on. Send sparingly: a new collection, a restock, a festive preview.` : 'Off. Run <code>node scripts/vapid-keys.mjs</code> once and set <code>VAPID_PUBLIC_KEY</code>, <code>VAPID_PRIVATE_KEY</code> and <code>VAPID_SUBJECT</code> on the server.'}</p>
      ${d.push.enabled ? `<form class="coupon-admin ship-form" id="pushAdmin" novalidate><h3>Send a notification</h3><div class="grid3"><label>Title<input name="title" maxlength="60" required placeholder="The Rose Gold Edit is here"></label><label>Message<input name="body" maxlength="160" required placeholder="Six new pieces, first look for you."></label><label>Opens <small>(page on this site)</small><input name="url" maxlength="200" value="/collection" placeholder="/earrings"></label></div><label>Image <small>(optional: /assets/… or images.unsplash.com)</small><input name="image" maxlength="300" placeholder="/assets/nv-petal.jpg"></label><button class="cta solid" type="submit">Send to ${d.push.subscribers}</button><p class="form-status" role="status"></p></form>
      ${d.push.campaigns.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Sent</th><th>Notification</th><th>Delivered</th><th>Expired / failed</th></tr></thead><tbody>${d.push.campaigns.map(c => `<tr><td>${new Date(c.created_at + 'Z').toLocaleString('en-IN', {dateStyle: 'medium', timeStyle: 'short'})}</td><td><b>${escapeHtml(c.title)}</b><br><small>${escapeHtml(c.body)} → ${escapeHtml(c.url)}</small></td><td>${c.sent}</td><td>${c.removed} / ${c.failed}</td></tr>`).join('')}</tbody></table></div>` : ''}` : ''}
      <h2>Newsletter subscribers</h2><p><button class="text-link" id="exportSubs">Download CSV</button></p><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Email</th><th>Source</th><th>Joined</th></tr></thead><tbody>${d.subscribers.map(s => `<tr><td>${escapeHtml(s.email)}</td><td>${escapeHtml(s.source || '')}</td><td>${s.created_at}</td></tr>`).join('') || '<tr><td colspan="3">No subscribers yet.</td></tr>'}</tbody></table></div>
      <h2>Reviews</h2><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Piece</th><th>Rating</th><th>Review</th><th>Author</th></tr></thead><tbody>${d.reviews.map(r => `<tr><td>${escapeHtml(r.product)}</td><td>${r.rating} ★</td><td><b>${escapeHtml(r.title)}</b><br><small>${escapeHtml(r.body)}</small></td><td>${escapeHtml(r.author)}</td></tr>`).join('') || '<tr><td colspan="4">No reviews yet.</td></tr>'}</tbody></table></div>`;
      admin.querySelectorAll('[data-payment]').forEach(sel => sel.onchange = async () => { try { await api('admin/payment-status', {id: sel.dataset.payment, status: sel.value}); toast('Payment updated.'); } catch (e) { toast(e.message); } });
      admin.querySelectorAll('[data-coupon-active]').forEach(box => box.onchange = async () => { try { await api('admin/coupon-active', {code: box.dataset.couponActive, active: box.checked}); toast(box.checked ? 'Coupon is live.' : 'Coupon switched off.'); } catch (e) { toast(e.message); box.checked = !box.checked; } });
      const cf = q('#couponAdmin');
      admin.querySelectorAll('[data-coupon-edit]').forEach(b => b.onclick = () => { const c = d.coupons.find(x => x.code === b.dataset.couponEdit); const e = cf.elements; e.code.value = c.code; e.kind.value = c.kind; e.value.value = c.kind === 'percent' ? c.value : c.value / 100; e.title.value = c.title; e.minSubtotal.value = c.min_subtotal / 100; e.maxDiscount.value = c.max_discount ? c.max_discount / 100 : ''; e.expiresAt.value = c.expires_at ? c.expires_at.slice(0, 10) : ''; e.perUserLimit.value = c.per_user_limit; e.usageLimit.value = c.usage_limit || ''; e.firstOrderOnly.checked = !!c.first_order_only; e.public.checked = !!c.public; e.popup.checked = !!c.popup; e.active.checked = !!c.active; cf.scrollIntoView({behavior: 'smooth', block: 'center'}); });
      cf.onsubmit = async ev => { ev.preventDefault(); const e = cf.elements; const rupees = v => v === '' ? null : Math.round(Number(v) * 100); const out = cf.querySelector('.form-status');
        try { await api('admin/coupons', {code: e.code.value.trim().toUpperCase(), kind: e.kind.value, value: e.kind.value === 'percent' ? Number(e.value.value) : rupees(e.value.value), title: e.title.value, minSubtotal: rupees(e.minSubtotal.value) || 0, maxDiscount: rupees(e.maxDiscount.value), expiresAt: e.expiresAt.value ? e.expiresAt.value + 'T23:59:59+05:30' : null, perUserLimit: Number(e.perUserLimit.value || 1), usageLimit: e.usageLimit.value ? Number(e.usageLimit.value) : null, firstOrderOnly: e.firstOrderOnly.checked, public: e.public.checked, popup: e.popup.checked, active: e.active.checked}); toast('Coupon saved.'); await load(); }
        catch (err) { out.textContent = err.message; } };
      admin.querySelectorAll('[data-order]').forEach(sel => sel.onchange = async () => { try { await api('admin/order-status', {id: sel.dataset.order, status: sel.value}); toast('Order updated.'); } catch (e) { toast(e.message); } });
      const pf = q('#pushAdmin');
      if (pf) pf.onsubmit = async ev => { ev.preventDefault(); const e = pf.elements; const out = pf.querySelector('.form-status');
        if (!confirm(`Send "${e.title.value}" to ${d.push.subscribers} people now?`)) return;
        out.textContent = 'Sending…';
        try { const r = await api('admin/push', {title: e.title.value, body: e.body.value, url: e.url.value, image: e.image.value}); toast(`Sent to ${r.sent} of ${r.total}.`); await load(); }
        catch (err) { out.textContent = err.message; } };
      q('#exportSubs').onclick = () => { const csv = 'email,source,joined\n' + d.subscribers.map(s => [s.email, s.source || '', s.created_at].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv'})); a.download = 'nevique-subscribers.csv'; a.click(); };
    };
    try { await load(); } catch (e) { admin.textContent = e.message; }
  });

  /* ---------- Scroll motion: fade-up, slide-in and zoom-in entrances, staggered ---------- */
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } }), {threshold: .12, rootMargin: '0px 0px -6% 0px'});
    const mark = (sel, kind, step = 0) => document.querySelectorAll(sel).forEach((el, i) => {
      if (el.classList.contains('anim') || el.closest('.rise, .reveal-ready, dialog')) return;
      el.classList.add('anim', kind);
      if (step) el.style.transitionDelay = Math.min(i % 6, 5) * step + 'ms';
      io.observe(el);
    });
    mark('.section-heading, .page-intro > *, .story h2, .story p, .closing-note > *, .manifesto > *, .faq-block details, .newsletter > *', 'fade-up', 90);
    mark('.principles article, .care-row', 'zoom-in', 110);
    mark('.mirror-photo, .gift-photo, .story-hero > img, .look-story > img', 'from-left');
    mark('.mirror-copy, .gift-copy, .story-hero > div, .look-story > div', 'from-right');
    mark('.film-copy > *', 'fade-up', 140);
    mark('.drop-copy', 'from-left');
    mark('.drop-panel', 'from-right');
    mark('.quiz-card', 'fade-up');
    mark('.orbit-head', 'fade-up');
    mark('.orbit-item', 'zoom-in', 120);
    mark('.footer-grid > div', 'fade-up', 80);
    mark('.range-card', 'zoom-in', 120);
    mark('.export-process li, .export-values article', 'fade-up', 90);
    mark('.export-neofine > *, .export-who', 'fade-up', 100);
    mark('.enquiry-copy', 'from-left');
    mark('.enquiry-form', 'from-right');
  }

  /* ---------- 404 suggestions ---------- */
  if (q('.not-found')) document.addEventListener('nevique:ready', () => { const r = q('#relatedProducts'); if (r) r.innerHTML = products.slice(0, 4).map(card).join(''); });
})();

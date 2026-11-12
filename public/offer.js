'use strict';
/* Edition 14 — welcome offer popup on the landing page.
   Flow: popup shows the offer with the code hidden → tapping the coupon
   - signed out: goes to sign-in / sign-up with ?offer=CODE; after login the code is saved to the account and auto-applied at checkout;
   - signed in: unlocks the code on the spot (saved to the account, copied to the clipboard).
   The offer itself comes from /api/coupons (the coupon marked "homepage popup" in /admin.html).
   Relies on globals from app.js: api, currentUser, toast, setCoupon. */
(() => {
  const SEEN_KEY = 'nevique-offer-seen';
  const SNOOZE_MS = 2 * 864e5;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const inr = p => '₹' + (p / 100).toLocaleString('en-IN');
  const seenRecently = () => { try { return Date.now() - Number(localStorage.getItem(SEEN_KEY) || 0) < SNOOZE_MS; } catch { return false; } };
  const markSeen = () => { try { localStorage.setItem(SEEN_KEY, String(Date.now())); } catch {} };
  const masked = code => code.slice(0, 3) + '•'.repeat(Math.max(3, code.length - 3));

  let offer, dialog, chip, unlocked = false;

  function amount(c) { return c.kind === 'percent' ? c.value + '%' : inr(c.value); }

  function build() {
    dialog = document.createElement('dialog');
    dialog.className = 'offer-pop';
    dialog.setAttribute('aria-labelledby', 'offerTitle');
    const head = offer.firstOrderOnly ? `Your first piece, <em>${amount(offer)} lighter.</em>` : `A little gift: <em>${amount(offer)} off.</em>`;
    dialog.innerHTML = `<button class="close" type="button" aria-label="Close offer">×</button>
      <div class="offer-art" aria-hidden="true"><img src="assets/packaging.jpg" alt=""><span class="offer-stamp"><b>${esc(amount(offer))}</b>OFF</span></div>
      <div class="offer-copy">
        <div class="eyebrow">A WELCOME FROM NEVIQUE</div>
        <h2 id="offerTitle">${head}</h2>
        <p class="offer-lede">${currentUser ? 'Tap the coupon to unlock it. It is saved to your account and applied automatically at checkout.' : 'Tap the coupon to unlock it with your NEVIQUE account. We save it for you and apply it automatically at checkout.'}</p>
        <button type="button" class="offer-ticket" data-claim aria-describedby="offerTerms">
          <span class="ticket-notch l" aria-hidden="true"></span><span class="ticket-notch r" aria-hidden="true"></span>
          <span class="ticket-code" data-code>${esc(masked(offer.code))}</span>
          <span class="ticket-cta" data-cta>${currentUser ? 'Tap to unlock' : 'Tap to unlock · sign in'}</span>
        </button>
        <button type="button" class="cta solid offer-go" data-claim>${currentUser ? `Unlock my ${esc(amount(offer))} off` : `Sign in to unlock ${esc(amount(offer))} off`} <span>→</span></button>
        <small class="offer-terms" id="offerTerms">${esc((offer.terms || []).join(' · ') || 'Applied at checkout')}</small>
        <button type="button" class="offer-skip">Maybe later</button>
      </div>`;
    document.body.append(dialog);
    dialog.addEventListener('close', () => { markSeen(); showChip(); });
    dialog.addEventListener('click', e => {
      if (e.target === dialog) { const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); }
      if (e.target.closest('.offer-skip')) dialog.close();
      if (e.target.closest('[data-claim]')) claim();
      if (e.target.closest('[data-shop]')) location.href = 'collection.html';
    });
  }

  async function claim() {
    if (unlocked) { copy(); return; }
    if (!currentUser) {
      markSeen();
      const back = location.pathname + location.search;
      location.href = `signin.html?mode=signup&offer=${encodeURIComponent(offer.code)}&return_to=${encodeURIComponent(back)}`;
      return;
    }
    const buttons = dialog.querySelectorAll('[data-claim]');
    buttons.forEach(b => b.disabled = true);
    try {
      await api('coupons/claim', {code: offer.code});
      setCoupon(offer.code);
      unlocked = true; offer.claimed = true;
      reveal();
    } catch (e) {
      dialog.querySelector('.offer-lede').textContent = e.message;
      buttons.forEach(b => b.disabled = false);
    }
  }

  function reveal() {
    const ticket = dialog.querySelector('.offer-ticket');
    ticket.classList.add('is-open');
    ticket.querySelector('[data-code]').textContent = offer.code;
    ticket.querySelector('[data-cta]').textContent = 'Unlocked ✓ · tap to copy';
    ticket.disabled = false;
    dialog.querySelector('.offer-lede').textContent = `${offer.code} is saved to your account and will be applied automatically at checkout.`;
    const go = dialog.querySelector('.offer-go');
    go.disabled = false; go.removeAttribute('data-claim'); go.setAttribute('data-shop', '');
    go.innerHTML = 'Shop the collection <span>→</span>';
    dialog.querySelector('.offer-skip').textContent = 'Keep browsing';
    if (!calm) burst(ticket);
    copy(true);
  }

  async function copy(quiet) {
    try { await navigator.clipboard.writeText(offer.code); if (!quiet) toast(offer.code + ' copied.'); } catch {}
    if (quiet) toast(`${offer.code} unlocked ✦ Applies automatically at checkout.`);
  }

  function burst(el) {
    const box = document.createElement('span');
    box.className = 'offer-burst'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = Array.from({length: 14}, (_, i) => `<i style="--a:${i * 360 / 14}deg;--d:${50 + (i % 3) * 18}px"></i>`).join('');
    el.append(box); setTimeout(() => box.remove(), 1100);
  }

  function showChip() {
    if (chip) { chip.hidden = false; paintChip(); return; }
    chip = document.createElement('button');
    chip.type = 'button'; chip.className = 'offer-chip';
    chip.addEventListener('click', () => { if (unlocked || offer.claimed) location.href = 'collection.html'; else open(); });
    document.body.append(chip);
    paintChip();
    requestAnimationFrame(() => chip.classList.add('in'));
  }
  function paintChip() {
    const done = unlocked || offer.claimed;
    chip.innerHTML = done ? `<span class="chip-gift" aria-hidden="true">✓</span><span><b>${esc(offer.code)}</b> unlocked</span>` : `<span class="chip-gift" aria-hidden="true">✦</span><span><b>${esc(amount(offer))} off</b> your first order</span>`;
    chip.setAttribute('aria-label', done ? `${offer.code} is unlocked and applies at checkout. Shop the collection.` : `Open the welcome offer: ${amount(offer)} off`);
  }

  function open() {
    if (!dialog) build();
    if (dialog.open) return;
    if (chip) chip.hidden = true;
    dialog.showModal();
    dialog.querySelector('.offer-ticket').focus();
  }

  function schedule() {
    let done = false;
    const go = () => { if (done) return; done = true; cleanup(); open(); };
    const onScroll = () => { if (scrollY > (document.body.scrollHeight - innerHeight) * 0.35) go(); };
    const onLeave = e => { if (e.clientY <= 0) go(); };
    const timer = setTimeout(go, 4000);
    const cleanup = () => { clearTimeout(timer); removeEventListener('scroll', onScroll); document.removeEventListener('mouseout', onLeave); };
    addEventListener('scroll', onScroll, {passive: true});
    document.addEventListener('mouseout', onLeave);
  }

  document.addEventListener('nevique:ready', async () => {
    let data;
    try { data = await api('coupons'); } catch { return; }
    offer = data.coupons.find(c => c.popup);
    if (!offer) return;
    if (currentUser && !offer.eligible) return; // e.g. already ordered: no first-order offer to show
    if (offer.claimed) { unlocked = true; showChip(); return; }
    if (new URLSearchParams(location.search).get('offer') === 'open') { open(); return; }
    if (seenRecently()) { showChip(); return; }
    schedule();
  });
})();

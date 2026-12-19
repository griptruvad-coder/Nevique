'use strict';
/* Edition 14 — welcome offer on the landing page: a slim card placed in the page flow just below the header
   (not a modal, not fixed), so it never covers navigation or the products and scrolls away with the page.
   Flow: the card shows the offer with the code hidden → tapping the coupon
   - signed out: goes to sign-in / sign-up with ?offer=CODE; after login the code is saved to the account and auto-applied at checkout;
   - signed in: unlocks the code on the spot (saved to the account, copied to the clipboard), confirms once, then slides away.
   Once a code is unlocked nothing is shown again; a small reminder chip appears only while the offer is unclaimed.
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

  let offer, bar, chip, unlocked = false, hideTimer;

  function amount(c) { return c.kind === 'percent' ? c.value + '%' : inr(c.value); }

  // In the page flow right after the sticky header: never over navigation, no backdrop, no focus trap.
  const place = node => { const h = document.querySelector('body > header'); if (h) h.after(node); else document.body.prepend(node); };
  function build() {
    bar = document.createElement('aside');
    bar.className = 'offer-bar';
    bar.setAttribute('aria-label', 'Welcome offer');
    const head = offer.firstOrderOnly ? `Your first piece, <em>${esc(amount(offer))} lighter.</em>` : `A little gift: <em>${esc(amount(offer))} off.</em>`;
    bar.innerHTML = `<span class="offer-seal" aria-hidden="true"><b>${esc(amount(offer))}</b>OFF</span>
      <div class="offer-text">
        <strong>${head}</strong>
        <small data-note>${esc((offer.terms || []).join(' · ') || 'Applied automatically at checkout')}</small>
      </div>
      <button type="button" class="offer-ticket" data-claim>
        <span class="ticket-code" data-code>${esc(masked(offer.code))}</span>
        <span class="ticket-cta" data-cta>${currentUser ? 'Tap to unlock' : 'Sign in to unlock'} <i aria-hidden="true">→</i></span>
      </button>
      <button class="offer-x" type="button" aria-label="Close offer">×</button>`;
    bar.hidden = true;
    place(bar);
    bar.addEventListener('click', e => {
      if (e.target.closest('.offer-x')) dismiss();
      else if (e.target.closest('[data-claim]')) claim();
    });
    bar.addEventListener('keydown', e => { if (e.key === 'Escape') dismiss(); });
  }

  function hide() {
    clearTimeout(hideTimer);
    if (!bar) return;
    bar.classList.remove('in');
    bar.hidden = true;
  }
  // Closed without unlocking: snooze for two days and leave the small reminder chip.
  function dismiss() { hide(); markSeen(); if (!unlocked) showChip(); }

  async function claim() {
    if (unlocked) { copy(); return; }
    if (!currentUser) {
      markSeen();
      const back = location.pathname + location.search;
      location.href = `signin.html?mode=signup&offer=${encodeURIComponent(offer.code)}&return_to=${encodeURIComponent(back)}`;
      return;
    }
    const ticket = bar.querySelector('.offer-ticket');
    ticket.disabled = true;
    try {
      await api('coupons/claim', {code: offer.code});
      setCoupon(offer.code);
      unlocked = true; offer.claimed = true;
      markSeen();
      reveal();
    } catch (e) {
      bar.querySelector('[data-note]').textContent = e.message;
    }
    ticket.disabled = false;
  }

  // Confirm once, then get out of the way for good: no chip, no repeat on later visits.
  function reveal() {
    const ticket = bar.querySelector('.offer-ticket');
    ticket.classList.add('is-open');
    ticket.querySelector('[data-code]').textContent = offer.code;
    ticket.querySelector('[data-cta]').textContent = 'Unlocked ✓';
    bar.querySelector('[data-note]').textContent = 'Saved to your account. It applies automatically at checkout.';
    if (chip) chip.remove();
    if (!calm) burst(ticket);
    navigator.clipboard?.writeText(offer.code).catch(() => {});
    hideTimer = setTimeout(hide, 5000);
  }

  async function copy() {
    try { await navigator.clipboard.writeText(offer.code); toast(offer.code + ' copied.'); } catch {}
  }

  function burst(el) {
    const box = document.createElement('span');
    box.className = 'offer-burst'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = Array.from({length: 14}, (_, i) => `<i style="--a:${i * 360 / 14}deg;--d:${40 + (i % 3) * 14}px"></i>`).join('');
    el.append(box); setTimeout(() => box.remove(), 1100);
  }

  // Reminder chip: only while the offer is still unclaimed.
  function showChip() {
    if (chip) { chip.hidden = false; return; }
    chip = document.createElement('button');
    chip.type = 'button'; chip.className = 'offer-chip';
    chip.innerHTML = `<span class="chip-gift" aria-hidden="true">✦</span><span><b>${esc(amount(offer))} off</b> your first order</span>`;
    chip.setAttribute('aria-label', `Open the welcome offer: ${amount(offer)} off`);
    chip.addEventListener('click', open);
    place(chip);
    requestAnimationFrame(() => chip.classList.add('in'));
  }

  function open() {
    if (!bar) build();
    if (chip) chip.hidden = true;
    bar.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('in')));
  }

  document.addEventListener('nevique:ready', async () => {
    let data;
    try { data = await api('coupons'); } catch { return; }
    offer = data.coupons.find(c => c.popup);
    if (!offer) return;
    if (currentUser && !offer.eligible) return; // e.g. already ordered: no first-order offer to show
    if (offer.claimed) return; // already unlocked: it applies at checkout, nothing more to announce
    if (new URLSearchParams(location.search).get('offer') === 'open') { open(); return; }
    if (seenRecently()) { showChip(); return; }
    setTimeout(open, 1500);
  });
})();

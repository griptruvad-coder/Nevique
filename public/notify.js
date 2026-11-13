'use strict';
/* Edition 15 — "Allow notifications?" soft prompt, then browser push.
   Our own card asks first; the browser's permission dialog opens only after the visitor taps Allow here.
   (If someone blocks the browser dialog, the site can never ask again, so we never fire it cold.)
   When it appears:
   - never on checkout, sign-in or admin pages, never while another popup/dialog is open,
     and never on the same page view as the welcome offer (one popup per page view);
   - returning visitors (2nd+ page view): after a few seconds;
   - first page view: only after ~15 s AND 40% scroll;
   - right after an add-to-bag / wishlist tap (highest intent).
   "Not now" snoozes for 14 days; at most 3 asks ever. iPhone/iPad: only inside the installed (Home Screen) app — Apple's rule.
   The prompt stays hidden until the server has VAPID keys (/api/push/key), so we never ask for something we cannot send.
   Relies on globals from app.js: api, toast. Styles: "Edition 15" block in style.css. */
(() => {
  const KEY = 'nevique-push';
  const SNOOZE_MS = 14 * 864e5, MAX_ASKS = 3;
  const SKIP_PAGES = /\/(checkout|signin|admin)(\.html)?$/;
  const BUSY = 'dialog[open], .offer-bar.in, .nivi-panel.show, .nv-push.in';
  const INTENT = '.add-bag, [data-wish], #addLook, .sticky-buy button';

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const write = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const st = read(); st.views = (st.views || 0) + 1; write(st);

  const supported = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let key = null, card = null, asked = false;

  const askable = () => supported && key && Notification.permission === 'default' && !(ios && !installed);
  const allowedNow = () => askable() && !asked && (st.asks || 0) < MAX_ASKS && Date.now() > (st.snoozeUntil || 0)
    && !SKIP_PAGES.test(location.pathname) && !document.querySelector('.offer-bar'); // offer already had this page view

  const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4); const raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, c => c.charCodeAt(0)); };

  function show(reason) {
    if (!allowedNow()) return;
    if (document.querySelector(BUSY) || document.hidden) { setTimeout(() => show(reason), 4000); return; }
    asked = true; st.asks = (st.asks || 0) + 1; write(st);
    card = document.createElement('aside');
    card.className = 'nv-push';
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-labelledby', 'nvPushTitle');
    card.innerHTML = `<img class="nv-push-mark" src="/assets/icon-192.png" alt="" width="52" height="52">
      <div class="nv-push-copy"><strong id="nvPushTitle">Hear about new pieces first.</strong>
      <p>New drops, restocks and private previews, a few times a month. You can turn these off anytime in your browser settings.</p></div>
      <div class="nv-push-actions"><button type="button" class="nv-push-no">Not now</button><button type="button" class="nv-push-yes">Allow</button></div>`;
    document.body.append(card);
    card.querySelector('.nv-push-no').onclick = () => { snooze(); close(); };
    card.querySelector('.nv-push-yes').onclick = () => { close(); enable(); };
    card.addEventListener('keydown', e => { if (e.key === 'Escape') { snooze(); close(); } });
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('in')));
    track('push_prompt_shown', {reason});
  }
  function snooze() { st.snoozeUntil = Date.now() + SNOOZE_MS; write(st); track('push_prompt_later'); }
  function close() { if (!card) return; const c = card; card = null; c.classList.remove('in'); setTimeout(() => c.remove(), calm ? 0 : 320); }

  // Must run straight from the tap: Safari only shows the permission dialog for a user gesture.
  async function enable() {
    let perm;
    try { perm = await Notification.requestPermission(); } catch { return; }
    track('push_permission_' + perm);
    if (perm !== 'granted') { if (perm === 'denied') toast('No problem. You can switch notifications on later in your browser settings.'); return; }
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64(key)});
      await api('push/subscribe', {subscription: sub.toJSON(), page: location.pathname});
      st.on = true; write(st);
      reg.showNotification('You are on the list ✦', {body: 'We will let you know when new NEVIQUE pieces arrive.', icon: '/assets/icon-192.png', badge: '/assets/icon-192.png', tag: 'nv-welcome', data: {url: '/'}});
      document.querySelectorAll('.nv-push-inline').forEach(b => b.remove());
    } catch (e) { toast('Could not switch on notifications. Please try again.'); }
  }

  function track(name, params) { try { window.gtag && gtag('event', name, params || {}); } catch {} }

  // A quiet second door next to the newsletter, for people who snoozed the card.
  function inlineButton() {
    const form = document.querySelector('.news-form');
    if (!form || !askable() || document.querySelector('.nv-push-inline')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'nv-push-inline text-link';
    b.textContent = 'Prefer browser alerts? Turn on notifications';
    b.onclick = enable;
    form.after(b);
  }

  // Keep the stored subscription fresh (browsers rotate them); tell the server if it changed.
  async function refresh() {
    try {
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = reg && await reg.pushManager.getSubscription();
      if (sub) await api('push/subscribe', {subscription: sub.toJSON(), page: location.pathname});
    } catch {}
  }

  function start() {
    if (st.views >= 2) setTimeout(() => show('return-visit'), 6000);
    else {
      let timeOk = false, scrollOk = false;
      setTimeout(() => { timeOk = true; if (scrollOk) show('time+scroll'); }, 15000);
      const onScroll = () => {
        const h = document.documentElement;
        if (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) < .4) return;
        scrollOk = true; removeEventListener('scroll', onScroll);
        if (timeOk) show('time+scroll');
      };
      addEventListener('scroll', onScroll, {passive: true});
    }
    document.addEventListener('click', e => { if (e.target.closest(INTENT)) setTimeout(() => show('intent'), 1800); }, true);
  }

  window.NeviqueNotify = {enable: () => askable() && enable(), status: () => supported ? Notification.permission : 'unsupported'};

  document.addEventListener('nevique:ready', async () => {
    if (!supported) return;
    try { ({key} = await api('push/key')); } catch { return; }
    if (!key) return;
    if (Notification.permission === 'granted') { refresh(); return; }
    if (!askable()) return;
    inlineButton();
    start();
  });
})();

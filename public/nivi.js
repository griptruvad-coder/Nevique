// Nivi — the NEVIQUE shopping stylist.
// 1. The corner launcher opens a chat panel: match an outfit or occasion, find a gift in budget, compare two pieces.
//    The rules live in public/nivi-stylist.js; live price and stock come from /api/products.
// 2. On catalogue.html: occasion filter and "Save as PDF".
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const money = paise => '₹' + (paise / 100).toLocaleString('en-IN');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const launcher = $('.nivi-launch');

  // ---------- Catalogue page ----------
  const printBtn = $('#catPrint');
  if (printBtn) printBtn.addEventListener('click', () => window.print());
  const filter = $('.cat-filter');
  if (filter) {
    const total = document.querySelectorAll('.cat-piece').length;
    filter.addEventListener('click', e => {
      const b = e.target.closest('button[data-occ]');
      if (!b) return;
      filter.querySelectorAll('button').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
      const occ = b.dataset.occ;
      let shown = 0;
      document.querySelectorAll('.cat-chapter').forEach(ch => {
        let inChapter = 0;
        ch.querySelectorAll('.cat-piece').forEach(p => {
          const ok = occ === 'all' || p.dataset.occasions.split(' ').includes(occ);
          p.hidden = !ok; if (ok) inChapter++;
        });
        ch.hidden = !inChapter; shown += inChapter;
      });
      $('#catCount').textContent = occ === 'all' ? '' : `Showing ${shown} of ${total} pieces for ${b.textContent.toLowerCase()}.`;
    });
  }

  // ---------- Blinking (every Nivi on the page, at natural random intervals) ----------
  // Class toggles rather than a CSS loop, so the blink also works with reduced motion (it just snaps).
  const blinkOnce = () => document.querySelectorAll('svg.nivi').forEach(svg => {
    setTimeout(() => { svg.classList.add('blink'); setTimeout(() => svg.classList.remove('blink'), 150); }, Math.random() * 120);
  });
  let beat = 0;
  (function blinkLoop() {
    setTimeout(() => {
      if (!document.hidden) {
        blinkOnce();
        if (Math.random() < 0.3) setTimeout(blinkOnce, 300); // sometimes a double blink
        if (++beat % 3 === 0) { // now and then, a little look around
          const side = Math.random() < 0.5 ? 'look-l' : 'look-r';
          document.querySelectorAll('svg.nivi').forEach(svg => svg.classList.add(side));
          setTimeout(() => document.querySelectorAll('svg.nivi').forEach(svg => svg.classList.remove('look-l', 'look-r')), 1300);
        }
      }
      blinkLoop();
    }, 1800 + Math.random() * 2600);
  })();

  if (!launcher) return;

  // ---------- Chat panel: Nivi, the shopping stylist ----------
  // Picks come from public/nivi-stylist.js (rules, no LLM). Price and stock are always the live /api/products values;
  // catalogue.json only adds style facets. If either cannot be loaded, Nivi says so and shows no guesses.
  let panel, log, chipsBox, input, opened = false, brain = null, live = null, session = null;
  const avatar = () => { const s = launcher.querySelector('svg').cloneNode(true); s.setAttribute('class', 'nivi'); return s; };
  const SKEY = 'nivi-session'; // preferences for this chat only (no message text), cleared when the tab closes
  const loadSession = () => { try { return JSON.parse(sessionStorage.getItem(SKEY) || 'null'); } catch { return null; } };
  const saveSession = () => { try { sessionStorage.setItem(SKEY, JSON.stringify(session)); } catch {} };
  const C = typeof SITE_CONFIG === 'object' ? SITE_CONFIG : {};
  const policy = {material: C.material, materialNote: C.materialNote, hypoallergenic: !!C.hypoallergenic, shippingLong: C.shippingLong, dispatchNote: C.dispatchNote, exchangeShort: C.exchangeShort, whatsapp: C.whatsapp};
  // Analytics: event name + SKU only. Chat text and contact details never leave the browser.
  const track = (event, sku) => { if (sku) document.dispatchEvent(new CustomEvent('nevique:nivi', {detail: {event, sku}})); };

  function build() {
    panel = document.createElement('div');
    panel.className = 'nivi-panel';
    panel.id = 'niviPanel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'niviTitle');
    panel.hidden = true;
    panel.innerHTML = `<div class="nivi-head"><span class="nivi-avatar"></span><div><strong id="niviTitle">Nivi</strong><small><i></i> Your NEVIQUE stylist</small></div><button type="button" class="nivi-close" aria-label="Close Nivi">×</button></div>
      <div class="nivi-log" aria-live="polite"></div>
      <div class="nivi-chips" role="group" aria-label="Suggestions"></div>
      <form class="nivi-input" autocomplete="off"><label class="sr-only" for="niviText">Message Nivi</label><input id="niviText" type="text" enterkeyhint="send" maxlength="240" placeholder="e.g. black saree, subtle, under ₹1,500"><button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h14M13 6l6 6-6 6"/></svg></button></form>
      <div class="nivi-foot"><a href="catalogue.html">Open the full catalogue →</a><a href="stylist.html">Personal stylist</a></div>`;
    $('.nivi-avatar', panel).append(avatar());
    log = $('.nivi-log', panel); chipsBox = $('.nivi-chips', panel); input = $('#niviText', panel);
    $('.nivi-close', panel).addEventListener('click', close);
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    chipsBox.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) useChip(currentChips[Number(b.dataset.i)]); });
    $('.nivi-input', panel).addEventListener('submit', e => { e.preventDefault(); const t = input.value.trim(); if (!t) return; input.value = ''; send({text: t}, t); });
    log.addEventListener('click', onLogClick);
    document.body.append(panel);
    launcher.setAttribute('aria-controls', panel.id);
  }

  const scrollDown = () => { log.scrollTop = log.scrollHeight; };
  function say(html, who = 'bot') {
    const row = document.createElement('div');
    row.className = 'nivi-msg ' + who;
    if (who === 'bot') { const a = document.createElement('span'); a.className = 'nivi-mini'; a.append(avatar()); row.append(a); }
    const bubble = document.createElement('div');
    bubble.className = 'nivi-bubble';
    bubble.innerHTML = html;
    row.append(bubble);
    log.append(row);
    bubble.querySelectorAll('img').forEach(img => img.addEventListener('error', () => { img.src = 'assets/placeholder.svg'; }, {once: true}));
    scrollDown();
    return row;
  }
  function typing() {
    const row = say('<span class="nivi-dots"><i></i><i></i><i></i></span>');
    row.classList.add('typing');
    return new Promise(r => setTimeout(() => { row.remove(); r(); }, reduced ? 0 : 450));
  }
  const rail = pieces => `<div class="nivi-rail">${pieces.map(p => `<a class="nivi-card" href="${esc(p.slug)}.html" data-ev="nivi_reco_click" data-sku="${esc(p.sku || '')}"><span class="nivi-card-img"><img src="${esc(p.image)}" alt="" loading="lazy"></span><span class="nivi-card-name">${esc(p.name)}</span><span class="nivi-card-price">${money(p.price)}</span></a>`).join('')}</div>`;

  // One recommended piece: live price, one reason, View Product, Try It On (only with a working cut-out), Add to bag.
  const T = () => ({en: {view: 'View product', tryon: 'Try it on', bag: 'Add to bag', added: 'Added ✓'}, hl: {view: 'Product dekho', tryon: 'Try karo', bag: 'Bag me daalo', added: 'Daal diya ✓'}, hi: {view: 'प्रोडक्ट देखें', tryon: 'पहन कर देखें', bag: 'बैग में डालें', added: 'डाल दिया ✓'}}[session.lang] || {});
  function pickCard(p, reason) {
    const t = T();
    return `<article class="nivi-pick"><a class="nivi-pick-img" href="${esc(p.slug)}.html" data-ev="nivi_reco_click" data-sku="${esc(p.sku)}" tabindex="-1" aria-hidden="true"><img src="${esc(p.image)}" alt="" loading="lazy"></a>
      <div class="nivi-pick-body"><h4>${esc(p.name)}</h4><b class="nivi-pick-price">${money(p.price)}</b>${reason ? `<p>${esc(reason)}</p>` : ''}
      <div class="nivi-acts"><a class="nivi-act solid" href="${esc(p.slug)}.html" data-ev="nivi_reco_click" data-sku="${esc(p.sku)}">${t.view}</a>${p.tryOn ? `<a class="nivi-act" href="${esc(p.slug)}.html#tryon" data-ev="nivi_tryon_open" data-sku="${esc(p.sku)}">${t.tryon}</a>` : ''}<button type="button" class="nivi-act" data-bag="${p.id}" data-sku="${esc(p.sku)}">${t.bag}</button></div></div></article>`;
  }
  const byPid = id => live.find(p => p.id === id);
  function render(messages) {
    for (const m of messages) {
      if (m.type === 'text') say(`<p>${esc(m.text)}</p>`);
      else if (m.type === 'link') say(`<p><a class="nivi-more" href="${esc(m.href)}" ${/^https?:/.test(m.href) ? 'target="_blank" rel="noopener"' : ''}>${esc(m.label)} →</a></p>`);
      else if (m.type === 'picks') say(`<div class="nivi-picks">${m.items.map(i => { const p = byPid(i.id); return p ? pickCard(p, i.reason) : ''; }).join('')}</div>`).classList.add('wide');
      else if (m.type === 'compare') {
        const a = byPid(m.a), b = byPid(m.b);
        if (a && b) say(`<div class="nivi-compare">${[a, b].map(p => pickCard(p, '')).join('')}</div><p class="nivi-tradeoff">${esc(m.text)}</p>`).classList.add('wide');
      }
    }
  }
  let currentChips = [];
  function setChips(chips) {
    currentChips = chips || [];
    chipsBox.innerHTML = currentChips.map((c, i) => `<button type="button" data-i="${i}">${esc(c.label)}</button>`).join('');
    chipsBox.hidden = !currentChips.length;
  }
  function useChip(c) {
    if (!c) return;
    if (c.action === 'browse') { say(esc(c.label), 'user'); return browse(); }
    if (c.action) return send({action: c.action, value: c.value}, c.label);
    send({text: c.text}, c.label);
  }
  async function send(inputMsg, shown) {
    if (shown) say(esc(shown), 'user');
    if (!brain || !live) { say('<p>I can\'t load the live catalogue just now, so I won\'t guess at prices or stock. <a href="collection.html">See the collection →</a></p>'); return; }
    await typing();
    const r = brain.reply(session, inputMsg, live, policy);
    session = r.state; saveSession();
    render(r.messages);
    setChips(r.chips && r.chips.length ? r.chips : startChips());
  }
  const startChips = () => [...brain.startChips(session.lang), {label: {en: 'Browse everything', hl: 'Sab dikhao', hi: 'सब दिखाओ'}[session.lang] || 'Browse everything', action: 'browse'}];
  async function browse() {
    await typing();
    say(`<p>Every piece in stock right now. Swipe →</p>${rail(live.filter(p => p.inStock))}<a class="nivi-more" href="catalogue.html">See it in the catalogue →</a>`);
  }

  function onLogClick(e) {
    const a = e.target.closest('[data-ev]');
    if (a) track(a.dataset.ev, a.dataset.sku);
    const bag = e.target.closest('button[data-bag]');
    if (bag && typeof addToBag === 'function') {
      const p = byPid(Number(bag.dataset.bag));
      if (!p || !p.inStock) return;
      bag.disabled = true;
      addToBag(p.id, p.category === 'Rings' ? 'Size 7' : 'One size', 1).then(() => { bag.textContent = T().added; track('nivi_add_to_bag', p.sku); }).catch(() => { bag.disabled = false; });
    }
  }

  // Live catalogue: facets from catalogue.json, price + stock from /api/products. Both or nothing.
  async function loadCatalogue() {
    const [facets, api, mod] = await Promise.all([
      fetch('catalogue.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      fetch('/api/products', {cache: 'no-store', headers: {accept: 'application/json'}}).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      import('./nivi-stylist.js'),
    ]);
    const fresh = new Map((api.products || []).map(p => [p.id, p]));
    live = facets.pieces.filter(p => fresh.has(p.id)).map(p => {
      const f = fresh.get(p.id);
      return {...p, name: f.name, slug: f.slug, category: f.category, price: f.pricePaise ?? Math.round(f.price * 100), inStock: Number(f.stock) > 0 && f.active !== 0, sku: f.sku || p.sku, occasions: f.occasions || p.occasions};
    });
    if (!live.length) throw new Error('empty');
    brain = mod;
  }

  async function open() {
    if (!panel) build();
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add('show'));
    launcher.classList.add('is-open');
    launcher.setAttribute('aria-expanded', 'true');
    if (matchMedia('(pointer: fine)').matches) input.focus(); else $('.nivi-close', panel).focus();
    if (opened) return;
    opened = true;
    say("<p>Hi, I'm <b>Nivi</b>, your NEVIQUE stylist ✨ Tell me the outfit, the occasion or a budget, and I'll pick from what's in stock today.</p>");
    try {
      await loadCatalogue();
      session = loadSession() || brain.createSession();
      setChips(startChips());
    } catch {
      opened = false; live = null; brain = null;
      setChips([]);
      say('<p>I can\'t load the live catalogue just now, so I won\'t guess at prices or stock. <a href="collection.html">See the collection →</a></p>');
    }
  }

  function close() {
    if (!panel || panel.hidden) return;
    panel.classList.remove('show');
    launcher.classList.remove('is-open');
    launcher.setAttribute('aria-expanded', 'false');
    setTimeout(() => { panel.hidden = true; }, reduced ? 0 : 260);
    launcher.focus();
  }

  launcher.setAttribute('aria-expanded', 'false');
  launcher.addEventListener('click', e => {
    e.preventDefault();
    if (panel && !panel.hidden) close(); else open();
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-nivi-open]')) { e.preventDefault(); open(); } });

  // A one-time hello per visit.
  let seen = false;
  try { seen = sessionStorage.getItem('nivi-hi') === '1'; sessionStorage.setItem('nivi-hi', '1'); } catch { /* storage unavailable */ }
  if (!seen) {
    setTimeout(() => { if (!launcher.classList.contains('is-open')) launcher.classList.add('say-hi'); }, 2500);
    setTimeout(() => launcher.classList.remove('say-hi'), 8000);
  }
})();

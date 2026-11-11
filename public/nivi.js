// Nivi — the NEVIQUE catalogue buddy.
// 1. The corner launcher opens a chat-style panel that flips through the same catalogue as catalogue.html
//    (both are generated from worker/catalogue.js; the panel reads public/catalogue.json).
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

  // ---------- Chat panel ----------
  let panel, log, data, opened = false;
  const avatar = () => { const s = launcher.querySelector('svg').cloneNode(true); s.setAttribute('class', 'nivi'); return s; };

  function build() {
    panel = document.createElement('div');
    panel.className = 'nivi-panel';
    panel.id = 'niviPanel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'niviTitle');
    panel.hidden = true;
    panel.innerHTML = `<div class="nivi-head"><span class="nivi-avatar"></span><div><strong id="niviTitle">Nivi</strong><small><i></i> The NEVIQUE catalogue, in your pocket</small></div><button type="button" class="nivi-close" aria-label="Close Nivi">×</button></div>
      <div class="nivi-log" aria-live="polite"></div>
      <div class="nivi-chips" role="group" aria-label="What would you like to see?"></div>
      <div class="nivi-foot"><a href="catalogue.html">Open the full catalogue →</a><a href="stylist.html">Personal stylist</a></div>`;
    $('.nivi-avatar', panel).append(avatar());
    log = $('.nivi-log', panel);
    $('.nivi-close', panel).addEventListener('click', close);
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    $('.nivi-chips', panel).addEventListener('click', e => { const b = e.target.closest('button[data-pick]'); if (b) pick(b.dataset.pick, b.textContent); });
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
    return new Promise(r => setTimeout(() => { row.remove(); r(); }, reduced ? 0 : 650));
  }
  const rail = pieces => `<div class="nivi-rail">${pieces.map(p => `<a class="nivi-card" href="${p.slug}.html"><span class="nivi-card-img"><img src="${esc(p.image)}" alt="" loading="lazy"></span><span class="nivi-card-name">${esc(p.name)}</span><span class="nivi-card-price">${money(p.price)}</span></a>`).join('')}</div>`;

  const CHOICES = () => [['all', 'Everything ✨'], ...data.chapters.map(c => ['cat:' + c.name, c.name]), ['occ:daily', 'Everyday'], ['occ:wedding', 'Weddings & festive']];

  function chips() {
    $('.nivi-chips', panel).innerHTML = CHOICES().map(([k, label]) => `<button type="button" data-pick="${k}">${esc(label)}</button>`).join('');
  }

  async function pick(key, label) {
    say(esc(label), 'user');
    await typing();
    let pieces, text, link = 'catalogue.html';
    if (key === 'all') {
      pieces = data.pieces;
      text = `The whole catalogue — ${pieces.length} pieces across ${data.chapters.length} chapters. Swipe →`;
    } else if (key.startsWith('cat:')) {
      const ch = data.chapters.find(c => c.name === key.slice(4));
      pieces = data.pieces.filter(p => p.category === ch.name);
      text = `<b>Chapter ${ch.roman} · ${esc(ch.name)}.</b> ${esc(ch.intro)}`;
      link += '#' + ch.id;
    } else {
      const occ = key.slice(4);
      pieces = data.pieces.filter(p => p.occasions.includes(occ) || (occ === 'wedding' && p.occasions.includes('festive')));
      text = occ === 'daily' ? 'Easy pieces you can wear from the first meeting to dinner.' : 'Pieces with a little more shine, for celebrations and wedding season.';
    }
    say(`<p>${text}</p>${rail(pieces)}<a class="nivi-more" href="${link}">See it in the catalogue →</a>`);
  }

  async function open() {
    if (!panel) build();
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add('show'));
    launcher.classList.add('is-open');
    launcher.setAttribute('aria-expanded', 'true');
    $('.nivi-close', panel).focus();
    if (opened) return;
    opened = true;
    say("<p>Hi, I'm <b>Nivi</b> ✨ I carry the whole NEVIQUE catalogue. Pick a chapter below, or swipe through everything.</p>");
    try {
      const res = await fetch('catalogue.json', {cache: 'no-cache'});
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
      chips();
      await typing();
      say(`<p>Here's every piece in the catalogue. Swipe →</p>${rail(data.pieces)}`);
    } catch {
      opened = false;
      say('<p>I could not open the catalogue just now. <a href="catalogue.html">Open it as a page →</a></p>');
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

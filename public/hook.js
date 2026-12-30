'use strict';
/* Edition 09 — homepage hooks: hero slideshow, shop-by-moment, private-styling request,
   3-tap quiz, bag pulse and scroll reveals. */
(() => {
  const q = s => document.querySelector(s);
  const qa = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const priceOf = id => (typeof products !== 'undefined' && byId(id)) ? money(byId(id).price) : '';

  function whenProducts(fn) {
    let tries = 0, done = false;
    const go = () => { if (done) return; done = true; clearInterval(t); fn(); };
    // app.js fires nevique:ready once products are in (live API or the static fallback); polling is the backup.
    document.addEventListener('nevique:ready', go, {once: true});
    const t = setInterval(() => {
      if ((typeof products !== 'undefined' && products.length) || ++tries > 250) go();
    }, 100);
  }

  /* ---------- Hero slideshow ---------- */
  const slides = qa('.hero-stage .slide');
  const dots = qa('.slide-dots button');
  const tag = q('.look-tag');
  let current = 0, timer;
  function show(i) {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('is-on', k === current));
    dots.forEach((d, k) => { d.classList.toggle('on', k === current); d.setAttribute('aria-pressed', k === current); });
    if (tag && slides[current].dataset.edit) {
      tag.href = '#earring-edit';
      tag.querySelector('small').textContent = 'Preview the edit';
      tag.querySelector('.look-name').textContent = 'Teardrop Earrings';
      tag.querySelector('.look-price').textContent = '↓';
      return;
    }
    if (tag) tag.querySelector('small').textContent = 'Shop the look';
    const id = Number(slides[current].dataset.pid);
    if (tag && typeof products !== 'undefined' && byId(id)) {
      tag.classList.remove('swap'); void tag.offsetWidth; tag.classList.add('swap');
      tag.href = productUrl(id);
      tag.querySelector('.look-name').textContent = byId(id).name;
      tag.querySelector('.look-price').textContent = priceOf(id);
    }
  }
  function autoplay() { clearInterval(timer); if (!calm) timer = setInterval(() => show(current + 1), 5200); }
  dots.forEach((d, k) => d.addEventListener('click', () => { show(k); autoplay(); }));
  if (slides.length) { whenProducts(() => show(0)); autoplay(); }

  /* ---------- Shop by moment ---------- */
  const moments = [
    {occ: 'daily', img: 'nv-knocker-1', title: 'Everyday, <em>elevated.</em>', line: 'Coffee run to the late meeting, without a second thought.'},
    {occ: 'office', img: 'nv-teal-circle', title: 'Quietly <em>powerful.</em>', line: 'Polished enough for the boardroom. Easy enough for the commute.'},
    {occ: 'party', img: 'nv-red-heart', title: 'Made for the <em>second glance.</em>', line: 'One flash of colour. Let it do the talking.'},
    {occ: 'wedding', img: 'nv-chandelier', title: 'Shine without <em>trying.</em>', line: 'Light enough to dance in. Bright enough for every photo.'}
  ];
  const portraits = [
    ['knocker','The Doorknocker Drops'], ['aqua','The Aqua Garden Drops'],
    ['emerald','The Emerald Heart Drops'], ['chandelier','The Teardrop Chandelier']
  ];
  function portraitShow(frame, start) {
    if (!frame) return;
    let current = start, visible = !('IntersectionObserver' in window), timer, revision = 0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let paused = reduced.matches;
    let active = frame.querySelector('img');
    const controls = document.createElement('div');
    controls.className = 'portrait-controls';
    function control(label, glyph, action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label',label);
      b.textContent = glyph;
      b.onclick = action;
      controls.append(b);
      return b;
    }
    function schedule() {
      clearTimeout(timer);
      if (visible && !document.hidden && !paused) timer = setTimeout(() => show(current+1), 5000);
    }
    async function show(index) {
      const version = ++revision;
      clearTimeout(timer);
      current = (index + portraits.length) % portraits.length;
      const [key,name] = portraits[current];
      const photo = new Image();
      photo.alt = 'Model wearing ' + name;
      photo.src = 'assets/nv-' + key + '-1.webp';
      if (photo.src !== active.src) {
        try { await photo.decode(); }
        catch { if (version === revision) schedule(); return; }
        if (version !== revision) return;
        const old = active;
        old.removeAttribute('id');
        old.setAttribute('aria-hidden','true');
        photo.id = frame.matches('.moment-photo') ? 'momentImg' : 'mirrorPortrait';
        frame.insertBefore(photo,controls);
        active = photo;
        if (!reduced.matches && photo.animate) {
          const fade = photo.animate([{opacity:0},{opacity:1}],{duration:850,easing:'ease-in-out'});
          fade.onfinish = fade.oncancel = () => old.remove();
        } else old.remove();
      }
      schedule();
    }
    control('Previous look','‹',()=>show(current-1));
    const toggle = control('Pause slideshow','Ⅱ',()=>{ paused = !paused; sync(); });
    control('Next look','›',()=>show(current+1));
    frame.append(controls);
    function sync() {
      toggle.textContent = paused ? '▶' : 'Ⅱ';
      toggle.setAttribute('aria-label',paused ? 'Play slideshow' : 'Pause slideshow');
      schedule();
    }
    if (!visible) new IntersectionObserver(([entry])=>{
      visible = entry.isIntersecting;
      schedule();
    }).observe(frame);
    document.addEventListener('visibilitychange',schedule);
    reduced.addEventListener?.('change',()=>{paused = reduced.matches; sync();});
    sync();
    return show;
  }
  const momentLook = portraitShow(q('.moment-photo'),0);
  portraitShow(q('.mirror-photo'),2);
  function renderMoment(i) {
    const m = moments[i];
    qa('[data-moment]').forEach(b => { const on = Number(b.dataset.moment) === i; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    const stage = q('.moment-stage');
    stage.classList.remove('enter'); void stage.offsetWidth; stage.classList.add('enter');
    momentLook?.([0,3,1,2][i]);
    q('#momentTitle').innerHTML = m.title;
    q('#momentLine').textContent = m.line;
    const list = (products || []).filter(p => p.occasions.includes(m.occ)).sort((a, b) => (Array.isArray(b.gallery) ? 1 : 0) - (Array.isArray(a.gallery) ? 1 : 0));
    q('#momentCount').textContent = list.length + (list.length === 1 ? ' piece' : ' pieces') + ' for this moment';
    q('#momentProducts').innerHTML = list.slice(0, 4).map(card).join('');
  }
  if (q('#moments')) {
    q('.moment-chips').addEventListener('click', e => { const b = e.target.closest('[data-moment]'); if (b) renderMoment(Number(b.dataset.moment)); });
    whenProducts(() => renderMoment(0));
  }

  /* ---------- Private styling request (preview: kept on this device only) ---------- */
  const form = q('#earlyForm');
  if (form) {
    const status = q('#earlyStatus');
    let saved = null;
    try { saved = localStorage.getItem('nevique-early'); } catch {}
    if (saved) { form.classList.add('done'); status.textContent = "Thank you. A NEVIQUE stylist will message you on WhatsApp."; }
    q('#earlyPhone').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const n = q('#earlyPhone').value;
      if (!/^[6-9]\d{9}$/.test(n)) { status.textContent = 'Please enter a 10-digit Indian mobile number.'; form.classList.add('shake'); setTimeout(() => form.classList.remove('shake'), 500); return; }
      try { localStorage.setItem('nevique-early', '1'); } catch {}
      form.classList.add('done');
      status.textContent = "Thank you. A NEVIQUE stylist will message you on WhatsApp.";
      toast('Styling request received ✦');
    });
  }

  /* ---------- 3-tap quiz ---------- */
  const steps = [
    {key: 'who', title: 'Who is it <em>for?</em>', options: [['me', 'Just for me', 'A little treat'], ['gift', "It's a gift", 'Boxed, with a handwritten note']]},
    {key: 'vibe', title: "What's the <em>vibe?</em>", options: [['minimal', 'Quiet & minimal', 'Wear it every single day'], ['statement', 'A little statement', 'For when you want to be noticed']]},
    {key: 'occ', title: 'When will it be <em>worn?</em>', options: [['daily', 'Every day', 'Never taking it off'], ['party', 'Evenings out', 'Dinners, dates, the after-party'], ['wedding', 'Celebrations', 'Weddings, festivals, family']]}
  ];
  const answers = {};
  let step = 0;
  const body = q('#quizBody');
  function drawStep() {
    const s = steps[step];
    q('#quizStep').textContent = `${step + 1} / ${steps.length}`;
    q('#quizBar').style.width = ((step + 1) / (steps.length + 1) * 100) + '%';
    body.innerHTML = `<h2 class="quiz-title">${s.title}</h2><div class="quiz-options">${s.options.map(([v, t, sub]) => `<button data-answer="${v}"><b>${t}</b><small>${sub}</small><span aria-hidden="true">→</span></button>`).join('')}</div>${step ? '<button class="quiz-back" data-back>← Back</button>' : ''}`;
    body.classList.remove('enter'); void body.offsetWidth; body.classList.add('enter');
  }
  function drawResult() {
    q('#quizStep').textContent = 'Your match';
    q('#quizBar').style.width = '100%';
    const isStatement = p => statementIds.includes(p.id);
    const ranked = [...products].map(p => ({p, score: (isStatement(p) === (answers.vibe === 'statement') ? 2 : 0) + (p.occasions.includes(answers.occ) ? 3 : 0) + (answers.who === 'gift' && ['Necklaces', 'Bracelets'].includes(p.category) ? 1 : 0)})).sort((a, b) => b.score - a.score);
    let picks = ranked.filter(r => r.score > 0).slice(0, 2).map(r => r.p);
    if (!picks.length) picks = ranked.slice(0, 2).map(r => r.p);
    const first = picks[0];
    body.innerHTML = `<h2 class="quiz-title">Meet <em>${first.name.replace('The ', 'the ')}.</em></h2><p class="quiz-note">${answers.who === 'gift' ? "We'll box it in ivory and write your note by hand." : 'Picked for how you actually wear things.'}</p><div class="products quiz-products">${picks.map(card).join('')}</div><button class="quiz-back" data-restart>↺ Start again</button>`;
    body.classList.remove('enter'); void body.offsetWidth; body.classList.add('enter');
  }
  if (body) {
    body.addEventListener('click', e => {
      const a = e.target.closest('[data-answer]');
      if (a) { answers[steps[step].key] = a.dataset.answer; a.classList.add('picked'); setTimeout(() => { step++; step < steps.length ? drawStep() : whenProducts(drawResult); }, calm ? 0 : 260); }
      if (e.target.closest('[data-back]')) { step = Math.max(0, step - 1); drawStep(); }
      if (e.target.closest('[data-restart]')) { step = 0; drawStep(); }
    });
    drawStep();
  }

  /* ---------- Bag pulse on add ---------- */
  const bag = q('#bagCount');
  if (bag) {
    let last = bag.textContent;
    new MutationObserver(() => {
      if (Number(bag.textContent) > Number(last)) { const b = q('#bagBtn'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
      last = bag.textContent;
    }).observe(bag, {childList: true, characterData: true, subtree: true});
  }

  /* ---------- Scroll reveals ---------- */
  if ('IntersectionObserver' in window && !calm) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } }), {threshold: .08});
    qa('.moments, .concierge, .quiz, .mirror-photo, .nv-piece').forEach(el => { el.classList.add('rise'); io.observe(el); });
  }

  /* ---------- Film band: lazy autoplay video, poster with slow zoom as fallback ---------- */
  const film = q('.film');
  const video = film && film.querySelector('.film-video');
  if (video) {
    const toggle = film.querySelector('.film-toggle');
    let loaded = false, userPaused = calm;
    const label = () => { const paused = video.paused; toggle.setAttribute('aria-label', paused ? 'Play film' : 'Pause film'); toggle.firstElementChild.textContent = paused ? '▶' : '❚❚'; };
    const play = () => video.play().then(label, () => {});
    const load = () => { if (loaded) return; loaded = true; video.src = video.dataset.src; video.load(); };
    video.addEventListener('loadeddata', () => { film.classList.add('has-film'); toggle.hidden = false; label(); });
    video.addEventListener('error', () => film.classList.remove('has-film'));
    toggle.onclick = () => { if (video.paused) { userPaused = false; play(); } else { userPaused = true; video.pause(); label(); } };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => {
        if (en.isIntersecting) { load(); if (!userPaused) play(); }
        else if (loaded) { video.pause(); label(); }
      }, {rootMargin: '200px 0px', threshold: .01}).observe(film);
    } else { load(); if (!userPaused) play(); }
  }
})();


document.querySelectorAll('.nv-piece').forEach(button => {
  button.addEventListener('click', () => button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true')));
});

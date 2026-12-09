/* Export section (copy of the old NeviQue export site).
   1. Hero slider: auto-advances every 6 s, arrows and dots, pauses on hover.
   2. Enquiry form: builds an email or WhatsApp message. Nothing is sent from the page itself. */
(() => {
  const slider = document.querySelector('.ox-slider');
  if (slider) {
    const slides = [...slider.querySelectorAll('.ox-slide')];
    const dots = [...slider.querySelectorAll('.ox-dots button')];
    let current = 0, timer = null;
    const show = i => {
      current = (i + slides.length) % slides.length;
      slides.forEach((s, n) => { s.classList.toggle('is-active', n === current); s.setAttribute('aria-hidden', n === current ? 'false' : 'true'); });
      dots.forEach((d, n) => d.classList.toggle('is-active', n === current));
    };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = () => { if (!reduce) { clearInterval(timer); timer = setInterval(() => show(current + 1), 6000); } };
    const stop = () => clearInterval(timer);
    slider.querySelector('.ox-prev')?.addEventListener('click', () => { show(current - 1); start(); });
    slider.querySelector('.ox-next')?.addEventListener('click', () => { show(current + 1); start(); });
    dots.forEach((d, n) => d.addEventListener('click', () => { show(n); start(); }));
    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);
    start();
  }

  const form = document.getElementById('exportForm');
  if (!form) return;
  const status = document.getElementById('exportStatus');
  const EMAIL = 'info@nevique.com';
  const WHATSAPP = '919958177554';
  let via = 'email';
  form.querySelectorAll('button[data-via]').forEach(b => b.addEventListener('click', () => { via = b.dataset.via; }));
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const f = form.elements;
    const labels = { name: 'name', email: 'email', phone: 'contact', message: 'message' };
    const bad = Object.keys(labels).find(n => !f[n].checkValidity() || !f[n].value.trim());
    if (bad) { status.textContent = 'Please fill in the ' + labels[bad] + ' field.'; f[bad].focus(); return; }
    const v = n => f[n].value.trim();
    const lines = ['Enquiry — NeviQue', '', 'Name: ' + v('name'), 'Email: ' + v('email'), 'Contact: ' + v('phone'), '', v('message')].join('\n');
    if (via === 'whatsapp') {
      window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(lines), '_blank', 'noopener');
      status.textContent = 'WhatsApp opened with your enquiry. Press send there to reach us.';
    } else {
      location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Enquiry from ' + v('name')) + '&body=' + encodeURIComponent(lines);
      status.textContent = 'Your email app opened with the enquiry. Press send there to reach us.';
    }
  });
})();

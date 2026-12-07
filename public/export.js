/* Export enquiry: builds an email or WhatsApp message from the form. Nothing is sent from the page itself. */
(() => {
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
    const bad = ['name', 'email', 'phone', 'country', 'message'].find(n => !f[n].checkValidity() || !f[n].value.trim());
    if (bad) { status.textContent = 'Please fill in the ' + bad + ' field.'; f[bad].focus(); return; }
    const v = n => f[n].value.trim();
    const lines = [
      'Export enquiry — NeviQue', '',
      'Name: ' + v('name'), 'Company: ' + (v('company') || '-'), 'Email: ' + v('email'), 'Phone: ' + v('phone'),
      'Country: ' + v('country'), 'Interested in: ' + v('interest'), 'Quantity: ' + (v('qty') || '-'), '', v('message')
    ].join('\n');
    if (via === 'whatsapp') {
      window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(lines), '_blank', 'noopener');
      status.textContent = 'WhatsApp opened with your enquiry. Press send there to reach us.';
    } else {
      location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Export enquiry from ' + v('name') + (v('company') ? ' (' + v('company') + ')' : '')) + '&body=' + encodeURIComponent(lines);
      status.textContent = 'Your email app opened with the enquiry. Press send there to reach us.';
    }
  });
})();

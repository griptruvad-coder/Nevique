/* Export & wholesale page: the enquiry form composes a WhatsApp or email message.
   Nothing is sent from the page itself; the visitor's own WhatsApp or mail app sends it. */
(() => {
  const form = document.getElementById('exportForm');
  if (!form) return;
  const cfg = typeof SITE_CONFIG === 'object' ? SITE_CONFIG : {};
  const status = form.querySelector('.form-status');
  let via = 'whatsapp';
  form.querySelectorAll('button[data-via]').forEach(b => b.addEventListener('click', () => { via = b.dataset.via; }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = [...form.elements].find(f => f.willValidate && !f.checkValidity());
    if (bad) { bad.reportValidity(); bad.focus(); status.textContent = 'Please fill in your name, email and country.'; return; }
    const f = form.elements;
    const lines = [
      'Wholesale / export enquiry for NEVIQUE',
      'Name: ' + f.name.value.trim(),
      f.company.value.trim() && 'Company: ' + f.company.value.trim(),
      'Email: ' + f.email.value.trim(),
      'Country: ' + f.country.value.trim(),
      'Interested in: ' + f.interest.value,
      f.quantity.value.trim() && 'Approx. quantity: ' + f.quantity.value.trim(),
      f.message.value.trim() && '\n' + f.message.value.trim()
    ].filter(Boolean).join('\n');
    if (via === 'email') location.href = 'mailto:' + (cfg.contactEmail || 'hello@nevique.com') + '?subject=' + encodeURIComponent('Wholesale enquiry — ' + (f.company.value.trim() || f.name.value.trim())) + '&body=' + encodeURIComponent(lines);
    else window.open('https://wa.me/' + (cfg.whatsapp || '919958177554') + '?text=' + encodeURIComponent(lines), '_blank', 'noopener');
    status.textContent = via === 'email' ? 'Your email app should open with the enquiry ready to send.' : 'WhatsApp should open with the enquiry ready to send.';
  });
})();

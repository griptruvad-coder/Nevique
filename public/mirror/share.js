// Open the same product and preserve creator attribution without requesting camera access.
(() => {
  const params = new URLSearchParams(location.search);
  const supported = new Set(['petal-bloom-studs', 'molten-disc-studs', 'twin-dome-studs',
    'doorknocker-drops', 'puffed-heart-studs', 'hammered-leaf-studs']);
  const piece = params.get('piece');
  const slug = supported.has(piece) ? piece : 'doorknocker-drops';
  const url = new URL(slug + '.html',location.href);
  url.searchParams.set('mirror','2');
  const ref = params.get('ref');
  if (/^[a-z0-9_-]{1,32}$/i.test(ref || '')) url.searchParams.set('ref', ref);
  url.hash = 'tryon';
  location.replace(url.href);
})();

const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage();
    await page.route('**/*', (r) =>
      r.request().url().startsWith('http://127.0.0.1:4173/') ? r.continue() : r.abort(),
    );
    await page.goto('http://127.0.0.1:4173/doorknocker-drops.html', { waitUntil: 'domcontentloaded' });
    const result = await page.evaluate(async () => {
      const { relight, estimate } = await import('/mirror/light.js');
      const rows = [];
      for (const name of ['knocker', 'dome', 'crumple', 'heart', 'petal', 'disc']) {
        const img = new Image();
        img.src = '/assets/tryon/' + name + '.png';
        await img.decode();
        for (const level of [45, 128, 210]) {
          const patch = new Uint8ClampedArray(24 * 24 * 4).fill(level);
          const light = estimate(patch, 24);
          const canvas = relight(img, 'a', light, 64),
            data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
          let lum = [],
            sat = 0;
          for (let i = 0; i < data.length; i += 4)
            if (data[i + 3] >= 200) {
              const [r, g, b] = data.subarray(i, i + 3);
              lum.push(0.2126 * r + 0.7152 * g + 0.0722 * b);
              sat += (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b, 1);
            }
          lum.sort((a, b) => a - b);
          rows.push({
            name,
            level,
            mean: lum.reduce((a, b) => a + b, 0) / lum.length,
            p95: lum[Math.floor(0.95 * lum.length)],
            sat: sat / lum.length,
          });
        }
      }
      return rows;
    });
    console.table(result);
    for (let level of [45, 128, 210])
      console.log(
        level,
        ['mean', 'p95', 'sat'].map(
          (k) => result.filter((r) => r.level === level).reduce((a, r) => a + r[k], 0) / 6,
        ),
      );
  } finally {
    await browser.close();
  }
})();

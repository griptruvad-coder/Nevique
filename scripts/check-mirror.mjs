// Run against a local development server, using a consented single-person test photo.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const photo = process.argv[2];
assert.ok(photo, 'Pass a local test portrait');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const origin = 'http://127.0.0.1:4173';
  await page.route('**/*', (route) =>
    route
      .request()
      .url()
      .startsWith(origin + '/')
      ? route.continue()
      : route.abort(),
  );
  await page.goto(origin + '/doorknocker-drops.html?mirror=2&mirrorDebug=1#tryon');
  const click = (name) => page.locator('.nv-studio [data-action="' + name + '"]').click();
  const stats = () => page.locator('.nv-studio').evaluate((el) => el.stats);
  await page.locator('.nv-studio input[type=file]').setInputFiles(photo);
  await page.waitForFunction(() => document.querySelector('.nv-studio').stats.masks > 0);
  console.log('Still-image metrics', await stats());
  await click('compare');
  await page.locator('.nv-studio nav button[data-id="12"]').click();
  await page.locator('.nv-studio nav button[data-id="12"][aria-pressed=true]').waitFor();
  await click('compare');
  await click('fit');
  await click('done');
  await click('capture');
  await page.locator('.nv-studio [data-action=save]').waitFor();
  await click('retake');
  await click('reset');
  await page.evaluate(() => {
    window.tracks = [];
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: async () => {
          const cv = document.createElement('canvas');
          cv.width = 640;
          cv.height = 480;
          const ctx = cv.getContext('2d');
          let i = 0;
          const stream = cv.captureStream(30);
          const track = stream.getVideoTracks()[0];
          tracks.push(track);
          const timer = setInterval(() => {
            if (track.readyState === 'ended') clearInterval(timer);
            ctx.fillRect(i++ % 300, 0, 2, 2);
          }, 33);
          if (tracks.length === 1) await new Promise((r) => (window.grant = r));
          return stream;
        },
      },
    });
  });
  await click('live');
  await click('close');
  await page.evaluate(() => grant());
  await page.waitForFunction(() => tracks[0].readyState === 'ended');
  await page.click('.tryon-btn');
  for (const action of ['reset', 'close']) {
    await click('live');
    await page.waitForFunction(() => document.querySelector('.nv-studio').stats.draws > 1);
    await click(action);
    assert.equal(await page.evaluate(() => tracks.at(-1).readyState), 'ended');
  }
  assert.deepEqual(errors, []);
  console.log('Studio checks passed');
} finally {
  await browser.close();
}

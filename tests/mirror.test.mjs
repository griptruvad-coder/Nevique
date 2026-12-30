import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fit, anchor, offsetFor, smooth, swing } from '../public/mirror/fit.js';
import { catalogue } from '../worker/catalogue.js';
import { readFileSync } from 'node:fs';
test('every mapped earring points at a PNG cut-out', () => {
  const src = readFileSync('public/tryon.js', 'utf8');
  const entries = [...src.matchAll(/'([a-z-]+)': \{kind: 'earring'.*?art: '([^']+)'/g)];
  assert.equal(entries.length, 17);
  for (const [, slug, url] of entries) {
    assert.ok(catalogue.find((p) => p.slug === slug));
    assert.equal(readFileSync('public/' + url).toString('hex', 0, 8), '89504e470d0a1a0a');
  }
});
test('mirror preserves anatomical side and inverts screen coordinates', () => {
  const points = Array.from({ length: 478 }, () => [0.5, 0.65, 0]);
  points[234] = [0.2, 0.45];
  points[454] = [0.8, 0.45];
  points[2] = [0.5, 0.5];
  points[152] = [0.5, 0.8];
  const a = fit({ points }, 640, 480, false),
    b = fit({ points }, 640, 480, true);
  assert.ok(a.a.x < a.b.x && b.a.x > b.b.x);
  assert.equal(a.a.x + b.a.x, 640);
  points[454] = points[234];
  assert.equal(fit({ points }, 640, 480, true), null);
});
test('head-relative calibration survives rotation and distance change', () => {
  const g = { width: 100, roll: 0, a: { x: 10, y: 20 } };
  const correction = offsetFor(g, 'a', 14, 25);
  assert.deepEqual(anchor({ ...g, roll: Math.PI / 2, width: 200 }, 'a', correction), { x: 0, y: 28 });
});
test('drop responds to motion and settles without overshoot spikes', () => {
  let s = swing(null, 0, 100, 0);
  s = swing(s, 30, 100, 1 / 30);
  assert.ok(s.angle < 0);
  for (let i = 0; i < 120; i++) {
    s = swing(s, 30, 100, 1 / 30);
    assert.ok(Math.abs(s.angle) <= 0.35);
  }
  assert.ok(Math.abs(s.angle) < 0.001);
  assert.equal(swing(s, 100, 100, 0.4).angle, 0);
});
test('smoothing rejects a stale previous position after a gap', () => {
  const g = (x) => ({ a: { x, y: 0, vis: 1 }, b: { x, y: 0, vis: 1 }, roll: 0, yaw: 0, width: 200 });
  assert.ok(smooth(g(1), g(2), 16).a.x < 2);
  assert.equal(smooth(g(1), g(2), 250).a.x, 2);
});
test('iris scale converts a verified piece width to pixels and corrects for ear depth', async () => {
  const { irisScale, projectedWidth, IRIS_MM } = await import('../public/mirror/fit.js');
  const points = Array.from({ length: 478 }, () => [0.5, 0.5, 0]);
  // Two irises 23.4 px wide on a 1000 px frame: 2 px per mm at the iris plane.
  for (const c of [468, 473]) {
    points[c + 1] = [0.4, 0.5]; points[c + 3] = [0.4234, 0.5];
    points[c + 2] = [0.41, 0.49]; points[c + 4] = [0.41, 0.5134];
  }
  const flat = irisScale(points, 1000, 1000, 0, null);
  assert.ok(Math.abs(flat.pxPerMm - 23.4 / IRIS_MM) < 0.01);
  assert.equal(flat.source, 'iris');
  const matrix = new Array(16).fill(0); matrix[14] = -40;
  const deep = irisScale(points, 1000, 1000, 0, matrix);
  assert.ok(Math.abs(deep.pxPerMm - flat.pxPerMm * 40 / 48.5) < 0.01);
  assert.equal(irisScale(points.slice(0, 468), 1000, 1000), null);
  const pose = { width: 300, calibration: flat };
  assert.equal(projectedWidth({ artWidth: 0.2 }, pose), 60);
  assert.equal(projectedWidth({ artWidth: 0.2, measurements: { widthMm: 18, verified: false, source: 'x' } }, pose), 60);
  assert.ok(Math.abs(projectedWidth({ artWidth: 0.2, measurements: { widthMm: 18, verified: true, source: 'calipers' } }, pose) - 36) < 0.1);
});

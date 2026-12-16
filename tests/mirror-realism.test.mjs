import test from 'node:test';
import assert from 'node:assert/strict';
import { fit, framing, smooth, swing } from '../public/mirror/fit.js';
import { estimate } from '../public/mirror/light.js';

// Deterministic synthetic contour. Test projection invariants separately from inference.
function head(degrees, roll = 0) {
  const angle = (degrees * Math.PI) / 180,
    c = Math.cos(roll),
    s = Math.sin(roll);
  const points = Array.from({ length: 478 }, () => [0.5, 0.5, 0]);
  const place = (i, x, y) => {
    points[i] = [0.5 + x * c - y * s, 0.5 + x * s + y * c, 0];
  };
  for (const [side, ids] of [
    [-1, [234, 93, 132, 58, 172, 136, 150]],
    [1, [454, 323, 361, 288, 397, 365, 379]],
  ]) {
    ids.forEach((id, i) =>
      place(id, side * (0.2 - 0.006 * i) * Math.max(0.72, Math.cos(angle)), i * 0.04),
    );
  }
  place(2, 0.095 * Math.sin(angle), 0.11);
  place(152, 0, 0.24);
  const matrix = Array(16).fill(0);
  matrix[8] = Math.sin(angle);
  matrix[10] = Math.cos(angle);
  return fit({ points, matrix }, 800, 800, false);
}
test('front symmetry and both 55 degree side views suppress the far post', () => {
  const g = head(0);
  assert.equal(g.a.vis, 1);
  assert.equal(g.b.vis, 1);
  assert.ok(Math.abs(g.a.x + g.b.x - 800) < 0.01);
  for (const dir of [-1, 1]) {
    const side = head(dir * 55);
    assert.equal(side[dir > 0 ? 'b' : 'a'].vis, 0);
    assert.ok(side[dir > 0 ? 'a' : 'b'].vis > 0.9);
    assert.ok(Math.abs(side.width - g.width) < 0.1);
    const profile = head(dir * 90);
    assert.equal(profile.a.vis + profile.b.vis, 0);
  }
});
test('roll of ±25 degrees rotates anchors with the contour', () => {
  const ref = head(0);
  for (const r of [-25, 25]) {
    const t = (r * Math.PI) / 180,
      p = head(0, t);
    const dx = ref.a.x - 400,
      dy = ref.a.y - 400;
    assert.ok(Math.abs(p.a.y - 400 - dx * Math.sin(t) - dy * Math.cos(t)) < 0.01);
  }
});
test('rapid change immediately suppresses occluded side and bounds hinge', () => {
  let state = null,
    g = head(0);
  for (let i = 0; i < 120; i++) {
    const next = head(i % 2 ? 55 : -55);
    g = smooth(g, next, 33);
    assert.equal(g[i % 2 ? 'b' : 'a'].vis, 0);
    state = swing(state, i % 2 ? 60 : 480, 300, 0.033);
    assert.ok(Math.abs(state.angle) <= 0.35);
  }
});
test('exposure, colour cast, contrast and focus respond to controlled patches', () => {
  const patch = (r, g, b, d = 0) =>
    estimate(
      Uint8ClampedArray.from(
        Array.from({ length: 576 }, (_, i) => [r, g + d * (i % 2 ? 1 : -1), b, 255]).flat(),
      ),
      24,
    );
  const warm = patch(180, 130, 80),
    cool = patch(80, 130, 180),
    low = patch(45, 45, 45),
    bright = patch(200, 200, 200),
    sharp = patch(128, 128, 128, 50);
  assert.ok(warm.warmth > 0 && cool.warmth < 0);
  assert.ok(low.gain < bright.gain && sharp.contrast > low.contrast && sharp.blur < low.blur);
});
test('camera and photo crops contain posts and stay inside the sensor', () => {
  for (const live of [true, false])
    for (const ratio of [0.5, 0.72, 1, 1.6]) {
      const g = head(0),
        crop = framing(800, 800, ratio, g, live);
      assert.ok(
        crop.x >= 0 && crop.y >= 0 && crop.x + crop.width <= 800.001 && crop.y + crop.height <= 800.001,
      );
      for (const p of [g.a, g.b])
        assert.ok(
          p.x >= crop.x && p.x <= crop.x + crop.width && p.y >= crop.y && p.y <= crop.y + crop.height,
        );
    }
});

import { projectedWidth, plane } from '../public/mirror/fit.js';
test('physical scale needs both a documented measurement and a calibrated view', () => {
  const cfg = { artWidth: 0.16, measurements: { widthMm: 10, verified: true, source: 'test fixture' } };
  const pose = { width: 300 };
  assert.equal(projectedWidth(cfg, pose), 48);
  pose.calibration = { verified: true, pxPerMm: 3 };
  assert.equal(projectedWidth(cfg, pose), 30);
  cfg.measurements.verified = false;
  assert.equal(projectedWidth(cfg, pose), 48);
});
test('projection foreshortens independently and responds to pitch', () => {
  const g = head(40);
  g.pitch = 0.4;
  const close = plane(g, 'a'),
    far = plane(g, 'b');
  assert.ok(close.x > far.x && close.y < close.depth && close.shear * far.shear < 0);
  assert.equal(plane(head(0), 'a').x, 1);
});
test('neutral samples preserve channel balance and dim scenes never boost exposure', () => {
  for (const value of [0, 45, 128, 210, 255]) {
    const m = estimate(new Uint8ClampedArray(24 * 24 * 4).fill(value), 24);
    assert.equal(m.warmth, 0);
    assert.ok(m.gain <= 1 && m.gain > 0);
  }
});
test('contact shadow follows skin tone and adjust offsets round-trip without drift', async () => {
  const { shadowTone } = await import('../public/mirror/render.js');
  const { estimate } = await import('../public/mirror/light.js');
  const { anchor, offsetFor, toSaved, fromSaved } = await import('../public/mirror/fit.js');
  const patch = (r, g, b) => { const d = new Uint8ClampedArray(4 * 64); for (let i = 0; i < 64; i++) d.set([r, g, b, 255], 4 * i); return estimate(d, 8); };
  const fair = shadowTone(patch(232, 190, 165))(0.4), deep = shadowTone(patch(120, 78, 55))(0.4);
  assert.notEqual(fair, deep);
  const rgb = (s) => s.match(/\d+/g).slice(0, 3).map(Number);
  assert.ok(rgb(fair)[0] > rgb(deep)[0]);
  assert.equal(shadowTone(null)(0), 'rgba(44,31,25,0.000)');
  // A sideways tap at zero roll must not push the earring down.
  const g = { width: 100, roll: 0, a: { x: 10, y: 20 }, b: { x: 90, y: 20 } };
  const p = anchor(g, 'a', offsetFor(g, 'a', 16, 20));
  assert.ok(Math.abs(p.x - 16) < 1e-9 && Math.abs(p.y - 20) < 1e-9);
  // Saved outward offsets flip with the mirrored camera.
  const saved = toSaved(g, { a: offsetFor(g, 'a', 6, 24) });
  const mirrored = { width: 100, roll: 0, a: { x: 90, y: 20 }, b: { x: 10, y: 20 } };
  const back = anchor(mirrored, 'a', fromSaved(mirrored, saved).a);
  assert.ok(Math.abs(back.x - 94) < 1e-9 && Math.abs(back.y - 24) < 1e-9);
});
test('necklace sits between the shoulders when they are visible, and below the chin otherwise', async () => {
  const { neck, smoothNeck, necklaceAnchor, necklaceOffset } = await import('../public/mirror/necklace.js');
  const face = { width: 200, chin: { x: 300, y: 400 } };
  const fallback = neck(face, null);
  assert.equal(fallback.source, 'face');
  assert.deepEqual(fallback.notch, { x: 300, y: 556 });
  assert.ok(fallback.left.x < 300 && fallback.right.x > 300);
  const shoulders = neck(face, { l: { x: 520, y: 620 }, r: { x: 80, y: 620 }, vis: 0.9 });
  assert.equal(shoulders.source, 'body');
  assert.ok(Math.abs(shoulders.notch.x - 300) < 1e-9 && shoulders.notch.y < 620);
  assert.equal(neck(face, { l: { x: 310, y: 620 }, r: { x: 290, y: 620 }, vis: 0.9 }).source, 'face');
  assert.equal(neck(face, { l: { x: 520, y: 620 }, r: { x: 80, y: 620 }, vis: 0.2 }).source, 'face');
  const cfg = { chains: [{ len: 0.32, pendant: 'emerald' }] };
  const at = necklaceAnchor(shoulders, cfg, null);
  const off = necklaceOffset(shoulders, cfg, at.x + 22, at.y + 11);
  const moved = necklaceAnchor(shoulders, cfg, off);
  assert.ok(Math.abs(moved.x - at.x - 22) < 1e-9 && Math.abs(moved.y - at.y - 11) < 1e-9);
  const later = neck({ width: 200, chin: { x: 340, y: 400 } }, null);
  assert.ok(smoothNeck(fallback, later, 16).notch.x < 340);
});

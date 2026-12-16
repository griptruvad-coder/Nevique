import { clamp } from './fit.js';

// Statistics only. No sampled camera pixels leave the session.
export function estimate(data, n) {
  let sum = 0,
    sq = 0,
    edge = 0,
    warm = 0,
    neutral = 0,
    left = 0,
    right = 0,
    skin = 0,
    sr = 0,
    sg = 0,
    sb = 0;
  const count = n * n;
  for (let i = 0; i < count; i++) {
    const j = 4 * i,
      y = 0.2126 * data[j] + 0.7152 * data[j + 1] + 0.0722 * data[j + 2];
    sum += y;
    sq += y * y;
    // Favour low-chroma midtones for a colour cast estimate. Skin and hair
    // are poor white references. Fade toward neutral if support is weak.
    const weight =
      clamp(
        1 -
          (Math.max(data[j], data[j + 1], data[j + 2]) - Math.min(data[j], data[j + 1], data[j + 2])) /
            135,
      ) *
      clamp(y / 50) *
      clamp((255 - y) / 45);
    warm += weight * (data[j] - data[j + 2]);
    neutral += weight;
    // Skin-like pixels (red over green over blue, midtone) give the shadow its hue, so a
    // contact shadow on fair, wheatish or dark skin reads as a darker version of that skin.
    const s = data[j] > data[j + 1] && data[j + 1] >= data[j + 2] && y > 35 && y < 235 ? 1 : 0;
    skin += s;
    sr += s * data[j];
    sg += s * data[j + 1];
    sb += s * data[j + 2];
    if (i % n < n / 2) left += y;
    else right += y;
    if (i % n) edge += Math.abs(data[j + 1] - data[j - 3]);
  }
  const mean = sum / count,
    deviation = Math.sqrt(Math.max(0, sq / count - mean * mean));
  return {
    gain: clamp(0.41 + mean / 305, 0.47, 0.98),
    contrast: clamp(0.97 + deviation / 480, 0.97, 1.1),
    warmth: clamp(warm / (neutral + count * 0.25) / 690, -0.038, 0.038),
    blur: clamp(0.54 - edge / count / 34, 0.08, 0.5),
    shade: clamp((left - right) / count / 16, -1, 1),
    // Mean skin colour, falling back to a neutral warm mid-tone when little skin is in view.
    toneR: skin > count * 0.08 ? sr / skin : 168,
    toneG: skin > count * 0.08 ? sg / skin : 120,
    toneB: skin > count * 0.08 ? sb / skin : 96,
  };
}
export function sampleLight(sample, frame, pose, previous) {
  const result = {},
    n = sample.canvas.width;
  sample.drawImage(frame, 0, 0, n, n);
  const ambient = estimate(sample.getImageData(0, 0, n, n).data, n);
  const span = clamp(pose.width * 0.32, 10, Math.min(frame.width, frame.height));
  for (const side of ['a', 'b']) {
    const ear = pose[side],
      other = pose[side === 'a' ? 'b' : 'a'];
    const x = clamp(ear.x + (other.x - ear.x) * 0.09 - span / 2, 0, frame.width - span);
    const y = clamp(ear.y - span * 0.64, 0, frame.height - span);
    sample.drawImage(frame, x, y, span, span, 0, 0, n, n);
    const next = estimate(sample.getImageData(0, 0, n, n).data, n);
    // Cross-check the local window against the scene to temper hair/backlight bias.
    next.gain = 0.76 * next.gain + 0.24 * ambient.gain;
    next.warmth = 0.42 * next.warmth + 0.58 * ambient.warmth;
    if (previous?.[side])
      for (const k of Object.keys(next)) next[k] = previous[side][k] * 0.68 + 0.32 * next[k];
    result[side] = next;
  }
  return result;
}

// Cache a small relit sprite per side and layer. Keep transparent edges
// premultiplied by letting Canvas resample the original alpha channel.
const sprites = new WeakMap();
export function relight(img, side, light, width) {
  if (!light) return img;
  if (!sprites.has(img)) sprites.set(img, {});
  const cache = sprites.get(img),
    size = clamp(Math.ceil(width / 16) * 32, 64, 384);
  const { gain, contrast, warmth } = light;
  const key = [size, Math.round(gain * 32), Math.round(contrast * 32), Math.round(warmth * 120)].join(
    '/',
  );
  if (cache[side]?.key === key) return cache[side].canvas;
  const canvas = cache[side]?.canvas || document.createElement('canvas');
  canvas.width = size;
  canvas.height = Math.max(1, Math.round((size * img.height) / img.width));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, size, canvas.height);
  const pixels = ctx.getImageData(0, 0, size, canvas.height),
    p = pixels.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const y = 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];
    // Preserve local contrast in photographed metal. Compress baked speculars
    // together across RGB so a clipped red channel cannot turn into a glow.
    const base = Math.max(0, 128 + (y - 128) * contrast);
    const shoulder = Math.max(0, base - 188);
    const mapped = (base - (shoulder * shoulder) / (shoulder + 155)) * gain;
    const chroma = clamp(0.57 + gain * 0.265 - shoulder * 0.002, 0.52, 0.88);
    const tint = warmth * clamp(1 - shoulder / 78);
    for (let j = 0; j < 3; j++) {
      p[i + j] = (mapped + (p[i + j] - y) * gain * chroma) * (1 + (1 - j) * tint);
    }
    if (p[i + 3] < 210) p[i + 3] *= 0.84 + (0.16 * p[i + 3]) / 210;
  }
  ctx.putImageData(pixels, 0, 0);
  cache[side] = { key, canvas };
  return canvas;
}

// Look for a local boundary under the lobe using the adjacent cheek as a
// relative colour reference. Ignore ambiguous edges and limit any correction.
export function refinePosts(ctx, frame, g) {
  const n = ctx.canvas.width,
    unit = (g.width * 0.3) / n;
  if (unit < 0.65) return;
  const cos = Math.cos(g.roll),
    sin = Math.sin(g.roll);
  for (const side of ['a', 'b']) {
    const p = g[side],
      other = g[side === 'a' ? 'b' : 'a'];
    if (p.vis < 0.65) continue;
    const inward = Math.sign(other.x - p.x);
    const move = (u, v) => ({
      x: p.x + unit * (u * inward * cos - v * sin),
      y: p.y + unit * (u * inward * sin + v * cos),
    });
    const origin = move(-n / 2, -n / 2);
    ctx.clearRect(0, 0, n, n);
    ctx.setTransform((inward * cos) / unit, -sin / unit, (inward * sin) / unit, cos / unit, 0, 0);
    ctx.translate(-origin.x, -origin.y);
    ctx.drawImage(frame, 0, 0);
    ctx.resetTransform();
    const data = ctx.getImageData(0, 0, n, n).data;
    const signature = (x, y) => {
      const i = 4 * (y * n + x),
        r = data[i],
        green = data[i + 1],
        b = data[i + 2];
      return [(r - green) / (r + green + 24), (green - b) / (green + b + 24), data[i + 3]];
    };
    let cr = 0,
      cb = 0,
      count = 0;
    for (let y = 3; y <= 9; y++)
      for (let x = 19; x < 24; x++) {
        const [a, b, valid] = signature(x, y);
        if (valid) {
          cr += a;
          cb += b;
          count++;
        }
      }
    if (count < 24) continue;
    cr /= count;
    cb /= count;
    const match = (x, y) => {
      const [a, b, valid] = signature(x, y);
      return valid ? clamp(1 - Math.hypot(a - cr, b - cb) * 6) : 0;
    };
    let best = 0.28,
      du = 0,
      dv = 0;
    for (let x = 7; x <= 15; x++)
      for (let y = 9; y <= 18; y++) {
        let edge = 0;
        for (let j = -1; j <= 1; j++) edge += match(x + j, y - 2) - match(x + j, y + 2);
        const score = edge / 3 - 0.018 * (Math.abs(x - 12) + Math.abs(y - 14));
        if (score > best) {
          best = score;
          du = x - 12;
          dv = y - 14.5;
        }
      }
    p.support = clamp((best - 0.28) / 0.35);
    const target = move(du * 0.52 * p.support, dv * 0.46 * p.support);
    p.x = target.x;
    p.y = target.y;
  }
}

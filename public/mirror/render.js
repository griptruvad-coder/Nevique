import { relight } from './light.js';
import { anchor, clamp, swing, projectedWidth, plane } from './fit.js';
export function layer(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
export function hairLayer({ w, h, bytes }) {
  const c = layer(w, h),
    ctx = c.getContext('2d'),
    pixels = ctx.createImageData(w, h);
  for (let i = 0; i < bytes.length; i++) pixels.data[4 * i + 3] = bytes[i];
  ctx.putImageData(pixels, 0, 0);
  return c;
}
// Trace the photographed mounting tab once. Keep the tab fixed as the hoop swings.
export function prepare(img, drop) {
  if (!drop) return { mount: img };
  const w = img.naturalWidth,
    h = img.naturalHeight;
  const mount = layer(w, h),
    pendant = layer(w, h);
  const top = mount.getContext('2d'),
    bottom = pendant.getContext('2d');
  top.scale(w, h);
  top.beginPath();
  top.moveTo(0.31, 0);
  top.lineTo(0.8, 0);
  top.lineTo(0.75, 0.275);
  top.bezierCurveTo(0.68, 0.4, 0.51, 0.46, 0.37, 0.27);
  top.closePath();
  top.clip();
  top.drawImage(img, 0, 0, 1, 1);
  bottom.drawImage(img, 0, 0);
  bottom.globalCompositeOperation = 'destination-out';
  bottom.drawImage(mount, 0, 0);
  return { mount, pendant };
}
// Shadows on skin are the skin colour with less light, not a fixed brown. Darken the
// sampled tone to about a quarter and keep its hue; brighter skin takes a slightly
// stronger shadow so it stays visible.
export function shadowTone(scene) {
  const r = scene?.toneR ?? 168,
    g = scene?.toneG ?? 120,
    b = scene?.toneB ?? 96;
  const k = 0.26,
    lift = clamp((0.2126 * r + 0.7152 * g + 0.0722 * b - 90) / 140, 0, 1);
  const c = (v) => Math.round(clamp(v * k, 0, 255));
  return (alpha) => `rgba(${c(r)},${c(g)},${c(b)},${(alpha * (0.85 + 0.3 * lift)).toFixed(3)})`;
}
export function paint(ctx, frame, pose, offsets, scale, asset, cfg, mask, flip, motion, dt, light) {
  const w = frame.width,
    h = frame.height;
  ctx.clearRect(0, 0, w, h);
  const width = projectedWidth(cfg, pose, scale);
  const height = (width * asset.mount.height) / asset.mount.width;
  const top = cfg.artTop * height;
  let count = 0;
  for (const side of ['a', 'b']) {
    const { x, y } = anchor(pose, side, offsets[side]);
    if (pose[side].vis < 0.05 || x < 0 || x > w || y < 0 || y > h) {
      delete motion[side];
      continue;
    }
    count++;
    ctx.save();
    ctx.globalAlpha = pose[side].vis;
    ctx.translate(x, y);
    // The close earring rotates toward the viewer as the far one turns away.
    const projection = plane(pose, side),
      scene = light?.[side];
    const { x: sx, y: sy, shear, depth } = projection;
    ctx.rotate(pose.roll);
    ctx.transform(sx, shear, 0, sy, 0, 0);
    const shade = scene?.shade || 0;
    const radius = width * (asset.pendant ? 0.34 : 0.58);
    const contact = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    const tone = shadowTone(scene);
    contact.addColorStop(0, tone(0.42));
    contact.addColorStop(0.6, tone(0.16));
    contact.addColorStop(1, tone(0));
    ctx.save();
    ctx.translate(width * 0.04 * shade, width * 0.11);
    ctx.scale(1, 0.74);
    ctx.fillStyle = contact;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
    ctx.shadowBlur = Math.min(5, width * 0.041);
    ctx.shadowColor = tone(0.22);
    ctx.shadowOffsetX = width * 0.036 * shade;
    ctx.shadowOffsetY = width * 0.037;
    ctx.imageSmoothingQuality = 'high';
    if (scene && 'filter' in ctx)
      ctx.filter = 'blur(' + Math.min(scene.blur, width * 0.016).toFixed(2) + 'px)';
    const left = -width * (asset.pendant ? 0.55 : 0.5);
    if (asset.pendant) {
      // The hinge, rather than the post, accelerates with head roll.
      const hingeX = x - (0.32 * height - top) * sy * Math.sin(pose.roll);
      if (!motion[side] || dt === 0 || dt >= 1 / 180)
        motion[side] = swing(motion[side], hingeX, pose.width, dt);
      const pivot = 0.32 * height - top;
      ctx.save();
      ctx.translate(0, pivot);
      // Cancel the mounting frame before applying world-space gravity.
      ctx.transform(1 / sx, -shear / (sx * sy), 0, 1 / sy, 0, 0);
      ctx.rotate(motion[side].angle - pose.roll);
      ctx.scale(sx, depth);
      ctx.shadowColor = 'transparent';
      ctx.drawImage(relight(asset.pendant, side, scene, width), left, -top - pivot, width, height);
      ctx.restore();
    }
    ctx.drawImage(relight(asset.mount, side, scene, width), left, -top, width, height);
    ctx.restore();
  }
  if (pose.contour && Math.abs(pose.yaw) > 0.18) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const confidence = clamp((Math.abs(pose.yaw) - 0.18) * 2.6);
    ctx.globalAlpha = confidence * confidence * (3 - 2 * confidence);
    if ('filter' in ctx) ctx.filter = 'blur(' + clamp(pose.width * 0.004, 0.5, 2) + 'px)';
    ctx.beginPath();
    for (const pt of pose.contour) ctx.lineTo(pt.x, pt.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (mask) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    if (flip) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(mask, 0, 0, w, h);
    ctx.restore();
  }
  return count;
}

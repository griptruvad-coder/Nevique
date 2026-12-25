// Necklaces in Mirror Studio. Geometry comes from the face (chin, width, jaw contour) and,
// when the shoulders are in view, from MediaPipe Pose (shoulder landmarks 11 and 12).
// The chain is drawn (pendants are photographed cutouts, set by the studio as cfg.artImage), lit from the sampled
// scene, shaded in the wearer's own skin tone, and passes behind the jaw, neck and hair.
import { clamp } from './fit.js';
import { shadowTone } from './render.js';

const mix = (a, b, k) => a + (b - a) * k;
const lerp = (p, q, k) => ({ x: mix(p.x, q.x, k), y: mix(p.y, q.y, k) });

// body: shoulders in frame pixels, { l, r, vis } where vis is the lower landmark visibility.
export function neck(g, body) {
  if (!g?.chin || !(g.width > 0)) return null;
  const W = g.width;
  let notch = null,
    span = W * 2.15,
    across = { x: 1, y: 0 },
    source = 'face';
  if (body && body.vis > 0.5) {
    const d = Math.hypot(body.r.x - body.l.x, body.r.y - body.l.y);
    // Shoulders closer than a face width or wider than four are a misdetection.
    if (d > W * 1.1 && d < W * 4) {
      across = { x: (body.r.x - body.l.x) / d, y: (body.r.y - body.l.y) / d };
      if (across.x < 0) across = { x: -across.x, y: -across.y };
      const up = { x: across.y, y: -across.x };
      const mid = lerp(body.l, body.r, 0.5);
      // The shoulder landmarks are the joints; the sternal notch sits a little above their midline.
      notch = { x: mid.x + up.x * d * 0.06, y: mid.y + up.y * d * 0.06 };
      span = d;
      source = 'body';
    }
  }
  // Without shoulders: the notch is below the chin by about 0.78 face widths (body does not roll with the head).
  if (!notch) notch = { x: g.chin.x, y: g.chin.y + W * 0.78 };
  // The chain disappears behind the neck sides, part-way from the chin to the notch.
  const side = lerp(g.chin, notch, 0.42),
    half = W * 0.24;
  return {
    notch,
    span,
    across,
    source,
    chin: { ...g.chin },
    left: { x: side.x - across.x * half, y: side.y - across.y * half },
    right: { x: side.x + across.x * half, y: side.y + across.y * half },
  };
}

export function smoothNeck(old, next, ms) {
  if (!old || !next || ms > 250 || old.source !== next.source) return next;
  const k = 1 - Math.exp(-Math.max(1, ms) / 90);
  for (const key of ['notch', 'left', 'right', 'chin']) next[key] = lerp(old[key], next[key], k);
  next.span = mix(old.span, next.span, k);
  return next;
}

// Where the bottom of each chain hangs. len is a fraction of the shoulder span below the notch.
function bottom(n, len, offset) {
  const u = n.span * 0.5,
    down = { x: -n.across.y, y: n.across.x };
  return {
    x: n.notch.x + down.x * u * len + (offset?.[0] || 0) * u,
    y: n.notch.y + down.y * u * len + (offset?.[1] || 0) * u,
  };
}
export function necklaceAnchor(n, cfg, offset) {
  const last = cfg.chains[cfg.chains.length - 1];
  return bottom(n, last.len, offset);
}
export function necklaceOffset(n, cfg, x, y) {
  const base = bottom(n, cfg.chains[cfg.chains.length - 1].len, null),
    u = n.span * 0.5;
  return [clamp((x - base.x) / u, -0.3, 0.3), clamp((y - base.y) / u, -0.3, 0.3)];
}

const GOLD = { hi: '#fff3c9', light: '#f1d27a', mid: '#cfa040', deep: '#8f6a1e', dark: '#5d430f' };
function goldH(c, x0, x1) {
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, GOLD.deep);
  g.addColorStop(0.3, GOLD.light);
  g.addColorStop(0.48, GOLD.hi);
  g.addColorStop(0.7, GOLD.mid);
  g.addColorStop(1, GOLD.dark);
  return g;
}
const PENDANTS = {
  emerald(c, u) {
    const rx = u * 0.042,
      ry = u * 0.056,
      cy = ry + u * 0.02;
    c.strokeStyle = GOLD.mid;
    c.lineWidth = u * 0.008;
    c.beginPath();
    c.arc(0, u * 0.008, u * 0.012, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = goldH(c, -rx * 1.25, rx * 1.25);
    c.beginPath();
    c.ellipse(0, cy, rx * 1.22, ry * 1.17, 0, 0, Math.PI * 2);
    c.fill();
    c.shadowColor = 'transparent';
    const g = c.createRadialGradient(-rx * 0.3, cy - ry * 0.4, rx * 0.1, 0, cy, ry * 1.1);
    g.addColorStop(0, '#5fd3a0');
    g.addColorStop(0.4, '#178a5c');
    g.addColorStop(1, '#063a27');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.22)';
    c.lineWidth = Math.max(0.6, u * 0.003);
    c.beginPath();
    c.ellipse(0, cy, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.moveTo(Math.cos(a) * rx * 0.55, cy + Math.sin(a) * ry * 0.55);
      c.lineTo(Math.cos(a) * rx, cy + Math.sin(a) * ry);
    }
    c.stroke();
  },
  coin(c, u) {
    const r = u * 0.034,
      cy = r + u * 0.012;
    c.fillStyle = goldH(c, -r, r);
    c.beginPath();
    c.arc(0, cy, r, 0, Math.PI * 2);
    c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(93,67,15,.55)';
    c.lineWidth = Math.max(0.6, u * 0.004);
    c.beginPath();
    c.arc(0, cy, r * 0.74, 0, Math.PI * 2);
    c.stroke();
  },
  bar(c, u) {
    const w = u * 0.013,
      L = u * 0.1;
    c.fillStyle = goldH(c, -w, w);
    c.beginPath();
    c.roundRect(-w, u * 0.008, w * 2, L, w);
    c.fill();
  },
};

function chain(c, A, Q, B, w, beads, tone) {
  const path = () => {
    c.beginPath();
    c.moveTo(A.x, A.y);
    c.quadraticCurveTo(Q.x, Q.y, B.x, B.y);
  };
  // Fade both ends as the chain rises behind the neck. Measured by height above the lowest point, so
  // a turned head (one short side, one long) keeps both halves of the chain.
  const M = lerp(A, B, 0.5),
    low = lerp(M, Q, 0.5);
  const fade = (rgb, alpha = 1) => {
    const g = c.createLinearGradient(M.x, M.y, low.x, low.y);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(0.22, `rgba(${rgb},${alpha})`);
    g.addColorStop(1, `rgba(${rgb},${alpha})`);
    return g;
  };
  c.lineCap = 'round';
  // Contact shadow on skin, in the wearer's own tone.
  c.save();
  c.translate(w * 0.5, w * 1.6);
  c.lineWidth = w * 2.2;
  if ('filter' in c) c.filter = 'blur(' + (w * 0.9).toFixed(1) + 'px)';
  c.strokeStyle = fade(tone, 0.45);
  path();
  c.stroke();
  c.restore();
  c.lineWidth = w;
  c.strokeStyle = fade('143,106,30');
  path();
  c.stroke();
  c.setLineDash([w * 1.25, w * 0.95]);
  c.lineWidth = w * 0.72;
  c.strokeStyle = fade('241,210,122');
  path();
  c.stroke();
  c.lineDashOffset = -w * 0.3;
  c.setLineDash([w * 0.5, w * 1.7]);
  c.lineWidth = w * 0.3;
  c.strokeStyle = fade('255,247,220');
  path();
  c.stroke();
  c.setLineDash([]);
  c.lineDashOffset = 0;
  if (beads)
    for (const k of [0.3, 0.4, 0.5, 0.6, 0.7]) {
      const p = {
        x: (1 - k) * (1 - k) * A.x + 2 * (1 - k) * k * Q.x + k * k * B.x,
        y: (1 - k) * (1 - k) * A.y + 2 * (1 - k) * k * Q.y + k * k * B.y,
      };
      c.fillStyle = GOLD.light;
      c.beginPath();
      c.arc(p.x, p.y, w * 1.25, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = GOLD.hi;
      c.beginPath();
      c.arc(p.x - w * 0.35, p.y - w * 0.35, w * 0.45, 0, Math.PI * 2);
      c.fill();
    }
}

// A cut-out of the real piece, hung from its top centre. width is a fraction of face width.
function hang(ctx, img, x, y, width, scene, u) {
  if (!img?.naturalWidth) return;
  const w = u * width,
    h = (w * img.naturalHeight) / img.naturalWidth;
  ctx.save();
  ctx.shadowColor = shadowTone(scene)(0.35);
  ctx.shadowBlur = u * 0.03;
  ctx.shadowOffsetY = u * 0.012;
  ctx.drawImage(img, x - w / 2, y - u * 0.006, w, h);
  ctx.restore();
}
// Charms spaced along the chain, mirrored about its lowest point: [distance from centre, width, which art].
const STATIONS = [[0.14, 0.066, 'disc'], [0.21, 0.028, 'art'], [0.27, 0.058, 'disc'], [0.33, 0.028, 'art'], [0.38, 0.05, 'disc']];

// Returns 1 when the necklace was drawn inside the frame, else 0.
export function paintNecklace(ctx, w, h, pose, cfg, scene, mask, flip, scale = 1, offset = null) {
  ctx.clearRect(0, 0, w, h);
  const n = pose.neck;
  if (!n || !cfg?.chains) return 0;
  const u = pose.width,
    toneCss = shadowTone(scene)(1),
    tone = toneCss.match(/\d+/g).slice(0, 3).join(',');
  ctx.save();
  // Match exposure to the scene: gold under dim light is dimmer, not a pasted bright sticker.
  if ('filter' in ctx && scene) ctx.filter = 'brightness(' + clamp(0.55 + scene.gain * 0.55, 0.7, 1.08).toFixed(3) + ')';
  for (const ch of cfg.chains) {
    const A = n.left,
      B = n.right,
      C = bottom(n, ch.len, offset);
    const Q = { x: 2 * C.x - (A.x + B.x) / 2, y: 2 * C.y - (A.y + B.y) / 2 };
    chain(ctx, A, Q, B, Math.max(1.3, u * 0.0085 * (ch.weight || 1)), ch.beads, tone);
    if (cfg.artImage && ch === cfg.chains[cfg.chains.length - 1]) {
      if (cfg.discImage)
        for (const [d, wide, kind] of STATIONS)
          for (const k of [0.5 - d, 0.5 + d])
            hang(ctx, kind === 'disc' ? cfg.discImage : cfg.artImage,
              (1 - k) * (1 - k) * A.x + 2 * (1 - k) * k * Q.x + k * k * B.x,
              (1 - k) * (1 - k) * A.y + 2 * (1 - k) * k * Q.y + k * k * B.y, wide * scale, scene, u);
      hang(ctx, cfg.artImage, C.x, C.y, (cfg.artWidth || 0.14) * scale, scene, u);
    } else if (ch.pendant && PENDANTS[ch.pendant]) {
      ctx.save();
      ctx.translate(C.x, C.y);
      ctx.scale(scale, scale);
      ctx.shadowColor = shadowTone(scene)(0.35);
      ctx.shadowBlur = u * 0.03;
      ctx.shadowOffsetY = u * 0.012;
      PENDANTS[ch.pendant](ctx, u);
      ctx.restore();
    }
  }
  ctx.restore();
  // Behind the jaw: when the head tips down the chin covers the chain, never the reverse.
  if (pose.contour) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    if ('filter' in ctx) ctx.filter = 'blur(' + clamp(u * 0.005, 0.5, 2.5) + 'px)';
    ctx.beginPath();
    for (const pt of pose.contour) ctx.lineTo(pt.x, pt.y);
    ctx.lineTo(pose.contour[pose.contour.length - 1].x, 0);
    ctx.lineTo(pose.contour[0].x, 0);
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
  const C = bottom(n, cfg.chains[cfg.chains.length - 1].len, offset);
  return C.x > 0 && C.x < w && n.notch.y > 0 && n.notch.y < h ? 1 : 0;
}

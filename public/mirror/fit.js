export const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
const mix = (a, b, k) => a + (b - a) * k;
export function fit({ points, matrix }, w, h, flip) {
  const xy = (i) => ({ x: points[i][0] * w, y: points[i][1] * h });
  const a = xy(234),
    b = xy(454),
    nose = xy(2),
    chin = xy(152);
  const width = Math.hypot(b.x - a.x, b.y - a.y);
  if (!(width > 30)) return null;
  const dx = (b.x - a.x) / width,
    dy = (b.y - a.y) / width;
  const along = (p) => (p.x - a.x) * dx + (p.y - a.y) * dy;
  const down = (p) => (p.y - a.y) * dx - (p.x - a.x) * dy;
  const turn = clamp(along(nose) / width);
  const yaw = matrix ? Math.atan2(matrix[8], matrix[10]) : (turn - 0.5) * 2;
  const level = down(nose) + 0.035 * down(chin);
  // Contour at nose level is an estimate, never a detected piercing.
  function ear(ids, sign) {
    let i = 1;
    while (i < ids.length - 1 && down(xy(ids[i])) < level) i++;
    const p = xy(ids[i - 1]),
      q = xy(ids[i]);
    const k = clamp((level - down(p)) / (down(q) - down(p) || 1));
    const near = sign * (turn - 0.5);
    const offset = sign * width * (0.035 + 0.17 * Math.max(0, near));
    const x = mix(p.x, q.x, k) - dx * offset;
    const y = mix(p.y, q.y, k) - dy * offset;
    return {
      x: flip ? w - x : x,
      y,
      vis: clamp((near + 0.16) / 0.09) * clamp((1.05 - Math.abs(yaw)) / 0.32),
    };
  }
  return {
    a: ear([234, 93, 132, 58, 172, 136, 150], 1),
    b: ear([454, 323, 361, 288, 397, 365, 379], -1),
    width,
    roll: Math.atan2(dy, dx) * (flip ? -1 : 1),
    yaw: flip ? -yaw : yaw,
  };
}
export function smooth(old, next, ms) {
  if (!old || ms > 200) return next;
  const k = 1 - Math.exp(-ms / 55);
  for (const side of ['a', 'b']) {
    const a = old[side],
      b = next[side];
    const speed = Math.hypot(a.x - b.x, a.y - b.y) / next.width;
    const t = clamp(k + speed * 6);
    for (const key of ['x', 'y', 'vis']) b[key] = mix(a[key], b[key], t);
  }
  for (const key of ['width', 'roll', 'yaw']) next[key] = mix(old[key], next[key], k);
  return next;
}
export function anchor(g, side, offset = [0, 0]) {
  const c = Math.cos(g.roll),
    s = Math.sin(g.roll),
    [u, v] = offset;
  return { x: g[side].x + g.width * (u * c - v * s), y: g[side].y + g.width * (v * c + u) };
}
export function offsetFor(g, side, x, y) {
  const c = Math.cos(g.roll),
    s = Math.sin(g.roll);
  const u = (x - g[side].x) / g.width,
    v = (y - g[side].y) / g.width;
  return [clamp(u * c + v * s, -0.2, 0.2), clamp(v * c - u * s, -0.2, 0.2)];
}
export function swing(state, x, width, dt) {
  if (!state || dt <= 0 || dt > 0.15) return { x, v: 0, w: 0, angle: 0 };
  const v = (x - state.x) / width / dt;
  const acc = clamp((v - state.v) / dt, -14, 14);
  let { angle, w } = state;
  while (dt > 0) {
    const step = Math.min(dt, 1 / 120);
    w += (-62 * angle - 8 * w - 0.68 * acc) * step;
    angle = clamp(angle + w * step, -0.35, 0.35);
    dt -= step;
  }
  return { x, v, w, angle };
}

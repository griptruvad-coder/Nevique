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
  // The tip of the nose travels more than the ear during a nod. Blend it
  // with the local jaw height instead of dragging the post by the full delta.
  const pitch = matrix ? Math.asin(clamp(matrix[9], -1, 1)) : 0;
  const level = mix(down(nose), down(chin) * 0.48, 0.22 + 0.36 * Math.abs(Math.sin(pitch)));
  const faceWidth = width / Math.max(0.72, Math.cos(yaw));
  const contour = [
    234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361, 323,
    454,
  ].map((i) => {
    const p = xy(i);
    return { x: flip ? w - p.x : p.x, y: p.y };
  });
  // Contour at nose level is an estimate, never a detected piercing.
  function ear(ids, sign) {
    let i = 1;
    while (i < ids.length - 1 && down(xy(ids[i])) < level) i++;
    const p = xy(ids[i - 1]),
      q = xy(ids[i]);
    const k = clamp((level - down(p)) / (down(q) - down(p) || 1));
    const near = sign * (turn - 0.5);
    const lateral = clamp(Math.abs(yaw) / 0.85);
    const facing = near >= 0 ? 1 : -1;
    const offset = sign * width * (0.036 + 0.17 * Math.max(0, near) + 0.022 * lateral * facing);
    const x = mix(p.x, q.x, k) - dx * offset;
    const y = mix(p.y, q.y, k) - dy * offset;
    return {
      x: flip ? w - x : x,
      y,
      near,
      vis: clamp((near + 0.15) / 0.095) * clamp((1.32 - Math.abs(yaw)) / 0.28),
    };
  }
  return {
    a: ear([234, 93, 132, 58, 172, 136, 150], 1),
    b: ear([454, 323, 361, 288, 397, 365, 379], -1),
    width: faceWidth,
    contour,
    pitch,
    roll: Math.atan2(dy, dx) * (flip ? -1 : 1),
    yaw: flip ? -yaw : yaw,
  };
}
export function smooth(old, next, ms) {
  if (!old || ms > 200) return next;
  const k = 1 - Math.exp(-Math.max(1, ms) / 65);
  for (const side of ['a', 'b']) {
    const a = old[side],
      b = next[side];
    const speed = Math.hypot(a.x - b.x, a.y - b.y) / next.width;
    const t = clamp(k + speed * 6);
    for (const key of ['x', 'y']) b[key] = mix(a[key], b[key], t);
    if (b.vis > 0) b.vis = mix(a.vis, b.vis, Math.max(0.55, t));
  }
  next.width = mix(old.width, next.width, k);
  if (Number.isFinite(next.pitch)) next.pitch = mix(old.pitch ?? next.pitch, next.pitch, k);
  for (const side of ['a', 'b'])
    if (Number.isFinite(next[side].near))
      next[side].near = mix(old[side].near ?? next[side].near, next[side].near, k);
  for (const key of ['roll', 'yaw']) {
    const delta = next[key] - old[key];
    next[key] = old[key] + Math.atan2(Math.sin(delta), Math.cos(delta)) * clamp(k + Math.abs(delta));
  }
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
  // Low pass anchor velocity so detector cadence doesn't excite the hinge.
  const v = mix(state.v, clamp((x - state.x) / width / dt, -3, 3), 1 - Math.exp(-dt / 0.048));
  const acc = clamp((v - state.v) / dt, -14, 14);
  let { angle, w } = state;
  while (dt > 0) {
    const step = Math.min(dt, 1 / 120);
    w += (-72 * Math.sin(angle) - 9 * w - 0.53 * acc) * step;
    angle = clamp(angle + w * step, -0.35, 0.35);
    if (Math.abs(angle) >= 0.35 && angle * w > 0) w = 0;
    dt -= step;
  }
  return { x, v, w, angle };
}

// Stay inside the input. Avoid zooming into an untracked camera feed.
export function framing(w, h, ratio, g, live) {
  const aspect = clamp(ratio, 0.48, 1.8);
  const maximum = Math.min(w, h * aspect);
  const desired = g ? Math.max(g.width * 1.82, g.width * 2.05 * aspect) : maximum;
  const width = Math.min(
    w,
    Math.max(
      Math.min(maximum, desired),
      Math.min(w, (live ? 0.88 : 0.5) * maximum),
      g ? g.width * 1.52 : 0,
    ),
  );
  const height = Math.min(h, width / aspect);
  const cx = g ? (g.a.x + g.b.x) / 2 : w / 2;
  const cy = g ? (g.a.y + g.b.y) / 2 : h / 2;
  return {
    x: clamp(cx - width / 2, 0, w - width),
    y: clamp(cy - height * 0.55, 0, h - height),
    width,
    height,
  };
}

// A physical conversion needs two independent measurements. Neither the
// historic artwork fractions nor a population average establish face scale.
export function projectedWidth(cfg, pose, adjustment = 1) {
  const measured = cfg.measurements;
  const reference = pose.calibration;
  if (
    measured?.verified === true &&
    measured.source?.trim() &&
    Number.isFinite(measured.widthMm) &&
    measured.widthMm > 0 &&
    reference?.verified === true &&
    Number.isFinite(reference.pxPerMm) &&
    reference.pxPerMm > 0
  )
    return measured.widthMm * reference.pxPerMm * adjustment;
  return pose.width * cfg.artWidth * adjustment;
}
export function plane(pose, side) {
  const facing = clamp((pose[side].near || 0) * 7, -1, 1);
  const pitch = clamp(pose.pitch || 0, -1, 1);
  const yaw = Math.abs(pose.yaw);
  const x = clamp(Math.cos(yaw) + 0.11 * facing, 0.4, 1);
  const y = clamp(Math.cos(pitch), 0.62, 1);
  const depth = 1 / (1 - 0.075 * facing);
  return { x: x * depth, y: y * depth, shear: Math.sin(pitch) * Math.sin(yaw) * facing * 0.3, depth };
}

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
    calibration: irisScale(points, w, h, yaw, matrix),
    chin: { x: flip ? w - chin.x : chin.x, y: chin.y },
    a: ear([234, 93, 132, 58, 172, 136, 150], 1),
    b: ear([454, 323, 361, 288, 397, 365, 379], -1),
    width: faceWidth,
    contour,
    pitch,
    roll: Math.atan2(dy, dx) * (flip ? -1 : 1),
    yaw: flip ? -yaw : yaw,
  };
}
// Iris scale. The visible iris (horizontal visible iris diameter, HVID) is 11.7 mm on
// average with a small spread (about ±0.5 mm in adults), far tighter than face width.
// The dense model returns 478 points: 468–472 and 473–477 are the two irises
// (centre, then four rim points). The ear plane sits roughly 8.5 cm behind the iris, so
// under perspective it appears smaller; the facial transformation matrix gives the
// head's distance from the camera in cm, which corrects that. This is an estimate
// (about ±6%), never a measured piercing, and is only used with owner-verified sizes.
export const IRIS_MM = 11.7;
const EAR_BEHIND_IRIS_CM = 8.5;
export function irisScale(points, w, h, yaw = 0, matrix = null) {
  if (!points || points.length < 478) return null;
  const px = (i) => ({ x: points[i][0] * w, y: points[i][1] * h });
  const width = (c) => {
    const l = px(c + 1), r = px(c + 3), t = px(c + 2), b = px(c + 4);
    // Horizontal rim shrinks with yaw; vertical rim is clipped by eyelids. Use the larger.
    return Math.max(Math.hypot(l.x - r.x, l.y - r.y) / Math.max(0.6, Math.cos(yaw)), Math.hypot(t.x - b.x, t.y - b.y));
  };
  const a = width(468), b = width(473);
  if (!(a > 4 && b > 4)) return null;
  // Facing sideways, trust the iris nearer the camera.
  const k = clamp(0.5 + yaw * 1.2);
  const iris = a * (1 - k) + b * k;
  let ear = 1;
  const distance = matrix ? -matrix[14] : NaN;
  if (Number.isFinite(distance) && distance > 15 && distance < 150) ear = distance / (distance + EAR_BEHIND_IRIS_CM);
  return { pxPerMm: (iris / IRIS_MM) * ear, source: 'iris', uncertainty: 0.06 };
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
  // Iris rims are a few pixels wide, so their scale jitters more than the pose: smooth it slower.
  if (old.calibration && next.calibration)
    next.calibration.pxPerMm = mix(old.calibration.pxPerMm, next.calibration.pxPerMm, k * 0.35);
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
  return { x: g[side].x + g.width * (u * c - v * s), y: g[side].y + g.width * (v * c + u * s) };
}
export function offsetFor(g, side, x, y) {
  const c = Math.cos(g.roll),
    s = Math.sin(g.roll);
  const u = (x - g[side].x) / g.width,
    v = (y - g[side].y) / g.width;
  return [clamp(u * c + v * s, -0.2, 0.2), clamp(v * c - u * s, -0.2, 0.2)];
}
// A shopper's own piercing correction, kept on this device. Lateral offsets are stored
// as outward/inward from the face so they survive the mirrored camera and unmirrored photos.
export function outward(g, side) {
  const other = g[side === 'a' ? 'b' : 'a'];
  return g[side].x >= other.x ? 1 : -1;
}
export function toSaved(g, offsets) {
  const saved = {};
  for (const side of ['a', 'b'])
    if (offsets[side]) saved[side] = [offsets[side][0] * outward(g, side), offsets[side][1]];
  return saved;
}
export function fromSaved(g, saved) {
  const offsets = {};
  for (const side of ['a', 'b']) {
    const o = saved?.[side];
    if (Array.isArray(o) && o.length === 2 && o.every(Number.isFinite))
      offsets[side] = [clamp(o[0], -0.2, 0.2) * outward(g, side), clamp(o[1], -0.2, 0.2)];
  }
  return offsets;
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

// A physical conversion needs two measurements: the piece's real width, verified by the
// owner with a source, and a scale for this frame. The scale is either a verified reference
// or the iris estimate above. Without a verified piece width the artwork fraction is kept.
export function projectedWidth(cfg, pose, adjustment = 1) {
  const measured = cfg.measurements;
  const reference = pose.calibration;
  if (
    measured?.verified === true &&
    measured.source?.trim() &&
    Number.isFinite(measured.widthMm) &&
    measured.widthMm > 0 &&
    (reference?.verified === true || reference?.source === 'iris') &&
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

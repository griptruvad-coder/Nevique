/* Edition 12: The Mirror. Live virtual try-on for earrings and necklaces.
   Everything runs on the visitor's device: the camera frames are never uploaded.
   Face tracking: vendor/face-api.js (MIT), loaded only when the mirror is opened. */
(() => {
  'use strict';

  /* Which pieces can be tried on, and how each is drawn.
     Sizes are fractions of face width (jaw to jaw, roughly 14 cm).
     Optional `art`: a transparent PNG cut-out of the real piece (earrings: hangs from its top centre;
     necklaces: used as the pendant). When present it replaces the drawn shape. */
  const PIECES = {
    // NEVIQUE's own photographed pieces: transparent cutouts from the product shoot.
    'petal-bloom-studs': {kind: 'earring', draw: 'stud', art: 'assets/tryon/petal.png', artWidth: .2, artTop: .5},
    'molten-disc-studs': {kind: 'earring', draw: 'stud', art: 'assets/tryon/disc.png', artWidth: .19, artTop: .5},
    'twin-dome-studs': {kind: 'earring', draw: 'stud', art: 'assets/tryon/dome.png', artWidth: .13, artTop: .35},
    'doorknocker-drops': {kind: 'earring', draw: 'drop', art: 'assets/tryon/knocker.png', artWidth: .16, artTop: .1},
    'puffed-heart-studs': {kind: 'earring', draw: 'stud', art: 'assets/tryon/heart.png', artWidth: .13, artTop: .45},
    'hammered-leaf-studs': {kind: 'earring', draw: 'stud', art: 'assets/tryon/crumple.png', artWidth: .15, artTop: .45},
    'aqua-garden-drops': {kind: 'earring', draw: 'drop', art: 'assets/tryon/teal-circle.png', artWidth: .2, artTop: .04},
    'filigree-bloom-drops': {kind: 'earring', draw: 'drop', art: 'assets/tryon/filigree.png', artWidth: .2, artTop: .2},
    'orchid-prism-drops': {kind: 'earring', draw: 'drop', art: 'assets/tryon/orchid.png', artWidth: .18, artTop: .14},
    'starfish-drops': {kind: 'earring', draw: 'drop', art: 'assets/tryon/starfish.png', artWidth: .085, artTop: .03},
    'emerald-heart-drops': {kind: 'earring', draw: 'drop', art: 'assets/tryon/green-heart.png', artWidth: .17, artTop: .04},
    'aqua-petal-drops': {kind: 'earring', draw: 'drop', art: 'assets/tryon/teal-square.png', artWidth: .12, artTop: .03},
    'sapphire-heart-drops': {kind: 'earring', draw: 'drop', art: 'assets/tryon/blue-heart.png', artWidth: .17, artTop: .04},
    'blossom-vine-drops': {kind: 'earring', draw: 'drop', art: 'assets/tryon/cz-vine.png', artWidth: .1, artTop: .04},
    'pearl-petal-drops': {kind: 'earring', draw: 'drop', art: 'assets/tryon/matte-flower.png', artWidth: .19, artTop: .12},
    'teardrop-chandelier': {kind: 'earring', draw: 'drop', art: 'assets/tryon/chandelier.png', artWidth: .15, artTop: .03},
    'blossom-branch-drops': {kind: 'earring', draw: 'drop', art: 'assets/tryon/leaf-branch.png', artWidth: .115, artTop: .04},
    'ruby-heart-pendant': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/ruby-heart.png', artWidth: .09},
    'butterfly-rose-pendant': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/butterfly-rose.png', artWidth: .16},
    'evergreen-heart-pendant': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/green-pendant.png', artWidth: .12},
    'red-rose-heart-pendant': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/red-rose-heart-pendant.png', artWidth: 0.19},
    'starlit-planet-pendant': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/starlit-planet-pendant.png', artWidth: 0.17},
    'dragonfly-pond-pendant': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/dragonfly-pond-pendant.png', artWidth: 0.225},
    'rainbow-drop-pendant': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/rainbow-drop-pendant.png', artWidth: 0.13},
    'heart-halo-pendant': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/heart-halo-pendant.png', artWidth: 0.16},
    'v-solitaire-pendant': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/v-solitaire-pendant.png', artWidth: 0.12},
    'green-tulip-pendant': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/green-tulip-pendant.png', artWidth: 0.1},
    'icy-heart-pendant': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/icy-heart-pendant.png', artWidth: 0.155},
    'sculpted-heart-necklace': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/sculpted-heart-necklace.png', artWidth: 0.19},
    'spark-drop-pendant': {kind: 'necklace', chains: [{len: .3}], art: 'assets/tryon/spark-drop-pendant.png', artWidth: 0.17},
    'tulip-lariat': {kind: 'necklace', chains: [{len: .16}], art: 'assets/tryon/tulip-lariat.png', artWidth: .2},
    'sunlit-coin-necklace': {kind: 'necklace', chains: [{len: .26}], art: 'assets/tryon/sunlit-coin-necklace.png', disc: 'assets/tryon/sunlit-coin-disc.png', artWidth: .036},
    'liquid-silk-chain': {kind: 'necklace', chains: [{len: .22, weight: 1.6}]}
  };
  const GOLD = {hi: '#fff3c9', light: '#f1d27a', mid: '#cfa040', deep: '#8f6a1e', dark: '#5d430f'};
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (p, q, t) => ({x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t)});
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const mean = (pts) => ({x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length});

  const slugOf = (p) => (typeof productUrl === 'function' ? productUrl(p.id) : '').replace('.html', '');
  const tryable = () => (typeof products === 'undefined' ? [] : products).filter(p => PIECES[slugOf(p)]);

  let dialog, canvas, ctx, video, stream, piece, mode = 'intro';
  let running = false, detecting = false, lm = null, target = null, lastSeen = 0, lost = true;
  let source = null, mirrored = true, shotBlob = null, engine = null;
  const sway = {a: {th: 0, w: 0, x: null, v: 0}, b: {th: 0, w: 0, x: null, v: 0}};
  const art = {};

  /* ---------- Engine (lazy) ---------- */
  function loadEngine() {
    if (engine) return engine;
    engine = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'vendor/face-api.js';
      s.onload = resolve;
      s.onerror = () => reject(new Error('The mirror could not load. Please check your connection and try again.'));
      document.head.append(s);
    }).then(() => Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri('vendor/models'),
      faceapi.nets.faceLandmark68Net.loadFromUri('vendor/models')
    ]));
    engine.catch(() => { engine = null; });
    return engine;
  }
  async function detect(input, size) {
    const r = await faceapi.detectSingleFace(input, new faceapi.TinyFaceDetectorOptions({inputSize: size, scoreThreshold: .35})).withFaceLandmarks();
    return r ? r.landmarks.positions.map(p => ({x: p.x, y: p.y})) : null;
  }

  /* ---------- Geometry from the 68 landmarks ---------- */
  function pose(P) {
    const eyes = mean(P.slice(36, 48)), chin = P[8];
    const H = dist(eyes, chin), W = dist(P[0], P[16]);
    const down = {x: (chin.x - eyes.x) / H, y: (chin.y - eyes.y) / H};
    const across = {x: (P[16].x - P[0].x) / W, y: (P[16].y - P[0].y) / W};
    // 0.5 = facing the camera. Towards 0 the nose nears jaw point 0, so that side's ear turns away.
    const turn = clamp(((P[30].x - P[0].x) * across.x + (P[30].y - P[0].y) * across.y) / W);
    // The earlobe sits level with the base of the nose, measured along the face's own axis (so a tilted head still works).
    const along = (p) => (p.x - eyes.x) * down.x + (p.y - eyes.y) * down.y;
    const level = along(P[33]);
    const lobe = (idx, sign) => {
      let base = P[idx[idx.length - 1]];
      for (let k = 0; k < idx.length - 1; k++) {
        const p = P[idx[k]], n = P[idx[k + 1]], a = along(p), b = along(n);
        if (level <= b || k === idx.length - 2) { base = mix(p, n, clamp((level - a) / ((b - a) || 1), 0, 1.2)); break; }
      }
      const out = W * (.035 + .16 * clamp(sign > 0 ? turn - .5 : .5 - turn));
      return {x: base.x - sign * across.x * out, y: base.y - sign * across.y * out};
    };
    return {
      W, H, down, across, chin, turn,
      a: {pt: lobe([0, 1, 2, 3, 4], 1), vis: clamp((turn - .36) / .08), open: clamp(.55 + (turn - .5) * 1.5, .45, 1)},
      b: {pt: lobe([16, 15, 14, 13, 12], -1), vis: clamp((.64 - turn) / .08), open: clamp(.55 + (.5 - turn) * 1.5, .45, 1)},
// Collarbone notch: straight down from the chin (the body does not tilt with the head).
      notch: {x: chin.x + down.x * H * .1, y: chin.y + H * .66}
    };
  }

  /* ---------- Drawing: gold ---------- */
  function goldV(c, y0, y1) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, GOLD.hi); g.addColorStop(.25, GOLD.light); g.addColorStop(.6, GOLD.mid); g.addColorStop(1, GOLD.deep);
    return g;
  }
  function goldH(c, x0, x1) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, GOLD.deep); g.addColorStop(.3, GOLD.light); g.addColorStop(.48, GOLD.hi); g.addColorStop(.7, GOLD.mid); g.addColorStop(1, GOLD.dark);
    return g;
  }
  function shadow(c, u, on = true) {
    c.shadowColor = on ? 'rgba(45,22,6,.38)' : 'transparent';
    c.shadowBlur = on ? u * .035 : 0; c.shadowOffsetX = on ? u * .006 : 0; c.shadowOffsetY = on ? u * .012 : 0;
  }
  function glint(c, x, y, r, t, phase) {
    const k = reduceMotion ? .55 : Math.pow(Math.max(0, Math.sin(t / 620 + phase)), 6);
    if (k < .03) return;
    c.save(); c.translate(x, y); c.globalAlpha *= k; c.fillStyle = '#fff';
    c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .16 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.closePath(); c.fill(); c.restore();
  }

  /* Earrings are drawn with (0,0) at the piercing, y pointing down, u = face width. */
  const EARRINGS = {
    hoop(c, u, t, open, phase) {
      const R = u * .095, tube = u * .03, n = 13;
      c.save(); c.scale(open, 1);
      shadow(c, u); c.lineWidth = tube * .8; c.strokeStyle = GOLD.deep;
      c.beginPath(); c.arc(0, R, R, 0, Math.PI * 2); c.stroke(); shadow(c, u, false);
      c.strokeStyle = 'rgba(93,67,15,.45)'; c.lineWidth = Math.max(.5, u * .003);
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i + .5) * Math.PI * 2 / n, x = Math.cos(a) * R, y = R + Math.sin(a) * R;
        c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2 + .6);
        const g = c.createLinearGradient(0, -tube * .58, 0, tube * .58);
        g.addColorStop(0, GOLD.deep); g.addColorStop(.22, GOLD.light); g.addColorStop(.42, GOLD.hi); g.addColorStop(.7, GOLD.mid); g.addColorStop(1, GOLD.dark);
        c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, tube * 1.3, tube * .56, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.restore();
      }
      c.restore();
      glint(c, -R * .55 * open, R * .45, u * .03, t, phase);
    },
    drop(c, u, t, open, phase) {
      const L = u * .24, w = u * .04 * (.75 + open * .5);
      shadow(c, u); c.fillStyle = goldH(c, -w, w);
      c.beginPath(); c.moveTo(0, u * .018);
      c.bezierCurveTo(w * .5, L * .3, w * 1.25, L * .62, w, L * .84);
      c.bezierCurveTo(w * .8, L * 1.02, -w * .8, L * 1.02, -w, L * .84);
      c.bezierCurveTo(-w * 1.25, L * .62, -w * .5, L * .3, 0, u * .018);
      c.fill(); shadow(c, u, false);
      c.strokeStyle = 'rgba(255,246,214,.75)'; c.lineWidth = Math.max(1, w * .22); c.lineCap = 'round';
      c.beginPath(); c.moveTo(-w * .3, L * .36); c.quadraticCurveTo(-w * .78, L * .64, -w * .5, L * .86); c.stroke();
      c.fillStyle = goldV(c, -u * .02, u * .02); c.beginPath(); c.arc(0, 0, u * .02, 0, Math.PI * 2); c.fill();
      glint(c, -w * .45, L * .7, u * .028, t, phase);
    },
    stud(c, u, t, open, phase) {
      const r = u * .027;
      shadow(c, u);
      const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r);
      g.addColorStop(0, GOLD.hi); g.addColorStop(.45, GOLD.light); g.addColorStop(.85, GOLD.mid); g.addColorStop(1, GOLD.deep);
      c.fillStyle = g; c.beginPath(); c.arc(0, r * .2, r, 0, Math.PI * 2); c.fill(); shadow(c, u, false);
      glint(c, -r * .35, -r * .2, u * .026, t, phase);
    }
  };

  const PENDANTS = {
    emerald(c, u, t) {
      const rx = u * .042, ry = u * .056, cy = ry + u * .02;
      c.strokeStyle = GOLD.mid; c.lineWidth = u * .008; c.beginPath(); c.arc(0, u * .008, u * .012, 0, Math.PI * 2); c.stroke();
      shadow(c, u); c.fillStyle = goldH(c, -rx * 1.25, rx * 1.25);
      c.beginPath(); c.ellipse(0, cy, rx * 1.22, ry * 1.17, 0, 0, Math.PI * 2); c.fill(); shadow(c, u, false);
      const g = c.createRadialGradient(-rx * .3, cy - ry * .4, rx * .1, 0, cy, ry * 1.1);
      g.addColorStop(0, '#5fd3a0'); g.addColorStop(.4, '#178a5c'); g.addColorStop(1, '#063a27');
      c.fillStyle = g; c.beginPath(); c.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = Math.max(.6, u * .003);
      c.beginPath(); c.ellipse(0, cy, rx * .55, ry * .55, 0, 0, Math.PI * 2);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.moveTo(Math.cos(a) * rx * .55, cy + Math.sin(a) * ry * .55); c.lineTo(Math.cos(a) * rx, cy + Math.sin(a) * ry); }
      c.stroke();
      glint(c, -rx * .35, cy - ry * .4, u * .03, t, 1.3);
    },
    coin(c, u, t) {
      const r = u * .034, cy = r + u * .012;
      shadow(c, u); c.fillStyle = goldH(c, -r, r); c.beginPath(); c.arc(0, cy, r, 0, Math.PI * 2); c.fill(); shadow(c, u, false);
      c.strokeStyle = 'rgba(93,67,15,.55)'; c.lineWidth = Math.max(.6, u * .004); c.beginPath(); c.arc(0, cy, r * .74, 0, Math.PI * 2); c.stroke();
      glint(c, -r * .3, cy - r * .3, u * .024, t, 2.4);
    },
    bar(c, u, t) {
      const w = u * .013, L = u * .1;
      shadow(c, u); c.fillStyle = goldH(c, -w, w); c.beginPath(); c.roundRect(-w, u * .008, w * 2, L, w); c.fill(); shadow(c, u, false);
      glint(c, -w * .2, L * .3, u * .022, t, 3.1);
    }
  };

  function drawArt(c, img, u, widthFrac, top = 0) {
    const w = u * widthFrac, h = w * img.naturalHeight / img.naturalWidth;
    shadow(c, u); c.drawImage(img, -w / 2, -h * top, w, h); shadow(c, u, false);
  }

  function drawEarrings(c, g, cfg, t, dt) {
    for (const [key, sign] of [['a', 1], ['b', -1]]) {
      const ear = g[key], s = sway[key];
      // A light pendulum: the piece swings a little when the head moves.
      if (mode === 'live' && !reduceMotion && dt > 0 && dt < .1) {
        const v = s.x == null ? 0 : (ear.pt.x - s.x) / dt / g.W, acc = (v - s.v) / dt;
        s.w += (-55 * s.th - 7 * s.w - clamp(acc, -40, 40) * .9) * dt; s.th = clamp(s.th + s.w * dt, -.5, .5); s.v = v;
      } else { s.th = 0; s.w = 0; }
      s.x = ear.pt.x;
      if (ear.vis <= .02) continue;
      c.save(); c.globalAlpha = ear.vis; c.translate(ear.pt.x, ear.pt.y);
      if (cfg.draw !== 'stud') c.rotate(s.th);
      if (art[piece.slug]) drawArt(c, art[piece.slug], g.W, cfg.artWidth || .2, cfg.artTop || 0);
      else EARRINGS[cfg.draw](c, g.W, t, ear.open, sign > 0 ? 0 : 2.1);
      c.restore();
    }
  }

  function drawChain(c, A, Q, B, w, u, beads) {
    const path = () => { c.beginPath(); c.moveTo(A.x, A.y); c.quadraticCurveTo(Q.x, Q.y, B.x, B.y); };
    const fade = (r, gC, b) => { const g = c.createLinearGradient(A.x, 0, B.x, 0); const col = a => `rgba(${r},${gC},${b},${a})`; g.addColorStop(0, col(0)); g.addColorStop(.14, col(1)); g.addColorStop(.86, col(1)); g.addColorStop(1, col(0)); return g; };
    c.lineCap = 'round';
    c.save(); c.translate(0, u * .008); c.lineWidth = w * 1.5; c.strokeStyle = fade(45, 22, 6); c.globalAlpha *= .28; path(); c.stroke(); c.restore();
    c.lineWidth = w; c.strokeStyle = fade(143, 106, 30); path(); c.stroke();
    c.setLineDash([w * 1.25, w * .95]); c.lineWidth = w * .72; c.strokeStyle = fade(241, 210, 122); path(); c.stroke();
    c.lineDashOffset = -w * .3; c.setLineDash([w * .5, w * 1.7]); c.lineWidth = w * .3; c.strokeStyle = fade(255, 247, 220); path(); c.stroke();
    c.setLineDash([]); c.lineDashOffset = 0;
    if (beads) for (const k of [.3, .4, .5, .6, .7]) {
      const p = {x: (1 - k) * (1 - k) * A.x + 2 * (1 - k) * k * Q.x + k * k * B.x, y: (1 - k) * (1 - k) * A.y + 2 * (1 - k) * k * Q.y + k * k * B.y};
      c.fillStyle = GOLD.light; c.beginPath(); c.arc(p.x, p.y, w * 1.25, 0, Math.PI * 2); c.fill();
      c.fillStyle = GOLD.hi; c.beginPath(); c.arc(p.x - w * .35, p.y - w * .35, w * .45, 0, Math.PI * 2); c.fill();
    }
  }

  function drawNecklace(c, g, cfg, t) {
    const N = g.notch, u = g.W;
    let lowest = 0;
    for (const ch of cfg.chains) {
      const A = {x: N.x - u * .4, y: N.y - g.H * .34}, B = {x: N.x + u * .4, y: N.y - g.H * .34};
      const C = {x: N.x, y: N.y + g.H * ch.len};
      const Q = {x: 2 * C.x - (A.x + B.x) / 2, y: 2 * C.y - (A.y + B.y) / 2};
      drawChain(c, A, Q, B, Math.max(1.4, u * .0085 * (ch.weight || 1)), u, ch.beads);
      if (ch.pendant || art[piece.slug]) {
        c.save(); c.translate(C.x, C.y);
        if (art[piece.slug] && ch === cfg.chains[cfg.chains.length - 1]) drawArt(c, art[piece.slug], u, cfg.artWidth || .14);
        else if (ch.pendant) PENDANTS[ch.pendant](c, u, t);
        c.restore();
      }
      lowest = Math.max(lowest, C.y + (ch.pendant ? u * .14 : 0));
    }
    return lowest;
  }

  /* ---------- Frame ---------- */
  let lastT = 0;
  function frame(t) {
    if (!running) return;
    const dt = (t - lastT) / 1000; lastT = t;
    const w = canvas.width, h = canvas.height;
    ctx.save();
    if (mirrored) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(source, 0, 0, w, h);
    ctx.restore();
    if (target) {
      const k = mode === 'live' ? clamp(dt * 26, .2, 1) : 1;
      lm = lm ? lm.map((p, i) => mix(p, target[i], k)) : target.map(p => ({...p}));
    }
    const seen = lm && (mode !== 'live' || t - lastSeen < 900);
    if (seen) {
      const g = pose(lm), cfg = PIECES[piece.slug];
      ctx.save();
      if (cfg.kind === 'earring') { drawEarrings(ctx, g, cfg, t, dt); hint(g.a.vis < .3 && g.b.vis < .3 ? 'Turn your head a little to see the earring.' : ''); }
      else { const low = drawNecklace(ctx, g, cfg, t); hint(low > h * .985 ? 'Step back a little so your neckline is in view.' : ''); }
      ctx.restore();
    } else if (mode === 'live') hint(lost ? 'Looking for you. Face the camera in soft, even light.' : '');
    if (mode === 'live' || !reduceMotion) requestAnimationFrame(frame);
  }
  function redraw() { if (running && mode === 'photo' && reduceMotion) requestAnimationFrame(frame); }

  async function trackLoop() {
    if (detecting) return;
    detecting = true;
    while (running && mode === 'live') {
      try {
        if (video.readyState >= 2 && !document.hidden) {
          const P = await detect(video, 320);
          if (P) { target = mirrored ? P.map(p => ({x: canvas.width - p.x, y: p.y})) : P; lastSeen = performance.now(); lost = false; }
          else if (performance.now() - lastSeen > 900) { lost = true; lm = null; target = null; }
        }
      } catch (e) { console.warn('try-on tracking', e); }
      await new Promise(r => requestAnimationFrame(r));
    }
    detecting = false;
  }

  /* ---------- Modes ---------- */
  const q = (s) => dialog.querySelector(s);
  function hint(text) { const n = q('.to-hint'); if (n.textContent !== text) { n.textContent = text; n.hidden = !text; } }
  function status(text, busy = false) { const n = q('.to-status'); n.textContent = text; n.hidden = !text; n.classList.toggle('busy', busy); }
  function setMode(m) { mode = m; dialog.dataset.mode = m; }

  function stopCamera() {
    if (stream) { stream.getTracks().forEach(tr => tr.stop()); stream = null; }
    if (video) video.srcObject = null;
  }
  function stop() { running = false; stopCamera(); lm = target = null; shotBlob = null; }

  function start() { if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(frame); } else redraw(); }

  async function openCamera() {
    status('Preparing your mirror…', true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('nocam'), {name: 'NotFoundError'});
      const [s] = await Promise.all([
        navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: 'user', width: {ideal: 1280}, height: {ideal: 720}}}),
        loadEngine()
      ]);
      if (!dialog.open) { s.getTracks().forEach(tr => tr.stop()); return; }
      stream = s; video.srcObject = s; await video.play();
      canvas.width = video.videoWidth; canvas.height = video.videoHeight;
      source = video; mirrored = true; lm = target = null; lost = true; lastSeen = performance.now();
      setMode('live'); status(''); start(); trackLoop();
    } catch (e) {
      stopCamera(); setMode('intro');
      const denied = e.name === 'NotAllowedError' || e.name === 'SecurityError';
      status(denied ? 'Camera access is off for this site. You can allow it in your browser settings, or use a photo instead.'
        : e.name === 'NotFoundError' || e.name === 'OverconstrainedError' || e.name === 'NotReadableError' ? 'We could not reach a camera on this device. You can use a photo instead.'
        : e.message || 'The mirror could not start. Please try again.');
    }
  }

  async function openPhoto(file) {
    if (!file) return;
    status('Preparing your photo…', true);
    try {
      const [bmp] = await Promise.all([createImageBitmap(file, {imageOrientation: 'from-image'}), loadEngine()]);
      stopCamera();
      const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
      const still = document.createElement('canvas');
      still.width = Math.round(bmp.width * scale); still.height = Math.round(bmp.height * scale);
      still.getContext('2d').drawImage(bmp, 0, 0, still.width, still.height); bmp.close?.();
      const P = await detect(still, 512) || await detect(still, 320);
      if (!P) { status('We could not find a face in that photo. Try a clear, front-facing one.'); if (mode !== 'live' && mode !== 'photo') setMode('intro'); return; }
      canvas.width = still.width; canvas.height = still.height;
      source = still; mirrored = false; target = P; lm = null;
      setMode('photo'); status(''); hint('');
      start();
    } catch (e) { status('That photo could not be opened. Please try another.'); }
  }

  /* ---------- Capture ---------- */
  function capture() {
    if (!lm) { hint('Hold still for a moment so the mirror can find you.'); return; }
    const out = document.createElement('canvas'); out.width = canvas.width; out.height = canvas.height;
    const c = out.getContext('2d'); c.drawImage(canvas, 0, 0);
    const w = out.width, h = out.height, band = Math.max(70, h * .13);
    const g = c.createLinearGradient(0, h - band * 1.6, 0, h); g.addColorStop(0, 'rgba(42,21,24,0)'); g.addColorStop(1, 'rgba(42,21,24,.78)');
    c.fillStyle = g; c.fillRect(0, h - band * 1.6, w, band * 1.6);
    c.fillStyle = '#f8f5ee'; c.textAlign = 'center';
    const fs = Math.round(Math.min(w, h) * .05);
    c.font = `${fs}px Georgia, serif`; if ('letterSpacing' in c) c.letterSpacing = `${fs * .18}px`;
    c.fillText('NEVIQUE', w / 2, h - band * .5);
    c.font = `${Math.round(fs * .42)}px Arial, sans-serif`; if ('letterSpacing' in c) c.letterSpacing = `${fs * .06}px`;
    c.fillText(piece.name.toUpperCase(), w / 2, h - band * .5 + fs * .75);
    running = false; ctx.drawImage(out, 0, 0);
    if (stream) video.pause();
    out.toBlob(b => { shotBlob = b; q('[data-to="share"]').hidden = !(b && navigator.canShare?.({files: [new File([b], 'nevique.jpg', {type: 'image/jpeg'})]})); }, 'image/jpeg', .92);
    dialog.dataset.prev = mode; setMode('shot'); hint('');
  }
  function retake() {
    const prev = dialog.dataset.prev || 'live'; shotBlob = null;
    setMode(prev); if (prev === 'live' && stream) { video.play(); start(); trackLoop(); } else start();
    if (reduceMotion) requestAnimationFrame(frame);
  }
  const shotName = () => `nevique-${piece.slug}.jpg`;
  function saveShot() {
    if (!shotBlob) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(shotBlob); a.download = shotName();
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    status('Saved to your device.'); setTimeout(() => status(''), 2600);
  }
  async function shareShot() {
    if (!shotBlob) return;
    try { await navigator.share({files: [new File([shotBlob], shotName(), {type: 'image/jpeg'})], title: `${piece.name} · NEVIQUE`, text: `Trying on ${piece.name} from NEVIQUE.`}); } catch (e) { /* closed by the visitor */ }
  }

  /* ---------- Piece ---------- */
  function setPiece(p) {
    piece = {...p, slug: slugOf(p)};
    q('.to-name').textContent = p.name;
    q('.to-price').textContent = money(p.price);
    q('.to-view').href = productUrl(p.id);
    dialog.querySelectorAll('[data-to-piece]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.toPiece) === p.id));
    const cfg = PIECES[piece.slug];
    if (cfg.art && !(piece.slug in art)) { art[piece.slug] = null; const im = new Image(); im.onload = () => { art[piece.slug] = im; redraw(); }; im.src = cfg.art; }
    sway.a.x = sway.b.x = null;
    if (mode === 'shot') retake(); else redraw();
  }

  async function bag(btn) {
    btn.disabled = true;
    try { await changeCart(piece.id, 'One size', ((typeof cart !== 'undefined' && cart.find(i => i.id === piece.id && i.size === 'One size')?.qty) || 0) + 1); status(`${piece.name} is in your bag.`); setTimeout(() => status(''), 2800); }
    catch (e) { if (e.status === 401) { dialog.close(); showError(e); } else status(e.message || 'That could not be added. Please try again.'); }
    btn.disabled = false;
  }

  /* ---------- Dialog ---------- */
  const ICON = {
    cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4V8Z"/><circle cx="12" cy="13" r="3.6"/></svg>',
    img: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15"/><path d="m4 16 5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="9" r="1.4"/></svg>'
  };
  function build() {
    dialog = el(`<dialog class="tryon" id="tryOn" aria-labelledby="toTitle" data-mode="intro">
      <div class="to-top"><div><span class="eyebrow">THE MIRROR</span><h2 id="toTitle">Try it <em>on.</em></h2></div><button class="close" type="button" aria-label="Close the mirror">×</button></div>
      <div class="to-stage">
        <canvas class="to-canvas" aria-label="Your reflection with the piece on"></canvas>
        <video class="to-video" playsinline muted hidden></video>
        <div class="to-intro"><span class="to-mono" aria-hidden="true">N</span><p>See how it sits on you before you choose. Use your camera for a live mirror, or try it on a photo.</p>
          <button class="cta solid" type="button" data-to="camera">${ICON.cam} Open the mirror</button>
          <button class="to-link" type="button" data-to="photo">${ICON.img} Use a photo instead</button>
          <small>Private by design. Your camera and photos stay on this device and are never uploaded.</small></div>
        <p class="to-hint" role="status" hidden></p>
        <p class="to-status" role="status" hidden></p>
      </div>
      <div class="to-pieces" role="group" aria-label="Choose a piece to try"></div>
      <div class="to-bar">
        <div class="to-piece"><strong class="to-name"></strong><span class="to-price"></span><a class="to-view" href="#">View piece</a></div>
        <div class="to-actions to-live"><button class="to-icon" type="button" data-to="photo" aria-label="Use a photo instead">${ICON.img}</button><button class="to-shutter" type="button" data-to="capture" aria-label="Take a photo"></button><button class="cta solid" type="button" data-to="bag">Add to bag</button></div>
        <div class="to-actions to-shot"><button class="to-text" type="button" data-to="retake">Retake</button><button class="to-text" type="button" data-to="save">Save</button><button class="to-text" type="button" data-to="share" hidden>Share</button><button class="cta solid" type="button" data-to="bag">Add to bag</button></div>
      </div>
      <input class="to-file" type="file" accept="image/*" hidden>
    </dialog>`);
    document.body.append(dialog);
    canvas = q('.to-canvas'); ctx = canvas.getContext('2d'); video = q('.to-video');
    q('.to-pieces').innerHTML = tryable().map(p => `<button type="button" data-to-piece="${p.id}" aria-pressed="false"><img src="${imgSrc(p)}" alt="" loading="lazy"><span>${p.name.replace(/^The /, '')}</span></button>`).join('');
    dialog.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.toPiece !== undefined) setPiece(products[Number(b.dataset.toPiece)]);
      const act = b.dataset.to;
      if (act === 'camera') openCamera();
      if (act === 'photo') q('.to-file').click();
      if (act === 'capture') capture();
      if (act === 'retake') retake();
      if (act === 'save') saveShot();
      if (act === 'share') shareShot();
      if (act === 'bag') bag(b);
    });
    q('.to-file').addEventListener('change', e => { openPhoto(e.target.files[0]); e.target.value = ''; });
    dialog.addEventListener('close', () => { stop(); setMode('intro'); status(''); hint(''); document.documentElement.classList.remove('to-lock'); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && running && mode === 'live') lastT = performance.now(); });
  }

  let openingStudio = false;
  async function open(p) {
    const query = new URLSearchParams(location.search);
    // Mirror Studio (MediaPipe, hair occlusion, light matching) is the default for photographed earrings and necklaces.
    // ?mirror=1 forces the classic mirror; Studio itself falls back to the lite tracker if its runtime is missing.
    const studioReady = (item) => PIECES[slugOf(item)]?.art || PIECES[slugOf(item)]?.kind === 'necklace';
    if (query.get('mirror') !== '1' && studioReady(p)) {
      if (openingStudio) return;
      openingStudio = true;
      try {
        const {studio} = await import('./mirror/studio.js');
        studio(p, {pieces: PIECES, list: tryable().filter(studioReady),
          slugOf, money, productUrl, imgSrc, addToBag, showError, loadEngine, detect, pose,
          quantity: id => cart.find(item => item.id === id && item.size === 'One size')?.qty || 0});
        return;
      } catch (error) { console.warn('Mirror Studio unavailable', error.name); }
      finally { openingStudio = false; }
    }
    if (!dialog) build();
    setMode('intro'); status(''); hint('');
    setPiece(p);
    document.documentElement.classList.add('to-lock');
    dialog.showModal();
  }

  /* ---------- Entry points on the product page ---------- */
  let autoOpened = false;
  function mount(p) {
    if (!p || !PIECES[slugOf(p)]) return;
    const row = document.querySelector('#productForm .buy-row');
    if (row && !document.querySelector('.tryon-btn')) {
      const btn = el(`<button type="button" class="tryon-btn">${ICON.cam}<span>Try it on<small>Live, in your own mirror</small></span><svg class="arrow" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16 16 4M4 4h12v12"/></svg></button>`);
      row.after(btn); btn.addEventListener('click', () => open(p));
    }
    const frame = document.querySelector('#zoomFrame');
    if (frame && !frame.querySelector('.tryon-pill')) {
      const pill = el(`<button type="button" class="tryon-pill">${ICON.cam} Try it on</button>`);
      frame.append(pill); pill.addEventListener('click', e => { e.stopPropagation(); open(p); });
    }
    if (location.hash === '#tryon' && !autoOpened) { autoOpened = true; open(p); }
  }
  document.addEventListener('nevique:product', ({detail: p}) => mount(p));
  // The product may already have rendered before this deferred script ran (fast cached API response).
  if (window.neviqueProduct) mount(window.neviqueProduct);

  window.NeviqueTryOn = {open, pieces: PIECES, pose, landmarks: () => lm};
})();

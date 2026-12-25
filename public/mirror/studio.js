import { sampleLight, refinePosts } from './light.js';
import { framing, fit, smooth, offsetFor, anchor, clamp, toSaved, fromSaved } from './fit.js';
import { layer, prepare, hairLayer, paint } from './render.js';
import { neck, smoothNeck, paintNecklace, necklaceAnchor, necklaceOffset } from './necklace.js';

const template = `
<header><span>NEVIQUE <i>Mirror Studio</i></span><button data-action="close" aria-label="Close mirror">✕</button></header>
<section>
 <video muted playsinline hidden></video>
 <canvas aria-label="Your jewellery preview" hidden></canvas>
 <div class="welcome"><img alt=""><h2>See it on you</h2>
 <p>Your preview stays on this device unless you share it. Size and placement are approximate.</p>
 <button class="primary" data-action="live">Open camera</button><button data-action="photo">Choose a photo</button></div>
 <output role="status"></output>
</section>
<div class="tools" hidden>
 <button data-action="fit">Adjust</button><button data-action="compare">Compare</button>
 <button data-action="before">Before</button><button data-action="capture">Capture</button>
 <button data-action="reset">Restart</button>
</div>
<div class="edit" hidden><label>Size <input type="range" min="65" max="145" value="100"></label>
<button data-action="undo">Undo</button><button data-action="clear">Reset fit</button><button data-action="done">Done</button></div>
<div class="export" hidden><button data-action="retake">Retake</button><button data-action="save">Save</button><button data-action="share">Share photo</button></div>
<nav aria-label="Try another piece"></nav>
<footer><div><a></a><small></small></div><button data-action="favourite" aria-label="Favourite this piece">♡</button><button data-action="link">Link</button><button class="primary" data-action="bag">Add to bag</button></footer>
<input type="file" accept="image/*" hidden>`;

export function studio(initial, api) {
  if (document.querySelector('.nv-studio')) return;
  if (!document.querySelector('#nv-studio-style')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'mirror/studio.css';
    link.id = 'nv-studio-style';
    document.head.append(link);
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'nv-studio';
  dialog.setAttribute('aria-label', 'Nevique Mirror Studio');
  dialog.innerHTML = template;
  const q = (s) => dialog.querySelector(s),
    btn = (a) => q('[data-action="' + a + '"]');
  const video = q('video'),
    canvas = q('canvas'),
    c = canvas.getContext('2d'),
    file = q('[type=file]'),
    range = q('[type=range]');
  const query = new URLSearchParams(location.search);
  const debug = query.get('mirrorDebug') === '1';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const favourites = new Set();
  try {
    const ids = JSON.parse(localStorage.getItem('nv-favourites') || '[]');
    for (const p of api.list) if (ids.includes(p.id)) favourites.add(p.id);
  } catch {}
  function heart() {
    const on = favourites.has(piece.id);
    btn('favourite').textContent = on ? '♥' : '♡';
    btn('favourite').setAttribute('aria-pressed', String(on));
  }
  // The shopper's own piercing correction, head-relative, kept only on this device.
  const FIT_KEY = 'nv-mirror-fit';
  let savedFit = null;
  try {
    savedFit = JSON.parse(localStorage.getItem(FIT_KEY) || 'null');
  } catch {}
  const cfgOf = (p) => api.pieces[api.slugOf(p)];
  const isNecklace = (p) => cfgOf(p)?.kind === 'necklace';
  const pictureOf = (p) => cfgOf(p).art || api.imgSrc(p);
  // Necklaces frame the neckline instead of the ears.
  function focus(g) {
    if (!g || !g.neck || !piece || !isNecklace(piece)) return g;
    const n = g.neck,
      y = n.chin.y + (n.notch.y - n.chin.y) * 0.75;
    return { ...g, width: Math.max(g.width, n.span * 0.62), a: { x: n.notch.x - 1, y }, b: { x: n.notch.x + 1, y } };
  }
  let lastBody = null,
    reinfer = null;
  const cache = new Map(),
    events = new AbortController();
  let piece,
    asset,
    stream,
    worker,
    overlay,
    frame,
    source,
    pose,
    mask,
    lastMask = 0,
    light = null,
    crop = null,
    stageRatio = 0.7;
  let live = false,
    editing = false,
    before = false,
    compare = null,
    shot = null,
    offsets = {},
    undo = [],
    motion = {},
    lastDraw = 0;
  let begin = 0,
    pending = false,
    generation = 0,
    selection = 0,
    raf = 0,
    lastSeen = 0,
    flipped = false,
    ready = false,
    armed = false;
  const metrics = { masks: 0, draws: 0, poses: 0, latency: [], engine: 'pending' };
  if (debug) {
    dialog.stats = metrics;
    const download = document.createElement('button');
    download.textContent = 'Metrics';
    download.onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(metrics)], { type: 'application/json' }));
      a.download = 'mirror-metrics.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    q('header').insertBefore(download, btn('close'));
  }
  const status = (t) => {
    if (q('output').textContent !== t) q('output').textContent = t;
  };
  const emit = (action, id = piece.id) =>
    document.dispatchEvent(new CustomEvent('nevique:mirror', { detail: { action, id } }));
  function stopTracks() {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
  }
  function halt() {
    generation++;
    pending = false;
    cancelAnimationFrame(raf);
    worker?.terminate();
    worker = null;
    stopTracks();
    live = false;
  }
  function reset() {
    halt();
    source?.close?.();
    frame = overlay = source = pose = mask = compare = shot = null;
    light = crop = null;
    motion = {};
    offsets = {};
    undo = [];
    editing = before = ready = armed = flipped = false;
    lastSeen = lastMask = lastDraw = 0;
    lastBody = reinfer = null;
    range.value = 100;
    canvas.hidden = true;
    canvas.width = canvas.height = 1;
    q('.welcome').hidden = false;
    q('.tools').hidden = q('.export').hidden = q('.edit').hidden = true;
    btn('before').textContent = 'Before';
    btn('compare').textContent = 'Compare';
    q('nav').hidden = false;
    status('');
  }
  const resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (!frame || shot || editing || compare || !height) return;
    const ratio = width / height;
    if (Math.abs(ratio - stageRatio) > 0.05) {
      stageRatio = ratio;
      crop = null;
      draw();
    }
  });
  resize.observe(q('section'));
  function close() {
    resize.disconnect();
    reset();
    events.abort();
    dialog.close();
    dialog.remove();
    document.documentElement.classList.remove('to-lock');
  }
  function preload(p) {
    const slug = api.slugOf(p),
      cfg = api.pieces[slug];
    if (!cache.has(slug) && cfg.kind === 'necklace') {
      // The real pendant is part of the necklace, so wait for its cutout before showing the piece.
      const load = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
      cache.set(slug, Promise.all([cfg.art && load(cfg.art), cfg.disc && load(cfg.disc)])
        .then(([art, disc]) => { cfg.artImage = art; cfg.discImage = disc; return { necklace: true }; })
        .catch((e) => { cache.delete(slug); throw e; }));
    }
    if (!cache.has(slug)) {
      const img = new Image();
      img.src = cfg.art;
      cache.set(
        slug,
        img
          .decode()
          .then(() => prepare(img, cfg.draw === 'drop'))
          .catch((e) => {
            cache.delete(slug);
            throw e;
          }),
      );
    }
    return cache.get(slug);
  }
  async function select(p) {
    if (shot) return;
    const token = ++selection;
    piece = p;
    heart();
    asset = null;
    motion = {};
    armed = false;
    q('footer a').textContent = p.name;
    q('footer a').href = api.productUrl(p.id);
    q('footer small').textContent = api.money(p.price) + ' · Approx. fit';
    q('.welcome img').src = pictureOf(p);
    // A photo already tracked without shoulders: look again once a necklace is chosen.
    if (isNecklace(p) && !live && frame && !lastBody) reinfer?.();
    for (const b of q('nav').children) {
      const chosen = +b.dataset.id === p.id;
      b.setAttribute('aria-pressed', String(chosen));
      if (chosen)
        requestAnimationFrame(() => {
          if (dialog.open && piece === p)
            q('nav').scrollLeft = b.offsetLeft - (q('nav').clientWidth - b.offsetWidth) / 2;
        });
    }
    draw();
    emit('select');
    try {
      const decoded = await preload(p);
      if (token !== selection || !dialog.open) return;
      asset = decoded;
      draw();
      const next = api.list[(api.list.indexOf(p) + 1) % api.list.length];
      if (next) preload(next).catch(() => {});
    } catch {
      if (token === selection) status('Image unavailable. Tap the piece to retry.');
    }
  }
  function display(w, h) {
    const k = Math.min(1, (live ? 960 : 1440) / Math.max(w, h));
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    frame = layer(canvas.width, canvas.height);
    overlay = layer(canvas.width, canvas.height);
    q('.welcome').hidden = true;
    canvas.hidden = false;
    q('.tools').hidden = false;
    const selected = q('nav [aria-pressed=true]');
    if (selected)
      q('nav').scrollLeft = selected.offsetLeft - (q('nav').clientWidth - selected.offsetWidth) / 2;
    const stage = q('section');
    stageRatio = stage.clientWidth / Math.max(stage.clientHeight, 1);
  }
  const sample = layer(24, 24).getContext('2d', { willReadFrequently: true });
  function copy() {
    const ctx = frame.getContext('2d');
    ctx.save();
    if (flipped) {
      ctx.translate(frame.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(source, 0, 0, frame.width, frame.height);
    ctx.restore();
  }
  function draw() {
    if (!frame || shot) return;
    const t = performance.now(),
      w = frame.width,
      h = frame.height;
    if (live && pose && t - lastSeen > 200) {
      pose = null;
      mask = null;
      motion = {};
      offsets = {};
      undo = [];
    }
    armed = false;
    if (!compare) {
      const target = framing(w, h, stageRatio, focus(pose), live);
      if (!crop || !live) crop = target;
      else if (pose)
        for (const key of ['x', 'y', 'width', 'height']) crop[key] += (target[key] - crop[key]) * 0.08;
    }
    const view = compare ? { x: 0, y: 0, width: w, height: h } : crop;
    const cw = Math.max(1, Math.round(view.width)),
      ch = Math.max(1, Math.round(view.height));
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    const project = (img) => c.drawImage(img, view.x, view.y, view.width, view.height, 0, 0, cw, ch);
    project(frame);
    if (!pose || !asset || before) {
      if (!pose && ready) status('Keep one face in view or use Adjust.');
      return;
    }
    const cfg = api.pieces[api.slugOf(piece)];
    const validMask = mask && (!live || t - lastMask < 170) ? mask : null;
    if (!light) light = sampleLight(sample, frame, pose, null);
    const count = asset.necklace
      ? paintNecklace(overlay.getContext('2d'), w, h, pose, cfg, light?.a, validMask, flipped, +range.value / 100, offsets.n)
      : paint(
      overlay.getContext('2d'),
      frame,
      pose,
      offsets,
      +range.value / 100,
      asset,
      cfg,
      validMask,
      flipped,
      motion,
      live && !reduced ? (t - lastDraw) / 1000 : 0,
      light,
    );
    lastDraw = t;
    project(overlay);
    if (compare) {
      const current = layer(w, h);
      current.getContext('2d').drawImage(canvas, 0, 0);
      const fp = focus(pose);
      const size = Math.min(w, h, fp.width * 1.65);
      const left = clamp((fp.a.x + fp.b.x - size) / 2, 0, w - size);
      const top = clamp((fp.a.y + fp.b.y) / 2 - size * 0.55, 0, h - size);
      const out = Math.min(w / 2, h * 0.76);
      c.fillStyle = '#241519';
      c.fillRect(0, 0, w, h);
      for (const [index, img] of [compare.image, current].entries())
        c.drawImage(
          img,
          left,
          top,
          size,
          size,
          w * (0.25 + index * 0.5) - out / 2,
          (h - out) / 2,
          out,
          out,
        );
      c.fillStyle = 'white';
      c.textAlign = 'center';
      c.font = w * 0.03 + 'px Georgia';
      c.fillText(compare.name, w / 4, (h + out) / 2 + h * 0.065, w * 0.46);
      c.fillText(piece.name, w * 0.75, (h + out) / 2 + h * 0.065, w * 0.46);
    }
    if (editing) {
      for (const side of asset.necklace ? ['n'] : ['a', 'b']) {
        const a = side === 'n' ? necklaceAnchor(pose.neck, cfg, offsets.n) : anchor(pose, side, offsets[side]);
        c.beginPath();
        c.arc(a.x - view.x, a.y - view.y, w * 0.026, 0, 2 * Math.PI);
        c.strokeStyle = 'white';
        c.lineWidth = w * 0.004;
        c.stroke();
      }
    }
    armed = count > 0 && !editing && !compare;
    if (!count && !editing)
      status(asset.necklace ? 'Step back so your neckline is in view.' : 'Turn toward the camera.');
    else if (asset.necklace && pose.neck?.source === 'face' && live && !editing)
      status('Show your shoulders for the closest fit.');
  }
  function accept(result, stamp) {
    const g =
      result.geometry || (result.count === 1 ? fit(result, frame.width, frame.height, flipped) : null);
    const now = performance.now();
    ready = true;
    if (!g || (live && now - stamp > 200)) {
      pose = null;
      motion = {};
      offsets = {};
      undo = [];
      mask = null;
      draw();
      if (result.count > 1) status('Only one face at a time.');
      return;
    }
    // Intersect the face sides above nose-base level; the mount sits inside the lobe.
    for (const side of ['a', 'b']) {
      const ear = g[side],
        dir = Math.sign(ear.x - g[side === 'a' ? 'b' : 'a'].x);
      const lift = 0.088 * g.width,
        outward = 0.027 * g.width * dir;
      ear.x += Math.cos(g.roll) * outward + Math.sin(g.roll) * lift;
      ear.y += Math.sin(g.roll) * outward - Math.cos(g.roll) * lift;
    }
    refinePosts(sample, frame, g);
    if (result.body) {
      const px = ([x, y]) => ({ x: flipped ? frame.width - x * frame.width : x * frame.width, y: y * frame.height });
      lastBody = { l: px(result.body.l), r: px(result.body.r), vis: result.body.vis, at: stamp };
    }
    g.neck = neck(g, lastBody && (!live || stamp - lastBody.at < 400) ? lastBody : null);
    // Reject implausible jumps from a background edge in near-frontal views.
    if (Math.abs(g.yaw) < 0.26) {
      const difference = (g.b.y - g.a.y) * Math.cos(g.roll) - (g.b.x - g.a.x) * Math.sin(g.roll);
      const error = difference - clamp(difference, -g.width * 0.016, g.width * 0.016);
      // Preserve the better-supported attachment instead of forcing equal heights.
      const weightA = 1 - (g.a.support || 0),
        weightB = 1 - (g.b.support || 0);
      const norm = Math.max(1, weightA + weightB);
      for (const [ear, weight] of [
        [g.a, weightA],
        [g.b, -weightB],
      ]) {
        ear.x -= (Math.sin(g.roll) * error * weight) / norm;
        ear.y += (Math.cos(g.roll) * error * weight) / norm;
      }
    }
    // Don't reuse a stale silhouette on the other side of a moving face.
    if (
      mask &&
      mask.posts &&
      ['a', 'b'].some(
        (side) =>
          Math.hypot(mask.posts[side].x - g[side].x, mask.posts[side].y - g[side].y) > g.width * 0.055,
      )
    )
      mask = null;
    const oldNeck = pose?.neck;
    pose = smooth(pose, g, stamp - lastSeen);
    pose.neck = smoothNeck(oldNeck, pose.neck, stamp - lastSeen);
    metrics.neck = pose.neck?.source || null;
    lastSeen = stamp;
    if (savedFit && !editing && !offsets.a && !offsets.b) offsets = { ...offsets, ...fromSaved(pose, savedFit) };
    if (result.hair) {
      metrics.masks++;
      mask = hairLayer(result.hair);
      mask.posts = { a: pose.a, b: pose.b };
      lastMask = stamp;
    }
    if (!metrics.poses) {
      metrics.firstPoseMs = Math.round(now - begin);
      emit('tracked');
    }
    metrics.poses++;
    metrics.latency.push(Math.round(now - stamp));
    if (metrics.latency.length > 300) metrics.latency.shift();
    if (!light || metrics.poses % 4 === 0) light = sampleLight(sample, frame, pose, light);
    if (!editing && !compare && q('output').dataset.notice !== 'bag') status('');
    draw();
  }
  async function track(id) {
    const startTime = performance.now();
    let busy = false,
      stamp = 0,
      started = false,
      slow = 0,
      maskAt = -Infinity,
      engine = 'dense',
      lastVideoTime = -1;
    const current = () => generation === id;
    async function fallback() {
      if (!current() || engine === 'lite') return;
      worker?.terminate();
      worker = null;
      engine = 'lite';
      busy = false;
      started = false;
      try {
        await api.loadEngine();
        if (!current()) return;
        started = true;
        metrics.engine = 'lite';
        infer();
      } catch {
        if (current()) {
          ready = true;
          status('Use Adjust to place earrings manually.');
        }
      }
    }
    async function infer() {
      if (!current() || busy || !started) return;
      busy = true;
      stamp = performance.now();
      try {
        if (engine === 'dense') {
          const k = Math.min(1, (slow >= 4 ? 384 : 640) / Math.max(frame.width, frame.height));
          const bitmap = await createImageBitmap(source, {
            resizeWidth: Math.round(frame.width * k),
            resizeHeight: Math.round(frame.height * k),
          });
          if (!current() || engine !== 'dense') {
            bitmap.close();
            return;
          }
          const useMask = !live || (slow < 3 && stamp - maskAt > 120);
          if (useMask) maskAt = stamp;
          worker.postMessage({ frame: bitmap, mask: useMask, shoulders: isNecklace(piece) }, [bitmap]);
          return;
        }
        const pts = await api.detect(frame, live ? 320 : 512);
        if (!current()) return;
        const g = pts && api.pose(pts);
        accept(
          {
            geometry: g && {
              a: { ...g.a.pt, vis: g.a.vis, near: g.turn - 0.5 },
              b: { ...g.b.pt, vis: g.b.vis, near: 0.5 - g.turn },
              width: g.W,
              roll: Math.atan2(g.across.y, g.across.x),
              yaw: (g.turn - 0.5) * 2,
              chin: g.chin,
            },
          },
          stamp,
        );
      } catch {
        if (engine === 'dense') fallback();
        else if (current()) status('Tracking unavailable. Use Adjust.');
      }
      busy = false;
    }
    function tick() {
      if (!current()) return;
      if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        copy();
        metrics.draws++;
        metrics.durationMs = Math.round(performance.now() - startTime);
        draw();
        infer();
      } else if (pose && performance.now() - lastSeen > 200) draw();
      raf = requestAnimationFrame(tick);
    }
    if (live) tick();
    else copy();
    draw();
    reinfer = () => {
      if (current() && !live) infer();
    };
    status(isNecklace(piece) ? 'Finding you…' : 'Finding your ears…');
    if (query.get('tracker') === 'lite' || !window.Worker || !window.createImageBitmap)
      return fallback();
    try {
      worker = new Worker('mirror/tracker.js');
      worker.onerror = fallback;
      worker.onmessage = ({ data }) => {
        if (!current() || engine !== 'dense') return;
        if (data.failed) return fallback();
        if (data.ready) {
          started = true;
          metrics.engine = 'dense';
          infer();
          return;
        }
        if ('hairReady' in data || 'bodyReady' in data) {
          if ((data.hairReady || data.bodyReady) && !live) infer();
          return;
        }
        busy = false;
        slow = clamp(slow + (performance.now() - stamp > 85 ? 1 : -1), 0, 6);
        accept(data, stamp);
      };
      setTimeout(() => {
        if (current() && !started) fallback();
      }, 15000);
    } catch {
      fallback();
    }
  }
  async function start(photo) {
    reset();
    const id = generation;
    begin = performance.now();
    Object.assign(metrics, {
      engine: 'pending',
      draws: 0,
      poses: 0,
      masks: 0,
      latency: [],
      durationMs: 0,
      previewMs: null,
      firstPoseMs: null,
    });
    metrics.mode = photo ? 'photo' : 'live';
    status(photo ? 'Opening photo…' : 'Waiting for camera…');
    try {
      if (photo) {
        const image = await createImageBitmap(photo, { imageOrientation: 'from-image' });
        if (id !== generation) {
          image.close();
          return;
        }
        source = image;
        display(image.width, image.height);
      } else {
        pending = true;
        const s = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } },
        });
        if (id !== generation) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        pending = false;
        stream = s;
        video.srcObject = s;
        await video.play();
        if (id !== generation) return;
        live = flipped = true;
        source = video;
        display(video.videoWidth, video.videoHeight);
        emit('camera');
      }
      metrics.previewMs = Math.round(performance.now() - begin);
      track(id);
    } catch {
      if (id === generation) {
        reset();
        status(photo ? 'Choose another photo.' : 'Camera unavailable. Choose a photo instead.');
      }
    }
  }
  function freeze() {
    if (!frame) return;
    if (live && performance.now() - lastMask >= 170) mask = null;
    halt();
    source?.close?.();
    source = frame;
  }
  function edit() {
    freeze();
    before = false;
    btn('before').textContent = 'Before';
    compare = null;
    btn('compare').textContent = 'Compare';
    if (!pose) {
      const w = frame.width,
        h = frame.height;
      pose = {
        width: w * 0.6,
        roll: 0,
        yaw: 0,
        a: { x: w * 0.2, y: h * 0.55, vis: 1 },
        b: { x: w * 0.8, y: h * 0.55, vis: 1 },
      };
    }
    editing = true;
    q('.tools').hidden = true;
    q('.edit').hidden = false;
    if (asset?.necklace && !pose.neck)
      pose.neck = neck({ ...pose, chin: pose.chin || { x: frame.width / 2, y: frame.height * 0.42 } }, null);
    status(asset?.necklace ? 'Tap where the pendant should sit.' : 'Tap each piercing to move the nearest earring.');
    draw();
  }
  canvas.onclick = (e) => {
    if (!editing) return;
    const box = canvas.getBoundingClientRect(),
      k = Math.min(box.width / canvas.width, box.height / canvas.height);
    const x = (e.clientX - box.left - box.width / 2) / k + canvas.width / 2 + crop.x,
      y = (e.clientY - box.top - box.height / 2) / k + canvas.height / 2 + crop.y;
    if (x < 0 || x > frame.width || y < 0 || y > frame.height) return;
    const distance = (s) => {
      const pt = anchor(pose, s, offsets[s]);
      return Math.hypot(x - pt.x, y - pt.y);
    };
    if (asset?.necklace && pose.neck) {
      undo.push({ ...offsets });
      offsets.n = necklaceOffset(pose.neck, api.pieces[api.slugOf(piece)], x, y);
      draw();
      return;
    }
    const side = distance('a') < distance('b') ? 'a' : 'b';
    undo.push({ ...offsets });
    offsets[side] = offsetFor(pose, side, x, y);
    pose[side].vis = 1;
    draw();
  };
  range.oninput = draw;
  function capture() {
    if (!armed || (live && performance.now() - lastSeen > 200)) {
      status('Choose one piece and check its fit first.');
      return;
    }
    freeze();
    const id = generation;
    q('nav').hidden = true;
    q('.tools').hidden = true;
    const w = canvas.width,
      h = canvas.height;
    c.save();
    c.fillStyle = 'rgba(33,12,18,.68)';
    c.fillRect(0, h * 0.91, w, h * 0.09);
    c.fillStyle = 'white';
    c.textAlign = 'center';
    c.font = Math.min(w, h) * 0.036 + 'px Georgia';
    c.fillText('NEVIQUE   /   ' + piece.name, w / 2, h * 0.965, w * 0.92);
    c.restore();
    canvas.toBlob(
      (blob) => {
        if (generation !== id) return;
        if (!blob) {
          reset();
          status('Capture failed. Try again.');
          return;
        }
        shot = new File([blob], api.slugOf(piece) + '.jpg', { type: 'image/jpeg' });
        q('.export').hidden = false;
        btn('share').hidden = !navigator.canShare?.({ files: [shot] });
        emit('capture');
      },
      'image/jpeg',
      0.94,
    );
  }
  async function bag() {
    const selected = piece;
    btn('bag').disabled = true;
    try {
      if (api.quantity(selected.id) >= 10) {
        status('Bag limit reached for this piece.');
        return;
      }
      await api.addToBag(selected.id, 'One size', 1);
      if (dialog.open) {
        q('output').dataset.notice = 'bag';
        status(selected.name + ' added to bag.');
        setTimeout(() => {
          delete q('output').dataset.notice;
          if (q('output').textContent.endsWith(' added to bag.')) status('');
        }, 2200);
        emit('bag', selected.id);
      }
    } catch (e) {
      if (e.status === 401) {
        close();
        api.showError(e);
      } else status('Could not add this piece. Try again.');
    } finally {
      btn('bag').disabled = false;
    }
  }
  function favourite() {
    if (favourites.has(piece.id)) favourites.delete(piece.id);
    else favourites.add(piece.id);
    heart();
    try {
      localStorage.setItem('nv-favourites', JSON.stringify([...favourites]));
    } catch {}
  }
  function shareLink() {
    const url = new URL('/mirror-studio.html', location.origin);
    url.searchParams.set('piece', api.slugOf(piece));
    if (/^[a-z0-9_-]{1,32}$/i.test(query.get('ref') || ''))
      url.searchParams.set('ref', query.get('ref'));
    emit('link');
    if (navigator.share) return navigator.share({ title: piece.name, url: url.href });
    return navigator.clipboard.writeText(url.href).then(() => status('Try-on link copied.'));
  }
  const actions = {
    close,
    favourite,
    live: () => start(),
    photo: () => file.click(),
    fit: edit,
    reset,
    bag,
    link: shareLink,
    capture,
    clear() {
      offsets = {};
      savedFit = null;
      try {
        localStorage.removeItem(FIT_KEY);
      } catch {}
      undo = [];
      range.value = 100;
      draw();
    },
    undo() {
      offsets = undo.pop() || {};
      draw();
    },
    done() {
      editing = false;
      q('.edit').hidden = true;
      q('.tools').hidden = false;
      if (pose && (offsets.a || offsets.b)) {
        savedFit = toSaved(pose, offsets);
        try {
          localStorage.setItem(FIT_KEY, JSON.stringify(savedFit));
        } catch {}
        status('Fit saved on this device. We will use it next time.');
      } else status('Fit saved for this frame.');
      draw();
    },
    before() {
      if (compare) return;
      before = !before;
      btn('before').textContent = before ? 'After' : 'Before';
      draw();
    },
    compare() {
      if (compare) {
        compare = null;
        btn('compare').textContent = 'Compare';
        status('');
        draw();
        return;
      }
      if (!armed || (live && performance.now() - lastSeen > 200)) {
        status('Check the fit first.');
        return;
      }
      freeze();
      draw();
      const image = layer(frame.width, frame.height);
      image.getContext('2d').drawImage(frame, 0, 0);
      image.getContext('2d').drawImage(overlay, 0, 0);
      compare = { image, name: piece.name };
      btn('compare').textContent = 'Single';
      status('Select a second piece below.');
      emit('compare');
      draw();
    },
    save() {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(shot);
      a.download = shot.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    },
    share() {
      emit('share');
      return navigator.share({ files: [shot], title: piece.name });
    },
    retake() {
      if (flipped) return start();
      shot = null;
      q('.export').hidden = true;
      q('.tools').hidden = q('nav').hidden = false;
      draw();
    },
  };
  for (const item of api.list) {
    const b = document.createElement('button');
    b.dataset.id = item.id;
    b.setAttribute('aria-label', item.name);
    const img = new Image();
    img.src = pictureOf(item);
    img.alt = '';
    const label = document.createElement('span');
    label.textContent = item.name.replace(/^The /, '').replace(/ (Studs|Drops)$/, '');
    const price = document.createElement('small');
    price.textContent = api.money(item.price);
    b.append(img, label, price);
    b.onclick = () => select(item);
    q('nav').append(b);
  }
  dialog.addEventListener('click', async (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action)
      try {
        await actions[action]();
      } catch (err) {
        if (err.name !== 'AbortError') status('Action unavailable on this browser.');
      }
  });
  file.onchange = () => {
    if (file.files[0]) start(file.files[0]);
    file.value = '';
  };
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden && (stream || live || pending)) reset();
    },
    { signal: events.signal },
  );
  window.addEventListener('pagehide', close, { signal: events.signal });
  document.body.append(dialog);
  dialog.showModal();
  document.documentElement.classList.add('to-lock');
  select(initial);
  emit('open');
}

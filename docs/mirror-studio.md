# Mirror Studio · development pilot

This branch adds a lazy, opt-in storefront path. The original Mirror remains the default. Studio supports six photographed earrings. Keep the original path for illustrated pieces and necklaces. No database migration or payment change.

## Preview

In a clean working copy of this branch with Node 22.13+, curl and tar, run the following commands from the project root.

```sh
node scripts/mirror-assets.mjs
npm run build
npm run dev
```

Open [the Doorknocker pilot](http://localhost:4173/doorknocker-drops.html?mirror=2&mirrorDebug=1#tryon). Mobile camera access requires a secure origin such as a private HTTPS preview. Do not send the local address to customers. Remove mirrorDebug for normal UI. Use tracker=lite for the existing 68-landmark estimator in Studio, or remove mirror=2 to compare the original. The Metrics button exports local timing counts only.

The opt-in setup stages a pinned MediaPipe Tasks Vision browser runtime with verified SHA-512 and face and hair models with verified SHA-256. Files are ignored by Git and served from the same origin. Without staged assets Studio falls back to face-api if available. No runtime calls to model providers. The original build packs everything under public into the generated server. Two WASM variants plus models add roughly 31 MB base64 before compression. Confirm hosting limits and model redistribution terms before any release. Prefer separately served versioned static files on the same origin in production. For Netlify static publishing, stage assets in the build workspace before publishing public. Do not assume the build runs automatically.

## Behaviour

- public/tryon.js checks the query and eligible SKU, then imports mirror/studio.js. The dialog owns stream lifetime, worker termination, stale callback rejection, upload decoding, manual adjustment, preview, crop, comparison, save and share.
- mirror/tracker.js runs Face Landmarker on the latest available frame when idle, with up to two faces to suppress ambiguous placement. An optional hair mask is produced on a lower frequency and expires. Slow frames reduce input resolution and mask work. Full frames stay local. Lite mode uses the original single-face detector and cannot enforce multi-face suppression.
- mirror/fit.js projects an inferred attachment from the jaw contour and nose level, applies orientation estimates and smooths placement. Manual correction freezes the frame and releases the camera. Tap near a piercing to adjust it, then choose Done. Restart clears the fit. This is not a measured piercing or calibrated depth.
- mirror/render.js draws perspective-scaled photographic layers on Canvas with bounded lighting, shadow and hair cutout. The Doorknocker mount boundary is hand-traced from the image. Only the lower part swings. The only source view is frontal. No true side geometry, automatic physical size, jewellery CAD or PBR is claimed.
- Compare holds one frame for two products. Single returns to that still. Restart opens the source chooser. Favourites store only product IDs. Link shares a product URL and optional short public campaign code, e.g. ref=creator01. Customer photos are only exported via explicit save or share.
- public/analytics.js uses existing consent and GA configuration. Mirror events count actions, including share intent. A confirmed bag action stores temporary per-product campaign attribution in sessionStorage. A matching order confirmation within 24 hours emits mirror_order_item once. This is not paid or delivered revenue. Blank GA configuration disables reporting.

## Verification

Run npm test. For the optional browser check, make Playwright and Chromium available locally in a development environment. Run the following in another shell with the server up. Use CHROMIUM_PATH to specify a local executable if needed.

```sh
node scripts/check-mirror.mjs /absolute/path/to/consented-single-face.jpg
```

The check blocks off-origin browser traffic, expects a dense pose and hair mask, selects another product, runs comparison, adjust, capture and retake, and checks late camera permission, reset and close using synthetic canvas streams. It does not assess physical fit.

Local review used a partial GitHub checkout, generated worker, SQLite, public model test portrait and headless Chromium at 390 × 844. Five store tests and five mirror tests passed. A still run returned two poses, one mask and inference round trips of 285 and 221 ms. First pose was 2966 ms including model initialization. These are single-image local observations. They do not qualify live camera performance. No live payment, advertising, deployment or phone test.

## Release blockers and rollback

1. Confirm sellable names and prices with the owner. For each PIECES entry verify slug, art path, artWidth fraction and artTop attachment fraction against real samples. Add measured width, length, mounting points, separate moving layers and registered side views before promising accurate size. No physical dimensions were invented.
2. On mid-range Android Chrome and iPhone Safari compare the same turns and stillness with both trackers. Use marked visible posts, target median error ≤2% of face width, p95 ≤4%, RMS jitter ≤0.5%. Record hidden-ear false positives, drops and recovery. Test diverse lighting, hairstyles and face shapes. The 200 ms stale cutoff can hide earrings on slower hardware. Check hair mask alignment, close, hide, denial and repeated switches.
3. Run 20 cold/warm launches and three 5-minute live sessions per phone. Measure actual source cadence separately from display callbacks and inference. Target p90 preview ≤3 s after permission, ≥30 unique frames/s where input permits, p95 pose age ≤100 ms and cached switch ≤150 ms. Check memory, rotation, Web Share cancellation, focus and screen-reader behaviour.
4. Verify real account sign-in, bag limits, attribution with consent granted and declined, and checkout on staging. Review third-party licences, expected traffic costs and deployment size. No paid AR service was enabled. Compare against the baseline before promoting. Future work includes GLB assets and renderer, verified calibration, persistent cross-session referral reporting only if approved, and more device testing.
5. Rollback by removing the mirror=2 entry links and disabling the opt-in branch in public/tryon.js or reverting the feature commit. For a clean original-size build omit the generated runtime folder. No main merge or production rollout is authorized.

## Realism revision · 15 December 2026

Netlify now runs the existing checksum-verified asset staging command before publishing public. Other hosts still need the staging step. Studio stays opt-in. The full model path requires the runtime files. The lite path lacks dense jaw contour and hair masks.

The revised fit blends nose and jaw height using pitch, adjusts the post in face coordinates and searches a bounded patch for a local colour boundary relative to the cheek. Hair, strong makeup or similar background colours can confuse this heuristic. It does not detect a piercing. Adjust on a still when required. Near profile the renderer fades uncertain placements. The photographed front view cannot show an accurate side or back.

Per-ear patch statistics now influence exposure, contrast, colour balance, edge softness and shadow direction. Hair uses a confidence ramp. The lower face contour attenuates overlap on turns. The drop rotates about the photographed hinge under gravity after cancelling head roll. Framing crops the same source coordinates for preview, calibration and capture. The carousel includes product labels and catalogue prices. Confirm prices and physical measurements before advertising exact scale.

Local checks used the generated Worker with a subset of storefront files and headless Chromium. The original and revised 390 × 844 photo captures used the same MediaPipe test portrait and Doorknocker SKU. First pose timings were 2482 ms and 3396 ms respectively, with 2427 ms on the separate revised browser smoke test. This small sample cannot establish performance improvement. The browser test passed including hair inference, compare, adjust, capture, retake and synthetic camera release. All 15 Node tests passed. Synthetic cases include ±55° turns, suppression at 90°, ±25° roll, abrupt reversals and controlled RGB patches. These do not establish real side-view accuracy. Phone trials, verified size data, real hair occlusion and sustained FPS remain outstanding.

## Default, necklaces and fit · 16 December 2026

- Studio is now the default for the six photographed earrings and the three necklaces. `?mirror=1` opens the classic mirror. The drawn earrings (Twist Hoops, Sculpted Drops, Morning Studs) stay on the classic mirror until they have photographed cutouts.
- Necklaces: the tracker loads Pose Landmarker lite (`pose.task`, pinned SHA-256 in `scripts/mirror-assets.mjs`) only when a necklace is selected and returns the two shoulder landmarks. `mirror/necklace.js` places the sternal notch slightly above the shoulder midline, falls back to 0.78 face widths below the chin without shoulders, fades the chain where it turns behind the neck, cuts it out behind the jaw contour and hair, matches exposure to the scene and shades it in the sampled skin tone. Necklaces are still drawn, not photographed. Adjust moves the pendant.
- Contact shadows for earrings and necklaces now take their hue from the sampled skin (`toneR/G/B` in `light.js`) instead of a fixed brown.
- Adjust: `anchor()` added the lateral offset to y at every roll (`u` instead of `u·sin(roll)`), so a sideways correction also moved the earring down. Fixed. Corrections are now kept on the device (`nv-mirror-fit`, head-relative, outward-signed so they survive the mirrored camera) and reused until Reset fit.
- True size: `irisScale()` estimates px per mm from the iris (11.7 mm) with an ear-depth correction from the face matrix. It only takes effect for a piece whose PIECES entry has `measurements: {widthMm, source, verified: true}` from the owner. None are set yet.

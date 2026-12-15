# Mirror Studio • photographic limits and asset intake

## Current evidence

The six existing cutouts have one front view each. Knocker measures 178 × 260 pixels, dome and crumple 194 × 260, petal 260 × 244, heart 260 × 255 and disc 260 × 245. The source image already includes highlights. Among pixels with alpha above 200 the 99th percentile of encoded luma is 234–236 on all six assets. At most about 0.1% have any channel at 255. The main limitation is fixed lighting and missing angles. The renderer cannot recover back geometry, material roughness or angle-dependent reflections from these photos. In particular the photographed drop is a single piece with a traced mounting tab. Larger swings may expose its seam.

The current renderer uses a locally adjusted flat image for each side. Relative lobe colour evidence can move each post independently. A human can adjust each post on a frozen frame. These are estimates. Projection changes apparent width, height and shear with pose. Extreme angles are suppressed. There is no generated mesh or hidden surface reconstruction.

## Reproducible local test

With the local storefront running on 4173, Playwright installed and optional CHROMIUM_PATH set, run node scripts/mirror-photometry.cjs. For each PNG, measure a 64-pixel requested sprite width with uniform neutral samples of 45, 128 and 210. Exclude output alpha below 200. Calculate encoded luma using Rec. 709 coefficients on 8-bit RGB, then average the per-SKU means and 95th percentiles equally. Saturation is the average per-pixel HSV saturation. These are renderer statistics, not absolute light measurements or a human realism score.

| Sample | Mean before → after | Highlight p95 before → after | Saturation before → after |
|---|---|---|---|
| Dim | 112.7 → 81.5 | 172.5 → 117.9 | 58.7% → 49.5% |
| Mid | 145.2 → 121.3 | 209.2 → 175.6 | 57.1% → 53.5% |
| Bright | 157.2 → 143.3 | 222.7 → 207.4 | 56.6% → 55.7% |

Baseline c4c7ac4. Headless Chromium. Test an actual worn reference alongside a virtual view under identical framing, exposure and light before accepting physical accuracy. Record placement error relative to the visible post, view angle and ear visibility. Test multiple skin tones, hair textures, phone cameras and backlighting. Neither synthetic patches nor one portrait establish general accuracy.

## Proposed production asset pipeline

1. Intake by stable catalogue slug, revision and physical side. Merchandising records width, post-to-bottom length, thickness, hinge location and measurement source in millimetres. Require owner approval. The runtime accepts cfg.measurements with widthMm, source and verified. It uses only a frame-specific verified pose.calibration.pxPerMm to convert the width, otherwise the existing approximate fraction is retained. No verified inputs or user scale calibration are currently configured. A reliable calibration needs a reference at the ear plane and recalculation when pose or distance changes.
2. Shoot locked exposure RAW at 0°, ±15°, ±30°, ±45° with a grey card, scale target, diffuse light and a separate highlight pass. Capture each asymmetric side. Export consistent white balance, straight alpha, transparent WebP or PNG, at least 1024 pixels on the long edge for the master. Keep masters outside public. Separate mount, jump ring and pendant on articulated products with matching pivot points.
3. Register each view to a common post origin. Store per-view angle, hand, bounding box, normalised post and hinge, image path and checksum. Validate source files, view order, pivots and continuity. A future view selector should switch with hysteresis only inside verified angles. Reject interpolation when silhouettes differ. Outside measured coverage fade or guide the shopper.
4. For genuine 3D, request manufacturer CAD or validated scans. Author named mount and drop nodes in metres with local pivots. Export glTF 2.0 or GLB with sRGB base colour and linear normal and metallic-roughness maps. Verify geometry scale, normals, UV seams, material response, texture licensing, file sizes and glTF validation before creating a web renderer. Never relight a baked highlight as if it were albedo. Keep photo mode as the fallback.
5. Review same-camera real-versus-virtual pairs per SKU before publishing a new asset revision. Keep the prior revision for rollback. Multi-view, material maps and GLB are a design for future intake, not active rendering modes.

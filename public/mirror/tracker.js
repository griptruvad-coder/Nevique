// Classic dedicated worker so the WASM loader can use importScripts.
const root = new URL('./runtime/', self.location.href).href;
importScripts(root + 'vision.js');
let model,
  hair,
  body,
  bodyTried = false,
  runtime,
  attempted = false,
  previous = 0;
async function init() {
  runtime = await vision.FilesetResolver.forVisionTasks(root.slice(0, -1));
  model = await vision.FaceLandmarker.createFromOptions(runtime, {
    baseOptions: { modelAssetPath: root + 'face.task' },
    runningMode: 'VIDEO',
    numFaces: 2,
    outputFacialTransformationMatrixes: true,
  });
  postMessage({ ready: true });
}
init().catch(() => postMessage({ failed: true }));
self.onmessage = async ({ data: { frame, mask, shoulders } }) => {
  try {
    const stamp = Math.max(previous + 1, Math.round(performance.now()));
    previous = stamp;
    const r = model.detectForVideo(frame, stamp);
    const single = r.faceLandmarks.length === 1;
    const result = { count: r.faceLandmarks.length };
    if (single) {
      result.points = r.faceLandmarks[0].map(({ x, y, z }) => [x, y, z]);
      result.matrix = r.facialTransformationMatrixes[0]?.data;
      if (mask && !attempted) {
        attempted = true;
        vision.ImageSegmenter.createFromOptions(runtime, {
          baseOptions: { modelAssetPath: root + 'hair.tflite' },
          runningMode: 'VIDEO',
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        })
          .then((m) => {
            hair = m;
            postMessage({ hairReady: true });
          })
          .catch(() => postMessage({ hairReady: false }));
      }
      // Necklaces only: shoulders from Pose Landmarker (11 = left, 12 = right shoulder).
      if (shoulders && !bodyTried) {
        bodyTried = true;
        vision.PoseLandmarker.createFromOptions(runtime, {
          baseOptions: { modelAssetPath: root + 'pose.task' },
          runningMode: 'VIDEO',
          numPoses: 1,
        })
          .then((m) => {
            body = m;
            postMessage({ bodyReady: true });
          })
          .catch(() => postMessage({ bodyReady: false }));
      }
      if (shoulders && body) {
        try {
          const lm = body.detectForVideo(frame, stamp).landmarks?.[0];
          if (lm)
            result.body = {
              l: [lm[11].x, lm[11].y],
              r: [lm[12].x, lm[12].y],
              vis: Math.min(lm[11].visibility ?? 1, lm[12].visibility ?? 1),
            };
        } catch {
          body.close();
          body = null;
        }
      }
      if (mask && hair) {
        try {
          hair.segmentForVideo(frame, stamp, ({ confidenceMasks }) => {
            const m = confidenceMasks?.[1];
            if (m)
              result.hair = {
                w: m.width,
                h: m.height,
                bytes: Uint8Array.from(m.getAsFloat32Array(), (v) =>
                  Math.round(255 * Math.max(0, Math.min(1, (v - 0.28) / 0.47))),
                ),
              };
          });
        } catch {
          hair.close();
          hair = null;
        }
      }
    }
    postMessage(result, result.hair ? [result.hair.bytes.buffer] : []);
  } catch {
    postMessage({ failed: true });
  } finally {
    frame.close();
  }
};

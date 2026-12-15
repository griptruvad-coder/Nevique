// Classic dedicated worker so the WASM loader can use importScripts.
const root = new URL('./runtime/', self.location.href).href;
importScripts(root + 'vision.js');
let model,
  hair,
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
self.onmessage = async ({ data: { frame, mask } }) => {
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

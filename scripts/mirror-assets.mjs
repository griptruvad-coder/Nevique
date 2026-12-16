// Opt-in build step. Download only versioned, digest-checked public runtime files.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const tmp = mkdtempSync(join(tmpdir(), 'nevique-'));
const dest = 'public/mirror/runtime';
function download(name, url, digest, algorithm = 'sha256') {
  const file = join(tmp, name);
  execFileSync('curl', ['-fsSL', '--retry', '2', '--max-time', '120', url, '-o', file]);
  const sum = createHash(algorithm)
    .update(readFileSync(file))
    .digest(algorithm === 'sha256' ? 'hex' : 'base64');
  if (sum !== digest) throw Error('Checksum mismatch for ' + name);
}
try {
  download(
    'vision.tgz',
    'https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-0.10.22-rc.20250304.tgz',
    'dElxVXMFGthshfIj+qAVm8KE2jmNo2p8oXFib8WzEjb7GNaX/ClWBc8UJfoSZwjEMVrdHJ4YUfa7P3ifl6MIWw==',
    'sha512',
  );
  execFileSync('tar', ['-xzf', 'vision.tgz'], { cwd: tmp });
  const root = 'https://storage.googleapis.com/mediapipe-models/';
  download(
    'face.task',
    root + 'face_landmarker/face_landmarker/float16/1/face_landmarker.task',
    '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff',
  );
  download(
    'hair.tflite',
    root + 'image_segmenter/hair_segmenter/float32/1/hair_segmenter.tflite',
    '2628cf3ce5f695f604cbea2841e00befcaa3624bf80caf3664bef2656d59bf84',
  );
  // Shoulders for necklaces (landmarks 11 and 12). Loaded by the tracker only for necklaces.
  download(
    'pose.task',
    root + 'pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
    '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a',
  );
  mkdirSync(dest, { recursive: true });
  for (const file of ['face.task', 'hair.tflite', 'pose.task']) cpSync(join(tmp, file), join(dest, file));
  cpSync(join(tmp, 'package/wasm'), dest, { recursive: true });
  const bundle = readFileSync(join(tmp, 'package/vision_bundle.cjs'), 'utf8');
  writeFileSync(
    join(dest, 'vision.js'),
    '// MediaPipe Tasks Vision · Apache-2.0\n(function(exports){\n' + bundle + '\n})(self.vision = {});',
  );
  console.log('Mirror runtime verified and staged');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

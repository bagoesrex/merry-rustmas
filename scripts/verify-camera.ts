import assert from "node:assert/strict";
import { buildCameraPath } from "../src/camera/path";
import { evaluateCatmullRom } from "../src/camera/spline";
import type { LineTiming } from "../scripts/align-core";

const sampleLines: LineTiming[] = [
  {
    index: 0,
    text: "Oh, golden boy, don't act like you were kind",
    start: 1.5,
    end: 5.2,
    confidence: 0.9,
    words: [{ text: "Oh,", start: 1.5, end: 2.0 }],
  },
  {
    index: 1,
    text: "You were mine, but you were awful every time",
    start: 6.0,
    end: 9.8,
    confidence: 0.9,
    words: [{ text: "You", start: 6.0, end: 6.4 }],
  },
  {
    index: 2,
    text: "Merry Christmas, please don't call",
    start: 11.2,
    end: 15.0,
    confidence: 0.95,
    words: [{ text: "Merry", start: 11.2, end: 11.8 }],
  },
];

const clipOffsetInComposition = 7.5;
const totalDurationSec = 32.0;

const keyframes = buildCameraPath(
  clipOffsetInComposition,
  sampleLines,
  totalDurationSec,
);

assert.ok(keyframes.length >= 6);

// 1. Bounds check across all keyframes
for (const kf of keyframes) {
  assert.ok(Math.abs(kf.rotX) <= 25, `rotX out of bounds: ${kf.rotX}`);
  assert.ok(Math.abs(kf.rotY) <= 25, `rotY out of bounds: ${kf.rotY}`);
  assert.ok(Math.abs(kf.rotZ) <= 4, `rotZ out of bounds: ${kf.rotZ}`);
}

// 2. Never repeat the exact same dominant direction twice in a row
const sgn = (n: number) => (n > 0.25 ? 1 : n < -0.25 ? -1 : 0);
let prevDir = "";
for (let i = 1; i < keyframes.length; i++) {
  const dY = keyframes[i].rotY - keyframes[i - 1].rotY;
  const dX = keyframes[i].rotX - keyframes[i - 1].rotX;
  const dZ = keyframes[i].z - keyframes[i - 1].z;
  const dir = `${sgn(dY)}:${sgn(dX)}:${sgn(dZ)}`;
  if (dir !== "0:0:0") {
    assert.notEqual(
      dir,
      prevDir,
      `Consecutive same direction ${dir} at keyframe ${i}`,
    );
    prevDir = dir;
  }
}

// 3. During lyric windows, camera angle stays <= 12 deg for crisp legibility
for (const line of sampleLines) {
  const midT = clipOffsetInComposition + (line.start + line.end) / 2;
  const pose = evaluateCatmullRom(keyframes, midT);
  const angle = Math.hypot(pose.rotX, pose.rotY);
  assert.ok(
    angle <= 12.1,
    `Angle too steep (${angle.toFixed(2)} deg) during line ${line.index}`,
  );
}

// 4. Velocity continuity across interior keyframes
const eps = 0.02;
for (let i = 1; i < keyframes.length - 1; i++) {
  const t = keyframes[i].t;
  const before = evaluateCatmullRom(keyframes, t - eps);
  const at = evaluateCatmullRom(keyframes, t);
  const after = evaluateCatmullRom(keyframes, t + eps);
  const vIn = (at.rotY - before.rotY) / eps;
  const vOut = (after.rotY - at.rotY) / eps;
  assert.ok(
    Math.abs(vOut - vIn) < 8,
    `Velocity jump at t=${t}: vIn=${vIn}, vOut=${vOut}`,
  );
}

console.log("verify-camera: all assertions passed");

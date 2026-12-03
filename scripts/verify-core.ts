import assert from "node:assert/strict";
import {
  CREDITS_SEC,
  DEFAULT_EASING,
  FPS,
  HEIGHT,
  INTRO_SEC,
  LEAD_IN_SEC,
  OUTRO_SEC,
  TAIL_SEC,
  WIDTH,
  computeSceneTimings,
  sec,
} from "../src/timing";
import { FONT_CODE_SIZE, FONT_CODE_LINE_HEIGHT, PALETTE } from "../src/theme";

assert.equal(FPS, 90);
assert.equal(WIDTH, 1920);
assert.equal(HEIGHT, 1080);
assert.equal(INTRO_SEC, 9);
assert.equal(OUTRO_SEC, 8);
assert.equal(CREDITS_SEC, 2);
assert.equal(LEAD_IN_SEC, 1.5);
assert.equal(TAIL_SEC, 4.0);

assert.equal(sec(0), 0);
assert.equal(sec(1), FPS);
assert.equal(sec(1.5), Math.round(1.5 * FPS));
assert.equal(typeof DEFAULT_EASING(0.5), "number");

assert.deepEqual(PALETTE, {
  bg: "#1E2127",
  editor: "#282C34",
  panel: "#21252B",
  border: "#181A1F",
  currentLine: "#2C313C",
  text: "#ABB2BF",
  dim: "#5C6370",
  keyword: "#C678DD",
  func: "#61AFEF",
  string: "#98C379",
  type: "#E5C07B",
  number: "#D19A66",
  error: "#E06C75",
  accent: "#56B6C2",
  rust: "#F74C00",
  gold: "#FFD173",
});

assert.equal(FONT_CODE_SIZE, 30);
assert.equal(FONT_CODE_LINE_HEIGHT, 1.55);

for (const testFps of [90, 60]) {
  const t = computeSceneTimings(testFps, 30, 1.5, 4);
  assert.ok(t.totalFrames > 0);
  assert.ok(t.lyricsStartFrame > 0);
  assert.ok(t.audioStartFrame >= 0);
  assert.equal(
    t.lyricsStartFrame - t.audioStartFrame,
    sec(1.5, testFps),
    `Lead-in mismatch at fps=${testFps}`,
  );
}

console.log("verify-core: all assertions passed");

import assert from "node:assert/strict";
import {
  alignLyricsToTokens,
  applyOverrides,
  normalizeToken,
  type TranscriptWord,
} from "./align-core";

assert.equal(normalizeToken("Don't,"), "dont");
assert.equal(normalizeToken("Merry-Christmas!"), "merrychristmas");

// Simulate noisy whisper tokens inside a longer song
const transcript: TranscriptWord[] = [
  { text: "unrelated", start: 10.0, end: 10.5 },
  { text: "intro", start: 10.5, end: 11.0 },
  { text: "oh", start: 40.0, end: 40.4 },
  { text: "golden", start: 40.4, end: 40.9 },
  { text: "boy", start: 40.9, end: 41.3 },
  { text: "dont", start: 41.4, end: 41.8 },
  { text: "act", start: 41.8, end: 42.1 },
  { text: "like", start: 42.1, end: 42.4 },
  // misheard / missing "you were"
  { text: "you", start: 42.4, end: 42.6 },
  { text: "fine", start: 43.0, end: 43.5 },
  { text: "merry", start: 60.0, end: 60.5 },
  { text: "christmas", start: 60.5, end: 61.2 },
  { text: "please", start: 61.2, end: 61.6 },
  { text: "dont", start: 61.6, end: 62.0 },
  { text: "call", start: 62.0, end: 62.8 },
];

const lyricLines = [
  "Oh, golden boy, don't act like you were kind",
  "Merry Christmas, please don't call",
];

const aligned = alignLyricsToTokens(lyricLines, transcript);
assert.equal(aligned.length, 2);
assert.equal(aligned[0].text, lyricLines[0]);
assert.equal(aligned[0].words.length, 9);
assert.equal(aligned[0].words[0].text, "Oh,");
assert.ok(Math.abs(aligned[0].words[0].start - 40.0) < 0.05);

// Verify monotonic interpolation on missing/misheard words ("were", "kind")
for (const line of aligned) {
  assert.ok(line.start <= line.end);
  for (let i = 0; i < line.words.length; i++) {
    const w = line.words[i];
    assert.ok(w.start <= w.end, `word ${w.text} inverted`);
    if (i > 0) {
      assert.ok(
        w.start >= line.words[i - 1].start,
        `word ${w.text} starts before previous`,
      );
    }
  }
}

assert.ok(aligned[1].confidence > 0.8);
assert.ok(Math.abs(aligned[1].start - 60.0) < 0.05);

// Verify overrides always win
const overridden = applyOverrides(aligned, {
  lines: {
    "1": { startShift: -0.2, endShift: 0.1 },
  },
});
assert.ok(Math.abs(overridden[1].start - 59.8) < 0.001);
assert.ok(Math.abs(overridden[1].end - 62.9) < 0.001);

console.log("verify-alignment: all assertions passed");

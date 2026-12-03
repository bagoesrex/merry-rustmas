import assert from "node:assert/strict";
import {
  assignTreatments,
  getLineVisibilityWindow,
  splitBalancedLines,
  type TreatmentKind,
} from "../src/lyrics/schedule";
import type { LineTiming } from "../scripts/align-core";

for (const count of [1, 2, 5, 11]) {
  const schedule = assignTreatments(count);
  assert.equal(schedule.length, count);
  assert.equal(schedule[count - 1], "hero");
  for (let i = 1; i < schedule.length; i++) {
    assert.notEqual(
      schedule[i],
      schedule[i - 1],
      `Adjacent repeat at index ${i} (${schedule[i]}) for count=${count}`,
    );
  }
}

const sampleSchedule: TreatmentKind[] = assignTreatments(11);
assert.ok(sampleSchedule.includes("floating3d"));
assert.ok(sampleSchedule.includes("comment"));
assert.ok(sampleSchedule.includes("terminal"));

const lines: LineTiming[] = [
  {
    index: 0,
    text: "Oh, golden boy, don't act like you were kind",
    start: 1.5,
    end: 5.0,
    confidence: 0.9,
    words: [{ text: "Oh,", start: 1.5, end: 2.0 }],
  },
  {
    index: 1,
    text: "You were mine",
    start: 5.4,
    end: 6.0,
    confidence: 0.9,
    words: [{ text: "You", start: 5.4, end: 5.7 }],
  },
];

// Appears 0.15s before first word, minimum 1.2s on screen
const w0 = getLineVisibilityWindow(lines, 0);
assert.ok(Math.abs(w0.appearSec - 1.35) < 0.001);
assert.ok(w0.hideSec >= w0.appearSec + 1.2);

const w1 = getLineVisibilityWindow(lines, 1);
assert.ok(w1.hideSec - w1.appearSec >= 1.2);

const split = splitBalancedLines(
  "Running through the halls of your haunted home".split(" "),
);
assert.equal(split.length, 2);
assert.ok(split[0].length >= 2 && split[1].length >= 2);

const shortSplit = splitBalancedLines("What happened to you".split(" "));
assert.equal(shortSplit.length, 1);

console.log("verify-treatments: all assertions passed");

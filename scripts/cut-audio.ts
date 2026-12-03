import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { LEAD_IN_SEC, TAIL_SEC } from "../src/timing";
import {
  applyOverrides,
  type LineTiming,
  type LyricsOverrides,
} from "./align-core";

const ROOT = process.cwd();
const FULL_MP3_PATH = path.join(ROOT, "public", "audio", "full.mp3");
const CLIP_MP3_PATH = path.join(ROOT, "public", "audio", "clip.mp3");
const RAW_ALIGNMENT_PATH = path.join(
  ROOT,
  "src",
  "data",
  "lyrics-raw-alignment.json",
);
const TRANSCRIPT_CACHE_PATH = path.join(
  ROOT,
  "whisper-work",
  "full-transcript.json",
);
const OVERRIDES_PATH = path.join(ROOT, "src", "data", "lyrics-overrides.json");
const CLIP_JSON_PATH = path.join(ROOT, "src", "data", "clip.json");
const TIMING_JSON_PATH = path.join(ROOT, "src", "data", "lyrics-timing.json");

const findLowEnergyCutPoint = (
  mp3Path: string,
  searchStartSec: number,
  searchEndSec: number,
): number => {
  // Decode target window to 8kHz mono PCM s16le via ffmpeg and pick lowest RMS 50ms bucket
  const span = Math.max(0.5, searchEndSec - searchStartSec);
  const pcm = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-ss",
      searchStartSec.toFixed(3),
      "-t",
      span.toFixed(3),
      "-i",
      mp3Path,
      "-ac",
      "1",
      "-ar",
      "8000",
      "-f",
      "s16le",
      "pipe:1",
    ],
    { maxBuffer: 20 * 1024 * 1024 },
  );

  const sampleRate = 8000;
  const bucketSamples = 400; // 50ms
  const totalSamples = Math.floor(pcm.length / 2);
  let bestBucket = Math.floor((totalSamples / bucketSamples) * 0.5);
  let bestEnergy = Infinity;

  for (
    let start = 0;
    start + bucketSamples <= totalSamples;
    start += bucketSamples
  ) {
    let sumSq = 0;
    for (let i = 0; i < bucketSamples; i++) {
      const s = pcm.readInt16LE((start + i) * 2) / 32768;
      sumSq += s * s;
    }
    const rms = sumSq / bucketSamples;
    if (rms < bestEnergy) {
      bestEnergy = rms;
      bestBucket = start / bucketSamples;
    }
  }

  return Number((searchStartSec + (bestBucket * bucketSamples) / sampleRate).toFixed(3));
};

function main() {
  if (!fs.existsSync(RAW_ALIGNMENT_PATH)) {
    throw new Error(
      "Missing src/data/lyrics-raw-alignment.json. Run scripts/align-lyrics.ts first.",
    );
  }
  if (!fs.existsSync(FULL_MP3_PATH)) {
    throw new Error("Missing public/audio/full.mp3.");
  }

  const raw = JSON.parse(fs.readFileSync(RAW_ALIGNMENT_PATH, "utf8")) as {
    lines: LineTiming[];
  };
  const lines = raw.lines;
  if (lines.length === 0) {
    throw new Error("No aligned lines found.");
  }

  const firstStart = lines[0].start;
  const lastEnd = lines[lines.length - 1].end;

  // Check if any previous vocal segment falls inside [firstStart - LEAD_IN_SEC, firstStart - 0.15]
  let leadIn = LEAD_IN_SEC;
  if (fs.existsSync(TRANSCRIPT_CACHE_PATH)) {
    const tr = JSON.parse(fs.readFileSync(TRANSCRIPT_CACHE_PATH, "utf8")) as {
      transcription: Array<{ offsets: { from: number; to: number }; text: string }>;
    };
    const prevSegs = tr.transcription
      .map((s) => ({
        start: s.offsets.from / 1000,
        end: s.offsets.to / 1000,
        text: s.text.trim(),
      }))
      .filter(
        (s) =>
          s.text.length > 0 &&
          !s.text.startsWith("[") &&
          s.end < firstStart - 0.1 &&
          s.end > firstStart - LEAD_IN_SEC,
      );
    if (prevSegs.length > 0) {
      const latestPrevEnd = Math.max(...prevSegs.map((s) => s.end));
      const safeLead = Math.max(0.25, firstStart - (latestPrevEnd + 0.08));
      leadIn = Number(Math.min(LEAD_IN_SEC, safeLead).toFixed(3));
    }
  }

  const clipStart = Number(Math.max(0, firstStart - leadIn).toFixed(3));
  const idealEnd = lastEnd + TAIL_SEC;
  const clipEnd = findLowEnergyCutPoint(
    FULL_MP3_PATH,
    Math.max(lastEnd + 2.5, idealEnd - 1.2),
    idealEnd + 1.2,
  );
  const tail = Number(Math.max(0.5, clipEnd - lastEnd).toFixed(3));
  const durationSec = Number((clipEnd - clipStart).toFixed(3));
  const fadeOutStart = Math.max(0.4, durationSec - 1.5);

  console.log(
    `Cutting clip: ${clipStart.toFixed(2)}s -> ${clipEnd.toFixed(2)}s (duration=${durationSec.toFixed(2)}s, leadIn=${leadIn.toFixed(2)}s, tail=${tail.toFixed(2)}s)`,
  );

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-ss",
      clipStart.toFixed(3),
      "-t",
      durationSec.toFixed(3),
      "-i",
      FULL_MP3_PATH,
      "-vn",
      "-af",
      `afade=t=in:st=0:d=0.4,afade=t=out:st=${fadeOutStart.toFixed(3)}:d=1.5`,
      "-c:a",
      "libmp3lame",
      "-b:a",
      "192k",
      CLIP_MP3_PATH,
    ],
    { stdio: "inherit" },
  );

  const relativeLines: LineTiming[] = lines.map((line) => ({
    ...line,
    start: Number(Math.max(0, line.start - clipStart).toFixed(3)),
    end: Number(Math.max(0, line.end - clipStart).toFixed(3)),
    words: line.words.map((w) => ({
      text: w.text,
      start: Number(Math.max(0, w.start - clipStart).toFixed(3)),
      end: Number(Math.max(0, w.end - clipStart).toFixed(3)),
    })),
  }));

  const overrides: LyricsOverrides = fs.existsSync(OVERRIDES_PATH)
    ? JSON.parse(fs.readFileSync(OVERRIDES_PATH, "utf8"))
    : { lines: {} };

  const finalLines = applyOverrides(relativeLines, overrides);

  fs.writeFileSync(
    CLIP_JSON_PATH,
    JSON.stringify(
      {
        start: clipStart,
        end: clipEnd,
        leadIn,
        tail,
        durationSec,
      },
      null,
      2,
    ),
  );

  fs.writeFileSync(
    TIMING_JSON_PATH,
    JSON.stringify({ lines: finalLines }, null, 2),
  );

  console.log("Wrote public/audio/clip.mp3, src/data/clip.json, and src/data/lyrics-timing.json");
}

main();

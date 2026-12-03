import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  downloadWhisperModel,
  installWhisperCpp,
  transcribe,
} from "@remotion/install-whisper-cpp";
import {
  alignLyricsToTokens,
  type TranscriptWord,
} from "./align-core";

const ROOT = process.cwd();
const LYRICS_PATH = path.join(ROOT, "lyrics", "lyrics.txt");
const FULL_MP3_PATH = path.join(ROOT, "public", "audio", "full.mp3");
const WHISPER_DIR = path.join(ROOT, "whisper.cpp");
const WORK_DIR = path.join(ROOT, "whisper-work");
const WAV_16K_PATH = path.join(WORK_DIR, "full-16k.wav");
const TRANSCRIPT_CACHE_PATH = path.join(WORK_DIR, "full-transcript.json");
const RAW_ALIGNMENT_PATH = path.join(ROOT, "src", "data", "lyrics-raw-alignment.json");
const WHISPER_VERSION = "1.5.5";
const MODEL = "large-v3" as const;

const findSourceMp3 = (): string => {
  const entries = fs.readdirSync(ROOT);
  const mp3 = entries.find((e) => e.toLowerCase().endsWith(".mp3"));
  if (!mp3) {
    throw new Error("No .mp3 file found in workspace root.");
  }
  return path.join(ROOT, mp3);
};

const readLyricsLines = (): string[] => {
  if (!fs.existsSync(LYRICS_PATH)) {
    throw new Error("lyrics/lyrics.txt is missing.");
  }
  const raw = fs.readFileSync(LYRICS_PATH, "utf8");
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) {
    throw new Error("lyrics/lyrics.txt is empty.");
  }
  return lines;
};

type RawToken = {
  text: string;
  offsets: { from: number; to: number };
  t_dtw?: number;
};

type RawSegment = {
  text: string;
  offsets: { from: number; to: number };
  tokens?: RawToken[];
};

const extractTranscriptWords = (segments: RawSegment[]): TranscriptWord[] => {
  const words: TranscriptWord[] = [];

  for (const seg of segments) {
    if (seg.tokens && seg.tokens.length > 0) {
      let currentText = "";
      let currentStart = -1;
      let currentEnd = -1;

      const flush = () => {
        const cleaned = currentText.trim();
        if (cleaned && !cleaned.startsWith("[") && !cleaned.startsWith("(")) {
          words.push({
            text: cleaned,
            start: currentStart / 1000,
            end: Math.max((currentStart + 50) / 1000, currentEnd / 1000),
          });
        }
        currentText = "";
        currentStart = -1;
        currentEnd = -1;
      };

      for (const tok of seg.tokens) {
        if (tok.text.startsWith("[_") || tok.text.startsWith("<|")) continue;
        const startsNewWord = tok.text.startsWith(" ");
        if (startsNewWord && currentText.trim().length > 0) {
          flush();
        }
        const tStart =
          tok.t_dtw !== undefined && tok.t_dtw >= 0
            ? tok.t_dtw * 10
            : tok.offsets.from;
        const tEnd = Math.max(tStart + 40, tok.offsets.to);
        if (currentStart < 0) currentStart = tStart;
        currentEnd = Math.max(currentEnd, tEnd);
        currentText += tok.text;
      }
      flush();
    } else if (seg.text.trim()) {
      const parts = seg.text.trim().split(/\s+/);
      const span = Math.max(0.1, (seg.offsets.to - seg.offsets.from) / 1000);
      const step = span / parts.length;
      parts.forEach((p, idx) => {
        const start = seg.offsets.from / 1000 + idx * step;
        words.push({ text: p, start, end: start + step });
      });
    }
  }

  return words;
};

async function main() {
  const lyricLines = readLyricsLines();
  const sourceMp3 = findSourceMp3();

  fs.mkdirSync(path.dirname(FULL_MP3_PATH), { recursive: true });
  if (!fs.existsSync(FULL_MP3_PATH)) {
    fs.copyFileSync(sourceMp3, FULL_MP3_PATH);
    console.log(`Copied ${path.basename(sourceMp3)} -> public/audio/full.mp3`);
  }

  fs.mkdirSync(WORK_DIR, { recursive: true });

  if (!fs.existsSync(WAV_16K_PATH)) {
    console.log("Converting full.mp3 to 16kHz mono WAV for whisper.cpp...");
    execFileSync(
      "ffmpeg",
      ["-y", "-i", FULL_MP3_PATH, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", WAV_16K_PATH],
      { stdio: "inherit" },
    );
  }

  let transcriptJson: { transcription: RawSegment[] };

  if (fs.existsSync(TRANSCRIPT_CACHE_PATH)) {
    console.log("Using cached whisper transcript:", TRANSCRIPT_CACHE_PATH);
    transcriptJson = JSON.parse(fs.readFileSync(TRANSCRIPT_CACHE_PATH, "utf8"));
  } else {
    console.log("Installing whisper.cpp", WHISPER_VERSION);
    await installWhisperCpp({
      version: WHISPER_VERSION,
      to: WHISPER_DIR,
      printOutput: true,
    });

    console.log("Downloading whisper model", MODEL);
    await downloadWhisperModel({
      model: MODEL,
      folder: WHISPER_DIR,
      printOutput: true,
    });

    console.log("Transcribing full song with token-level timestamps...");
    const result = await transcribe({
      inputPath: WAV_16K_PATH,
      whisperPath: WHISPER_DIR,
      whisperCppVersion: WHISPER_VERSION,
      model: MODEL,
      language: "en",
      tokenLevelTimestamps: true,
      additionalArgs: ["-t", "12"],
      printOutput: true,
    });
    transcriptJson = result as unknown as { transcription: RawSegment[] };
    fs.writeFileSync(TRANSCRIPT_CACHE_PATH, JSON.stringify(transcriptJson, null, 2));
  }

  const transcriptWords = extractTranscriptWords(transcriptJson.transcription);
  const alignedLines = alignLyricsToTokens(lyricLines, transcriptWords);

  fs.mkdirSync(path.dirname(RAW_ALIGNMENT_PATH), { recursive: true });
  fs.writeFileSync(
    RAW_ALIGNMENT_PATH,
    JSON.stringify({ transcriptWordsCount: transcriptWords.length, lines: alignedLines }, null, 2),
  );

  console.log(`Aligned ${alignedLines.length} lines -> src/data/lyrics-raw-alignment.json`);
  for (const line of alignedLines) {
    const flag = line.confidence < 0.6 ? " [LOW CONFIDENCE]" : "";
    console.log(
      `  [${line.index}] ${line.start.toFixed(2)}s -> ${line.end.toFixed(2)}s (conf=${line.confidence.toFixed(2)})${flag} | ${line.text}`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

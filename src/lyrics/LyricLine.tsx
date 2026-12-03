import type { LineTiming, WordTiming } from "../../scripts/align-core";

export type WordPhase = "upcoming" | "active" | "past";

export const getWordPhase = (word: WordTiming, clipSec: number): WordPhase => {
  if (clipSec < word.start) return "upcoming";
  if (clipSec <= word.end + 0.06) return "active";
  return "past";
};

export const getActiveLineIndex = (
  lines: LineTiming[],
  clipSec: number,
): number => {
  for (let i = lines.length - 1; i >= 0; i--) {
    const firstWordStart = lines[i].words[0]?.start ?? lines[i].start;
    if (clipSec >= Math.max(0, firstWordStart - 0.15)) {
      return i;
    }
  }
  return -1;
};

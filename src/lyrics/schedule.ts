import type { LineTiming } from "../../scripts/align-core";

export type TreatmentKind =
  | "comment"
  | "string"
  | "diagnostic"
  | "terminal"
  | "floating3d"
  | "hero";

const CYCLE: Exclude<TreatmentKind, "hero">[] = [
  "comment",
  "floating3d",
  "string",
  "diagnostic",
  "terminal",
  "floating3d",
];

export const assignTreatments = (count: number): TreatmentKind[] => {
  if (count <= 0) return [];
  if (count === 1) return ["hero"];

  const result: TreatmentKind[] = [];
  for (let i = 0; i < count - 1; i++) {
    let pick = CYCLE[i % CYCLE.length];
    if (i > 0 && pick === result[i - 1]) {
      pick = CYCLE[(i + 1) % CYCLE.length];
    }
    result.push(pick);
  }
  result.push("hero");
  return result;
};

export const getLineVisibilityWindow = (
  lines: LineTiming[],
  index: number,
): { appearSec: number; hideSec: number } => {
  const line = lines[index];
  const firstWordStart = line.words[0]?.start ?? line.start;
  const appearSec = Math.max(0, firstWordStart - 0.15);
  const nextStart =
    index + 1 < lines.length
      ? Math.max(0, (lines[index + 1].words[0]?.start ?? lines[index + 1].start) - 0.15)
      : line.end + 1.5;

  const hideSec = Math.max(appearSec + 1.2, Math.max(line.end + 0.25, nextStart));
  return { appearSec, hideSec };
};

export const splitBalancedLines = (words: string[]): string[][] => {
  if (words.length <= 4 && words.join(" ").length <= 26) {
    return [words];
  }
  const full = words.join(" ");
  if (full.length <= 26) return [words];

  // Find split index that balances character length while avoiding 1-word orphans
  let bestIdx = Math.floor(words.length / 2);
  let bestDiff = Infinity;

  for (let i = 2; i <= words.length - 2; i++) {
    const left = words.slice(0, i).join(" ");
    const right = words.slice(i).join(" ");
    const commaBonus = left.endsWith(",") ? -6 : 0;
    const diff = Math.abs(left.length - right.length) + commaBonus;
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }

  return [words.slice(0, bestIdx), words.slice(bestIdx)];
};

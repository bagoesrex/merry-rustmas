export type TranscriptWord = {
  text: string;
  start: number;
  end: number;
};

export type WordTiming = {
  text: string;
  start: number;
  end: number;
};

export type LineTiming = {
  index: number;
  text: string;
  start: number;
  end: number;
  confidence: number;
  words: WordTiming[];
};

export type LineOverride = {
  start?: number;
  end?: number;
  startShift?: number;
  endShift?: number;
};

export type LyricsOverrides = {
  lines: Record<string, LineOverride>;
};

export const normalizeToken = (s: string): string =>
  s
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]/g, "");

const levenshtein = (a: string, b: string): number => {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = new Int32Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = tmp;
    }
  }
  return dp[n];
};

export const tokenSimilarity = (a: string, b: string): number => {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  return Math.max(0, 1 - levenshtein(a, b) / maxLen);
};

export const alignLyricsToTokens = (
  lyricLines: string[],
  rawTranscript: TranscriptWord[],
): LineTiming[] => {
  const transcript = rawTranscript
    .map((t) => ({ ...t, norm: normalizeToken(t.text) }))
    .filter((t) => t.norm.length > 0);

  type TargetWord = {
    lineIdx: number;
    wordIdx: number;
    rawText: string;
    norm: string;
  };

  const lineWordsList = lyricLines.map((line) =>
    line.trim().split(/\s+/).filter(Boolean),
  );

  const targets: TargetWord[] = [];
  lineWordsList.forEach((words, lineIdx) => {
    words.forEach((rawText, wordIdx) => {
      targets.push({
        lineIdx,
        wordIdx,
        rawText,
        norm: normalizeToken(rawText),
      });
    });
  });

  const N = targets.length;
  const M = transcript.length;

  if (N === 0) return [];
  if (M === 0) {
    let cursor = 0;
    return lyricLines.map((text, index) => {
      const words = lineWordsList[index].map((w) => {
        const start = cursor;
        const end = cursor + 0.35;
        cursor = end;
        return { text: w, start, end };
      });
      return {
        index,
        text,
        start: words[0]?.start ?? 0,
        end: words[words.length - 1]?.end ?? 0,
        confidence: 0,
        words,
      };
    });
  }

  // Semi-global DP: row 0 is free (any start position in song)
  const stride = M + 1;
  const score = new Float32Array((N + 1) * stride);
  // 0 = diag, 1 = up (skip target word), 2 = left (skip transcript word)
  const trace = new Uint8Array((N + 1) * stride);

  const GAP_TARGET = -1.1;
  const GAP_TRANS = -0.7;

  for (let i = 1; i <= N; i++) {
    score[i * stride] = score[(i - 1) * stride] + GAP_TARGET;
    trace[i * stride] = 1;
  }

  for (let i = 1; i <= N; i++) {
    const tNorm = targets[i - 1].norm;
    const row = i * stride;
    const prevRow = (i - 1) * stride;
    for (let j = 1; j <= M; j++) {
      const sim = tokenSimilarity(tNorm, transcript[j - 1].norm);
      const matchGain = sim === 1 ? 3.0 : sim >= 0.6 ? 2.2 * sim : -1.5;

      const sDiag = score[prevRow + (j - 1)] + matchGain;
      const sUp = score[prevRow + j] + GAP_TARGET;
      const sLeft = score[row + (j - 1)] + GAP_TRANS;

      if (sDiag >= sUp && sDiag >= sLeft) {
        score[row + j] = sDiag;
        trace[row + j] = 0;
      } else if (sUp >= sLeft) {
        score[row + j] = sUp;
        trace[row + j] = 1;
      } else {
        score[row + j] = sLeft;
        trace[row + j] = 2;
      }
    }
  }

  // Find best end column in last row (free trailing gaps in transcript)
  let bestJ = M;
  let bestScore = -Infinity;
  const lastRow = N * stride;
  for (let j = 1; j <= M; j++) {
    if (score[lastRow + j] > bestScore) {
      bestScore = score[lastRow + j];
      bestJ = j;
    }
  }

  const matched: Array<{
    start: number;
    end: number;
    sim: number;
    matched: boolean;
  }> = new Array(N).fill(null).map(() => ({
    start: 0,
    end: 0,
    sim: 0,
    matched: false,
  }));

  let ci = N;
  let cj = bestJ;
  while (ci > 0 && cj >= 0) {
    const move = cj === 0 ? 1 : trace[ci * stride + cj];
    if (move === 0) {
      const sim = tokenSimilarity(
        targets[ci - 1].norm,
        transcript[cj - 1].norm,
      );
      if (sim >= 0.5) {
        matched[ci - 1] = {
          start: transcript[cj - 1].start,
          end: Math.max(transcript[cj - 1].start + 0.08, transcript[cj - 1].end),
          sim,
          matched: true,
        };
      }
      ci--;
      cj--;
    } else if (move === 1) {
      ci--;
    } else {
      cj--;
    }
  }

  // Interpolate unmatched words linearly between nearest matched neighbors
  let prevMatchedIdx = -1;
  for (let i = 0; i <= N; i++) {
    if (i === N || matched[i].matched) {
      const gapCount = i - prevMatchedIdx - 1;
      if (gapCount > 0) {
        const startAnchor =
          prevMatchedIdx >= 0
            ? matched[prevMatchedIdx].end
            : i < N
              ? Math.max(0, matched[i].start - gapCount * 0.32)
              : 0;
        const endAnchor =
          i < N ? matched[i].start : startAnchor + gapCount * 0.32;
        const span = Math.max(gapCount * 0.08, endAnchor - startAnchor);
        const step = span / gapCount;
        for (let k = 1; k <= gapCount; k++) {
          const idx = prevMatchedIdx + k;
          const ws = startAnchor + (k - 1) * step;
          const we = ws + step;
          matched[idx] = {
            start: ws,
            end: Math.max(ws + 0.05, we),
            sim: 0,
            matched: false,
          };
        }
      }
      prevMatchedIdx = i;
    }
  }

  // Enforce strict monotonicity across all words
  for (let i = 1; i < N; i++) {
    if (matched[i].start < matched[i - 1].start) {
      matched[i].start = matched[i - 1].start;
    }
    if (matched[i].end < matched[i].start + 0.05) {
      matched[i].end = matched[i].start + 0.05;
    }
  }

  // Group back into LineTiming
  let offset = 0;
  return lyricLines.map((text, index) => {
    const count = lineWordsList[index].length;
    const slice = matched.slice(offset, offset + count);
    const words: WordTiming[] = lineWordsList[index].map((w, wi) => ({
      text: w,
      start: Number(slice[wi].start.toFixed(3)),
      end: Number(slice[wi].end.toFixed(3)),
    }));
    offset += count;
    const confidence =
      count > 0
        ? Number(
            (slice.reduce((acc, s) => acc + s.sim, 0) / count).toFixed(3),
          )
        : 0;
    const start = words[0]?.start ?? 0;
    const end = words[words.length - 1]?.end ?? start;
    return { index, text, start, end, confidence, words };
  });
};

export const applyOverrides = (
  lines: LineTiming[],
  overrides: LyricsOverrides,
): LineTiming[] =>
  lines.map((line) => {
    const ov = overrides.lines[String(line.index)];
    if (!ov) return line;

    const newStart = Math.max(
      0,
      ov.start !== undefined ? ov.start : line.start + (ov.startShift ?? 0),
    );
    const newEnd = Math.max(
      newStart + 0.2,
      ov.end !== undefined ? ov.end : line.end + (ov.endShift ?? 0),
    );

    const oldSpan = Math.max(0.05, line.end - line.start);
    const newSpan = newEnd - newStart;
    const words = line.words.map((w) => {
      const r0 = (w.start - line.start) / oldSpan;
      const r1 = (w.end - line.start) / oldSpan;
      const ws = newStart + r0 * newSpan;
      const we = Math.max(ws + 0.04, newStart + r1 * newSpan);
      return {
        text: w.text,
        start: Number(ws.toFixed(3)),
        end: Number(we.toFixed(3)),
      };
    });

    return {
      ...line,
      start: Number(newStart.toFixed(3)),
      end: Number(newEnd.toFixed(3)),
      words,
    };
  });

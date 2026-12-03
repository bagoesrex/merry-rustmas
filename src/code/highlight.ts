import { createHighlighter, type Highlighter } from "shiki";
import { PALETTE } from "../theme";

export type CodeToken = {
  content: string;
  color: string;
};

export type HighlightedLine = {
  tokens: CodeToken[];
};

const PALETTE_LIST: string[] = Object.values(PALETTE);

const hexToRgb = (hex: string): [number, number, number] => {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const nearestPaletteColor = (hex?: string): string => {
  if (!hex) return PALETTE.text;
  const upper = hex.toUpperCase();
  if (PALETTE_LIST.includes(upper)) return upper;

  const [r1, g1, b1] = hexToRgb(upper);
  let best: string = PALETTE.text;
  let bestDist = Infinity;

  for (const candidate of PALETTE_LIST) {
    if (
      candidate === PALETTE.bg ||
      candidate === PALETTE.editor ||
      candidate === PALETTE.panel ||
      candidate === PALETTE.border ||
      candidate === PALETTE.currentLine
    ) {
      continue;
    }
    const [r2, g2, b2] = hexToRgb(candidate);
    const d = (r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }
  return best;
};

let highlighterPromise: Promise<Highlighter> | null = null;

const getHighlighter = (): Promise<Highlighter> => {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ["one-dark-pro"],
      langs: ["rust", "toml"],
    });
  }
  return highlighterPromise;
};

export const highlightRustCode = async (
  code: string,
  lang: "rust" | "toml" = "rust",
): Promise<HighlightedLine[]> => {
  const hl = await getHighlighter();
  const res = hl.codeToTokens(code, {
    lang,
    theme: "one-dark-pro",
  });
  return res.tokens.map((line) => ({
    tokens: line.map((tok) => ({
      content: tok.content,
      color: nearestPaletteColor(tok.color),
    })),
  }));
};

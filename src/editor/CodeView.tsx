import type { ReactNode } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { HighlightedLine } from "../code/highlight";
import { FONT_CODE, FONT_CODE_LINE_HEIGHT, FONT_CODE_SIZE, PALETTE } from "../theme";
import { Autocomplete, type AutocompleteProps } from "./Autocomplete";

export type CursorPos = {
  line: number; // 1-based
  col: number; // 1-based
};

export type CodeViewProps = {
  lines: HighlightedLine[];
  visibleChars?: number;
  currentLine?: number;
  addedLines?: number[];
  secondaryCursors?: CursorPos[];
  bassEnergy?: number;
  scrollOffsetLines?: number;
  autocomplete?: AutocompleteProps;
  inlineSlotAfterLine?: {
    line: number;
    node: ReactNode;
  };
};

// Deterministic character-by-character typing progress with natural pauses after `{`, `;`, and newlines
export const computeTypedChars = (
  text: string,
  elapsedSec: number,
  charsPerSec: number,
): number => {
  if (elapsedSec <= 0) return 0;
  const baseStep = 1 / Math.max(1, charsPerSec);
  let t = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const pause =
      ch === "\n"
        ? baseStep * 3.2
        : ch === "{" || ch === ";"
          ? baseStep * 2.2
          : ch === " "
            ? baseStep * 0.75
            : baseStep;
    t += pause;
    if (t > elapsedSec) return i;
  }
  return text.length;
};

export const getCursorFromCharCount = (
  lines: HighlightedLine[],
  charCount: number,
): CursorPos => {
  let remaining = Math.max(0, charCount);
  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i].tokens.map((t) => t.content).join("");
    if (remaining <= lineText.length) {
      return { line: i + 1, col: remaining + 1 };
    }
    remaining -= lineText.length + 1; // +1 for newline
  }
  const lastLine = Math.max(1, lines.length);
  const lastLen =
    lines[lastLine - 1]?.tokens.map((t) => t.content).join("").length ?? 0;
  return { line: lastLine, col: lastLen + 1 };
};

export const CodeView = ({
  lines,
  visibleChars,
  currentLine,
  addedLines,
  secondaryCursors = [],
  bassEnergy = 0,
  scrollOffsetLines = 0,
  autocomplete,
  inlineSlotAfterLine,
}: CodeViewProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const blinkOn = Math.floor((frame / fps) * 2.2) % 2 === 0;
  const lineHeightPx = Math.round(FONT_CODE_SIZE * FONT_CODE_LINE_HEIGHT);
  const totalTextChars = lines.reduce(
    (sum, l) =>
      sum + l.tokens.reduce((s, t) => s + t.content.length, 0) + 1,
    0,
  );
  const limit = visibleChars ?? totalTextChars;
  const cursor = getCursorFromCharCount(lines, limit);
  const activeLine = currentLine ?? cursor.line;
  const addedSet = new Set(addedLines ?? lines.map((_, i) => i + 1));

  let consumed = 0;

  return (
    <div
      style={{
        position: "relative",
        flex: 1,
        backgroundColor: PALETTE.editor,
        overflow: "hidden",
        padding: "20px 28px 20px 0",
        fontFamily: FONT_CODE,
        fontSize: FONT_CODE_SIZE,
        lineHeight: `${lineHeightPx}px`,
      }}
    >
      <div
        style={{
          transform: `translateY(${-scrollOffsetLines * lineHeightPx}px)`,
        }}
      >
        {lines.map((line, idx) => {
          const lineNumber = idx + 1;
          const lineText = line.tokens.map((t) => t.content).join("");
          const lineStart = consumed;
          consumed += lineText.length + 1;

          const charsInLine = Math.max(
            0,
            Math.min(lineText.length, limit - lineStart),
          );
          if (limit < lineStart && idx > 0) {
            return null;
          }

          const isCurrent = lineNumber === activeLine;
          const hasCursor = lineNumber === cursor.line;
          const extraCursorsOnLine = secondaryCursors.filter(
            (c) => c.line === lineNumber,
          );
          const leadingSpaces = lineText.match(/^ */)?.[0].length ?? 0;
          const indentLevels = Math.floor(leadingSpaces / 4);

          let renderedInLine = 0;

          return (
            <div key={lineNumber}>
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  minHeight: lineHeightPx,
                  backgroundColor: isCurrent
                    ? PALETTE.currentLine
                    : "transparent",
                  paddingLeft: 14,
                }}
              >
                {/* Git gutter marker */}
                <span
                  style={{
                    width: 3,
                    height: lineHeightPx - 6,
                    borderRadius: 2,
                    backgroundColor: addedSet.has(lineNumber)
                      ? PALETTE.string
                      : "transparent",
                    marginRight: 14,
                    flexShrink: 0,
                  }}
                />

                {/* Line number */}
                <span
                  style={{
                    width: 44,
                    textAlign: "right",
                    marginRight: 24,
                    fontSize: 20,
                    color: isCurrent ? PALETTE.text : PALETTE.dim,
                    userSelect: "none",
                    flexShrink: 0,
                  }}
                >
                  {lineNumber}
                </span>

                {/* Code content */}
                <div
                  style={{
                    position: "relative",
                    whiteSpace: "pre",
                    flex: 1,
                  }}
                >
                  {/* Indent guides */}
                  {Array.from({ length: indentLevels }).map((_, lvl) => (
                    <span
                      key={lvl}
                      style={{
                        position: "absolute",
                        left: `${lvl * 4}ch`,
                        top: 0,
                        bottom: 0,
                        width: 1,
                        backgroundColor: "rgba(92, 99, 112, 0.25)",
                      }}
                    />
                  ))}

                  {line.tokens.map((tok, ti) => {
                    if (renderedInLine >= charsInLine) return null;
                    const take = Math.min(
                      tok.content.length,
                      charsInLine - renderedInLine,
                    );
                    renderedInLine += take;
                    return (
                      <span key={ti} style={{ color: tok.color }}>
                        {tok.content.slice(0, take)}
                      </span>
                    );
                  })}

                  {/* Primary cursor */}
                  {hasCursor && (
                    <span
                      style={{
                        display: "inline-block",
                        width: 2.5,
                        height: FONT_CODE_SIZE + 4,
                        verticalAlign: "text-bottom",
                        backgroundColor: PALETTE.accent,
                        opacity: blinkOn ? 1 : 0.25,
                        boxShadow: `0 0 ${8 + bassEnergy * 18}px ${PALETTE.accent}`,
                        marginLeft: 1,
                      }}
                    />
                  )}

                  {/* Multi-cursor markers */}
                  {extraCursorsOnLine.map((ec, eIdx) => (
                    <span
                      key={eIdx}
                      style={{
                        position: "absolute",
                        left: `${Math.max(0, ec.col - 1)}ch`,
                        top: 4,
                        width: 2.5,
                        height: FONT_CODE_SIZE + 4,
                        backgroundColor: PALETTE.gold,
                        opacity: blinkOn ? 0.95 : 0.3,
                        boxShadow: `0 0 10px ${PALETTE.gold}`,
                      }}
                    />
                  ))}
                </div>
              </div>

              {inlineSlotAfterLine &&
                inlineSlotAfterLine.line === lineNumber && (
                  <div style={{ paddingLeft: 100 }}>{inlineSlotAfterLine.node}</div>
                )}
            </div>
          );
        })}
      </div>

      {autocomplete && <Autocomplete {...autocomplete} />}
    </div>
  );
};

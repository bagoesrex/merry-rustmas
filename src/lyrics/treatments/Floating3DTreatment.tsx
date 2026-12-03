import { interpolate, spring, useVideoConfig } from "remotion";
import type { LineTiming } from "../../../scripts/align-core";
import { FONT_DISPLAY, PALETTE } from "../../theme";
import { getWordPhase } from "../LyricLine";
import { splitBalancedLines } from "../schedule";

export const Floating3DTreatment = ({
  line,
  clipSec,
  bassEnergy = 0,
}: {
  line: LineTiming;
  clipSec: number;
  bassEnergy?: number;
}) => {
  const { fps } = useVideoConfig();
  const rows = splitBalancedLines(line.words.map((w) => w.text));
  let wordCounter = 0;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 14,
        padding: "0 90px",
        fontFamily: FONT_DISPLAY,
        textAlign: "center",
      }}
    >
      {rows.map((rowWords, rIdx) => (
        <div
          key={rIdx}
          style={{
            display: "flex",
            flexWrap: "nowrap",
            justifyContent: "center",
            alignItems: "baseline",
            columnGap: 26,
          }}
        >
          {rowWords.map((_, wIdx) => {
            const word = line.words[wordCounter++];
            if (!word) return null;

            const phase = getWordPhase(word, clipSec);
            const appearSec = Math.max(0, word.start - 0.14);
            const enterProg = spring({
              frame: Math.max(0, Math.round((clipSec - appearSec) * fps)),
              fps,
              config: { damping: 16, stiffness: 200, mass: 0.7 },
            });

            const translateY = interpolate(enterProg, [0, 1], [26, 0]);
            const scale =
              phase === "active"
                ? 1.06 + bassEnergy * 0.04
                : interpolate(enterProg, [0, 1], [0.92, 1]);

            return (
              <span
                key={`${rIdx}-${wIdx}`}
                style={{
                  fontSize: 70,
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  lineHeight: 1.12,
                  whiteSpace: "nowrap",
                  color:
                    phase === "active"
                      ? "#FFFFFF"
                      : phase === "past"
                        ? "#E5E9F0"
                        : "rgba(216, 222, 233, 0.55)",
                  transform: `translateY(${translateY}px) scale(${scale})`,
                  textShadow:
                    phase === "active"
                      ? `0 0 32px rgba(255, 209, 115, 0.75), 0 8px 30px rgba(0,0,0,0.85)`
                      : "0 6px 22px rgba(0,0,0,0.85)",
                }}
              >
                {word.text}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

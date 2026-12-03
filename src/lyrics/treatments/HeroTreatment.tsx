import { Easing, interpolate, spring, useVideoConfig } from "remotion";
import type { LineTiming } from "../../../scripts/align-core";
import { Particles } from "../../fx/Particles";
import { FONT_CODE, FONT_DISPLAY, PALETTE } from "../../theme";
import { getWordPhase } from "../LyricLine";
import { splitBalancedLines } from "../schedule";

export const HeroTreatment = ({
  line,
  clipSec,
  bassEnergy = 0,
  clipOffsetFrames,
}: {
  line: LineTiming;
  clipSec: number;
  bassEnergy?: number;
  clipOffsetFrames: number;
}) => {
  const { fps } = useVideoConfig();
  const appearSec = Math.max(0, (line.words[0]?.start ?? line.start) - 0.15);
  const backdropFade = interpolate(
    clipSec,
    [appearSec, appearSec + 0.35],
    [0, 0.78],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    },
  );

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
        backgroundColor: `rgba(18, 20, 25, ${backdropFade})`,
        padding: "0 80px",
      }}
    >
      <Particles
        startFrame={clipOffsetFrames + Math.round(appearSec * fps)}
        bassEnergy={bassEnergy}
      />

      <div
        style={{
          fontFamily: FONT_CODE,
          fontSize: 20,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          color: PALETTE.rust,
          marginBottom: 20,
          opacity: interpolate(
            clipSec,
            [appearSec, appearSec + 0.3],
            [0, 0.95],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          ),
        }}
      >
        merry_rustmas::finale
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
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
              columnGap: 28,
            }}
          >
            {rowWords.map((_, wIdx) => {
              const word = line.words[wordCounter++];
              if (!word) return null;

              const phase = getWordPhase(word, clipSec);
              const wordAppear = Math.max(0, word.start - 0.14);
              const prog = spring({
                frame: Math.max(0, Math.round((clipSec - wordAppear) * fps)),
                fps,
                config: { damping: 14, stiffness: 185, mass: 0.75 },
              });

              const isTitleAccent =
                word.text.toLowerCase().includes("christmas") ||
                word.text.toLowerCase().includes("merry");

              const color =
                phase === "active"
                  ? PALETTE.gold
                  : phase === "past"
                    ? isTitleAccent
                      ? PALETTE.gold
                      : "#FFFFFF"
                    : "rgba(230, 234, 242, 0.42)";

              return (
                <span
                  key={`${rIdx}-${wIdx}`}
                  style={{
                    fontSize: 94,
                    fontWeight: 700,
                    letterSpacing: "-0.025em",
                    lineHeight: 1.08,
                    whiteSpace: "nowrap",
                    color,
                    transform: `translateY(${interpolate(prog, [0, 1], [34, 0])}px) scale(${phase === "active" ? 1.07 + bassEnergy * 0.05 : 1})`,
                    textShadow:
                      phase === "active" || isTitleAccent
                        ? "0 0 42px rgba(255, 209, 115, 0.75), 0 12px 36px rgba(0,0,0,0.9)"
                        : "0 12px 36px rgba(0,0,0,0.9)",
                  }}
                >
                  {word.text}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

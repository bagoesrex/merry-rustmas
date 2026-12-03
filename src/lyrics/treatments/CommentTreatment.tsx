import { interpolate, useVideoConfig } from "remotion";
import type { LineTiming } from "../../../scripts/align-core";
import { FONT_CODE, FONT_CODE_SIZE, PALETTE } from "../../theme";
import { getWordPhase } from "../LyricLine";

export type TreatmentProps = {
  line: LineTiming;
  clipSec: number;
  bassEnergy?: number;
};

export const CommentTreatment = ({ line, clipSec }: TreatmentProps) => {
  const { fps } = useVideoConfig();
  void fps;

  return (
    <div
      style={{
        display: "inline-flex",
        flexWrap: "wrap",
        alignItems: "baseline",
        gap: "0.38em",
        fontFamily: FONT_CODE,
        fontSize: FONT_CODE_SIZE,
        fontStyle: "italic",
        lineHeight: 1.55,
      }}
    >
      <span style={{ color: PALETTE.dim }}>//</span>
      {line.words.map((w, idx) => {
        const phase = getWordPhase(w, clipSec);
        const reveal = interpolate(
          clipSec,
          [w.start - 0.08, w.start + 0.04],
          [0.18, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        );
        const color =
          phase === "active"
            ? "#FFFFFF"
            : phase === "past"
              ? PALETTE.accent
              : PALETTE.dim;

        return (
          <span
            key={idx}
            style={{
              color,
              opacity: phase === "upcoming" ? 0.28 : reveal,
              textShadow:
                phase === "active"
                  ? `0 0 18px rgba(86, 182, 194, 0.75)`
                  : undefined,
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

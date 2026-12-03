import { interpolate } from "remotion";
import type { LineTiming } from "../../../scripts/align-core";
import { FONT_CODE, FONT_CODE_SIZE, PALETTE } from "../../theme";
import { getWordPhase } from "../LyricLine";

export const StringLiteralTreatment = ({
  line,
  clipSec,
}: {
  line: LineTiming;
  clipSec: number;
}) => {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "baseline",
        fontFamily: FONT_CODE,
        fontSize: FONT_CODE_SIZE,
        lineHeight: 1.55,
      }}
    >
      <span style={{ color: PALETTE.keyword }}>const&nbsp;</span>
      <span style={{ color: PALETTE.type }}>LINE</span>
      <span style={{ color: PALETTE.text }}>:&nbsp;&amp;</span>
      <span style={{ color: PALETTE.type }}>str</span>
      <span style={{ color: PALETTE.text }}>&nbsp;=&nbsp;</span>
      <span style={{ color: PALETTE.string }}>&quot;</span>

      <span style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.35em" }}>
        {line.words.map((w, idx) => {
          const phase = getWordPhase(w, clipSec);
          const alpha = interpolate(
            clipSec,
            [w.start - 0.06, w.start + 0.05],
            [0.2, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          );
          return (
            <span
              key={idx}
              style={{
                color: phase === "active" ? PALETTE.gold : PALETTE.string,
                opacity: phase === "upcoming" ? 0.22 : alpha,
                textShadow:
                  phase === "active"
                    ? "0 0 18px rgba(255, 209, 115, 0.65)"
                    : undefined,
              }}
            >
              {w.text}
            </span>
          );
        })}
      </span>

      <span style={{ color: PALETTE.string }}>&quot;</span>
      <span style={{ color: PALETTE.text }}>;</span>
    </div>
  );
};

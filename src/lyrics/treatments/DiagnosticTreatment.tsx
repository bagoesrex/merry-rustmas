import { AlertTriangle } from "lucide-react";
import { interpolate, spring, useVideoConfig } from "remotion";
import type { LineTiming } from "../../../scripts/align-core";
import { FONT_CODE, PALETTE } from "../../theme";
import { getWordPhase } from "../LyricLine";

export const DiagnosticTreatment = ({
  line,
  clipSec,
}: {
  line: LineTiming;
  clipSec: number;
}) => {
  const { fps } = useVideoConfig();
  const appearSec = Math.max(0, (line.words[0]?.start ?? line.start) - 0.15);
  const prog = spring({
    frame: Math.max(0, Math.round((clipSec - appearSec) * fps)),
    fps,
    config: { damping: 16, stiffness: 210, mass: 0.7 },
  });

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 20px",
        borderRadius: 8,
        backgroundColor: "rgba(33, 37, 43, 0.96)",
        borderLeft: `4px solid ${PALETTE.gold}`,
        borderTop: `1px solid ${PALETTE.border}`,
        borderRight: `1px solid ${PALETTE.border}`,
        borderBottom: `1px solid ${PALETTE.border}`,
        boxShadow: "0 14px 34px rgba(0, 0, 0, 0.52)",
        fontFamily: FONT_CODE,
        fontSize: 24,
        lineHeight: 1.4,
        opacity: interpolate(prog, [0, 1], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        transform: `translateX(${interpolate(prog, [0, 1], [18, 0])}px)`,
      }}
    >
      <AlertTriangle size={22} color={PALETTE.gold} />
      <span style={{ color: PALETTE.gold, fontWeight: 700 }}>note:</span>
      <span style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.38em" }}>
        {line.words.map((w, idx) => {
          const phase = getWordPhase(w, clipSec);
          return (
            <span
              key={idx}
              style={{
                color:
                  phase === "active"
                    ? "#FFFFFF"
                    : phase === "past"
                      ? PALETTE.text
                      : PALETTE.dim,
                opacity: phase === "upcoming" ? 0.35 : 1,
                textShadow:
                  phase === "active"
                    ? "0 0 14px rgba(255, 209, 115, 0.75)"
                    : undefined,
              }}
            >
              {w.text}
            </span>
          );
        })}
      </span>
    </div>
  );
};

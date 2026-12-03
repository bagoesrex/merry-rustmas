import { PALETTE } from "../../theme";
import type { LineTiming } from "../../../scripts/align-core";
import { getWordPhase } from "../LyricLine";

export const TerminalTreatment = ({
  line,
  clipSec,
}: {
  line: LineTiming;
  clipSec: number;
}) => {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ color: PALETTE.dim, fontSize: 18 }}>
        &gt; println!(&quot;{line.text}&quot;)
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.42em",
          fontSize: 28,
          fontWeight: 600,
        }}
      >
        <span style={{ color: PALETTE.rust }}>[stdout]</span>
        {line.words.map((w, idx) => {
          const phase = getWordPhase(w, clipSec);
          return (
            <span
              key={idx}
              style={{
                color:
                  phase === "active"
                    ? PALETTE.gold
                    : phase === "past"
                      ? PALETTE.string
                      : PALETTE.dim,
                opacity: phase === "upcoming" ? 0.25 : 1,
                textShadow:
                  phase === "active"
                    ? "0 0 18px rgba(255, 209, 115, 0.7)"
                    : undefined,
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

import { Check } from "lucide-react";
import { PALETTE } from "../theme";

export type StatusBarProps = {
  line: number;
  col: number;
  language?: string;
  analyzerReady?: boolean;
};

export const StatusBar = ({
  line,
  col,
  language = "Rust",
  analyzerReady = true,
}: StatusBarProps) => {
  return (
    <div
      style={{
        height: 32,
        backgroundColor: PALETTE.panel,
        borderTop: `1px solid ${PALETTE.border}`,
        padding: "0 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        fontSize: 13,
        color: PALETTE.dim,
        flexShrink: 0,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <span style={{ color: PALETTE.rust, fontWeight: 700 }}>{language}</span>
        <span>UTF-8</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          <span>rust-analyzer</span>
          {analyzerReady && <Check size={13} color={PALETTE.string} />}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <span style={{ color: PALETTE.text }}>
          Ln {line}, Col {col}
        </span>
      </div>
    </div>
  );
};

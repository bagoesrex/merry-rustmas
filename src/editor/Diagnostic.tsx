import { AlertTriangle, Info } from "lucide-react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_CODE, PALETTE } from "../theme";

export type DiagnosticProps = {
  severity: "warning" | "note" | "error";
  code?: string;
  message: string;
  appearFrame?: number;
};

export const Diagnostic = ({
  severity,
  code,
  message,
  appearFrame = 0,
}: DiagnosticProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const prog = spring({
    frame: Math.max(0, frame - appearFrame),
    fps,
    config: { damping: 18, stiffness: 220, mass: 0.7 },
  });

  const color =
    severity === "error"
      ? PALETTE.error
      : severity === "warning"
        ? PALETTE.gold
        : PALETTE.accent;

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        marginTop: 6,
        marginBottom: 6,
        padding: "8px 14px",
        borderRadius: 6,
        backgroundColor: "rgba(33, 37, 43, 0.96)",
        borderLeft: `3px solid ${color}`,
        borderTop: `1px solid ${PALETTE.border}`,
        borderRight: `1px solid ${PALETTE.border}`,
        borderBottom: `1px solid ${PALETTE.border}`,
        boxShadow: "0 10px 26px rgba(0, 0, 0, 0.45)",
        fontFamily: FONT_CODE,
        fontSize: 18,
        lineHeight: 1.35,
        opacity: interpolate(prog, [0, 1], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        transform: `translateX(${interpolate(prog, [0, 1], [14, 0])}px)`,
      }}
    >
      {severity === "note" ? (
        <Info size={16} color={color} />
      ) : (
        <AlertTriangle size={16} color={color} />
      )}
      <span style={{ color, fontWeight: 700 }}>
        {severity}
        {code ? `[${code}]` : ""}:
      </span>
      <span style={{ color: PALETTE.text }}>{message}</span>
    </div>
  );
};

import type { ReactNode } from "react";
import { Terminal as TerminalIcon } from "lucide-react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_CODE, PALETTE } from "../theme";

export type TerminalLine = {
  text: string;
  color?: string;
};

export type TerminalProps = {
  openProgress?: number; // 0..1 spring progress, or leave undefined for open
  targetHeight?: number;
  prompt?: string;
  command?: string;
  lines?: TerminalLine[];
  showCursor?: boolean;
  children?: ReactNode;
};

export const Terminal = ({
  openProgress = 1,
  targetHeight = 260,
  prompt = "➜ merry_rustmas git:(main)",
  command = "",
  lines = [],
  showCursor = true,
  children,
}: TerminalProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const blinkOn = Math.floor((frame / fps) * 2.2) % 2 === 0;
  const clamped = Math.max(0, Math.min(1, openProgress));
  const height = interpolate(clamped, [0, 1], [0, targetHeight]);

  if (height < 2) return null;

  return (
    <div
      style={{
        height,
        backgroundColor: PALETTE.bg,
        borderTop: `1px solid ${PALETTE.border}`,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        fontFamily: FONT_CODE,
        flexShrink: 0,
      }}
    >
      {/* Terminal header */}
      <div
        style={{
          height: 32,
          padding: "0 16px",
          backgroundColor: PALETTE.panel,
          borderBottom: `1px solid ${PALETTE.border}`,
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 13,
          color: PALETTE.text,
          flexShrink: 0,
        }}
      >
        <TerminalIcon size={14} color={PALETTE.accent} />
        <span>Terminal — zsh</span>
      </div>

      {/* Terminal body */}
      <div
        style={{
          position: "relative",
          flex: 1,
          padding: "12px 20px",
          fontSize: 20,
          lineHeight: 1.45,
          overflow: "hidden",
        }}
      >
        <div style={{ whiteSpace: "pre" }}>
          <span style={{ color: PALETTE.accent }}>{prompt} </span>
          <span style={{ color: "#FFFFFF" }}>{command}</span>
          {showCursor && lines.length === 0 && (
            <span
              style={{
                display: "inline-block",
                width: 10,
                height: 22,
                verticalAlign: "text-bottom",
                backgroundColor: PALETTE.accent,
                opacity: blinkOn ? 0.9 : 0.15,
                marginLeft: 2,
              }}
            />
          )}
        </div>

        {lines.map((l, idx) => (
          <div
            key={idx}
            style={{
              whiteSpace: "pre",
              color: l.color ?? PALETTE.text,
            }}
          >
            {l.text}
          </div>
        ))}

        {children}
      </div>
    </div>
  );
};

export const useTerminalSpring = (
  openAtFrame: number,
  collapseAtFrame?: number,
): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const openSpring =
    frame < openAtFrame
      ? 0
      : spring({
          frame: frame - openAtFrame,
          fps,
          config: { damping: 20, stiffness: 160, mass: 0.9 },
        });

  if (collapseAtFrame === undefined || frame < collapseAtFrame) {
    return openSpring;
  }

  const closeSpring = spring({
    frame: frame - collapseAtFrame,
    fps,
    config: { damping: 22, stiffness: 180, mass: 0.8 },
  });

  return Math.max(0, openSpring - closeSpring);
};

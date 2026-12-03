import { Braces, Box, FunctionSquare } from "lucide-react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_CODE, PALETTE } from "../theme";

export type AutocompleteItem = {
  label: string;
  detail: string;
  kind: "fn" | "struct" | "mod";
  selected?: boolean;
};

export type AutocompleteProps = {
  items: AutocompleteItem[];
  top: number;
  left: number;
  appearFrame: number;
};

export const Autocomplete = ({
  items,
  top,
  left,
  appearFrame,
}: AutocompleteProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < appearFrame) return null;

  const prog = spring({
    frame: frame - appearFrame,
    fps,
    config: { damping: 18, stiffness: 260, mass: 0.6 },
  });

  const opacity = interpolate(prog, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const translateY = interpolate(prog, [0, 1], [8, 0]);

  return (
    <div
      style={{
        position: "absolute",
        top,
        left,
        width: 420,
        backgroundColor: PALETTE.panel,
        border: `1px solid ${PALETTE.border}`,
        borderRadius: 8,
        boxShadow: "0 18px 40px rgba(0,0,0,0.65)",
        padding: 4,
        zIndex: 20,
        fontFamily: FONT_CODE,
        opacity,
        transform: `translateY(${translateY}px)`,
      }}
    >
      {items.map((item) => (
        <div
          key={item.label}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "6px 10px",
            borderRadius: 5,
            backgroundColor: item.selected
              ? PALETTE.currentLine
              : "transparent",
            fontSize: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {item.kind === "fn" ? (
              <FunctionSquare size={15} color={PALETTE.func} />
            ) : item.kind === "struct" ? (
              <Box size={15} color={PALETTE.type} />
            ) : (
              <Braces size={15} color={PALETTE.keyword} />
            )}
            <span style={{ color: item.selected ? "#FFFFFF" : PALETTE.text }}>
              {item.label}
            </span>
          </div>
          <span style={{ fontSize: 13, color: PALETTE.dim }}>{item.detail}</span>
        </div>
      ))}
    </div>
  );
};

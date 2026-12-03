import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
} from "lucide-react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE } from "../theme";

export type TreeEntry = {
  id: string;
  name: string;
  depth: number;
  kind: "folder" | "rust" | "toml";
  expanded?: boolean;
  appearFrame?: number;
};

export type ProjectPanelProps = {
  entries: TreeEntry[];
  activeId: string;
  width?: number;
};

export const ProjectPanel = ({
  entries,
  activeId,
  width = 290,
}: ProjectPanelProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        width,
        backgroundColor: PALETTE.panel,
        borderRight: `1px solid ${PALETTE.border}`,
        padding: "14px 0",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: "0.08em",
          color: PALETTE.dim,
          padding: "0 16px 10px",
          textTransform: "uppercase",
        }}
      >
        Project
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {entries.map((entry) => {
          const appearAt = entry.appearFrame ?? 0;
          if (frame < appearAt) return null;

          const prog =
            appearAt === 0
              ? 1
              : spring({
                  frame: frame - appearAt,
                  fps,
                  config: { damping: 14, stiffness: 180, mass: 0.7 },
                });

          const isActive = entry.id === activeId;
          const opacity = interpolate(prog, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const translateY = interpolate(prog, [0, 1], [-8, 0]);
          const scale = interpolate(prog, [0, 1], [0.94, 1]);

          return (
            <div
              key={entry.id}
              style={{
                position: "relative",
                height: 32,
                display: "flex",
                alignItems: "center",
                gap: 7,
                paddingLeft: 14 + entry.depth * 18,
                paddingRight: 12,
                backgroundColor: isActive ? PALETTE.currentLine : "transparent",
                color: isActive ? "#FFFFFF" : PALETTE.text,
                fontSize: 15,
                opacity,
                transform: `translateY(${translateY}px) scale(${scale})`,
              }}
            >
              {/* Indent guides */}
              {Array.from({ length: entry.depth }).map((_, d) => (
                <span
                  key={d}
                  style={{
                    position: "absolute",
                    left: 20 + d * 18,
                    top: 0,
                    bottom: 0,
                    width: 1,
                    backgroundColor: "rgba(92, 99, 112, 0.25)",
                  }}
                />
              ))}

              {entry.kind === "folder" ? (
                <>
                  {entry.expanded ? (
                    <ChevronDown size={14} color={PALETTE.dim} />
                  ) : (
                    <ChevronRight size={14} color={PALETTE.dim} />
                  )}
                  {entry.expanded ? (
                    <FolderOpen size={16} color={PALETTE.accent} />
                  ) : (
                    <Folder size={16} color={PALETTE.accent} />
                  )}
                </>
              ) : entry.kind === "rust" ? (
                <FileCode2
                  size={16}
                  color={isActive ? PALETTE.rust : PALETTE.number}
                  style={{ marginLeft: 18 }}
                />
              ) : (
                <FileText
                  size={16}
                  color={PALETTE.type}
                  style={{ marginLeft: 18 }}
                />
              )}

              <span
                style={{
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {entry.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

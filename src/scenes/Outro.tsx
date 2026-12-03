import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Stage } from "../camera/Stage";
import type { CameraKeyframe } from "../camera/spline";
import { CARGO_BUILD_LINES, generateAsciiTree } from "../code/snippets";
import { ProjectPanel, type TreeEntry } from "../editor/ProjectPanel";
import { StatusBar } from "../editor/StatusBar";
import { Tabs } from "../editor/Tabs";
import { Terminal, useTerminalSpring, type TerminalLine } from "../editor/Terminal";
import { EditorWindow } from "../editor/Window";
import { Grain } from "../fx/Grain";
import { Snow } from "../fx/Snow";
import { Vignette } from "../fx/Vignette";
import { computeTypedChars } from "../editor/CodeView";
import { FONT_CODE, PALETTE } from "../theme";
import { sec } from "../timing";

export type OutroProps = {
  keyframes: CameraKeyframe[];
  sceneOffsetFrames: number;
  bassEnergy: number;
};

const ORNAMENT_COLORS = {
  gold: PALETTE.gold,
  rust: PALETTE.rust,
  accent: PALETTE.accent,
  error: PALETTE.error,
} as const;

export const Outro = ({
  keyframes,
  sceneOffsetFrames,
  bassEnergy,
}: OutroProps) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const globalFrame = frame + sceneOffsetFrames;

  const buildCmd = "cargo build --release";
  const runCmd = "./target/release/merry_rustmas";

  const isRunningBin = t >= 2.2;
  const typedCmd = isRunningBin
    ? runCmd.slice(0, computeTypedChars(runCmd, t - 2.2, 42))
    : buildCmd.slice(0, computeTypedChars(buildCmd, t - 0.1, 38));

  const compileLinesCount =
    t < 0.65
      ? 0
      : Math.min(
          CARGO_BUILD_LINES.length,
          Math.floor(((t - 0.65) / 1.35) * CARGO_BUILD_LINES.length) + 1,
        );

  const terminalLines: TerminalLine[] = !isRunningBin
    ? CARGO_BUILD_LINES.slice(0, compileLinesCount).map((line) => ({
        text: line,
        color: line.includes("Finished") ? PALETTE.string : PALETTE.text,
      }))
    : [];

  const buildProgress = interpolate(t, [0.65, 2.0], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const treeRows = generateAsciiTree(9);
  const visibleTreeRows =
    t < 2.65
      ? 0
      : Math.min(treeRows.length, Math.floor(((t - 2.65) / 1.35) * treeRows.length) + 1);

  const openSpring = useTerminalSpring(0);

  // Fade to black at end of Outro before Credits
  const fadeOut = interpolate(
    frame,
    [durationInFrames - sec(1.2, fps), durationInFrames],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    },
  );

  const entries: TreeEntry[] = [
    { id: "Cargo.toml", name: "Cargo.toml", depth: 0, kind: "toml" },
    { id: "src", name: "src", depth: 0, kind: "folder", expanded: true },
    { id: "src/scene", name: "scene", depth: 1, kind: "folder", expanded: true },
    { id: "src/scene/tree.rs", name: "tree.rs", depth: 2, kind: "rust" },
    { id: "src/main.rs", name: "main.rs", depth: 1, kind: "rust" },
  ];

  // Shift keyframes virtually so Stage evaluates at global time
  const shiftedKeyframes = keyframes.map((kf) => ({
    ...kf,
    t: kf.t - sceneOffsetFrames / fps,
  }));

  void globalFrame;

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <Stage
        keyframes={shiftedKeyframes}
        bassEnergy={bassEnergy}
        farLayer={
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(circle at 50% 45%, #232833 0%, #14171D 70%, #0B0D11 100%)",
            }}
          >
            <Snow count={44} layer="far" />
          </div>
        }
        editorLayer={
          <EditorWindow>
            <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
              <ProjectPanel entries={entries} activeId="src/main.rs" />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
                <Tabs
                  tabs={[
                    { id: "src/main.rs", label: "main.rs", kind: "rust" },
                    { id: "src/scene/tree.rs", label: "tree.rs", kind: "rust" },
                  ]}
                  activeId="src/main.rs"
                />

                {/* Compact build summary above expanded terminal */}
                <div
                  style={{
                    flex: 1,
                    backgroundColor: PALETTE.editor,
                    padding: "24px 36px",
                    fontFamily: FONT_CODE,
                    fontSize: 22,
                    color: PALETTE.dim,
                  }}
                >
                  <div>// Release target: merry_rustmas v0.1.0</div>
                  <div style={{ color: PALETTE.text, marginTop: 8 }}>
                    {isRunningBin
                      ? "▶ Running binary ./target/release/merry_rustmas"
                      : "⚙ Building optimized release binary..."}
                  </div>

                  {!isRunningBin && t >= 0.65 && (
                    <div
                      style={{
                        marginTop: 18,
                        width: 520,
                        height: 12,
                        borderRadius: 6,
                        backgroundColor: PALETTE.panel,
                        overflow: "hidden",
                        border: `1px solid ${PALETTE.border}`,
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.round(buildProgress * 100)}%`,
                          height: "100%",
                          backgroundColor:
                            buildProgress >= 0.99 ? PALETTE.string : PALETTE.rust,
                        }}
                      />
                    </div>
                  )}
                </div>

                <Terminal
                  openProgress={openSpring}
                  targetHeight={580}
                  command={typedCmd}
                  lines={terminalLines}
                  showCursor={!isRunningBin}
                >
                  {isRunningBin && (
                    <div style={{ position: "relative", marginTop: 10 }}>
                      {/* Falling snow inside terminal */}
                      <Snow count={26} layer="near" opacityMultiplier={0.75} />

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "center",
                          marginTop: 6,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "flex-start",
                            fontFamily: FONT_CODE,
                            fontSize: 24,
                            lineHeight: 1.32,
                          }}
                        >
                          {treeRows.slice(0, visibleTreeRows).map((row, rIdx) => {
                            const ornamentMap = new Map(
                              row.ornaments.map((o) => [o.col, o.kind]),
                            );
                            return (
                              <div key={rIdx} style={{ whiteSpace: "pre" }}>
                                {Array.from(row.chars).map((ch, cIdx) => {
                                  const kind = ornamentMap.get(cIdx);
                                  if (kind) {
                                    const glowColor = ORNAMENT_COLORS[kind];
                                    // Combine bass-reactive energy with a slow deterministic twinkle so ornaments stay alive after audio tail fade
                                    const phase = rIdx * 1.37 + cIdx * 0.73;
                                    const shimmer = 0.5 + 0.5 * Math.sin(t * 3.2 + phase);
                                    const combinedEnergy = Math.max(bassEnergy, shimmer * 0.38);
                                    const intensity = 10 + combinedEnergy * 28;
                                    return (
                                      <span
                                        key={cIdx}
                                        style={{
                                          color: glowColor,
                                          fontWeight: 700,
                                          textShadow: `0 0 ${intensity.toFixed(1)}px ${glowColor}`,
                                        }}
                                      >
                                        {ch}
                                      </span>
                                    );
                                  }
                                  const isTrunk = ch === "|";
                                  return (
                                    <span
                                      key={cIdx}
                                      style={{
                                        color: isTrunk
                                          ? PALETTE.number
                                          : PALETTE.string,
                                      }}
                                    >
                                      {ch}
                                    </span>
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </Terminal>
              </div>
            </div>
            <StatusBar line={1} col={1} />
          </EditorWindow>
        }
        nearLayer={<Snow count={22} layer="near" />}
      />

      <Grain opacity={0.04} />
      <Vignette strength={0.52} />

      {fadeOut > 0.001 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "#0D0F13",
            opacity: fadeOut,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
};

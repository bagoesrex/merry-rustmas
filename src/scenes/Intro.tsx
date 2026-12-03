import { Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import type { HighlightedLine } from "../code/highlight";
import { Stage } from "../camera/Stage";
import type { CameraKeyframe } from "../camera/spline";
import { CodeView, computeTypedChars, getCursorFromCharCount } from "../editor/CodeView";
import { ProjectPanel, type TreeEntry } from "../editor/ProjectPanel";
import { StatusBar } from "../editor/StatusBar";
import { Tabs, type EditorTab } from "../editor/Tabs";
import { Terminal, useTerminalSpring, type TerminalLine } from "../editor/Terminal";
import { EditorWindow } from "../editor/Window";
import { Grain } from "../fx/Grain";
import { Snow } from "../fx/Snow";
import { Vignette } from "../fx/Vignette";
import { PALETTE } from "../theme";
import { sec } from "../timing";

export type IntroProps = {
  keyframes: CameraKeyframe[];
  highlightedFiles: Record<string, HighlightedLine[]>;
  bassEnergy: number;
};

export const Intro = ({
  keyframes,
  highlightedFiles,
  bassEnergy,
}: IntroProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Stage 1: cargo new merry_rustmas (1.0s .. 2.7s)
  // Stage 2: mkdir -p src/scene src/lyrics src/fx (2.8s .. 4.3s)
  // Stage 3: creating files (4.4s .. 6.0s)
  // Stage 4: quick-cut typing across modules -> main.rs (6.0s .. 9.0s)

  const cmd1 = "cargo new merry_rustmas";
  const cmd2 = "mkdir -p src/scene src/lyrics src/fx";

  let terminalCmd = "";
  let terminalLines: TerminalLine[] = [];

  if (t >= 1.0 && t < 2.8) {
    const typed = computeTypedChars(cmd1, t - 1.0, 26);
    terminalCmd = cmd1.slice(0, typed);
    if (t >= 2.15) {
      terminalLines = [
        {
          text: "    Creating binary (application) `merry_rustmas` package",
          color: PALETTE.string,
        },
        {
          text: "note: see more `Cargo.toml` keys at https://doc.rust-lang.org",
          color: PALETTE.dim,
        },
      ];
    }
  } else if (t >= 2.8 && t < 5.2) {
    const typed = computeTypedChars(cmd2, t - 2.8, 30);
    terminalCmd = cmd2.slice(0, typed);
    if (t >= 4.1) {
      terminalLines = [
        {
          text: "✓ created src/scene, src/lyrics, src/fx",
          color: PALETTE.accent,
        },
      ];
    }
  }

  const treeEntries: TreeEntry[] = [
    { id: "Cargo.toml", name: "Cargo.toml", depth: 0, kind: "toml", appearFrame: sec(1.9, fps) },
    { id: "src", name: "src", depth: 0, kind: "folder", expanded: true, appearFrame: sec(1.95, fps) },
    { id: "src/scene", name: "scene", depth: 1, kind: "folder", expanded: true, appearFrame: sec(4.0, fps) },
    { id: "src/scene/mod.rs", name: "mod.rs", depth: 2, kind: "rust", appearFrame: sec(4.5, fps) },
    { id: "src/scene/tree.rs", name: "tree.rs", depth: 2, kind: "rust", appearFrame: sec(4.75, fps) },
    { id: "src/scene/snow.rs", name: "snow.rs", depth: 2, kind: "rust", appearFrame: sec(5.0, fps) },
    { id: "src/lyrics", name: "lyrics", depth: 1, kind: "folder", expanded: true, appearFrame: sec(4.15, fps) },
    { id: "src/lyrics/mod.rs", name: "mod.rs", depth: 2, kind: "rust", appearFrame: sec(5.25, fps) },
    { id: "src/lyrics/timeline.rs", name: "timeline.rs", depth: 2, kind: "rust", appearFrame: sec(5.5, fps) },
    { id: "src/fx", name: "fx", depth: 1, kind: "folder", expanded: true, appearFrame: sec(4.3, fps) },
    { id: "src/fx/glow.rs", name: "glow.rs", depth: 2, kind: "rust", appearFrame: sec(5.75, fps) },
    { id: "src/main.rs", name: "main.rs", depth: 1, kind: "rust", appearFrame: sec(2.0, fps) },
  ];

  // Quick-cut tab sequence
  let activeFile = "src/main.rs";
  let typedElapsed = 0;
  if (t >= 6.0 && t < 6.8) {
    activeFile = "src/scene/mod.rs";
    typedElapsed = t - 6.0;
  } else if (t >= 6.8 && t < 7.55) {
    activeFile = "src/fx/glow.rs";
    typedElapsed = t - 6.8;
  } else if (t >= 7.55 && t < 8.15) {
    activeFile = "src/lyrics/mod.rs";
    typedElapsed = t - 7.55;
  } else if (t >= 8.15) {
    activeFile = "src/main.rs";
    typedElapsed = t - 8.15;
  }

  const allTabs: EditorTab[] = (
    [
      { id: "src/main.rs", label: "main.rs", kind: "rust", modified: t >= 8.15 },
      { id: "src/scene/mod.rs", label: "scene/mod.rs", kind: "rust", modified: t >= 6.0 },
      { id: "src/fx/glow.rs", label: "fx/glow.rs", kind: "rust", modified: t >= 6.8 },
      { id: "src/lyrics/mod.rs", label: "lyrics/mod.rs", kind: "rust", modified: t >= 7.55 },
    ] satisfies EditorTab[]
  ).filter((tab) => {
    if (tab.id === "src/main.rs") return t >= 2.0;
    if (tab.id === "src/scene/mod.rs") return t >= 4.55;
    if (tab.id === "src/fx/glow.rs") return t >= 5.8;
    if (tab.id === "src/lyrics/mod.rs") return t >= 5.3;
    return true;
  });

  const activeLines = highlightedFiles[activeFile] ?? [];
  const fullText = activeLines.map((l) => l.tokens.map((k) => k.content).join("")).join("\n");
  const visibleChars =
    t < 6.0
      ? 0
      : computeTypedChars(fullText, typedElapsed, activeFile === "src/main.rs" ? 55 : 95);
  const cursor = getCursorFromCharCount(activeLines, visibleChars);

  const terminalSpring = useTerminalSpring(0, sec(5.65, fps));

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <Stage
        keyframes={keyframes}
        bassEnergy={bassEnergy}
        farLayer={
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(circle at 50% 45%, #272C36 0%, #16191E 70%, #0E1014 100%)",
            }}
          >
            <Snow count={32} layer="far" />
          </div>
        }
        editorLayer={
          <EditorWindow>
            <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
              <ProjectPanel entries={treeEntries} activeId={activeFile} />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
                <Tabs tabs={allTabs} activeId={activeFile} />
                {t >= 6.0 ? (
                  <CodeView
                    lines={activeLines}
                    visibleChars={visibleChars}
                    bassEnergy={bassEnergy}
                    autocomplete={
                      activeFile === "src/fx/glow.rs" && t >= 7.05 && t < 7.5
                        ? {
                            top: 130,
                            left: 410,
                            appearFrame: sec(7.05, fps),
                            items: [
                              { label: "pulse_intensity", detail: "fn(f32, f32) -> f32", kind: "fn", selected: true },
                              { label: "phase", detail: "f32", kind: "struct" },
                            ],
                          }
                        : undefined
                    }
                  />
                ) : (
                  <div
                    style={{
                      flex: 1,
                      backgroundColor: PALETTE.editor,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: PALETTE.dim,
                      fontSize: 22,
                    }}
                  >
                    {t < 2.0 ? "merry_rustmas — initializing workspace..." : "ready"}
                  </div>
                )}
              </div>
            </div>

            <Sequence from={0}>
              <Terminal
                openProgress={terminalSpring}
                targetHeight={250}
                command={terminalCmd}
                lines={terminalLines}
                showCursor={t < 5.65}
              />
            </Sequence>

            <StatusBar line={cursor.line} col={cursor.col} />
          </EditorWindow>
        }
        nearLayer={<Snow count={18} layer="near" />}
      />
      <Grain opacity={0.04} />
      <Vignette strength={0.5} />
    </div>
  );
};

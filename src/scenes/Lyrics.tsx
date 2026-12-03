import { useCurrentFrame, useVideoConfig } from "remotion";
import type { LineTiming } from "../../scripts/align-core";
import type { HighlightedLine } from "../code/highlight";
import { Stage } from "../camera/Stage";
import type { CameraKeyframe } from "../camera/spline";
import {
  CodeView,
  computeTypedChars,
  getCursorFromCharCount,
  type CursorPos,
} from "../editor/CodeView";
import { ProjectPanel, type TreeEntry } from "../editor/ProjectPanel";
import { StatusBar } from "../editor/StatusBar";
import { Tabs, type EditorTab } from "../editor/Tabs";
import { Terminal, useTerminalSpring } from "../editor/Terminal";
import { EditorWindow } from "../editor/Window";
import { Grain } from "../fx/Grain";
import { Snow } from "../fx/Snow";
import { Vignette } from "../fx/Vignette";
import { getActiveLineIndex } from "../lyrics/LyricLine";
import { assignTreatments, getLineVisibilityWindow } from "../lyrics/schedule";
import { CommentTreatment } from "../lyrics/treatments/CommentTreatment";
import { DiagnosticTreatment } from "../lyrics/treatments/DiagnosticTreatment";
import { Floating3DTreatment } from "../lyrics/treatments/Floating3DTreatment";
import { HeroTreatment } from "../lyrics/treatments/HeroTreatment";
import { StringLiteralTreatment } from "../lyrics/treatments/StringLiteralTreatment";
import { TerminalTreatment } from "../lyrics/treatments/TerminalTreatment";

export type LyricsSceneProps = {
  keyframes: CameraKeyframe[];
  lines: LineTiming[];
  highlightedFiles: Record<string, HighlightedLine[]>;
  sceneOffsetFrames: number;
  audioStartFrame: number;
  bassEnergy: number;
};

const FILE_ROTATION = [
  "src/main.rs",
  "src/scene/tree.rs",
  "src/scene/snow.rs",
  "src/fx/glow.rs",
  "src/lyrics/timeline.rs",
  "src/main.rs",
];

export const LyricsScene = ({
  keyframes,
  lines,
  highlightedFiles,
  sceneOffsetFrames,
  audioStartFrame,
  bassEnergy,
}: LyricsSceneProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const globalFrame = frame + sceneOffsetFrames;
  const clipSec = (globalFrame - audioStartFrame) / fps;

  const schedule = assignTreatments(lines.length);
  const activeIdx = getActiveLineIndex(lines, clipSec);
  const activeLine = activeIdx >= 0 ? lines[activeIdx] : undefined;
  const activeTreatment = activeIdx >= 0 ? schedule[activeIdx] : undefined;

  let isLineVisible = false;
  if (activeIdx >= 0) {
    const win = getLineVisibilityWindow(lines, activeIdx);
    isLineVisible = clipSec >= win.appearSec && clipSec <= win.hideSec;
  }

  // Pick background Rust file based on active lyric section so code evolves underneath
  const fileIndex =
    activeIdx >= 0 ? Math.floor(activeIdx / 2) % FILE_ROTATION.length : 0;
  const activeFilePath = FILE_ROTATION[fileIndex];
  const activeCodeLines = highlightedFiles[activeFilePath] ?? [];
  const fullCodeText = activeCodeLines
    .map((l) => l.tokens.map((t) => t.content).join(""))
    .join("\n");

  const sectionLocalSec =
    activeIdx >= 0
      ? Math.max(0.8, clipSec - (lines[Math.floor(activeIdx / 2) * 2]?.start ?? 0) + 1.2)
      : 1.5;
  const visibleChars = computeTypedChars(fullCodeText, sectionLocalSec, 48);
  const cursor = getCursorFromCharCount(activeCodeLines, visibleChars);

  // Short multi-cursor edit moment on src/scene/tree.rs during lines 2..3
  const secondaryCursors: CursorPos[] =
    activeFilePath === "src/scene/tree.rs" && cursor.line >= 14
      ? [
          { line: Math.max(1, cursor.line - 2), col: cursor.col },
          { line: Math.max(1, cursor.line - 1), col: cursor.col },
        ]
      : [];

  // Autocomplete popup during src/scene/snow.rs typing
  const showAutocomplete =
    activeFilePath === "src/scene/snow.rs" &&
    sectionLocalSec > 1.8 &&
    sectionLocalSec < 3.4;

  // Terminal panel expands and collapses smoothly with a spring around "terminal" treatment lines
  const terminalWindow = lines
    .map((_, idx) => {
      if (schedule[idx] !== "terminal") return null;
      const w = getLineVisibilityWindow(lines, idx);
      const startF = Math.max(0, Math.round((w.appearSec - clipSec) * fps) + frame);
      const endF = Math.max(startF + 1, Math.round((w.hideSec - clipSec) * fps) + frame);
      return { idx, startF, endF };
    })
    .filter((item): item is { idx: number; startF: number; endF: number } => item !== null)
    .find((item) => frame >= item.startF - 4 && frame <= item.endF + Math.round(0.45 * fps));

  const terminalSpring = useTerminalSpring(
    terminalWindow ? terminalWindow.startF : frame + 9999,
    terminalWindow ? terminalWindow.endF : undefined,
  );
  const terminalLineForPanel = terminalWindow ? lines[terminalWindow.idx] : undefined;
  const showTerminalPanel = terminalSpring > 0.02 && terminalLineForPanel !== undefined;

  // Editor blurs slightly during Floating3D & Hero treatments
  const editorBlurPx =
    isLineVisible &&
    (activeTreatment === "floating3d" || activeTreatment === "hero")
      ? activeTreatment === "hero"
        ? 4.5
        : 2.5
      : 0;

  const treeEntries: TreeEntry[] = [
    { id: "Cargo.toml", name: "Cargo.toml", depth: 0, kind: "toml" },
    { id: "src", name: "src", depth: 0, kind: "folder", expanded: true },
    { id: "src/scene", name: "scene", depth: 1, kind: "folder", expanded: true },
    { id: "src/scene/mod.rs", name: "mod.rs", depth: 2, kind: "rust" },
    { id: "src/scene/tree.rs", name: "tree.rs", depth: 2, kind: "rust" },
    { id: "src/scene/snow.rs", name: "snow.rs", depth: 2, kind: "rust" },
    { id: "src/lyrics", name: "lyrics", depth: 1, kind: "folder", expanded: true },
    { id: "src/lyrics/mod.rs", name: "mod.rs", depth: 2, kind: "rust" },
    { id: "src/lyrics/timeline.rs", name: "timeline.rs", depth: 2, kind: "rust" },
    { id: "src/fx", name: "fx", depth: 1, kind: "folder", expanded: true },
    { id: "src/fx/glow.rs", name: "glow.rs", depth: 2, kind: "rust" },
    { id: "src/main.rs", name: "main.rs", depth: 1, kind: "rust" },
  ];

  const tabs: EditorTab[] = FILE_ROTATION.slice(0, 5).map((p) => ({
    id: p,
    label: p.replace(/^src\//, ""),
    kind: p.endsWith(".toml") ? "toml" : "rust",
    modified: p === activeFilePath,
  }));

  const shiftedKeyframes = keyframes.map((kf) => ({
    ...kf,
    t: kf.t - sceneOffsetFrames / fps,
  }));

  const inlineSlot =
    isLineVisible && activeLine &&
    (activeTreatment === "comment" ||
      activeTreatment === "string" ||
      activeTreatment === "diagnostic")
      ? {
          line: Math.max(1, Math.min(activeCodeLines.length, cursor.line)),
          node:
            activeTreatment === "comment" ? (
              <CommentTreatment line={activeLine} clipSec={clipSec} />
            ) : activeTreatment === "string" ? (
              <StringLiteralTreatment line={activeLine} clipSec={clipSec} />
            ) : (
              <DiagnosticTreatment line={activeLine} clipSec={clipSec} />
            ),
        }
      : undefined;

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <Stage
        keyframes={shiftedKeyframes}
        bassEnergy={bassEnergy}
        editorBlurPx={editorBlurPx}
        farLayer={
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(circle at 50% 45%, #252A34 0%, #161920 70%, #0D0F14 100%)",
            }}
          >
            <Snow count={36} layer="far" />
          </div>
        }
        editorLayer={
          <EditorWindow>
            <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
              <ProjectPanel entries={treeEntries} activeId={activeFilePath} />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
                <Tabs tabs={tabs} activeId={activeFilePath} />
                <CodeView
                  lines={activeCodeLines}
                  visibleChars={visibleChars}
                  secondaryCursors={secondaryCursors}
                  bassEnergy={bassEnergy}
                  scrollOffsetLines={Math.max(0, cursor.line - 14)}
                  inlineSlotAfterLine={inlineSlot}
                  autocomplete={
                    showAutocomplete
                      ? {
                          top: 190,
                          left: 460,
                          appearFrame: Math.max(0, frame - 12),
                          items: [
                            { label: "gen_range", detail: "fn(&mut self, range) -> T", kind: "fn", selected: true },
                            { label: "SnowField", detail: "struct SnowField", kind: "struct" },
                            { label: "step", detail: "fn(&mut self)", kind: "fn" },
                          ],
                        }
                      : undefined
                  }
                />

                {showTerminalPanel && terminalLineForPanel && (
                  <Terminal
                    openProgress={terminalSpring}
                    targetHeight={210}
                    command="cargo run --quiet"
                    showCursor={false}
                  >
                    <TerminalTreatment line={terminalLineForPanel} clipSec={clipSec} />
                  </Terminal>
                )}
              </div>
            </div>
            <StatusBar line={cursor.line} col={cursor.col} />
          </EditorWindow>
        }
        foregroundLayer={
          isLineVisible && activeLine ? (
            activeTreatment === "floating3d" ? (
              <Floating3DTreatment
                line={activeLine}
                clipSec={clipSec}
                bassEnergy={bassEnergy}
              />
            ) : activeTreatment === "hero" ? (
              <HeroTreatment
                line={activeLine}
                clipSec={clipSec}
                bassEnergy={bassEnergy}
                clipOffsetFrames={audioStartFrame - sceneOffsetFrames}
              />
            ) : undefined
          ) : undefined
        }
        nearLayer={<Snow count={22} layer="near" />}
      />

      <Grain opacity={0.04} />
      <Vignette strength={0.5} />
    </div>
  );
};
